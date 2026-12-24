'use strict';
/* ph_climb.js: climbing like a strong, ordinary person. One hand reaches, finds the hold and takes the weight; the foot on the other side steps up under the
   body; then arm and leg drive you up in one surge, and it settles before the other side goes. The body's real speed follows that beat (VPM.climb asks PHClimb.pace),
   so whatever is holding stays exactly where it was put. */
const PHClimb = {
  // limb, side, how far out, highest place it takes hold, when in the cycle it lands
  K: [['arm', 'L', 0.205, 1.92, 0.17], ['leg', 'R', -0.115, 0.70, 0.31], ['arm', 'R', -0.205, 1.92, 0.67], ['leg', 'L', 0.115, 0.70, 0.81]], X: V3(1, 0, 0), _b: new THREE.Matrix4(), _q: new THREE.Quaternion(), _q2: new THREE.Quaternion(), _p: new THREE.Quaternion(), _e: new THREE.Euler(),
  /* the player's own beat: place in the cycle, metres per cycle, average speed, how much the stick asks for */
  m: { ph: 0, cy: 1, S: 0, l: 0, x: 0, y: 0, lp: null, sq: 0 }, SURGE: 0.8, AT: 0.76,
  /* metres climbed in one full cycle */
  cycle(S) { return clamp(0.64 + 0.27 * S, 0.7, 1.3); },
  /* how fast the body goes at this point of the beat (1 on average), and how far it has come, in cycles */
  beat(ph) { return 1 + this.SURGE * Math.cos((ph * 2 - this.AT) * TAU); }, far(ph) { return ph + this.SURGE / TAU / 2 * Math.sin((ph * 2 - this.AT) * TAU); },
  /* share of the cycle a limb is off the wall: longer when it is quick, because a leg is only so long */
  swing(S, leg, sl) { const q = clamp((S - 1.3) / 1.2, 0, 1); return lerp(leg ? 0.42 + q * 0.06 : 0.37 + q * 0.03, 0.4, sl); },
  /* the stick moves the beat on, the beat moves the body */
  pace(dt, lat, up, S) { const m = this.m, k = 1 - Math.exp(-8 * dt); m.x += (lat - m.x) * k; m.y += (up - m.y) * k; m.l = Math.hypot(m.x, m.y); m.S = S * m.l; { const q = Math.abs(m.x) / (m.l || 1), d = clamp(-m.y / (m.l || 1), 0, 1); m.cy = this.cycle(m.S) * (1 - 0.34 * clamp((q - 0.3) / 0.5, 0, 1) - 0.12 * d); } if (Math.hypot(lat, up) > 0.12 || m.l > 0.4) m.ph = (m.ph + m.S * dt / m.cy) % 1; const b = this.beat(m.ph); return [m.x * S * lerp(b, 1, 0.35), m.y * S * b]; },
  /* the spot on the wall for a point near it: the wall itself, or the edge if there is no wall there */
  touch(p, n, off, leg) { const o = p.clone().addScaledVector(n, 1.0), h = vpRay(o, n.clone().negate(), 1.9); if (!h) return null; o.addScaledVector(n, -h.t); const b = VPM.bo || 0, k = Math.max(b - 0.2, Math.min(b + 0.28, SoBump.out(o.x, o.z, n, 0, o.y - 0.09, o.y + (leg ? 0.04 : 0.12), 0.07))); return o.addScaledVector(n, Math.max(0, k) + off); },
  /* a limb on its way: carried along by its own shoulder or hip, folding and unfolding evenly from where it let go to where it will hold */
  bendOf(d, a, b) { return Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1)); },
  carry(l, S0, to, e, arm, out) { const a = arm ? 0.28 : 0.43, b = arm ? 0.3 : 0.44, mx = (a + b) * 0.985, A = l.rel, B = this._v1.copy(to).sub(S0), da = clamp(A.length(), 0.15, mx), db = clamp(B.length(), 0.15, mx), q = lerp(this.bendOf(da, a, b), this.bendOf(db, a, b), e), d = Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(q)), u = this._v2.copy(A).normalize(), v = B.multiplyScalar(1 / (B.length() || 1)), c = clamp(u.dot(v), -1, 1), th = Math.acos(c), s = Math.sin(th); if (s > 0.01) u.multiplyScalar(Math.sin((1 - e) * th) / s).addScaledVector(v, Math.sin(e * th) / s); l.p.copy(S0).addScaledVector(u, d); const far = B.copy(to).sub(S0).length() - mx; if (far > 0 && e > 0) l.p.lerp(to, e * e * e); void out; return l.p; }, _v1: V3(), _v2: V3(),
  /* point a hand or foot: y and z axes in the world, blended in by w */
  aim(J, Y, Z, w) { const X = V3().crossVectors(Y, Z).normalize(), z = V3().crossVectors(X, Y); this._q.setFromRotationMatrix(this._b.makeBasis(X, Y, z)); J.parent.getWorldQuaternion(this._p).invert(); this._q.premultiply(this._p); J.quaternion.slerp(this._q, w); }
};
SLBody.prototype.climbHands = function (dt, pos, s) {
  const C = PHClimb, h = this.h, j = h.j, n = s.n, T = V3(-n.z, 0, n.x), v = s.vel, me = Snap.body === this, M = me ? C.m : this._cm || (this._cm = { ph: 0, cy: 1 }), pz = h.root.scale.x, wd = s.wd == null ? 0.42 : s.wd, sgn = me ? -1 : 1; let G = this.gr;
  if (!me) { const x = v.x * T.x + v.z * T.z; M.S = M.l = Math.hypot(x, v.y); M.x = -x; M.y = v.y; M.cy = C.cycle(M.S); M.ph = (M.ph + M.S * dt / M.cy) % 1; } const S = M.S, mv = me ? M.l > 0.22 : S > 0.3;
  if (!G) { G = this.gr = { w: 0, D: [0, 1], L: C.K.map(() => null), side: 0, go: 0, still: 0, t: Math.random() * 20, hx: 0, hy: 0, rest: 1, out: 0 }; if (me && mv) M.ph = Math.random() < 0.5 ? 0.22 : 0.72; h.root.updateMatrixWorld(true); C.K.forEach((k, i) => { const p = V3(); j[(k[0] === 'arm' ? 'hand' : 'foot') + k[1]].getWorldPosition(p); G.L[i] = { p, a: p.clone(), u: -1, jx: 0 }; }); }
  G.dp = G.ph == null ? 0 : (M.ph - G.ph + 1) % 1; G.ph = M.ph; G.t += dt; G.w = Math.min(1, G.w + dt / 0.18); const w = smooth(G.w), kd = 1 - Math.exp(-9 * dt); if (mv) { const q = Math.hypot(M.x, M.y) || 1; G.D[0] += (-M.x / q - G.D[0]) * kd; G.D[1] += (M.y / q - G.D[1]) * kd; } G.go = damp(G.go, mv ? 1 : 0, mv ? 9 : 5, dt); void sgn;
  const dx = G.D[0], dy = G.D[1], sl = clamp((Math.abs(dx) - 0.3) / 0.5, 0, 1), dn = clamp(-dy * 1.6, 0, 1), cy = M.cy, ph = M.ph, go = G.go, idle = 1 - go, hard = clamp((S - 1.5) / 0.9, 0, 1), W = (c, k = 1) => Math.cos((ph * k - c) * TAU);
  // which hand is high (1 left, -1 right), the drive up, the moment a foot steps
  G.side = damp(G.side, mv ? W(0.24) * clamp(Math.abs(dy) + 0.4, 0, 1) : G.rest * 0.85, mv ? 18 : 4, dt); const sd = G.side, br = Math.sin(G.t * 1.5), drive = W(C.AT, 2) * go, step = Math.max(0, W(0.56, 2)) * go, reach = Math.max(0, W(0.2, 2)) * go;
  // the body: stretched and close as the hand goes up, hips back a little for the foot to come up, then driven up; at rest it hangs from straight arms
  const E = C._e.set((0.055 + reach * 0.05 - drive * 0.035 - idle * 0.075 + br * 0.01 * idle + dn * go * -0.12) * w, sd * 0.05 * w, (-dx * 0.14 * go + sd * 0.045) * w, 'YXZ'), q = h.root.quaternion.copy(this.q).multiply(C._q.setFromEuler(E)), piv = V3(0, 0.95 * pz, 0).applyQuaternion(q); G.out = damp(G.out, 0.05 + step * 0.045 - reach * 0.02 + idle * 0.05 + dn * go * 0.05, 14, dt);
  h.root.position.set(pos.x - piv.x, pos.y + 0.95 * pz - piv.y + (reach * 0.03 * Math.max(0, dy) - 0.075 * idle + br * 0.008 * idle - (M.sq || 0) * 0.2) * w, pos.z - piv.z).addScaledVector(T, -sd * (0.05 + 0.012 * idle) * w).addScaledVector(n, (G.out - br * 0.008 * idle) * w);
  const set = (J, x, y, z) => { const r = j[J].rotation; r.set(lerp(r.x, x, w), lerp(r.y, y, w), lerp(r.z, z, w)); }; set('hips', 0.02 + step * 0.06, sd * 0.2, -sd * 0.17); set('spine', 0.05 + drive * 0.05 + dn * go * 0.1, -sd * 0.3 - dn * go * 0.2, sd * 0.24); set('chest', 0.03 + br * 0.02 * idle, -sd * 0.12, sd * 0.09);
  { // eyes go to the next hold before the hand does; going down they look past the shoulder at the feet
    const gz = W(0.93) * go * (1 - sl), up = Math.max(0, dy), gy = PHN.n(G.t * 0.33, 1) * 0.7 * idle, gx = PHN.n(G.t * 0.27, 2) * 0.2 * idle; G.hx = damp(G.hx, -(0.12 + up * 0.42 * go) + drive * 0.1 + gx + dn * go * 0.85, 7, dt); G.hy = damp(G.hy, dx * 0.75 * go + gz * 0.3 * up - dn * go * 0.75 + gy + sd * 0.22, 7, dt); set('neck', G.hx * 0.45 - 0.05, G.hy * 0.42, -sd * 0.12); set('head', G.hx * 0.6 - 0.06, G.hy * 0.58, -sd * 0.12); }
  h.root.updateMatrixWorld(true);
  // the limbs
  const base = V3(pos.x, pos.y, pos.z).addScaledVector(n, -wd), at = (x, y, off) => base.clone().addScaledVector(T, x).addScaledVector(n, off).setY(pos.y + y * pz); let busy = 0; for (const l of G.L) if (l.u >= 0) busy++; G.still = mv ? 0 : G.still + dt;
  C.K.forEach((k, i) => {
    const l = G.L[i], leg = k[0] === 'leg', J = j[(leg ? 'hip' : 'sh') + k[1]], S0 = J.getWorldPosition(V3()), clear = (y) => { const g = (l.p.x - base.x) * n.x + (l.p.z - base.z) * n.z, q = off + y - g; if (q > 0) l.p.addScaledVector(n, q); }, sx = Math.sign(k[2]), off = leg ? 0.15 : 0.05, sw = C.swing(S, leg, sl), tr = (1 + C.far(k[4] + 1 - sw) - C.far(k[4] + 1)) * cy, mid = k[3] - (leg ? 0.3 : 0.36);
    if (mv) { // let go once the body has gone past it (or the limb is out of length), arrive ahead of where the body will be
      const q = (k[4] + 1 - ph) % 1, free = (d) => { l.u = 0; l.t = null; l.rel = l.p.clone().sub(S0); l.q = l.q0 = d; l.st = 0; l.jx = (Math.random() - 0.5) * 0.05; l.y = (Math.random() - 0.5) * 0.05; }; if (l.u >= 0 && l.st) free(Math.max(q, 0.16)); else if (l.u < 0 && w > 0.5 && ((q < sw && q > sw * 0.5) || S0.distanceTo(l.p) > (leg ? 0.846 : 0.572) * pz)) free(q < 0.12 ? q + 0.12 : Math.min(q, 0.55));
      if (l.u >= 0) {
        l.q -= G.dp; const u = l.u = clamp(1 - l.q / l.q0, 0, 1), rem = Math.max(0, C.far(ph + Math.max(0, l.q)) - C.far(ph)) * cy, y1 = lerp(mid + tr * 0.5, k[3], 0.5), oy = dy >= 0 ? (y1 - mid) * dy : dy * tr * 0.5, t0 = at(k[2] + dx * (rem + tr * 0.5) + l.jx * (1 - sl) + sx * sl * (leg ? 0.06 : 0.05), mid + oy + dy * rem + l.y + sl * (leg ? -0.06 : 0.1), off); let t = C.touch(t0, n, off, leg);
        if (t) { if (l.t) l.t.lerp(t, 1 - Math.exp(-24 * dt)); else l.t = t; } else { l.t = t0; if (!leg) for (let y = t0.y; y > pos.y + 1; y -= 0.12) { const t2 = C.touch(t0.clone().setY(y), n, off, leg); if (t2) { l.t = t2; break; } } }
        const e = lerp(u, smooth(u), 0.45); C.carry(l, S0, l.t, e, !leg); clear(Math.sin(u * Math.PI) * (leg ? 0.06 : 0.07)); if (u >= 1) { l.u = -1; if (S0.distanceTo(l.t) < (leg ? 0.866 : 0.577) * pz) l.p.copy(l.t); hit(leg, S); } } }
    else { // hanging there: finish the move, then settle: one hand high, one by the chest, one knee up, one leg long
      if (l.u >= 0 && !l.st) { l.st = 1; l.a.copy(l.p); l.rel = l.p.clone().sub(S0); l.u = 0; l.t = null; busy = 9; } const hi = G.rest > 0 ? (k[1] === 'L') !== leg : (k[1] === 'R') !== leg; if (!l.r || l.u < 0) l.r = at(k[2] + sx * (leg ? (hi ? 0.03 : 0.02) : hi ? 0 : 0.05), leg ? (hi ? 0.60 : 0.17) : (hi ? 1.80 - (VPM.bo || 0) * 0.45 : 1.44), off);
      if (l.u < 0 && busy < 1 && G.still > 0.25 && l.p.distanceTo(l.r) > 0.13) { l.u = 0; l.a.copy(l.p); l.rel = l.p.clone().sub(S0); l.st = 1; busy++; } if (l.u >= 0) { l.u = Math.min(1, l.u + dt / 0.34); const t = l.t || (l.t = C.touch(l.r, n, off, leg) || l.r.clone()), e = smooth(l.u); C.carry(l, S0, t, e, !leg); clear(Math.sin(l.u * Math.PI) * 0.06); if (l.u >= 1) { l.u = -1; l.t = null; hit(leg, 1); } } }
    if (mv && l.u < 0) l.t = null; if (mv && i === 0) G.rest = W(0.3) > 0 ? 1 : -1;
    // knees go up in front of the body, elbows hang down by the ribs
    const far = S0.distanceTo(l.p), mx = (leg ? 0.866 : 0.577) * pz, bend = clamp(far / mx, 0, 1), pole = leg ? V3(-n.x * 0.35, 0.9, -n.z * 0.35).addScaledVector(T, sx * lerp(0.42, 0.12, bend)) : V3(n.x * 0.1, -1, n.z * 0.1).addScaledVector(T, sx * lerp(0.3, 0.24, bend));
    VIK.reach(h, k[0], k[1], l.p, pole, w); h.root.updateMatrixWorld(true);
    const air = l.u >= 0 ? Math.sin(clamp(l.u, 0, 1) * Math.PI) : 0; if (leg) { const up = lerp(0.62, 0.12, smooth(clamp((bend - 0.55) / 0.45, 0, 1))) - air * 0.35, Z = V3(-n.x, up, -n.z).addScaledVector(T, sx * 0.2).normalize(); C.aim(j['foot' + k[1]], V3(n.x * up, 1, n.z * up).normalize(), Z, w * (1 - air * 0.3)); } else { const F = V3(0, 0.95, 0).addScaledVector(T, -sx * 0.1).addScaledVector(n, air * 0.55).normalize(), Y = F.clone().negate(), X = n.clone().multiplyScalar(sx); C.aim(j['hand' + k[1]], Y, V3().crossVectors(X, Y).normalize(), w * (1 - air * 0.35)); }
  });
  // what the limbs did becomes where the next pose starts from, so letting go of the wall never snaps
  for (const J of ['shL', 'shR', 'elL', 'elR', 'hipL', 'hipR', 'kneeL', 'kneeR', 'spine', 'hips', 'neck', 'head', 'handL', 'handR', 'footL', 'footR']) { const r = j[J].rotation, c = this.cur[J]; if (c) { c[0] = r.x; c[1] = r.y; c[2] = r.z; } } h.root.updateMatrixWorld(true);
  function hit(leg, sp) { if (s !== inpHero()) return; Sfx.noise({ type: leg ? 'lowpass' : 'bandpass', freq: leg ? 420 : 900, q: 0.8, gain: (leg ? 0.045 : 0.03) + Math.min(0.03, sp * 0.005), dur: 0.05 }); }
  function inpHero() { return Snap.body && Snap.body.h === h ? s : null; }
};
/* the scarf lies on the back instead of cutting through it */
{
  const tl = SLBody.prototype.tail; SLBody.prototype.tail = function (dt) {
    const r = tl.apply(this, arguments), M = this.h.j.spine.matrixWorld, I = PHClimb._b.copy(M).invert(), p = this._sp || (this._sp = V3()); let ch = false; for (let i = 1; i < this.scarf.length; i++) { const q = this.scarf[i]; p.copy(q).applyMatrix4(I); if (Math.abs(p.x) < 0.27 && p.y < 0.52 && p.y > -0.95 && p.z > -0.215 && p.z < 0.24) { p.z = -0.215; p.applyMatrix4(M); this.old[i].add(p).sub(q); q.copy(p); ch = true; } } if (ch) this.rib.set(this.scarf); return r; };
}
/* over a roof lip: the right foot steps up onto it, the left swings over and finds the roof on the other side */
{
  const p0 = SLBody.prototype.pose; SLBody.prototype.pose = function (dt, pos, s) {
    const r = p0.apply(this, arguments), K = VPM.kin; if (this !== Snap.body || !K || !K.lip) return r; const u = Math.min(1, K.t / K.d), [E, N, o, y, h] = K.lip, T = V3(N.z, 0, -N.x), at = (a, yy, b) => E.clone().addScaledVector(N, a).addScaledVector(T, b).setY(yy), H = this.h, top = y + h + 0.085, ease = (a, b) => smooth(clamp((u - a) / (b - a), 0, 1)), mix = (P, k) => { let i = 0; while (i < P.length - 2 && u > P[i + 1][0]) i++; const [a, A] = P[i], [b, B] = P[i + 1], e = smooth(clamp((u - a) / (b - a), 0, 1)); return A.clone().lerp(B, e).addScaledVector(V3(0, 1, 0), Math.sin(e * Math.PI) * k); };
    const low = Math.max(K.p0.y + 0.55, y - 0.75), wall = 0.15, wR = ease(0.04, 0.16) * (1 - ease(0.82, 0.97)), wL = ease(0.04, 0.16) * (1 - ease(0.9, 1)), kn = V3(-N.x * 0.7, 0.7, -N.z * 0.7);
    const f = mix([[0, at(o + wall, low, 0.16)], [0.3, at(o + wall, low, 0.16)], [0.52, at(o * 0.5, top, 0.13)], [0.8, at(o * 0.5, top, 0.13)], [1, at(-0.35, y + 0.09, 0.12)]], 0.12), g = mix([[0, at(o + wall, low - 0.35, -0.17)], [0.44, at(o + wall, low - 0.2, -0.17)], [0.66, at(o * 0.55, top + 0.14, -0.15)], [0.9, at(-0.5, y + 0.09, -0.13)], [1, at(-0.55, y + 0.09, -0.13)]], 0.06);
    VIK.reach(H, 'leg', 'R', f, kn.clone().addScaledVector(T, 0.45), wR); VIK.reach(H, 'leg', 'L', g, kn.clone().addScaledVector(T, -0.45), wL); H.root.updateMatrixWorld(true); for (const J of ['hipL', 'hipR', 'kneeL', 'kneeR']) { const q = H.j[J].rotation, c = this.cur[J]; if (c) { c[0] = q.x; c[1] = q.y; c[2] = q.z; } } return r; };
}
