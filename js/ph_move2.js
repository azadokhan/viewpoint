'use strict';
/* ph_move2.js: a real body on a real line. The line holds a spot on a real wall, roof edge or tree and stays there. Your speed is the height you
   fell; the air takes a little of it, and your legs and the winch only make up for what was lost. Leaps, zips and the slingshot gather, go and ease off. */
Object.assign(PHSwing, {
  speed: 18, G: 12.5, fly: false, push: null, zp: null, bank: 0, arc: 0, rv: 0, cut: 0,
  /* a spot for the line: up ahead, a little to one side, square to the way you are falling, and high enough to clear the street */
  grip(C, a, g) {
    const rg = Math.min(66, Snap.range() + 6), sx = Math.sin(a), sz = Math.cos(a), v = Player.vel, want = clamp(Math.atan2(-v.y, Math.max(Math.hypot(v.x, v.z), 7)) + 0.1, 0.6, 0.98), L = [], put = (p, k) => { const dx = p.x - C.x, dz = p.z - C.z, u = p.y - C.y, f = dx * sx + dz * sz, w = dx * sz - dz * sx, d = Math.hypot(dx, u, dz), re = Math.hypot(f, u), need = Math.max(0, g + 4.3 - p.y + re); if (u < 5 || f < 2 || d < 9 || d > rg || Math.abs(w) > re * 0.8 || need > re * 0.55) return; L.push([k - Math.abs(Math.atan2(f, u) - want) * 1.5 - Math.max(0, Math.abs(w) - 3) * 0.035 - need * 0.07 - Math.abs(re - 22) * 0.022 + (Math.sign(w) === this.side ? 0.22 : 0), p.clone(), k]); };
    for (const p of SLCity.anchors) if (Math.abs(p.x - C.x) < rg && Math.abs(p.z - C.z) < rg) put(p, 0.1);
    const D = V3(), E = V3(); for (const e of [0.5, 0.75, 1.0]) for (const o of [0.28, 0.5, 0.78, 1.1]) for (const s of [1, -1]) { D.set(Math.sin(a + o * s) * Math.cos(e), Math.sin(e), Math.cos(a + o * s) * Math.cos(e)); const h = vpRay(C, D, rg); if (!h || h.t < 8) continue; E.copy(C).addScaledVector(D, h.t); const T = h.b.max.y - 0.12; if (T > E.y && T - E.y < 7) E.y = T; put(E, 0); }
    for (const t of SoCity.trees) { if (t[2] < 0.7 || t[2] > 2) continue; if (Math.abs(t[0] - C.x) < 34 && Math.abs(t[1] - C.z) < 34) put(E.set(t[0], (t[4] == null ? 0.15 : t[4]) + 6.6 * t[2], t[1]), -0.5); }
    L.sort((p, q) => q[0] - p[0]); for (let i = 0; i < Math.min(8, L.length); i++) { const p = L[i][1], l = p.distanceTo(C), h = vpRay(C, D.copy(p).sub(C).multiplyScalar(1 / l), l); if (!h || h.t > l - 1) return p; } return null;
  },
  plan() { const C = Snap.chest(); let a = this.open(C, this.head(), 46), g = -1e9; if (this.room < 11) a = this.open(C, this.head(), 46, true); for (const d of [0, 7, 15, 24, 32]) g = Math.max(g, this.low(C.x + Math.sin(a) * d, C.z + Math.cos(a) * d, C.y + 0.6)); const p = this.grip(C, a, g); return p ? { A: p, V: p, a, g } : null; },
  /* gather, push off, go: nothing starts at full speed */
  spring(a, hs, up, w, o) { const v = Player.vel; this.push = Object.assign({ t: 0, w, d: 0.2, a, hs, up, x: v.x, z: v.z }, o); this.fly = true; },
  pushTick(dt) {
    const p = this.push, S = Snap, P = Player, v = P.vel; VPM.tick(dt); p.t += dt; if (p.t < p.w) { const u = smooth(p.t / p.w); S.land = Math.max(S.land, u * 0.62); v.set(p.x * (1 - u * 0.25), P.onGround ? -1 : S.v0.y - this.G * dt, p.z * (1 - u * 0.25)); return; }
    if (!p.on) { p.on = 1; p.x = v.x; p.z = v.z; p.y = Math.max(0, v.y); P.onGround = false; S.air = true; S.airT = 0.05; S.land = 0; S.cam.kick = Math.max(S.cam.kick || 0, 0.3); Sfx.noise({ type: 'lowpass', freq: 480, gain: 0.2, dur: 0.11 }); if (p.fx) p.fx(); for (let i = 0; i < 3; i++) FX.puff(V3(P.pos.x + rand(-0.4, 0.4), P.pos.y + 0.08, P.pos.z + rand(-0.4, 0.4)), '#bdb8b0', 0.4, 0.45); }
    const u = Math.min(1, (p.t - p.w) / p.d), k = smooth(u); S.airT += dt; P.onGround = false; v.set(lerp(p.x, Math.sin(p.a) * p.hs, k), lerp(p.y, p.up, k), lerp(p.z, Math.cos(p.a) * p.hs, k)); if (u >= 1) { this.push = null; this.eager = Input.mouse.r; S.cd = 0.1; }
  },
  fire() {
    const S = Snap, P = Player, v = P.vel; if (S.cd > 0 || S.st || this.push || (Inside && Inside.cur) || (typeof VPCine !== 'undefined' && VPCine.on)) return; const h = S.find(1); if (h && h.e && (P.onGround || VPFight.hot > 0) && h.e.pos.distanceTo(P.pos) < 40) { S.from.copy(S.hand()); S.tip.copy(S.from); S.st = 1; S.t = 0; S.hit = h; S.A.copy(h.p); this.V.copy(h.p); S.cd = 0.12; this.pull = true; this.snd(); return; } this.pull = false;
    if (S.swim()) { const a = this.head(); Sea.setSwim(false); P.pos.y += 0.9; v.set(0, 2, 0); SoWater.splash(P.pos.x, P.pos.z, 0.9); this.spring(a, 9, 9.5, 0); return; }
    if (P.onGround) { this.zips = 2 + (typeof PHUp !== 'undefined' && PHUp.has('second') ? 1 : 0); this.spring(this.open(S.chest(), this.head(), 26), Math.max(9.5, Math.min(12, Math.hypot(v.x, v.z) + 1)), 9.8, 0.14); return; }
    const q = this.plan(); if (!q) { S.cd = 0.1; return; } this.eager = false; this.q = q; this.V.copy(q.V); S.A.copy(q.A); S.from.copy(S.hand()); S.tip.copy(S.from); S.st = 1; S.t = 0; S.hit = { p: q.A }; S.lines++; { const C = S.chest(); this.side = (q.A.x - C.x) * Math.cos(q.a) - (q.A.z - C.z) * Math.sin(q.a) > 0 ? -1 : 1; } this.snd();
  },
  latch() {
    const S = Snap; S.A.copy(this.V); S.st = 2; S.t = 0; S.len = S.len0 = S.chest().distanceTo(S.A) + 0.3; S.dashN = 1; this.zips = 2 + (typeof PHUp !== 'undefined' && PHUp.has('second') ? 1 : 0); this.zp = null; this.rv = 0; this.cut = 0; this.fly = true; VPM.jumps = 1; VPM.dive = false; S.cam.kick = Math.max(S.cam.kick || 0, 0.12);
    FX.particles(this.V, 4, FX.geo.spark, FX.mat('#d9cfb4', true), 3, 0.2, 8); Sfx.tone({ freq: 1150, to: 720, type: 'square', gain: 0.02, dur: 0.05 }); Sfx.tone({ freq: 74, to: 58, type: 'sine', gain: 0.16, dur: 0.22 }); if (navigator.vibrate && SL_TOUCH) try { navigator.vibrate(9); } catch (e) { }
  },
  swing(dt, control) {
    const S = Snap, P = Player, v = P.vel, A = S.A, I = Input, G = this.G, w = S.want; VPM.tick(dt); S.t += dt; S.air = true; S.airT += dt; P.onGround = false; S.reel = false; S.glide = false; this.fly = true; v.copy(S.v0);
    const C = S.chest(), n = A.clone().sub(C), L = n.length() || 1, hs = Math.hypot(v.x, v.z), goal = this.goalP(); n.multiplyScalar(1 / L); const hd = hs > 1 ? Math.atan2(v.x, v.z) : this.q.a, sh = Math.sin(hd), ch = Math.cos(hd);
    // where you ask to go, bent to the open street
    if ((this.scanT = (this.scanT || 0) - dt) <= 0) { this.scanT = 0.08; let a0 = hd; if (w && Math.hypot(w[0], w[1]) > 0.25) a0 = hd + clamp(angDiff(hd, Math.atan2(w[0], w[1])), -1.2, 1.2); if (goal) { const q = angDiff(a0, Math.atan2(goal.x - C.x, goal.z - C.z)); if (Math.abs(q) < 1.4) a0 += q * 0.85; } this.best = this.open(C, a0, 44); if (this.room < 12) this.best = this.open(C, a0, 44, true); const b = S.t > 0.25 && vpRay(C, n, L); this.cut = b && b.t < L - 1.6 ? this.cut + 1 : 0; }
    // weight, and the air pushing back
    v.y -= G * dt; let sp = v.length() || 1; v.multiplyScalar(1 - 0.0034 * sp * dt);
    // the line takes up its slack over a third of a second and bends the fall into the arc
    const tk = Math.min(1, S.t / 0.36), out = -v.dot(n); if (out > 0) { const e0 = v.lengthSq(); v.addScaledVector(n, out * (1 - Math.exp(-lerp(3, 95, tk * tk * tk) * dt))); const e1 = v.lengthSq() || 1; if (tk < 1) v.multiplyScalar(Math.sqrt((e1 + (e0 - e1) * 0.85) / e1)); } if (tk < 1) S.len = Math.max(L, S.len) + 0.02; else if (!S.tk) S.len = Math.min(S.len, L + 0.02);
    // the winch: only as much as the street, a goal or your own thumb asks for
    const lat = (A.x - C.x) * ch - (A.z - C.z) * sh, re = Math.sqrt(Math.max(1, S.len * S.len - lat * lat)), lowY = A.y - re; { let g = -1e9; for (const k of [0, 0.3, 0.65, 1.05, 1.5]) g = Math.max(g, this.low(C.x + v.x * k, C.z + v.z * k, C.y + 0.4)); let rt = clamp((g + 4.2 - lowY) * 2.4, 0, 8.5); const up = goal ? goal.y - 2 - lowY : control && (I.held('ShiftLeft') || P.pitch > 0.3) ? 4 : 0; if (up > 0 && L > 11) rt = Math.max(rt, clamp(up * 0.6, 0, goal && goal.y > C.y + 12 ? 9 : 5.5)); this.rv = damp(this.rv, S.t > 0.15 ? rt : 0, 5, dt); if (this.rv > 0.05 && S.len > 7) { S.len = Math.max(7, Math.min(S.len, L + 0.05) - this.rv * dt); const vi = v.dot(n); if (vi < this.rv) v.addScaledVector(n, (this.rv - vi) * Math.min(1, 9 * dt)); S.reel = this.rv > 4.5; } }
    // legs: they give back what the air took, no more
    sp = v.length() || 1; { const Vb = this.speed + 0.8 + this.chain * 0.35, E = sp * sp / 2 + G * (C.y - lowY), D = Vb * Vb / 2 - E; v.multiplyScalar(1 + clamp(D > 0 ? D * 0.07 : D * 0.012, -2.4, 3.6) * dt / sp); }
    // leaning turns you; it also holds you off the wall the line hangs from
    if (hs > 2) { const T = (G * n.y + sp * sp / L) * tk, pull = T * (n.x * ch - n.z * sh) / hs; this.bank = damp(this.bank, clamp(angDiff(hd, this.best) * 2.1, -1.35, 1.35), 5, dt); const a = (this.bank - clamp(pull, -1.2, 1.2) * 0.9) * dt, c = Math.cos(a), s = Math.sin(a), x = v.x, z = v.z; v.x = x * c + z * s; v.z = -x * s + z * c; }
    const s = -((A.x - C.x) * sh + (A.z - C.z) * ch) / re; this.arc = s; if (control && I.pressed('Space')) return this.letGo(s, 'jump'); if (!I.mouse.r) return this.letGo(s, 'hand');
    if (S.t > 0.5 && ((s > (P.pitch > 0.18 || goal && goal.y > C.y ? 0.74 : 0.6) && v.y > 0) || (v.y > 0 && s > 0.1 && sp < 7.5) || C.y > A.y - re * 0.3 || this.cut > 2 || (S.t > 1.5 && sp < 3))) return this.letGo(s, 'auto');
    if (control && I.mouse.lDown) { const e = this.prey(32); if (e) this.letGo(s, 'kick'); }
  },
  letGo(s, how) {
    const S = Snap, v = Player.vel, hs = Math.hypot(v.x, v.z) || 1; S.st = 0; S.cd = how === 'auto' ? 0.16 : 0.08; this.apex = 0; if (S.t < 0.12) return; const good = how !== 'auto' && s > 0.36 && s < 0.86 && v.y > 2.5; let f = 0, u = 0.5; if (good) { f = 0.9; u = 1.3; this.chain = Math.min(4, this.chain + 1); S.clean = 0.6; S.score('Perfect release', 100); Sfx.tone({ freq: 660, to: 1320, type: 'triangle', gain: 0.05, dur: 0.16 }); S.cam.kick = 0.35; } else if (s > 0.15) { this.chain = Math.min(2, this.chain + 0.5); } if (how === 'jump') u += 1.4;
    v.x += v.x / hs * f; v.z += v.z / hs * f; v.y += u; Sfx.noise({ type: 'bandpass', freq: 2400, sweep: 800, q: 1, gain: 0.13, dur: 0.14 }); Sfx.whoosh(); if (typeof SLJobs !== 'undefined') SLJobs.on('release', good ? 1 : 0);
  },
  /* jump again in the air: a line out ahead and a long pull that builds and fades */
  zip() {
    if (this.zips <= 0 || this.zp) return false; const S = Snap, P = Player, v = P.vel, w = S.want, on = w && Math.hypot(w[0], w[1]) > 0.25; let a = on ? Math.atan2(w[0], w[1]) : Math.atan2(-Math.sin(P.yaw), -Math.cos(P.yaw)); a = this.open(S.chest(), a, 30); const hs = Math.hypot(v.x, v.z), k = clamp(hs + 3, 14.5, 19); this.zips--; this.fly = true; this.zp = { t: 0, d: 0.62, v0: v.clone(), v1: V3(Math.sin(a) * k, Math.max(v.y * 0.35, 0) + 4.4, Math.cos(a) * k) }; S.cd = 0.55; S.dashT = 0.4; S.dashD.set(Math.sin(a), 0.1, Math.cos(a)); const q = vpRay(S.chest(), V3(Math.sin(a) * 0.95, 0.3, Math.cos(a) * 0.95), 40); S.flick(q ? S.chest().addScaledVector(V3(Math.sin(a) * 0.95, 0.3, Math.cos(a) * 0.95), q.t) : S.chest().add(V3(Math.sin(a) * 26, 7, Math.cos(a) * 26))); S.fl.t = 0.4; this.snd(); S.cam.kick = 0.25; this.eager = Input.mouse.r; return true;
  },
  /* in the air between lines */
  flight(dt, control) {
    const S = Snap, P = Player, v = P.vel, v0 = S.v0, goal = this.goalP(), hs0 = Math.hypot(v0.x, v0.z), g0 = v0.y - v.y; if (!this.fly && S.airT > 0.7) this.fly = true;
    if (this.zp) { const Z = this.zp; Z.t += dt; const u = Math.min(1, Z.t / Z.d); v.lerpVectors(Z.v0, Z.v1, smooth(u)); if (u >= 1) this.zp = null; return; }
    if (this.fly) { if (g0 > 0) v.y = v0.y - Math.min(g0, (this.G + (VPM.dive ? 7 : 0)) * dt); const hs = Math.hypot(v.x, v.z); if (hs > hs0 + 6 * dt && hs > 0.1) { const k = (hs0 + 6 * dt) / hs; v.x *= k; v.z *= k; } const sp = v.length(); v.multiplyScalar(1 - 0.0026 * sp * dt); }
    const hs = Math.hypot(v.x, v.z); if (hs < 5) return; const hd = Math.atan2(v.x, v.z); let t = 0; if (goal) { const C = S.chest(), q = angDiff(hd, Math.atan2(goal.x - C.x, goal.z - C.z)); if (Math.abs(q) < 1.6) t = clamp(q * 2, -1.3, 1.3); } else if (control && Input.mouse.r) { if ((this.scanT = (this.scanT || 0) - dt) <= 0) { this.scanT = 0.1; this.best = this.open(S.chest(), this.head(), 34); } t = clamp(angDiff(hd, this.best) * 1.5, -0.8, 0.8); }
    this.bank = damp(this.bank, t, 5, dt); const a = this.bank * dt, c = Math.cos(a), s = Math.sin(a), x = v.x, z = v.z; v.x = x * c + z * s; v.z = -x * s + z * c;
  },
  /* pulled to a ledge: a bend of the knees, a pull that builds, a glide that slows, and a landing that takes the weight */
  zipTo(q) { const P = Player, S = Snap, d = q.distanceTo(P.pos), f = q.clone().sub(P.pos).setY(0).normalize(), T = 0.42 + d / 21, w = 0.16 / T; S.st = 0; S.cd = 0.2; P.onGround = false; S.air = true; this.zp = this.push = null; this.fly = false; VPM.face = Math.atan2(f.x, f.z); S.dashT = T; S.flick(q.clone()); S.fl.t = T * 0.9; this.launchB = 0; const v0 = P.vel.clone().multiplyScalar(0.3);
    VPM.go('zip', q.clone().setY(q.y + 0.02), { d: T, flat: 1, rt: 0, e: u => { u = clamp((u - w) / (1 - w), 0, 1); const r = 0.32, V = 1 / (1 - r); return u < r ? V * u * u / (2 * r) : u > 1 - r ? 1 - V * (1 - u) * (1 - u) / (2 * r) : V * (u - r / 2); }, v0, mid: P.pos.clone().lerp(q, 0.55).add(V3(0, 1.4 + d * 0.05, 0)), exit: f.clone().multiplyScalar(2.4), done: () => { this.zips = 2 + (typeof PHUp !== 'undefined' && PHUp.has('second') ? 1 : 0); this.landed = { t: 0.5, f }; S.land = 0.85; S.camLand = Math.max(S.camLand || 0, 0.35); Sfx.noise({ type: 'lowpass', freq: 320, gain: 0.24, dur: 0.13 }); for (let i = 0; i < 4; i++) FX.puff(V3(q.x + rand(-0.4, 0.4), q.y + 0.08, q.z + rand(-0.4, 0.4)), '#bdb8b0', 0.4, 0.45); if (this.launchB > 0) this.launch(); } }); this.snd(); },
  launch() { const L = this.landed; if (!L) return; this.landed = null; const S = Snap, P = Player, w = S.want, on = w && Math.hypot(w[0], w[1]) > 0.25, a = on ? Math.atan2(w[0], w[1]) : Math.atan2(L.f.x, L.f.z); VPM.cool = 0.4; this.spring(a, 13, 9.6, 0.2, { fx: () => { S.score('Point launch', 80); Sfx.whoosh(); Sfx.tone({ freq: 96, to: 50, type: 'sine', gain: 0.2, dur: 0.2 }); } }); }
});
{ // a pull along a curve with its own pace
  const kt = VPM.kinTick; VPM.kinTick = function (dt) { const K = this.kin; if (!K || !K.e) return kt.apply(this, arguments); const P = Player.pos, x = P.x, y = P.y, z = P.z; K.rt += dt; K.t = K.e(Math.min(1, K.rt / K.d)) * K.d - dt; if (K.rt >= K.d) K.t = K.d; kt.call(this, dt); if (this.kin) this.cv.set((P.x - x) / dt, (P.y - y) / dt, (P.z - z) / dt); };
  // the runners you race were tuned for the old speed
  const rc = SoStory.racer; if (rc) SoStory.racer = function (c) { if (!c._ph) { c._ph = 1; c.v *= PHSwing.pace; } return rc.apply(this, arguments); };
}
PHSwing.pace = 0.62;
