'use strict';
/* ph_asleep.js: the city up there. The same streets, two years after everybody stopped: a meadow where the road was, moss on everything that holds still (cars, statues, people), trees as tall as
   towers on the crossings, ferns higher than you are, no lamps, no engines, and gardeners who go on watering. The moss draws back a little around anybody who is awake. */
Object.assign(SOU, { uMoss: { value: 0 }, uMe: { value: [new THREE.Vector4(0, -999, 0, 1.4), new THREE.Vector4(0, -999, 0, 1.4), new THREE.Vector4(0, -999, 0, 1.4)] } });
{
  const s0 = soShade; soShade = function (sh, o) {
    s0(sh, o); if (o && o.pars && /vGc|uFd/.test(o.pars) || o && o.noMoss) return; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uMoss; uniform vec4 uMe[3];').replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
#ifndef FLAT_SHADED
if (uMoss > 0.01) { vec3 mN = inverseTransformDirection(normalize(vNormal), viewMatrix), mp = vSoW; float n1 = soN(mp.xz * 0.42 + mp.y * 0.21), n2 = soN(vec2(mp.x + mp.y * 0.7, mp.z - mp.y * 0.6) * 2.1), n3 = soN(vec2(mp.x - mp.y, mp.z + mp.y) * 8.5), mu = smoothstep(0.10, 0.72, mN.y), al = (mp.x * mN.z - mp.z * mN.x); float st = soN(vec2(al * 0.55 + floor(mp.y * 0.03) * 7.0, mp.y * 0.045)) * 0.62 + soN(vec2(al * 2.3, mp.y * 0.30)) * 0.38;
  float a = mu * smoothstep(0.20, 0.42, n1 * 0.5 + n2 * 0.32 + n3 * 0.18), b = (1.0 - mu) * smoothstep(0.52, 0.64, st * 0.82 + n3 * 0.12 + 0.36 * exp(-max(mp.y, 0.0) * 0.12)); float mk = clamp(a + b, 0.0, 1.0) * uMoss; for (int i = 0; i < 3; i++) mk *= smoothstep(uMe[i].w * 0.5, uMe[i].w, distance(mp, uMe[i].xyz) + (n2 - 0.5) * 0.5);
  float n4 = soN(mp.xz * 0.05 + 11.0); vec3 mc = mix(mix(vec3(0.020, 0.036, 0.011), vec3(0.074, 0.094, 0.028), n2 * 0.45 + n3 * 0.55), vec3(0.085, 0.072, 0.034) * (0.6 + 0.6 * n3), smoothstep(0.52, 0.80, n4 * 0.7 + n2 * 0.3) * 0.65) * (0.75 + 0.5 * n1); vec2 fc = mp.xz * 6.0, fi = floor(fc); float fh = soH(fi + 3.0), fl = step(0.965, fh) * mu * step(0.50, n1) * smoothstep(0.30, 0.16, length(fract(fc) - 0.5)); mc = mix(mc, mix(vec3(0.62, 0.60, 0.50), vec3(0.60, 0.40, 0.08), step(0.5, soH(fi))), fl);
  diffuseColor.rgb = mix(diffuseColor.rgb, mc, mk); roughnessFactor = mix(roughnessFactor, 0.97, mk); metalnessFactor *= 1.0 - mk; }
#endif`);
  };
}
const PHAsleep = {
  on: 0, woke: false, W: null, awake: [], folk: [], G: null, lx: 1e9, lz: 1e9, c: null, sT: 0,
  /* a meadow in place of the road: the same blades, another map of where they stand */
  meadow(on) {
    const G = PHGrass, S = SoGround; if (!G.m || !G.U) return; if (!this.gA) this.gA = { t: G.tC, any: G.any }; if (on && !this.gB) {
      const W = World.cur, n = S.NX * S.NZ, c = document.createElement('canvas'); c.width = S.NX; c.height = S.NZ; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, S.NX, S.NZ); g.fillStyle = '#000'; for (let i = 0; i < W.staticCount; i++) { const b = W.boxes[i], w = b.max.x - b.min.x, d = b.max.z - b.min.z; if (b.car || b.min.y > 0.7 || b.max.y < 0.5 || w < 0.9 || d < 0.9) continue; g.fillRect(b.min.x - S.X0, b.min.z - S.Z0, w, d); }
      const px = g.getImageData(0, 0, S.NX, S.NZ).data, m = new Uint8Array(n * 2), any = new Uint8Array(G.NX * G.NZ), wk = S.walk, no = 64, nz = new Float32Array(no * no); for (let i = 0; i < no * no; i++) nz[i] = fbm((i % no) * 0.22, (i / no | 0) * 0.22); const sh = []; for (let j = 0; j * 8 < S.NZ; j++) for (let i = 0; i * 8 < S.NX; i++) sh.push(SoShore.at(S.X0 + i * 8 + 4, S.Z0 + j * 8 + 4) > 5 ? 1 : 0); const sw = Math.ceil(S.NX / 8);
      for (let j = 0; j < S.NZ; j++) for (let i = 0; i < S.NX; i++) { const k = j * S.NX + i; if (!px[k * 4] || !sh[(j >> 3) * sw + (i >> 3)]) continue; const v = nz[((j >> 1) % no) * no + ((i >> 1) % no)], q = clamp((v - (wk && wk[k] ? 0.40 : 0.34)) * 6, 0, 1) * 255; m[k * 2] = q; m[k * 2 + 1] = wk && wk[k] ? 0 : 255; if (q > 90) any[(j >> 2) * G.NX + (i >> 2)] = 1; }
      const t = new THREE.DataTexture(m, S.NX, S.NZ, THREE.RGFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.unpackAlignment = 1; t.needsUpdate = true; this.gB = { t, any }; c.width = c.height = 1; }
    const q = on ? this.gB : this.gA; G.U.tGC.value = q.t; G.any = q.any;
  },
  make(W) {
    if (this.W === W) return; this.W = W; this.gA = this.gB = null; const T = PHTree, S = W.scene, col = new THREE.Color(); const L = this.L = PHAbove.giants().map(([x, z, H, R], i) => { const k = [0, 4, 1, 4, 0][i % 5], q = hash2(x, z); return { x, z, H, R, k, yaw: q * 9, y: SoGround.flat(x, z) - 0.3 }; }), hs = T.G0.map(g => { g.computeBoundingBox(); return g.boundingBox; }), fd = new THREE.Vector4(-2, -1, 2000, 2200), m = this.tm = T.mat(fd), dm = T.depth(), G1 = [0, 1, 2, 3, 4, 5, 6].map(k => (T.I && T.I[1] && T.I[1][k] ? T.I[1][k].geometry : T.G0[k]));
    this.I = [0, 1].map(l => [0, 1, 4].map(k => { const I = new THREE.InstancedMesh(l ? G1[k] : T.G0[k], m, L.length); I.setColorAt(0, col.set('#fff')); I.count = 0; I.k = k; I.castShadow = !l; I.receiveShadow = true; I.frustumCulled = false; I.customDepthMaterial = dm; I.visible = false; S.add(I); return I; })); for (const t of L) { const b = hs[t.k], s = t.H / b.max.y; t.s = s; t.m = OC.mat([t.x, t.y, t.z], [0, t.yaw, 0], [s, s, s]); t.r = Math.max(0.8, 0.17 * s); const c = [0x8fb06a, 0xa8b45c, 0x7fa466, 0xb7b064][hash2(t.x * 3, t.z) * 4 | 0]; t.c = new THREE.Color(c).multiplyScalar(0.95); }
    // ferns and big leaves, one of each, planted again and again around you
    const one = f => { const B = new SoMesh(1e5), g = new THREE.Group(); f(B); B.flush(g, SoCity.M, []); let q = null; g.traverse(o => { if (o.isMesh && !q) q = o; }); return q; }, rr = mulberry32(12), a = one(B => { for (let i = 0; i < 3; i++) PHGreen.fern(B, (i - 1) * 0.45, 0, (i % 2) * 0.4, 0.9, rr); }), b = one(B => { PHGreen.big(B, 0, 0, 0, 1, rr); PHGreen.big(B, 0.5, 0, 0.35, 0.7, rr); }); this.F = [a, b].filter(Boolean).map(q => { const I = new THREE.InstancedMesh(q.geometry, SoCity.M.leaf, 260); I.count = 0; I.castShadow = false; I.receiveShadow = true; I.frustumCulled = false; I.visible = false; S.add(I); return I; });
  },
  plant(p) {
    this.lx = p.x; this.lz = p.z; for (const l of [0, 1]) for (const I of this.I[l]) { let n = 0; for (const t of this.L) { if (t.k !== I.k) continue; const d = Math.hypot(t.x - p.x, t.z - p.z); if ((d < 95) === !l) { I.setMatrixAt(n, t.m); I.setColorAt(n, t.c); n++; } } I.count = n; I.visible = n > 0 && !!this.on; I.instanceMatrix.needsUpdate = true; if (I.instanceColor) I.instanceColor.needsUpdate = true; }
    const c = 9.5, R0 = SL_TOUCH ? 62 : 80, i0 = Math.floor(p.x / c), j0 = Math.floor(p.z / c), k = Math.ceil(R0 / c), N = [0, 0], F = this.F; for (let i = i0 - k; i <= i0 + k; i++) for (let j = j0 - k; j <= j0 + k; j++) { const h0 = hash2(i * 1.31 + 5, j * 0.77 + 9), h1 = hash2(i + 71, j + 13), x = (i + 0.1 + 0.8 * h0) * c, z = (j + 0.1 + 0.8 * h1) * c; if (Math.hypot(x - p.x, z - p.z) > R0 || h1 < 0.22) continue; const s = FlyEnv.surf(x, z, 400); if (!s || s.water || SoShore.at(x, z) < 6) continue; const roof = s.y > 3; if (!roof && !(SoGround.walk && SoGround.flat(x, z) > 0.1) && h0 > 0.3) continue; if (roof && s.y > 90) continue; const f = h0 * 7 % 1 < 0.55 ? 0 : 1, I = F[f]; if (!I || N[f] >= 259) continue; const S = (roof ? 1.6 : 2.0) + 3.2 * h1 * h0 + (f ? 0.6 : 0); I.setMatrixAt(N[f]++, OC.mat([x, s.y - 0.06, z], [0, h1 * 6.28, 0], [S, S * (0.85 + 0.3 * h0), S])); }
    F.forEach((I, i) => { I.count = N[i]; I.visible = !!this.on && N[i] > 0; I.instanceMatrix.needsUpdate = true; });
  },
  crew(on) { const c = this.c; if (c) { for (const a of c.act || []) a.kill && a.kill(); this.c = null; } if (!on || !this.men) return; const P = Player.pos, a = SoStory.near(V3(P.x - 30, 1, P.z - 22)), b = SoStory.near(V3(P.x + 34, 1, P.z + 26)); this.c = { act: [], k: 'crew', kinds: ['kneel', 'water', 'sweep', 'kneel', 'water', 'crate', 'kneel', 'water'] }; PHCrew.make(this.c, a, b, SL_TOUCH ? 6 : 9); this.cx = P.x; this.cz = P.z; },
  men: 1,
  /* the people you know, where they were when it happened. K: who, at, which way, a pose, something in their hands */
  people(on) { for (const f of this.folk) if (f.a) { f.a.kill(); f.a = null; } this.fk = on ? 1 : 0; },
  folks() { const P = Player.pos; for (const f of this.folk) { const p = f._W === SoCity.W ? f.p : (f._W = SoCity.W, f.p = f.at()), d = phFlat(p, P), n = SoStory.npcs.get(f.who), hid = n && n.h.root.visible; if (this.fk && d < 120 && Math.abs(P.y - p.y) < 90) { if (!f.a) { f.a = new PHActor({ act: [] }, f.who, p.clone(), { yaw: f.yaw != null ? f.yaw : Math.atan2(SOMAP.SPIRE[0] - p.x, SOMAP.SPIRE[1] - p.z) }); f.n = 0; if (f.prop) PHProp.give(f.a, f.prop); } if (f.n < 14) { f.n++; f.a.step(0.1, { clip: { n: f.clip || 'still', t: 0.4, k: 40 } }); } f.a.h.root.visible = !hid; } else if (f.a && d > 150) { f.a.kill(); f.a = null; } } },
  set(on) {
    const W = World.cur; this.on = on ? 1 : 0; if (on) this.make(W); SOU.uMoss.value = this.on; this.meadow(!!on); if (this.I) { for (const l of this.I) for (const I of l) I.visible = false; for (const I of this.F) I.visible = false; } if (on) this.plant(Player.pos); const wk = this.woke; SOU.uMoss.value = on ? (wk ? 0.8 : 1) : 0; PHPollen.to = on && !wk ? 1 : 0; SoStory.dark(on && !wk ? 0 : 1); if (PHChalk.f) PHChalk.f.visible = !!on; PHStuff.side(on); PHBud.hold = on ? 1 : 0; PHBud.to = on ? (wk ? 0.2 : 1) : 0; PHBud.v = 3; if (on && !wk) { PHTale.hush(1e6); PHTale.crowd(SL_TOUCH ? 12 : 18); if (typeof VPCity !== 'undefined' && VPCity.ev) VPCity.end(false); if (typeof Wanted !== 'undefined' && Wanted.stars) Wanted.clear(); } else PHTale.hush(0); if (PHTale.vg) PHTale.vg.classList.remove('on'); this.crew(on && !wk && Player.pos.y < 60); this.people(on && !wk); this.cT = 0; PHMusic.want = null;
  },
  tick(dt) {
    if (!this.on) return; const P = Player.pos, U = SOU.uMe.value; if (!this.woke) PHTale.still = 900; else if (PHTale.still > 0) PHTale.hush(0); U[0].set(P.x, P.y + 0.9, P.z, 1.5); for (let i = 1; i < 3; i++) { const a = this.awake[i - 1]; if (a) U[i].set(a.x, a.y + 0.9, a.z, 1.4); else U[i].set(0, -999, 0, 1); }
    if (Math.hypot(P.x - this.lx, P.z - this.lz) > 14) this.plant(P); if (this.c && this.c.crew) PHCrew.tick(this.c, dt); if ((this.cT -= dt) < 0) { this.cT = 1.5; if (this.men && !this.woke && P.y < 60 && (!this.c || Math.hypot(P.x - this.cx, P.z - this.cz) > 75)) this.crew(1); }
    if (this.fk) this.folks();
    // the old trunks are solid
    if (!OpenWorld.car && !VPM.mode) for (const t of this.L) { const dx = P.x - t.x, dz = P.z - t.z, d = Math.hypot(dx, dz), r = t.r + 0.35; if (d < r && d > 0.01 && P.y < t.H * 0.45) { P.x = t.x + dx / d * r; P.z = t.z + dz / d * r; const v = Player.vel, n = (v.x * dx + v.z * dz) / d; if (n < 0) { v.x -= dx / d * n; v.z -= dz / d * n; } } }
  }
};
{
  // the light up there comes through leaves
  const s0 = SoSky.tick; SoSky.tick = function (W) { const r = s0.apply(this, arguments); if (PHAsleep.on && W.sun && !(typeof Inside !== 'undefined' && Inside.cur)) { const s = W.sun.color, q = W.hemi && W.hemi.color; s.r *= 1.04; s.b *= 0.80; if (q) { q.r *= 0.93; q.g *= 1.05; q.b *= 0.86; } } return r; };
  // and there is nothing to hear but wind and leaves
  const st = PHSound.set; PHSound.set = function (k, v, o) { return st.call(this, k, PHAsleep.on && /city|crowd|engine|tyre/.test(k) ? 0 : PHAsleep.on && k === 'day' ? Math.max(v, 0.10) : v, o); };
  const va = VPAmb.set; VPAmb.set = function (k, v, f) { return va.call(this, k, PHAsleep.on && /rumble|road|crowd/.test(k) ? 0 : PHAsleep.on && k === 'leaf' ? v * 3 : v, f); };
  const pk = PHMusic.pick; PHMusic.pick = function (m) { if (PHAsleep.on && this.cueT <= 0 && m !== 'fight' && m !== 'talk') { const c = SoStory.mode === 'story' && SoStory.cur; if (!(c && c.mus)) { VPScore.play = Math.max(VPScore.play, 5); return 'night'; } } return pk.apply(this, arguments); };
}
