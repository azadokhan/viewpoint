'use strict';
/* ph_carin.js: getting into a car like a person does. Walk to the driver's door, pull it open, duck in, sit down, pull it shut; and the same backwards.
   The door is the real door: the car draws itself without it, and a second copy draws only that part, hung on its hinge. */
Object.assign(VCLIP, {
  duckin: { d: 1, k: [[0, { hipL: [-0.75, 0, 0.12], kneeL: [1.15], hipR: [-1.45, 0, -0.16], kneeR: [1.25], spine: [0.42, 0, 0], head: [-0.15, 0, 0], shL: [-0.5, 0, 0.25], elL: [-0.9], shR: [-0.7, 0, -0.3], elR: [-0.7] }, { dy: -0.30 }], [1, { hipL: [-0.75, 0, 0.12], kneeL: [1.15], hipR: [-1.45, 0, -0.16], kneeR: [1.25], spine: [0.42, 0, 0] }, { dy: -0.30 }]] },
  drive: { d: 1, k: [[0, { hipL: [-1.64, 0, 0.12], kneeL: [0.66], hipR: [-1.60, 0, -0.10], kneeR: [0.52], spine: [-0.24, 0, 0], head: [0.16, 0, 0], shL: [-0.9, 0, 0.1], elL: [-0.7], shR: [-0.9, 0, -0.1], elR: [-0.7] }, { dy: -0.36 }], [1, { hipL: [-1.64, 0, 0.12], kneeL: [0.66], hipR: [-1.60, 0, -0.10], kneeR: [0.52], spine: [-0.24, 0, 0] }, { dy: -0.36 }]] }
});
const PHCarIn = {
  on: null, seat: null, v: V3(), w: V3(),
  can(c) { return !!(c && !c.T.bike && !c.isCraft && !c.wreck && !c.shattered && c.meshes && c.meshes.paint && c.tp && c.meshes.paint.material.userData.U && c.meshes.paint.material.userData.U.uC3.value.w > 0.5 && !c._lod); },
  /* its own paint and glass, so that only this car loses its door */
  rig(c) {
    if (c.dr) return c.dr; const M = c.meshes, U0 = M.paint.material.userData.U, box = M.paint.geometry.boundingBox || (M.paint.geometry.computeBoundingBox(), M.paint.geometry.boundingBox), roof = box.max.y - 0.10, C1 = U0.uC1.value, g = new THREE.Group(), side = 1, hx = U0.uC0.value.z - 0.02; g.position.set(hx * side, 0, C1.x); const D = c.dr = { g, side, C1, old: {}, a: 0, parts: [], cp: [], seatZ: C1.y + (C1.x - C1.y) * 0.30, hx };
    for (const k of ['paint', 'trim', 'glass']) { const m = M[k]; if (!m || !m.material.userData.cl) continue; const u = {}, U = k === 'trim' ? U0 : m.material.userData.U; for (const q of ['uC0', 'uC1', 'uC2', 'uC3']) u[q] = (U[q] || U0[q]).value; const a = PHCarLook.make(k, Object.assign({}, u, { uDoor: new THREE.Vector4(1, side, roof, k === 'glass' ? 0 : 1) })), b = PHCarLook.make(k, Object.assign({}, u, { uDoor: new THREE.Vector4(2, side, roof, k === 'glass' ? 0 : 1) })); a.side = b.side = THREE.DoubleSide; D.old[k] = m.material; m.material = a; const q = new THREE.Mesh(m.geometry, b); q.position.set(-hx * side, 0, -C1.x); q.castShadow = false; q.receiveShadow = true; g.add(q); D.parts.push(a, b); D.cp.push([k, q]); }
    if (c.tp.nIn && M.trim && M.trim.geometry) { D.ig = M.trim.geometry; D.ig.setDrawRange(0, c.tp.nIn); } const par = M.paint.parent; par.add(g); g.updateMatrixWorld(true); D.in = this.cabin(c, D, box); par.add(D.in); return D;
  },
  /* what you see through the open door */
  cabin(c, D, box) {
    const b = new SoMesh(1e5), G = new THREE.Group(), C1 = D.C1, S = OCCars.SHAPES[c.T.oc], cab = S.cab, belt = cab[0][1], bl = Math.min(...S.body.map(p => p[1])), hw = S.W / 2 * (c.T.oc === 'van' ? 0.9 : c.T.oc === 'suv' ? 0.8 : 0.72) - 0.05, f = bl + 0.02, z0 = D.seatZ, L = '#2b2724', K = '#17181a', roof = Math.max(...cab.map(p => p[1]));
    const rl = z => { for (let i = 0; i < cab.length - 1; i++) { const p = cab[i], q = cab[i + 1]; if (z <= p[0] && z >= q[0]) return lerp(p[1], q[1], (p[0] - z) / Math.max(1e-3, p[0] - q[0])); } return belt; }, B = (x, y0, y1, z, w, d, col) => { const t = Math.min(y1, rl(z) - 0.09, rl(z - d / 2) - 0.05, rl(z + d / 2) - 0.05); if (t > y0 + 0.03) b.box('solid', x, y0, z, w, t - y0, d, col, 0, 7); };
    D.sx = Math.min(0.38, hw * 0.56); D.roof = roof; b.box('solid', 0, f, z0 - 0.35, hw * 2, 0.04, 2.0, '#1b1a19', 0, 7);
    for (const s of [-1, 1]) { const x = s * D.sx; B(x, f + 0.04, f + 0.22, z0, 0.46, 0.50, L); B(x, f + 0.22, f + 0.27, z0 + 0.01, 0.42, 0.46, '#3a342f'); B(x, f + 0.20, roof - 0.32, z0 - 0.27, 0.45, 0.12, L); B(x, roof - 0.31, roof - 0.13, z0 - 0.30, 0.25, 0.08, '#332e2a'); }
    B(0, f + 0.04, f + 0.26, z0 - 0.92, hw * 1.84, 0.46, L); B(0, f + 0.24, belt + 0.12, z0 - 1.18, hw * 1.8, 0.12, L); b.box('solid', 0, belt - 0.25, cab[0][0] - 0.33, hw * 1.96, 0.20, 0.36, K, 0, 7); b.box('solid', 0, f + 0.04, z0 + 0.35, 0.18, 0.24, 0.66, K, 0, 7);
    const cx = D.sx, cy = Math.min(belt + 0.03, roof - 0.40), cz = Math.min(z0 + 0.50, cab[0][0] - 0.42), R = 0.175; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, q = (i + 1) / 14 * TAU, P = t => [cx + Math.cos(t) * R, cy + Math.sin(t) * R * 0.92, cz + Math.sin(t) * R * 0.36]; b.bar('solid', P(a), P(q), 0.014, '#0f1011', false, 5); } b.bar('solid', [cx - R, cy, cz], [cx + R, cy, cz], 0.012, '#1c1d1f', false, 4); b.bar('metal', [cx, cy, cz], [cx, cy - 0.10, cz + 0.22], 0.022, '#2a2b2d', false, 5);
    b.flush(G, SoCity.M, []); G.traverse(o => { o.castShadow = false; o.frustumCulled = true; }); D.wh = [cx, cy, cz, R]; return G;
  },
  unrig(c) { this.legs(true); const D = c.dr; if (!D) return; for (const k in D.old) if (c.meshes[k] && D.parts.includes(c.meshes[k].material)) c.meshes[k].material = D.old[k]; D.g.parent && D.g.parent.remove(D.g); D.in.parent && D.in.parent.remove(D.in); for (const m of D.parts) m.dispose(); if (D.ig) D.ig.setDrawRange(0, Infinity); c.dr = null; },
  at(c, x, z, y, o = V3()) { o.set(x, y || 0, z); const m = (c.meshes.paint.parent).matrixWorld; return o.applyMatrix4(m); },
  /* shut, the car is one piece again; dents and broken glass show on the door too */
  split(c, on) { const D = c.dr; D.g.visible = on; for (let i = 0; i < D.parts.length; i += 2) D.parts[i].userData.U.uDoor.value.x = on ? 1 : 0; if (on) for (const [k, q] of D.cp) if (c.meshes[k]) q.geometry = c.meshes[k].geometry; },
  /* the camera glides from one view to the next */
  glide(ms = 800) { const C = R.camera; this.bl = { p: C.position.clone(), q: C.quaternion.clone(), t: performance.now(), ms }; },
  door(c, a) { const D = c.dr; D.a = a; D.g.rotation.y = -a * D.side; },
  start(c, back) {
    const D = this.rig(c), P = Player; this.split(c, true); if (back) this.glide(700); this.on = { c, back, t: 0, p0: P.pos.clone(), y0: Snap.body.yaw || 0, d: back ? 1.35 : 0, s: 0 }; Snap.st = 0; P.vel.set(0, 0, 0); P.enabled = false; c.vel.set(0, 0, 0); this.S = this.at(c, D.hx + 0.52, D.seatZ + 0.02, 0); const far = Math.min(2.2, Math.hypot(this.S.x - P.pos.x, this.S.z - P.pos.z)); this.on.w = back ? 0 : clamp(far / 3.0, 0.12, 0.75); if (!back && far > 2.1) { this.on.p0.copy(this.S).add(V3(P.pos.x - this.S.x, 0, P.pos.z - this.S.z).normalize().multiplyScalar(2.1)); }
  },
  /* where the hero is and how he stands at every moment; k runs 0 outside to 1 in the seat */
  pose(c, k, dt, o = {}) {
    const D = c.dr, b = Snap.body, gy = this.S.y, sit = smooth(clamp((k - 0.04) / 0.72, 0, 1)), q = this.at(c, lerp(D.hx + 0.52, D.sx, smooth(clamp((k - 0.16) / 0.84, 0, 1))), lerp(D.seatZ + 0.06, D.seatZ - 0.04, k), 0, this.v), y = c.yaw - Math.PI / 2 * (1 - smooth(clamp((k - 0.12) / 0.75, 0, 1))); q.y = lerp(gy, q.y + 0.10, sit);
    b.pose(dt, q, Object.assign({ vel: V3(), ground: true, yaw: y, clip: k > 0.03 ? { n: k < 0.62 ? 'duckin' : 'drive', t: 0.4, d: 1, k: 11 } : null }, o)); const h = b.h; h.root.position.copy(q); h.root.updateMatrixWorld(true);
    // his head stays under this car's roof, whatever its height
    const H = this.w2 || (this.w2 = V3()); (h.j ? h.j.head : h.head).getWorldPosition(H); const top = this.at(c, D.sx, D.seatZ - 0.1, D.roof - 0.34, this.w3 || (this.w3 = V3())).y, over = H.y - top; h.root.position.y -= clamp(over, -0.12, 0.8) * smooth(clamp((k - 0.14) / 0.4, 0, 1)); h.root.updateMatrixWorld(true); this.legs(k < 0.9); b.show(true); return q;
  },
  /* sitting down his legs are under the dashboard, out of sight, not through the floor */
  legs(on) { const h = Snap.body && Snap.body.h, j = h && (h.j || h); if (!j || !j.hipL) return; const s = on ? 1 : 0.01; if (j.hipL.scale.x !== s) { j.hipL.scale.setScalar(s); j.hipR.scale.setScalar(s); } },
  hands(c, k) { const D = c.dr, w = D.wh, a = this.at(c, w[0] + w[3] * 0.95, w[2] - 0.01, w[1] + 0.03, V3()), b = this.at(c, w[0] - w[3] * 0.95, w[2] - 0.01, w[1] + 0.03, V3()), f = c.yaw, h = Snap.body.h, p = V3(Math.cos(f), -0.4, -Math.sin(f)), n = p.clone().multiplyScalar(-1).setY(-0.4); VIK.reach(h, 'arm', 'L', a, p, k); VIK.reach(h, 'arm', 'R', b, n, k); h.root.updateMatrixWorld(true); },
  tick(dt) {
    const A = this.on; if (!A) return; const c = A.c, D = c.dr, P = Player; A.t += dt; P.enabled = false; P.vel.set(0, 0, 0); c.vel.set(0, 0, 0);
    if (!A.back) {
      const t = A.t - A.w, op = smooth(clamp(t / 0.42, 0, 1)), k = clamp((t - 0.40) / 0.72, 0, 1), cl = smooth(clamp((t - 1.12) / 0.32, 0, 1)); this.door(c, op * (1 - cl) * 1.12);
      if (t < 0) { const u = clamp(A.t / A.w, 0, 1), q = this.v.copy(A.p0).lerp(this.S, u), dx = this.S.x - A.p0.x, dz = this.S.z - A.p0.z, L = Math.hypot(dx, dz) || 1; P.pos.set(q.x, lerp(A.p0.y, this.S.y, u), q.z); Snap.body.pose(dt, P.pos, { vel: V3(dx / L * 2.8, 0, dz / L * 2.8), ground: true, yaw: L > 0.3 ? Math.atan2(dx, dz) : c.yaw - Math.PI / 2 }); Snap.body.show(true); return; }
      if (A.s < 1) { A.s = 1; Sfx.noise({ type: 'bandpass', freq: 900, sweep: 400, q: 2, gain: 0.16, dur: 0.07 }); } const hd = this.at(c, D.hx + 0.02 + Math.sin(D.a) * (D.C1.x - D.C1.y) * 0.86, D.C1.x - Math.cos(D.a) * (D.C1.x - D.C1.y) * 0.86, D.C1.w + 0.52, this.w);
      const q = this.pose(c, k, dt, t < 0.5 || t > 1.05 ? { reachR: t < 0.5 ? hd.clone() : null, reachW: smooth(clamp(t < 0.5 ? t / 0.1 : 0, 0, 1)) } : {}); P.pos.set(q.x, this.S.y, q.z); if (t > 1.02) this.hands(c, smooth(clamp((t - 1.15) / 0.25, 0, 1)));
      if (t > 1.40 && A.s < 2) { A.s = 2; (typeof PHSound !== 'undefined' && PHSound.play && PHSound.play('cardoor', 0.8)) || Sfx.noise({ type: 'lowpass', freq: 300, gain: 0.4, dur: 0.1 }); } if (t > 1.50) { this.door(c, 0); this.split(c, false); this.on = null; this.seat = c; P.enabled = true; this.glide(900); this.enter.call(OpenWorld, c); }
    } else {
      const t = A.t, op = smooth(clamp(t / 0.30, 0, 1)), k = 1 - clamp((t - 0.20) / 0.62, 0, 1), cl = smooth(clamp((t - 0.86) / 0.30, 0, 1)); this.door(c, op * (1 - cl) * 1.12); const q = this.pose(c, k, dt); P.pos.set(q.x, this.S.y, q.z); if (A.s < 1) { A.s = 1; Sfx.noise({ type: 'bandpass', freq: 700, sweep: 300, q: 2, gain: 0.16, dur: 0.08 }); }
      if (t > 1.12) { PHSound.play && PHSound.play('cardoor', 0.7); P.pos.copy(this.S); P.pos.y += 0.02; P.onGround = true; P.yaw = c.yaw + Math.PI / 2; this.on = null; P.enabled = true; this.unrig(c); }
    }
  },
  drive(dt) { const c = this.seat; if (!c) return; if (OpenWorld.car !== c) { this.seat = null; if (!this.on && c.dr) this.unrig(c); return; } if (!c.dr) return; this.S = this.at(c, c.dr.hx + 0.52, c.dr.seatZ, 0); this.pose(c, 1, dt); this.hands(c, 1); }
};
{
  const e0 = PHCarIn.enter = OpenWorld.enterCar, x0 = OpenWorld.exitCar;
  OpenWorld.enterCar = function (c) { if (PHCarIn.on) return; if (this.W && this.W.sora && Game.mode === this && Snap.body && !this.car && Player.onGround && PHCarIn.can(c) && Math.abs(c.speed || 0) < 1.2 && (!c.driver || c.driver === 'player') && !(typeof VPFight !== 'undefined' && VPFight.hot > 0)) { try { PHCarIn.start(c); return; } catch (e) { console.error(e); PHCarIn.on = null; Player.enabled = true; } } return e0.apply(this, arguments); };
  OpenWorld.exitCar = function (force) { const c = this.car, calm = c && c.dr && !force && (c.speed || 0) < 2.2 && this.W && this.W.sora, r = x0.apply(this, arguments); PHCarIn.seat = null; if (c && c.dr) { if (calm && !this.car) { try { PHCarIn.start(c, true); } catch (e) { console.error(e); PHCarIn.on = null; PHCarIn.unrig(c); Player.enabled = true; } } else PHCarIn.unrig(c); } return r; };
  const a0 = Snap.after; Snap.after = function (dt) { const I = PHCarIn, b = this.body; if ((I.on || I.seat) && b) { const p = b.pose; b.pose = () => { }; let r; try { r = a0.apply(this, arguments); } finally { delete b.pose; if (b.pose !== p) b.pose = p; } try { if (I.on) I.tick(dt); else I.drive(dt); } catch (e) { if (!I._w) { I._w = 1; console.error(e); } I.on = I.seat = null; Player.enabled = true; } return r; } return a0.apply(this, arguments); };
  const rn = Post.render; Post.render = function () {
    const B = PHCarIn.bl, C = R.camera; if (!B) return rn.apply(this, arguments); const k = smooth(clamp((performance.now() - B.t) / B.ms, 0, 1)); if (k >= 1 || Game.mode !== OpenWorld) { PHCarIn.bl = null; return rn.apply(this, arguments); }
    const p = C.position.clone(), q = C.quaternion.clone(); C.position.lerpVectors(B.p, p, k); C.quaternion.copy(B.q).slerp(q, k); C.updateMatrixWorld(true); try { return rn.apply(this, arguments); } finally { C.position.copy(p); C.quaternion.copy(q); C.updateMatrixWorld(true); }
  };
}
