'use strict';
/* ph_movie.js: movie light. The city stays real, but every place has one strong colour: the air, the shade and the light all lean to it, and everything else goes quiet, so that
   people and leaves stand out. The sun stays low all day, so there are long shadows and light from behind. Distance is mist in layers: far houses are only shapes. */
const PHMovie = {
  /* air far away, air near the sun, shade, light, the one colour, how quiet the rest is, how thick the air is */
  K: {
    old: ['#f0cfa0', '#ffe4ae', '#10363f', '#ffeabf', '#ffab45', 0.44, 1.0], row: ['#f0cfa0', '#ffe4ae', '#10363f', '#ffeabf', '#ffab45', 0.44, 1.0], house: ['#f2d6ae', '#ffe8bc', '#173c44', '#ffefcc', '#ffb45c', 0.40, 0.9],
    core: ['#efc3a4', '#ffdcb2', '#12305c', '#ffe0bc', '#ff8c4c', 0.50, 1.1], mid: ['#efc9a4', '#ffe0b0', '#133352', '#ffe4be', '#ff9a4c', 0.47, 1.0],
    dock: ['#ecb9ac', '#ffd4b6', '#10394c', '#ffdcc8', '#ff7a5c', 0.48, 1.2], beach: ['#f3d5b8', '#ffe6be', '#1a4854', '#fff0d6', '#ffa668', 0.38, 0.8],
    park: ['#dfe6a6', '#fff4b8', '#0f3a30', '#fdf6bc', '#c6dc42', 0.44, 1.0], up: ['#d3e6d2', '#f8f6dc', '#1c4f4a', '#f0f8e4', '#86d8b0', 0.62, 1.5],
    night: ['#1b2f66', '#2c4078', '#060c26', '#ffc884', '#ff9a40', 0.45, 0.9], rain: ['#7d969a', '#9aaaa8', '#0e262e', '#e6eee6', '#5ea6a0', 0.58, 1.7], dawn: ['#f0b8ac', '#ffd4b4', '#1f2c5a', '#ffe2d2', '#ff8a74', 0.48, 1.3]
  },
  U: { uMv: { value: 1 }, uMSk: { value: new THREE.Color() }, uMHz: { value: new THREE.Color() }, uMSu: { value: new THREE.Color() }, uMSh: { value: new THREE.Color() }, uMLi: { value: new THREE.Color() }, uMKey: { value: new THREE.Vector3(1, 0, 0) }, uMQ: { value: 0.5 }, uMLf: { value: 0 }, uMNt: { value: 0.1 }, uMCi: { value: 0 }, uMist: { value: 0.0016 }, uMRim: { value: new THREE.Color() }, uMSd: { value: new THREE.Vector3() } },
  c: null, k: 1, on: true, _a: new THREE.Color(), _b: new THREE.Color(), _v: V3(),
  /* the sun never climbs high: half way up is as far as it goes */
  /* evening and morning sun stands at the end of the cross streets, not behind the houses */
  az(el) { return lerp(0.07, 0.42, smooth(clamp((el - 0.12) / 0.50, 0, 1))); },
  low(el) { return el > 0 ? 0.40 * (1 - Math.exp(-el * 2.6)) / 0.9257 : el; },
  place() { if (PHAbove.side) return 'up'; const P = Player.pos, k = SOMAP.PARK; if (P.x > k[0] && P.x < k[2] && P.z > k[1] && P.z < k[3]) return 'park'; const q = SOMAP.kind(P.x, P.z); return this.K[q] ? q : 'old'; },
  /* one more pass over the last picture */
  patch(f) {
    const E = (a, b) => { if (!f.includes(a)) console.error('ph_movie: not found: ' + a.slice(0, 50)); f = f.replace(a, b); };
    E('uniform float uRn, uWarm, uDof, uFocD;', 'uniform float uRn, uWarm, uDof, uFocD, uMv, uMQ, uMist, uMLf, uMNt, uMCi; uniform vec3 uMSk, uMHz, uMSu, uMSh, uMLi, uMKey, uMRim, uMSd;');
    const i = f.indexOf('float hh = exp(-max(min(uCam.y, w.y), 0.0) * 0.0045)'), j = f.indexOf('c = mix(c, hz, f);', i); if (i < 0 || j < 0) console.error('ph_movie: air has moved'); else {
      f = f.slice(0, i) + `float hh = exp(-max(min(uCam.y, w.y), 0.0) * 0.0045), f = (1.0 - exp(-L0 / (1.0 + L0 * 0.0013) * uDens * mix(0.55, 1.0, hh))) * (1.0 - sky) * 0.93; vec3 hz = uHaze + uSunC * pow(max(dot(vd, uSun), 0.0), 8.0) * 0.22;
    { // mist: thick in the streets, thin above the roofs, and it glows where the sun is behind it
      float ks = clamp((w.y - uCam.y) * 0.0125, -6.0, 6.0), hs = exp(-max(uCam.y, 0.0) * 0.0125) * (abs(ks) < 0.02 ? 1.0 : (1.0 - exp(-ks)) / ks), od = uMist * pow(L0 * 0.01, 1.45) * clamp(hs, 0.0, 1.9), f2 = (1.0 - exp(-od)) * (1.0 - sky), cs = dot(vd, uSun), g1 = pow(clamp(cs * 0.5 + 0.5, 0.0, 1.0), 5.0), g2 = pow(max(cs, 0.0), 14.0);
      vec3 h2 = mix(uMHz, uMSu, g1) + uMSu * g2 * 0.55; float fs = sky * smoothstep(0.44, -0.01, vd.y) * 0.95; if (sky > 0.5) { float sl = dot(c, vec3(0.3, 0.6, 0.1)); c = mix(c, uMSk * (0.35 + 1.15 * sl), 0.55 * smoothstep(0.02, 0.75, vd.y) * uMv); } f = mix(f, 1.0 - (1.0 - f * 0.35) * (1.0 - f2), uMv); hz = mix(hz, h2, uMv); c = mix(c, h2, fs * uMv);
    }
    if (dofF >= 0.0) f = max(f, dofF * 0.93); ` + f.slice(j); }
    // light that comes round the edge of things that stand near you, and he is never lost in the dark
    E('  if (uOnB > 0.5) { vec3 b = texture2D(tB1, vUv).rgb * 0.9', `  if (uMv > 0.01 && uIns < 0.5 && uFrR > 0.01) { float rq = length((vUv - uFrP) * vec2(uRes.x / uRes.y, 1.0)), rm = (1.0 - smoothstep(0.7, 1.5, abs(z - uFoc))) * (1.0 - smoothstep(uFrR * 0.85, uFrR * 1.8, rq)); c = c * (1.0 + rm * uMNt) + rm * uMNt * vec3(0.0030, 0.0046, 0.0080); }
  if (uMv > 0.01 && z < 46.0 && sky < 0.5 && uIns < 0.5) { vec2 rd = uMSd.xy / uRes; float e1 = step(z * 1.05 + 1.2, lin(D(vUv + rd * 1.6))), e2 = step(z * 1.05 + 1.2, lin(D(vUv + rd * 3.4))); c += uMRim * (e1 * 0.50 + e2 * 0.40) * uMSd.z * (1.0 - smoothstep(16.0, 46.0, z)) * uMv * (0.10 + 2.3 * min(dot(c, vec3(0.333)), 0.8)) * (abs(z - uFoc) < 3.0 ? 1.0 : 0.22); }
  if (uOnB > 0.5) { vec3 b = texture2D(tB1, vUv).rgb * 0.9`);
    E('  // a lens is a little darker at the edges;', `  if (uMCi > 0.01) s = mix(s, pow(max(s, 0.0), vec3(0.74)) * 0.99, uMCi * (1.0 - smoothstep(4.0, 8.5, z)) * (1.0 - sky) * (1.0 - smoothstep(0.20, 0.58, dot(s, vec3(0.299, 0.587, 0.114))))); // a face you are talking to is lit like a face
  if (uMv > 0.01) { float l1 = dot(s, vec3(0.299, 0.587, 0.114)), k1 = mix(l1, smoothstep(0.0, 0.96, l1), 0.44 - 0.26 * uMCi * (1.0 - smoothstep(4.0, 8.5, z))); vec3 ch = (s - l1) * mix(1.0, (k1 + 0.03) / (l1 + 0.03), 0.7); { float gx = max(dot(ch, vec3(-0.40, 0.82, -0.41)) - 0.07, 0.0); ch += vec3(0.62, -0.42, 0.06) * gx * 0.74; } // green, never neon
    float wr = smoothstep(0.03, 0.15, dot(ch, vec3(0.75, -0.06, -0.66))), gr = smoothstep(0.02, 0.13, dot(ch, vec3(-0.40, 0.82, -0.41))), pr = max(wr, gr * 0.85) * (1.0 - smoothstep(24.0, 130.0, z)) * (1.0 - sky);
    float kd = dot(ch, uMKey); vec3 q1 = ch * (1.0 - uMQ) + uMKey * (kd > 0.0 ? kd * 1.12 : kd * 1.05) * uMQ; ch = mix(q1, ch * 1.04, pr); vec3 m1 = max(k1 + ch, 0.0);
    float sh = 1.0 - smoothstep(0.0, 0.46, k1), hl = smoothstep(0.34, 0.92, k1); m1 = mix(m1, uMSh * (0.30 + k1 * 2.7) + ch * 0.6, sh * mix(0.33, 0.50, smoothstep(6.0, 80.0, z))); m1 += uMSh * 0.10 * (1.0 - smoothstep(0.0, 0.22, k1)); m1 = mix(m1, m1 * 0.80 + uMSh * 1.55, uMLf * (1.0 - smoothstep(0.02, 0.42, k1))); m1 = mix(m1, m1 * uMLi * 1.10, hl * 0.62); s = mix(s, clamp(m1, 0.0, 1.0), uMv); }
  // a lens is a little darker at the edges;`);
    return f;
  },
  tick(dt) {
    const W = World.cur, U = this.U; if (!W || !W.sora || !SoSky.mat) { U.uMv.value = 0; return; } const ins = !!(Inside && Inside.cur), day = SoSky.day == null ? 1 : SoSky.day, st = Math.max(SoSky.storm || 0, PHSky.lid || 0), hr = Realism.hour, dawn = smooth(clamp(1 - Math.abs(hr - 6.6) / 1.7, 0, 1)), n = 1 - day, pl = this.K[this.place()], K = this.K, T = this.t || (this.t = { c: [0, 1, 2, 3, 4].map(() => new THREE.Color()), q: 0.5, m: 1 }), a = this._a, up = PHAbove.side;
    for (let i = 0; i < 5; i++) { a.set(pl[i]); if (!up) a.lerp(this._b.set(K.dawn[i]), dawn * 0.75); a.lerp(this._b.set(K.rain[i]), st * (up ? 0.3 : 0.85)); a.lerp(this._b.set(K.night[i]), n * (up ? 0.72 : 0.97)); T.c[i].copy(a); } T.q = lerp(lerp(pl[5], K.rain[5], st), K.night[5], n); T.m = lerp(lerp(lerp(pl[6], K.dawn[6], dawn * 0.75), K.rain[6], st), K.night[6], n);
    { const j = Math.abs(hr - (this.hr == null ? hr : this.hr)); if (j > 0.25 && j < 23.7) this.snap = 1; this.hr = hr; if (up !== this.up0) { this.up0 = up; this.q9 = 1.6; } this.q9 = Math.max(0, (this.q9 || 0) - dt); } // a cut to another hour is a cut in the light as well
    if (!this.c || this.snap) { this.snap = 0; this.c = { c: T.c.map(q => q.clone()), q: T.q, m: T.m }; } const C = this.c, k = 1 - Math.exp(-dt * (this.q9 > 0 ? 3.5 : 0.55)); for (let i = 0; i < 5; i++) C.c[i].lerp(T.c[i], k); C.q += (T.q - C.q) * k; C.m += (T.m - C.m) * k;
    U.uMv.value = damp(U.uMv.value, this.on && !ins ? 1 : 0, 3, dt); U.uMHz.value.copy(C.c[0]).multiplyScalar(lerp(0.26, 0.92, day)); U.uMSu.value.copy(C.c[1]).multiplyScalar(lerp(0.42, 1.75, day) * (1 - st * 0.5)); U.uMSk.value.copy(C.c[2]).lerp(a.copy(C.c[0]), 0.10).multiplyScalar(lerp(0.9, 5.4, day)); U.uMSh.value.copy(C.c[2]).convertLinearToSRGB(); U.uMLi.value.copy(C.c[3]).convertLinearToSRGB(); a.copy(C.c[4]).convertLinearToSRGB(); const l = a.r * 0.299 + a.g * 0.587 + a.b * 0.114; U.uMKey.value.set(a.r - l, a.g - l, a.b - l).normalize(); U.uMQ.value = C.q; U.uMist.value = 0.17 * C.m; U.uMLf.value = damp(U.uMLf.value, up ? 0.52 : 0, 2, dt); U.uMNt.value = lerp(1.7, 0.10, day); U.uMCi.value = damp(U.uMCi.value, typeof PHStage !== 'undefined' && PHStage.on ? (up ? 0.30 : 1) : (SLFx.cine || 0) * (up ? 0.2 : 0.6), 6, dt);
    // which side of the picture the sun is on
    const v = this._v.copy(SOU.uSunD.value).transformDirection(R.camera.matrixWorldInverse), L = Math.hypot(v.x, v.y) || 1; U.uMSd.value.set(v.x / L, v.y / L, clamp(0.55 - v.z * 0.75, 0.12, 1.25) * day * (1 - st * 0.9)); if (day < 0.4) U.uMSd.value.lerp(this._n || (this._n = V3(0.35, 0.94, 0.62)), 1 - day / 0.4); U.uMRim.value.copy(C.c[1]).multiplyScalar(1.5).lerp(this._c || (this._c = new THREE.Color('#8fb0ff').multiplyScalar(0.55)), n * n);
  }
};
{
  const i0 = Post.init; Post.init = function () { const had = !!this.quad, r = i0.apply(this, arguments); if (!had && this.mComp) { Object.assign(this.mComp.uniforms, PHMovie.U); this.mComp.fragmentShader = PHMovie.patch(this.mComp.fragmentShader); } return r; };
  const r0 = Post.render; Post.render = function (dt) { try { const n = performance.now(); PHMovie.tick(clamp((n - (PHMovie.lt || n)) / 1000, 0, 0.1)); PHMovie.lt = n; } catch (e) { if (!PHMovie._w) { PHMovie._w = 1; PHMovie.U.uMv.value = 0; console.error(e); } } return r0.apply(this, arguments); };
  /* sun and shade further apart: the light is warm and strong, the shade takes the colour of the place */
  const t0 = SoSky.tick; SoSky.tick = function (W) { const r = t0.apply(this, arguments); if (PHMovie.on && PHMovie.c && W.sun && !(Inside && Inside.cur)) { const d = this.day == null ? 1 : this.day, st = this.storm || 0, C = PHMovie.c.c, a = PHMovie._a; W.sun.color.lerp(a.copy(C[1]).lerp(PHMovie._b.setRGB(1, 0.93, 0.80), 0.42), 0.62 * d * (1 - st)); W.sun.intensity *= lerp(1, 1.34, d * (1 - st)); if (W.hemi) { W.hemi.intensity *= lerp(1, 0.95, d * (1 - st)) * (PHAbove.side ? 1.3 : 1); W.hemi.color.lerp(a.copy(C[2]).multiplyScalar(4.2).lerp(PHMovie._b.setRGB(0.55, 0.72, 0.95), 0.45), 0.40 * d); } } return r; };
}
