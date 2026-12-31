'use strict';
/* ph_real.js: the picture is a photograph. No coloured film over the city: sunlight, skylight and shade have the colours they have outside, leaves are the dull olive that
   leaves are, haze is thin and blue-grey, and the last step to the screen is a plain camera negative. */
const PHReal = {
  /* the last picture: takes the coloured mood out and puts a camera in */
  grade(f) {
    const E = (a, b) => { if (!f.includes(a)) { console.error('ph_real: not found: ' + a.slice(0, 60)); return; } f = f.replace(a, b); };
    E('uDof, uFocD, uMv, uMQ', 'uDof, uFocD, uMQ'); E('float vn(vec2 p){', 'uniform float uRl;\n#define uMv 0.0\nfloat vn(vec2 p){');
    // leaves: photographs of trees have far more red and less green in them than painters think
    E('  vec3 s = film(c * uTint * uExp); s = mix(s, s * s * (3.0 - 2.0 * s), 0.20);', `  { float gx = max(c.g - max(c.r, c.b * 1.08), 0.0) * mix(1.0, 0.80, smoothstep(0.20, 0.85, c.g * uExp)); c += vec3(0.20, -0.44, 0.03) * gx; }
  { float mb = max(c.b, 1e-4), bx = max(c.b - max(c.r, c.g), 0.0) / mb, l0 = dot(c, vec3(0.3, 0.59, 0.11)) * uExp; c.b -= bx * mb * 0.80 * (1.0 - smoothstep(0.45, 0.72, bx)) * (1.0 - smoothstep(0.12, 0.42, l0)); } // open shade is cool, not navy
  vec3 s = film(c * uTint * uExp * uRl); s = mix(s, s * s * (3.0 - 2.0 * s), 0.36); s = max(s, 0.0) * 1.16; s /= pow(vec3(1.0) + pow(s, vec3(8.0)), vec3(0.125)); /* white paper in the sun is white */`);
    // humid air: far hills fade into blue-grey, more with every hundred metres
    E('* uDens * mix(0.55, 1.0, hh))) * (1.0 - sky)', '* uDens * mix(0.55, 1.0, hh) - max(L0 - 130.0, 0.0) * 0.00030 * mix(0.62, 1.0, hh))) * (1.0 - sky)');
    E('c = mix(c, hz, f);', 'hz *= mix(vec3(1.0), vec3(0.62, 0.76, 0.92), smoothstep(250.0, 1100.0, L0)); c = mix(c, hz, f);');
    E('mix(vec3(l), c, 1.20)', 'mix(vec3(l), c, 1.27)');
    E('s += vec3(-0.010, 0.001, 0.014) * smoothstep(0.0, 0.10, L) * (1.0 - smoothstep(0.10, 0.45, L)) + vec3(0.018, 0.006, -0.014) * smoothstep(0.45, 1.0, L);', 's += vec3(-0.004, 0.000, 0.005) * smoothstep(0.0, 0.10, L) * (1.0 - smoothstep(0.10, 0.45, L)) + vec3(0.006, 0.002, -0.005) * smoothstep(0.45, 1.0, L);');
    E('if (uFr > 0.001 || uFl > 0.001) {', 'if (false) {'); // great moments are shown as they are, not as black shapes
    E('float t = 0.35 + 0.5 * jt * mix(1.0, 0.4, pud);', 'float t = 0.35 + 0.5 * mix(0.5, jt, mix(0.45, 0.12, pud));');
    E('* (1.0 + (jt - 0.5) * mix(0.55, 0.05, pud))', '* (1.0 + (jt - 0.5) * mix(0.30, 0.03, pud))');
    if (SL_TOUCH) { E('for (int i = 0; i < 18; i++) { vec4 q4', 'for (int i = 0; i < 10; i++) { vec4 q4'); E('t *= 1.36; }', 't *= 1.72; }'); E('L0 < 150.0 && vd.y < -0.004', 'L0 < 90.0 && vd.y < -0.004'); E('smoothstep(90.0, 150.0, L0)); c = mix(c * (1.0 - 0.22', 'smoothstep(50.0, 90.0, L0)); c = mix(c * (1.0 - 0.22'); }
    return f;
  }
};
/* ---------- photographs that arrive a moment after the start: whoever needs one is told ---------- */
PHReal.P = {}; PHReal.need = function (k, f) { const im = this.P[k]; if (im) f(im); else PH.load(k, q => { this.P[k] = q; f(q); }, 1); };
for (const k of ['leafS', 'barkP', 'ivyC', 'ivyH']) PHReal.need(k, () => { });
{
  /* real leaves and real bark on the sheets the trees are cut from */
  const later = () => { const T = PHTree; if (!T._bk) return; clearTimeout(PHReal._rb); PHReal._rb = setTimeout(() => { try { T._bk = null; const t = T.bake(); for (const m of PHReal.far || []) { m.map = t; } } catch (e) { console.error(e); } }, 60); };
  const la = PHTree.leafArt; PHTree.leafArt = function () { const t = la.call(this); if (!t._ph) { t._ph = 1; PHReal.need('leafS', im => { const g = t.image.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); for (const [x, y, w, h, X, Y] of [[0, 0, 512, 512, 0, 0], [512, 0, 512, 512, 512, 0], [0, 512, 512, 512, 0, 512], [512, 512, 256, 512, 0, 1536]]) { g.clearRect(X, Y, w, h); g.drawImage(im, x + 1, y + 1, w - 2, h - 2, X + 3, Y + 3, w - 6, h - 6); } t.needsUpdate = true; later(); }); } return t; };
  const ba = PHTree.barkArt; PHTree.barkArt = function () { const t = ba.call(this); if (!t._ph) { t._ph = 1; PHReal.need('barkP', im => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); t.image = c; t.needsUpdate = true; later(); }); } return t; };
  const fm = PHTree.farMat; PHTree.farMat = function () { const m = fm.apply(this, arguments); (PHReal.far || (PHReal.far = [])).push(m); return m; };
  /* a wall of ivy: which way each leaf leans, how light it is, how far it stands out */
  PHGreen.ivy = function () {
    if (this._iv) return this._iv; const n = SL_TOUCH ? 512 : 768, D = new Uint8Array(n * n * 4).fill(120), t = this._iv = new THREE.DataTexture(D, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = SL_TOUCH ? 4 : 10; t.needsUpdate = true;
    PHReal.need('ivyC', c => PHReal.need('ivyH', h => { const v = document.createElement('canvas'); v.width = v.height = n; const g = v.getContext('2d', { willReadFrequently: true }), rd = im => { g.save(); g.setTransform(1, 0, 0, -1, 0, n); g.drawImage(im, 0, 0, n, n); g.restore(); return g.getImageData(0, 0, n, n).data; }, A = rd(c).slice(), B = rd(h), N = n * n, L = new Float32Array(N), H = new Float32Array(N), hist = new Uint32Array(257); for (let i = 0; i < N; i++) { L[i] = (A[i * 4] * 0.3 + A[i * 4 + 1] * 0.6 + A[i * 4 + 2] * 0.1) / 255; hist[B[i * 4] + 1]++; } for (let i = 1; i < 257; i++) hist[i] += hist[i - 1]; for (let i = 0; i < N; i++) H[i] = hist[B[i * 4]] / N; const at = (a, x, y) => a[((y + n) % n) * n + (x + n) % n];
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, dx = (at(H, x - 2, y) - at(H, x + 2, y)) * 0.5 + (at(L, x - 1, y) - at(L, x + 1, y)) * 1.1, dy = (at(H, x, y - 2) - at(H, x, y + 2)) * 0.5 + (at(L, x, y - 1) - at(L, x, y + 1)) * 1.1; D[i * 4] = clamp(127.5 + dx * 150, 0, 255); D[i * 4 + 1] = clamp(127.5 + dy * 150, 0, 255); D[i * 4 + 2] = clamp(L[i] * 255 * 1.12, 0, 255); D[i * 4 + 3] = H[i] * 255; } t.needsUpdate = true; }));
    return t;
  };
}
{
  PHMovie.on = false; PHMovie.low = el => el > 0 ? el * 0.86 : el; PHMovie.U.uRl = { value: 1 };
  const i0 = Post.init; Post.init = function () { const had = !!this.quad, r = i0.apply(this, arguments); if (!had && this.mComp) this.mComp.fragmentShader = PHReal.grade(this.mComp.fragmentShader); return r; };
}

/* ---------- him: a worn waxed coat, hair the colour hair has, and small wild leaves that took root on his shoulders ---------- */
{
  PHCoat.hair = (c, k = 1) => { if (/^#ff7a1a$/i.test(c)) return '#' + new THREE.Color('#3a261b').multiplyScalar(k).getHexString(); const q = new THREE.Color(c), l = q.r * 0.3 + q.g * 0.59 + q.b * 0.11, s = Math.max(q.r, q.g, q.b) > 0.25 ? 0.46 : 0.85; q.setRGB(lerp(l, q.r, s), lerp(l, q.g, s), lerp(l, q.b, s)).multiplyScalar((s < 0.8 ? 0.34 : 1) * k); return '#' + q.getHexString(); };
  let mm = null; const moss = () => { if (mm) return mm; mm = PHGreen.leafMat(); const f = mm.onBeforeCompile; mm.onBeforeCompile = sh => { f(sh); sh.vertexShader = sh.vertexShader.split('0.022 *').join('0.0015 *').replace('0.010 * sin', '0.0008 * sin'); }; mm.customProgramCacheKey = () => 'phLeafCoat'; return mm; }; PHBig.cape = () => moss();
  const m0 = PHCoat.mantle; PHCoat.mantle = function (g, s) {
    const K = g + s.n, C = this._g2 || (this._g2 = {}); if (C[K]) return C[K]; const o = m0.call(this, g, s), R = SoPeople.bind(g), J = R.J, S = SoSDF, up = J.hips[1] - 0.915, cy = J.chest[1], B = SoPeople.bodyF(g, 0.030), r = mulberry32(77), sh = J.shL, fem = g === 'f', D = (x, y, z) => { const a = J[x > 0 ? 'shL' : 'shR']; return Math.min(B(x, y, z), S.ell(x, y, z, [a[0] * 0.98, a[1] + 0.004, a[2]], fem ? [0.076, 0.068, 0.076] : [0.093, 0.081, 0.089])); }, p = [], n = [], c = [], u = [], ix = [], col = new THREE.Color(), P = V3(), N = V3(), X = V3(), Y = V3(); void sh;
    const card = (a, y, sz, k) => { const sa = Math.sin(a), ca = Math.cos(a); let q = 0.34; for (let i = 0; i < 170 && D(sa * q, y, ca * q - 0.01) > 0.002; i++) q -= 0.002; if (q < 0.03) return; P.set(sa * q, y, ca * q - 0.01); const e = 0.006; N.set(D(P.x + e, P.y, P.z) - D(P.x - e, P.y, P.z), D(P.x, P.y + e, P.z) - D(P.x, P.y - e, P.z), D(P.x, P.y, P.z + e) - D(P.x, P.y, P.z - e)).normalize(); P.addScaledVector(N, 0.006 + 0.010 * r()); const w = N.clone().add(V3((r() - 0.5) * 0.7, (r() - 0.3) * 0.6, (r() - 0.5) * 0.7)).normalize(), t = r() * TAU; X.set(Math.cos(t), r() - 0.5, Math.sin(t)).cross(w).normalize(); Y.crossVectors(w, X); const cr = PHTree.cell(...(r() < 0.6 ? [1, 0] : [0, 1])), b = p.length / 3; col.set((s.ml || s.leaf)[Math.floor(r() * (s.ml || s.leaf).length)]).multiplyScalar(k * (1.5 + 0.9 * r())); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const dr = i * i * j * j * sz * 0.16; p.push(P.x + X.x * i * sz + Y.x * j * sz - N.x * dr, P.y + X.y * i * sz + Y.y * j * sz - N.y * dr - cy, P.z + X.z * i * sz + Y.z * j * sz - N.z * dr); n.push(N.x * 0.8 + w.x * 0.3, N.y * 0.8 + w.y * 0.3 + 0.15, N.z * 0.8 + w.z * 0.3); c.push(col.r, col.g, col.b); u.push(i < 0 ? cr[0] : cr[2], j < 0 ? cr[1] : cr[3]); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    for (let i = 0; i < 96; i++) { const t = i / 95, a = lerp(0.70, TAU - 0.70, r()), bk = clamp(-Math.cos(a), 0, 1), y = up + lerp(1.36 - 0.12 * bk * r(), 1.500, Math.pow(t, 0.8)); card(a, y, lerp(0.085, 0.052, t) * (0.8 + 0.5 * r()), lerp(0.55, 1.0, t)); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); G.setIndex(ix); G.computeBoundingSphere(); const none = new THREE.BufferGeometry(); none.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3)); return C[K] = { big: G, sm: none, hd: none };
  };
}

/* ---------- streets are washed at night: at dusk and early in the morning the road is still damp and gives the lamps back ---------- */
{
  const t0 = SoSky.tick; SoSky.tick = function (W) { const r = t0.apply(this, arguments); try { const q = SoCity.wetU && SoCity.wetU.uWetR; if (q && W && W.sora) { const h = Realism.hour, n = 1 - (this.day == null ? 1 : this.day); PHMovie.U.uRl.value = lerp(1.0, 0.97, smooth(clamp((PHSky.sun.dir.y - 0.28) / 0.45, 0, 1)) * (1 - n)); const dawn = smooth(clamp(1 - Math.abs(h - 6.6) / 2.2, 0, 1)); q.value = Math.max(q.value, 0.50 * smooth(clamp((n - 0.78) / 0.2, 0, 1)), 0.36 * dawn * (h < 7.4 ? 1 : 0.6)); } } catch (e) { void e; } return r; };
}
