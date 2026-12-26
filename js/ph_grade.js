'use strict';
/* ph_grade.js: the whole day is one film. What lands, skids and hits throws up dust and chips and nothing else: no rings, flashes, ghosts or score words.
   The eye opens slowly in the shade and closes in the sun, and the interface keeps quiet until it has something to say. */
/* ---------- dust and chips: one soft cloud, one heap of chips and a few sparks for the whole game, three draw calls at the very most ---------- */
const PHDust = {
  N: SL_TOUCH ? 56 : 120, M: SL_TOUCH ? 80 : 180, K: 40, D: [], G: [], S: [], light: new THREE.Color(1, 1, 1), sun: 1, _c: new THREE.Color(), _p: V3(), _q: new THREE.Quaternion(), _s: V3(), _m: new THREE.Matrix4(),
  build() {
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1), at = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(this.N * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    g.setIndex(q.index); g.setAttribute('position', q.attributes.position); this.aP = at('iP', 4); this.aC = at('iC', 4); this.aR = at('iR', 2); g.instanceCount = 0;
    const m = this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { tN: { value: SoSky.noise || null }, uL: { value: new THREE.Color(1, 1, 1) }, uA: { value: new THREE.Color(1, 1, 1) }, uS: { value: V3(0, 1, 0) } },
      vertexShader: 'attribute vec4 iP, iC; attribute vec2 iR; varying vec2 q, r; varying vec4 c; void main(){ q = position.xy * 2.0; float a = iR.x, s = sin(a), k = cos(a); r = vec2(q.x * k - q.y * s, q.x * s + q.y * k) * 0.13 + iR.y; c = iC; vec4 v = viewMatrix * vec4(iP.xyz, 1.0); c.a *= smoothstep(0.35, 1.4, -v.z); v.xy += position.xy * iP.w; gl_Position = projectionMatrix * v; }',
      fragmentShader: 'uniform sampler2D tN; uniform vec3 uL, uA, uS; varying vec2 q, r; varying vec4 c; void main(){ float d = dot(q, q); if (d > 1.0) discard; float n = texture2D(tN, r).r, m = texture2D(tN, r * 2.3 + 0.37).g, a = smoothstep(1.0, 0.0, d + (n - 0.5) * 1.5) * (0.55 + 0.75 * m); vec3 l = uA + uL * clamp(0.62 + 0.42 * dot(q, uS.xy) + 0.25 * uS.z + (n - 0.5) * 0.9, 0.12, 1.4); gl_FragColor = vec4(c.rgb * l, clamp(a, 0.0, 1.0) * c.a); }' });
    this.dm = new THREE.Mesh(g, m); this.dm.renderOrder = 4;
    const cg = new THREE.TetrahedronGeometry(0.62, 0), cm = new THREE.MeshStandardMaterial({ roughness: 0.92 }); cm.userData.dt = 0; this.gm = new THREE.InstancedMesh(cg, cm, this.M); this.gm.setColorAt(0, this._c.set('#fff')); this.gm.instanceColor.setUsage(THREE.DynamicDrawUsage);
    this.sm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(5.2, 2.7, 1.0) }), this.K); for (const x of [this.gm, this.sm]) { x.instanceMatrix.setUsage(THREE.DynamicDrawUsage); x.count = 0; } for (const x of [this.dm, this.gm, this.sm]) { x.frustumCulled = false; x.castShadow = x.receiveShadow = false; x.visible = false; }
  },
  /* how high the ground is under a point, or null over water */
  floor(x, y, z) { try { const s = FlyEnv.surf(x, z, y + 0.5); return s.water ? null : s.y; } catch (e) { return 0; } },
  /* what the ground here gives off when something hits it */
  tint(x, y, z) { try { return y < 1.2 && /park|green|grass|beach|sand|dirt/.test(String(SOMAP.kind(x, z))) ? '#94836a' : '#a59e93'; } catch (e) { return '#a59e93'; } },
  puff(x, y, z, o = {}) { if (this.D.length >= this.N) this.D.shift(); const c = this._c.set(o.c || '#a59e93'), g = c.r * 0.3 + c.g * 0.55 + c.b * 0.15; this.D.push({ x, y, z, vx: o.vx || 0, vy: o.vy == null ? 0.18 : o.vy, vz: o.vz || 0, t: 0, d: (o.t || 1.2) * rand(0.8, 1.25), s0: (o.s || 0.6) * 0.45, s1: (o.s || 0.6) * rand(1.5, 2.1), r: lerp(g, c.r, 0.6), g: lerp(g, c.g, 0.6), b: lerp(g, c.b, 0.6), a: o.a == null ? 0.42 : o.a, q: rand(0, 6.28), w: rand(-0.5, 0.5), u: Math.random() }); },
  /* dust pushed outward along the ground: k is how hard the landing was, about 1 for a big one */
  ground(x, y, z, k) { const c = this.tint(x, y, z), n = Math.round(clamp(4 + k * 7, 4, SL_TOUCH ? 9 : 14)), a0 = Math.random() * 6.28; for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283 + rand(-0.3, 0.3), v = (1.1 + 2.6 * k) * rand(0.6, 1.2); this.puff(x + Math.sin(a) * 0.35, y + 0.12, z + Math.cos(a) * 0.35, { c, s: 0.45 + 0.55 * k, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: 0.25, a: 0.26 + 0.14 * Math.min(1, k), t: 1.1 + 0.6 * k }); } if (k > 0.55) this.chips(x, y + 0.08, z, Math.round(5 * k), 2.2 + 1.6 * k, '#77726a'); },
  chips(x, y, z, n, v, c, dir, o = {}) { const f = this.floor(x, y, z), C = this._c.set(c || '#837d73'); for (let i = 0; i < n; i++) { if (this.G.length >= this.M) this.G.shift(); const a = Math.random() * 6.283, e = rand(0.1, 1), s = v * rand(0.35, 1), k = rand(0.8, 1.15); this.G.push({ x, y, z, vx: Math.sin(a) * s * (1 - e * 0.4) + (dir ? dir.x * v * 0.6 : 0), vy: e * s + (dir ? dir.y * v * 0.6 : 0), vz: Math.cos(a) * s * (1 - e * 0.4) + (dir ? dir.z * v * 0.6 : 0), f: f == null ? -1e3 : f + 0.012, t: 0, d: (o.t || 1.1) * rand(0.7, 1.4), s: (o.s || 0.035) * rand(0.5, 1.4), r: rand(0, 6), w: rand(-16, 16), R: C.r * k, Gn: C.g * k, B: C.b * k, wet: !!o.wet }); } },
  sparks(x, y, z, n, v, dir) { const f = this.floor(x, y, z); for (let i = 0; i < n; i++) { if (this.S.length >= this.K) this.S.shift(); const a = Math.random() * 6.283, s = v * rand(0.4, 1.1); this.S.push({ x, y, z, vx: Math.sin(a) * s + (dir ? dir.x * v * 0.5 : 0), vy: rand(-0.1, 0.8) * s, vz: Math.cos(a) * s + (dir ? dir.z * v * 0.5 : 0), f: f == null ? -1e3 : f + 0.01, t: 0, d: rand(0.12, 0.34) }); } },
  /* is there bodywork right here? only metal sparks */
  metal(p) { const W = World.cur; if (!W || !W.grid) return false; for (const b of W.grid.near(p.x, p.z, 0.7)) if (b.car && p.x > b.min.x - 0.4 && p.x < b.max.x + 0.4 && p.z > b.min.z - 0.4 && p.z < b.max.z + 0.4 && p.y > b.min.y - 0.3 && p.y < b.max.y + 0.4) return true; return false; },
  tick(dt) {
    const D = this.D, G = this.G, S = this.S; if (!D.length && !G.length && !S.length) { if (this.dm && this.on) { this.on = false; this.dm.visible = this.gm.visible = this.sm.visible = false; } return; } if (!this.dm) this.build(); if (this.dm.parent !== R.scene) R.scene.add(this.dm, this.gm, this.sm); this.on = true; if (!this.mat.uniforms.tN.value) this.mat.uniforms.tN.value = SoSky.noise; dt = Math.min(dt, 0.05); const rn = 1 - 0.85 * (Realism.raining || 0), dr = Math.exp(-3.1 * dt); let n = 0;
    for (let i = D.length - 1; i >= 0; i--) if ((D[i].t += dt) >= D[i].d) D.splice(i, 1); const P = this.aP.array, C = this.aC.array, Q = this.aR.array; for (const e of D) { const k = e.t / e.d; e.vx *= dr; e.vz *= dr; e.vy = lerp(0.10, e.vy, dr); e.x += (e.vx + 0.22) * dt; e.y += e.vy * dt; e.z += (e.vz + 0.1) * dt; e.q += e.w * dt; const j = n * 4; P[j] = e.x; P[j + 1] = e.y; P[j + 2] = e.z; P[j + 3] = lerp(e.s0, e.s1, 1 - Math.exp(-k * 3.2)); C[j] = e.r; C[j + 1] = e.g; C[j + 2] = e.b; C[j + 3] = e.a * rn * Math.min(1, e.t / 0.05) * Math.pow(1 - k, 1.5); Q[n * 2] = e.q; Q[n * 2 + 1] = e.u; n++; }
    this.dm.geometry.instanceCount = n; this.dm.visible = n > 0; if (n) { this.aP.needsUpdate = this.aC.needsUpdate = this.aR.needsUpdate = true; const W = World.cur, U = this.mat.uniforms; if (W && W.sun) { U.uL.value.copy(W.sun.color).multiplyScalar(W.sun.intensity * 0.62 * this.sun); if (W.hemi) U.uA.value.copy(W.hemi.color).multiplyScalar(W.hemi.intensity * 0.72); } U.uS.value.copy(SOU.uSunD.value).transformDirection(R.camera.matrixWorldInverse); }
    n = 0; const M = this._m, p = this._p, q = this._q, s = this._s; for (let i = G.length - 1; i >= 0; i--) if ((G[i].t += dt) >= G[i].d || (G[i].wet && G[i].y < G[i].f)) G.splice(i, 1); for (const e of G) { if (e.y > e.f || e.vy > 0) { e.vy -= 9.8 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt; e.r += e.w * dt; if (e.y < e.f) { e.y = e.f; e.vy = Math.abs(e.vy) > 1.2 ? -e.vy * 0.28 : 0; e.vx *= 0.45; e.vz *= 0.45; e.w *= 0.4; } } const k = e.s * Math.min(1, (e.d - e.t) * 5); p.set(e.x, e.y, e.z); q.set(Math.sin(e.r), Math.cos(e.r) * 0.6, 0.3, Math.cos(e.r)).normalize(); s.set(k, k * 0.6, k); this.gm.setMatrixAt(n, M.compose(p, q, s)); this.gm.setColorAt(n, this._c.setRGB(e.R, e.Gn, e.B)); n++; } this.gm.count = n; this.gm.visible = n > 0; if (n) { this.gm.instanceMatrix.needsUpdate = true; this.gm.instanceColor.needsUpdate = true; }
    n = 0; for (let i = S.length - 1; i >= 0; i--) if ((S[i].t += dt) >= S[i].d) S.splice(i, 1); const z = this._z || (this._z = V3(0, 0, 1)), d = this._d || (this._d = V3()); for (const e of S) { e.vy -= 9.8 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt; if (e.y < e.f) { e.y = e.f; e.vy = Math.abs(e.vy) * 0.4; } d.set(e.vx, e.vy, e.vz); const v = d.length() || 1; q.setFromUnitVectors(z, d.multiplyScalar(1 / v)); const w = 0.006 * (1 - e.t / e.d) + 0.002; p.set(e.x, e.y, e.z); s.set(w, w, Math.min(0.22, v * 0.018)); this.sm.setMatrixAt(n++, M.compose(p, q, s)); } this.sm.count = n; this.sm.visible = n > 0; if (n) this.sm.instanceMatrix.needsUpdate = true;
  }
};
/* ---------- every old effect in the game now goes through dust, chips and, off metal, sparks ---------- */
{
  const u0 = FX.update; FX.update = function (dt) { const r = u0.apply(this, arguments); try { PHDust.tick(dt); } catch (e) { if (!PHDust._e) { PHDust._e = 1; console.error(e); } } return r; };
  const c0 = FX.clear; FX.clear = function () { PHDust.D.length = PHDust.G.length = PHDust.S.length = 0; return c0.apply(this, arguments); };
  FX.puff = function (p, color = '#a59e93', size = 0.6, life = 0.7) { PHDust.puff(p.x, p.y, p.z, { c: color, s: size * 1.15, t: life * 1.9, vx: rand(-0.5, 0.5), vz: rand(-0.5, 0.5) }); };
  /* a ring used to mark every landing, zip and hit. On the ground it is dust now; in the air it is nothing */
  FX.ring = function (p, color, r = 4) { const y = PHDust.floor(p.x, p.y, p.z); if (y != null && Math.abs(p.y - y) < 0.55 && r > 1) PHDust.ground(p.x, y, p.z, clamp(r / 5, 0.25, 1.3)); };
  FX.particles = function (p, n, geo, mat, speed, life, grav = 9.8, dir) {
    if (geo === this.geo.drop) { const c = mat.color; if (c.r > c.b * 1.6) return; PHDust.chips(p.x, p.y, p.z, Math.min(n, SL_TOUCH ? 10 : 20), speed, '#c9d6da', dir, { t: life * 1.6, s: 0.03, wet: true }); if (n > 9) PHDust.puff(p.x, p.y + 0.2, p.z, { c: '#d5dfe2', s: 0.5 + n * 0.02, a: 0.3, t: 0.8, vy: 0.9 }); return; }
    if (mat.blending === THREE.AdditiveBlending) { const h = mat.color.getHexString(); if (h === 'ccd4dc' || h === 'bfe0ff' || PHDust.metal(p)) { PHDust.sparks(p.x, p.y, p.z, Math.min(14, n), speed, dir); return; } PHDust.puff(p.x, p.y, p.z, { s: 0.22 + n * 0.018, a: 0.3, t: 0.7, vx: dir ? dir.x : 0, vz: dir ? dir.z : 0 }); PHDust.chips(p.x, p.y, p.z, Math.ceil(n * 0.3), speed * 0.5, '#8b857a', dir, { s: 0.022 }); return; }
    PHDust.chips(p.x, p.y, p.z, Math.min(n, 18), speed * 0.8, '#' + mat.color.getHexString(), dir, { t: life * 2 }); PHDust.puff(p.x, p.y, p.z, { s: 0.4, a: 0.3, t: 0.9 });
  };
  FX.impact = function (p, dir) { const d = dir ? dir.clone().negate() : null; if (PHDust.metal(p)) PHDust.sparks(p.x, p.y, p.z, 7, 4, d); else { PHDust.puff(p.x, p.y, p.z, { s: 0.34, a: 0.4, t: 0.9, vx: d ? d.x * 1.2 : 0, vy: 0.3, vz: d ? d.z * 1.2 : 0 }); PHDust.chips(p.x, p.y, p.z, 4, 2, '#8a857c', d, { s: 0.022 }); } Sfx.ric(p); };
  FX.blood = function (p, dir) { PHDust.puff(p.x, p.y, p.z, { s: 0.24, a: 0.22, t: 0.5, vx: dir ? dir.x : 0, vz: dir ? dir.z : 0 }); };
  FX.shards = function (p, n = 26) { PHDust.chips(p.x, p.y, p.z, Math.min(n, SL_TOUCH ? 16 : 30), 2.6, '#c3d2d6', null, { t: 1.6, s: 0.05 }); PHDust.puff(p.x, p.y, p.z, { c: '#c9ced0', s: 0.5, a: 0.18, t: 0.6 }); };
  FX.explosion = function (p, r = 4) { const k = clamp(r / 4, 0.4, 2); for (let i = 0; i < 7; i++) PHDust.puff(p.x + rand(-1, 1) * k, p.y + rand(0, 1.2) * k, p.z + rand(-1, 1) * k, { c: i % 2 ? '#4a4540' : '#7b746a', s: 1.7 * k, a: 0.6, t: 2.4, vx: rand(-2, 2) * k, vy: rand(0.6, 1.8), vz: rand(-2, 2) * k }); PHDust.chips(p.x, p.y, p.z, 16, 8, '#4f4a44', null, { t: 1.8, s: 0.06 }); PHDust.sparks(p.x, p.y, p.z, 16, 9); const y = PHDust.floor(p.x, p.y, p.z); if (y != null && p.y - y < 3) PHDust.ground(p.x, y, p.z, 1.3); };
  FX.text = function () { };
  /* gunfire: a short dirty flash and a faint streak, not a star and a laser */
  const f0 = FX.enemyFlash; FX.enemyFlash = function (p) { const n = this.list.length; f0.apply(this, arguments); const e = this.list[n]; if (e) { e.obj.scale.setScalar(0.17); e.life = 0.04; } PHDust.puff(p.x, p.y, p.z, { c: '#b9b6b0', s: 0.16, a: 0.22, t: 0.6 }); };
  const t0 = FX.tracer; FX.tracer = function (a, b) { const n = this.list.length; t0.call(this, a, b, '#cfc8ba'); const e = this.list[n]; if (e) { e.obj.material.blending = THREE.NormalBlending; e.obj.scale.z = Math.min(e.obj.scale.z, 1.3); const u = e.upd; e.upd = (q, dt) => { u(q, dt); q.obj.material.opacity *= 0.35; }; } };
  /* no afterimages, no coloured blink, no glowing trail, and a line that is cord, lit by the same day as everything else */
  SoGhost.spawn = function () { }; Snap.pop = function () { this.gh = null; };
  const s0 = Snap.setup; Snap.setup = function () { const r = s0.apply(this, arguments), t = this.trail; if (t && t.m && t.m.isObject3D) { t.kill(); this.trail = { n: 1, w: 0, m: { visible: false, material: { opacity: 0 } }, set() { }, kill() { } }; } return r; };
  /* moves are felt, not announced: style still counts toward contracts, the words and the multiplier are gone */
  SLHud.trick = function () { };
}
/* ---------- the eye: a second or two to open up in the shade, quicker to close in the sun ---------- */
const PHEye = {
  k: 1, w: 1, t: 0, i: 0, L: [1, 1, 1], o: V3(), d: V3(),
  tick(dt) {
    const W = World.cur, day = SoSky.day == null ? 1 : SoSky.day, st = SoSky.storm || 0; if (!W || !W.sora || !W.grid) return; const c = R.camera;
    if ((this.t -= dt) <= 0) { this.t = 0.16; if (Inside.cur) this.L[0] = this.L[1] = this.L[2] = 1; else if (day > 0.05) { // is the sun on you, a little ahead of you, further up the street? one look at a time
        const f = c.getWorldDirection(this.d), i = this.i = (this.i + 1) % 3, D = [0, 9, 24][i], fl = Math.hypot(f.x, f.z) || 1; this.o.set(Player.pos.x + f.x / fl * D, Player.pos.y + 1.6, Player.pos.z + f.z / fl * D); this.L[i] = vpRay(this.o, SOU.uSunD.value, 130) ? 0 : 1; }
      const f = c.getWorldDirection(this.d), lit = (this.L[0] + this.L[1] + this.L[2]) / 3, into = Math.max(0, f.dot(SOU.uSunD.value)); this.w = Inside.cur ? 1 : lerp(1, lerp(1.24, 0.91, lit) * (1 - 0.16 * into * into * into * lit) * (1 - 0.10 * clamp(f.y, 0, 1)), day * (1 - st * 0.7)); }
    this.k = damp(this.k, this.w, this.w > this.k ? 0.8 : 1.7, dt); SLFx.eye = this.k; PHDust.sun = damp(PHDust.sun, Math.max(0.12, this.L[0]) * day, 4, dt);
    // the line is cord: it has the day's light on it, no light of its own
    const S = Snap; if (S.rope && S.rope.m && S.rope.m.material && S.rope.m.material.color) { const q = lerp(0.10, lerp(0.42, 0.86, PHDust.sun), day); S.rope.m.material.color.setRGB(q, q * 0.965, q * 0.90); }
  }
};
{ const up = OpenWorld.update; OpenWorld.update = function (dt) { const r = up.apply(this, arguments); if (Game.mode === this && this.active) { try { PHEye.tick(Math.min(dt, 0.05)); } catch (e) { if (!PHEye._e) { PHEye._e = 1; console.error(e); } } } return r; }; }
/* ---------- markers in the world are painted things and faint haze, not neon ---------- */
{
  const m0 = SoStory.mark; SoStory.mark = function () { const o = m0.apply(this, arguments), [c, r] = o.o.children; if (c && c.material.fragmentShader) c.material.fragmentShader = 'varying vec2 v; uniform float t, f; void main(){ gl_FragColor = vec4(vec3(0.80, 0.78, 0.72), pow(1.0 - v.y, 3.0) * 0.13 * f); }'; if (r && r.material.color) r.material.color.setRGB(0.62, 0.61, 0.57); return o; };
  const plain = o => o.traverse(q => { const m = q.material; if (m && m.emissive) { m.emissive.set('#15171a'); m.color.set('#d9d4c8'); m.metalness = 0.1; m.roughness = 0.62; } });
  const r0 = SoStory.ring; SoStory.ring = function () { const o = r0.apply(this, arguments); plain(o.o); return o; };
  const l0 = SLJobs.light; SLJobs.light = function () { const g = l0.apply(this, arguments), M = PHDust.hoop || (PHDust.hoop = new THREE.MeshStandardMaterial({ color: '#d9d4c8', roughness: 0.62 })); g.traverse(q => { if (q.isMesh) q.material = M; }); return g; };
  const b0 = SLJobs.setup; SLJobs.setup = function () { const r = b0.apply(this, arguments); for (const b of this.beacons) { const c = b.B.children[0]; if (c && c.material.blending === THREE.AdditiveBlending) { c.material.blending = THREE.NormalBlending; c.material.color.set('#d9d4c8'); c.material.opacity = 0.25; } plain(b.B); } return r; };
  const v0 = VPSense.mat; VPSense.mat = function (c, o) { const k = 1.1 / Math.max(c.r, c.g, c.b, 1.1); return v0.call(this, c.clone().multiplyScalar(k), o * 0.62); };
}
/* ---------- the interface: thin lines, plain words, nothing that shouts ---------- */
{
  const calm = s => typeof s === 'string' && s.length > 3 && s === s.toUpperCase() ? s.charAt(0) + s.slice(1).toLowerCase() : s;
  const b0 = UI.banner; UI.banner = function (t, s) { return b0.call(this, calm(t), s); };
  $('#slStyle').textContent += `
:root{--pop:#d9d3c5;--aqua:#d9d3c5;--gold:#d9d3c5;--edge-hi:#d9d3c5}
#sl .tr,#owHud .big{display:none!important}
#banner{letter-spacing:.02em!important;font-weight:400!important;text-shadow:0 1px 12px #0008!important}#banner>*:first-child{font-size:min(30px,6.2vh)!important;font-weight:400!important}
#toasts>*{background:#0e1114b0!important;border:0!important;border-radius:6px!important;font:500 13px/1.4 var(--ui)!important;padding:7px 12px!important;letter-spacing:0!important}
#sl .hp .bar{height:2px;background:#ffffff38}#sl .hp .fo{height:2px;margin-top:5px;background:#ffffff1f}#sl .hp .bar u{background:#b9786c}#sl .hp.calm{opacity:0}
#sl .spd b{font-weight:300;font-size:22px}#sl .spd.on{opacity:.62}#sl .job{background:#0e11148c;border:0;border-radius:6px;padding:9px 13px}#sl .job em{font-size:18px}#sl .tip{background:#0e1114a6;border-radius:6px;font-weight:500}
#sl .x .f{stroke-width:1}#sl .x circle:first-of-type{opacity:0}#sl .x circle:last-of-type{r:1.4;opacity:.85}
#sobj b{font-weight:500;font-size:16px}#sobj span{color:#d5cfc1}
#slk button{border-color:#ffffff30;background:#0e11145c}#slk button svg{stroke-width:1.4}#slk .line{border-color:#ffffff5c;background:#0e111470}#slk .st{border-color:#ffffff2e;background:#0e10131c}#slk .st i{background:#ffffff8c}#slk .use{background:#0e1114a6}
#slk .dodge.al{background:#8e4337cc!important;box-shadow:0 0 0 1.5px #ffffffb0!important;animation:none!important}#slk .hit.fu{box-shadow:0 0 0 1.5px #ffffffb8!important;animation:none!important}
#vpmk .ct{left:-13px;top:-13px;width:26px;height:26px;background:#0e1114a6;color:#f0c3b8;font:600 13px/26px var(--ui);box-shadow:0 0 0 1.5px #d98a7c;animation:none}#vpmk .ct svg{width:16px;height:16px;margin:5px;stroke:#f0c3b8;stroke-width:1.8}#vpmk .b{stroke-width:1.1}#vpmk .hot .b{stroke:#d9a296;stroke-width:1.6}
#phz::before{border-width:1.2px;box-shadow:0 0 0 .5px #0005}#phz::after{left:-2px;top:-2px;width:4px;height:4px;box-shadow:none}`;
}
