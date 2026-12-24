'use strict';
/* ph_people.js: real heads. Skin, brows and hair come from photographs; jaws open and lids close by moving the actual skin. */
{
  const dec = (s, T) => { const b = atob(s), n = b.length, u = new Uint8Array(n); for (let i = 0; i < n; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
  const D = { uv: dec(PH_H.uv, Uint16Array), vm: dec(PH_H.vm, Uint16Array), ix: dec(PH_H.ix, Uint16Array), id: {}, hair: {} };
  const ID = i => D.id[i] || (D.id[i] = (q => ({ g: q.g, p: dec(q.p, Int16Array), n: dec(q.n, Int8Array), j: dec(q.j, Int16Array), b: dec(q.b, Int16Array), e: q.e, c: q.c, s: q.s }))(PH_H.id[i]));
  const HR = k => D.hair[k] || (D.hair[k] = (q => ({ r: dec(q.r, Uint16Array), w: dec(q.w, Int16Array), o: dec(q.o, Int16Array), v: dec(q.v, Uint16Array), u: dec(q.u, Uint16Array), x: dec(q.x, Uint16Array) }))(PH_H.hair[k]));
  const CUT = { spiky: 'short03', fringe: 'short02', side: 'short01', slick: 'short04', curl: 'afro01', long: 'long01', bob: 'bob02', pony: 'ponytail01', bun: 'bun', mohawk: 'short04' }, FAR = 4;
  const P = SoPeople; PH.heads = { ID, CUT };
  /* light, tan or dark skin, and age, choose the face */
  P.faceOf = (g, skin, key, old) => { const c = new THREE.Color(skin), L = c.r * 0.3 + c.g * 0.6 + c.b * 0.1, o = g === 'f' ? 5 : 0; if (L < 0.17) return o + 2; if (old) return o + 4; const k = Math.floor(key * 3.999); return o + (k < 1 ? 0 : k < 2 ? 1 : k < 3 ? 3 : L > 0.5 ? 0 : 4); };
  const h0 = P.head, r0 = P.hair, d0 = P.dress, m0 = P.mat, w0 = P.weigh;
  const blank = () => ({ p: [], n: [], c: [], u: [], w: [], t: [], P: [], ix: [], d: [] });
  P.head = function (g, F, q) {
    if (F.fid == null || q > FAR) return h0.call(this, g, F, q); const R = this.bind(g), y0 = R.J.head[1] - 1.5, H = ID(F.fid), o = blank(), n = D.vm.length, cx = (F.fid % 5), cy = Math.floor(F.fid / 5);
    for (let i = 0; i < n; i++) { const v = D.vm[i] * 3, x = H.p[v] / 16000, y = H.p[v + 1] / 16000 + y0, z = H.p[v + 2] / 16000, u = D.uv[i * 2] / 65535, w = D.uv[i * 2 + 1] / 65535; o.p.push(x, y, z); o.n.push(H.n[v] / 127, H.n[v + 1] / 127, H.n[v + 2] / 127); const inn = w > 0.94 && u > 0.55 ? 0.35 : 1; o.c.push(inn, inn, inn); o.u.push((cx + u) / 5, 1 - (cy + w) / 2); o.t.push(0); o.P.push(12); o.d.push(H.j[v] / 200000, H.j[v + 1] / 200000, H.j[v + 2] / 200000, H.b[v] / 800000, H.b[v + 1] / 800000, H.b[v + 2] / 800000); const a = o.w.length; this.weigh(R.J, x, y, z, y > 1.525 + y0 ? 'head' : null, o.w); if (y > 1.505 + y0 && y <= 1.525 + y0) { const k = (y - y0 - 1.505) / 0.02; let m = 0; for (let j = 1; j < 4; j++) if (o.w[a + 4 + j] < o.w[a + 4 + m]) m = j; for (let j = 0; j < 4; j++) o.w[a + 4 + j] *= 1 - k; o.w[a + 4 + m] = k; o.w[a + m] = 4; } }
    o.ix = Array.from(D.ix); for (let i = 0; i < n; i++) { const y = o.p[i * 3 + 1] - y0; if (y > 1.5) continue; const x = o.p[i * 3], z = o.p[i * 3 + 2] + 0.012, r = Math.hypot(x, z), m = 0.054 + Math.max(0, y - 1.455) * 0.75; if (r > m) { o.p[i * 3] = x * m / r; o.p[i * 3 + 2] = z * m / r - 0.012; } }
    const Sd = SoSDF, L = [o, this.build(R, (x, y, z) => Sd.u(Sd.ell(x, y, z, [0, 1.405 + y0, -0.012], [0.098, 0.05, 0.068]), Sd.cap(x, y, z, [0, 1.42 + y0, -0.016], [0, 1.49 + y0, -0.012], 0.044, 0.036), 0.03), [-0.12, 1.34 + y0, -0.1, 0.12, 1.54 + y0, 0.08], 0.011, 0, { aoR: 0.03 })]; for (const s of [-1, 1]) { const E = this.eye(R, [s * H.e[0], H.e[1] + y0, H.e[2] - 0.0009], H.e[3] * 0.955); for (let i = 0; i < E.P.length; i++) if (E.P[i] === 8 || E.P[i] === 0) E.P[i] = 13; L.push(E); } return L;
  };
  P.hairFor = function (g, st, q, fid) {
    if (st === 'bald' || st === 'buzz') return []; const C = HR(CUT[st] || 'short01'), H = ID(fid), R = this.bind(g), y0 = R.J.head[1] - 1.5, n = C.r.length / 3, X = new Float32Array(n * 3), S = H.s, o = blank();
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { let a = 0; for (let j = 0; j < 3; j++) a += H.p[C.r[i * 3 + j] * 3 + k] / 16000 * C.w[i * 3 + j] / 8000; X[i * 3 + k] = a + C.o[i * 3 + k] / 20000 * S[k]; }
    const m = C.v.length, N = new Float32Array(n * 3), A = V3(), B = V3(), E = V3(); for (let i = 0; i < C.x.length; i += 3) { const a = C.v[C.x[i]] * 3, b = C.v[C.x[i + 1]] * 3, c = C.v[C.x[i + 2]] * 3; A.set(X[b] - X[a], X[b + 1] - X[a + 1], X[b + 2] - X[a + 2]); B.set(X[c] - X[a], X[c + 1] - X[a + 1], X[c + 2] - X[a + 2]); E.crossVectors(A, B); for (const v of [a, b, c]) { N[v] += E.x; N[v + 1] += E.y; N[v + 2] += E.z; } }
    for (let i = 0; i < m; i++) { const v = C.v[i] * 3, x = X[v], y = X[v + 1], z = X[v + 2]; A.set(N[v], N[v + 1], N[v + 2]).normalize(); B.set(x, y - 1.655, z + 0.012).normalize(); if (A.dot(B) < 0) A.negate(); A.multiplyScalar(0.5).add(B.multiplyScalar(0.7)).normalize(); const dp = Math.hypot(x / 0.088, (y - 1.66) / 0.105, (z + 0.012) / 0.108), k = clamp(0.62 + (dp - 0.92) * 1.6, 0.5, 1); o.p.push(x, y + y0, z); o.n.push(A.x, A.y, A.z); o.c.push(k, k, k); o.u.push(C.u[i * 2] / 65535, 1 - C.u[i * 2 + 1] / 65535); o.t.push(0); o.P.push(14); o.d.push(0, 0, 0, 0, 0, 0); if (y < 1.5) this.weigh(R.J, x, y + y0, z, y > 1.44 ? 'neck' : 'chest', o.w); else this.weigh(R.J, x, y + y0, z, 'head', o.w); }
    o.ix = Array.from(C.x); return [o];
  };
  /* geometry: same as before, with the hair fitted to the face that wears it */
  P.geometry = function (s) {
    const q = s.q, F = s.face || {}, near = F.fid != null && q <= FAR, fk = near ? 'P' + F.fid : JSON.stringify(Object.assign({}, F, { fid: undefined })), k = [s.g, s.hair, s.top, s.legs, s.shoes, (s.ex || []).join('+'), fk, q, s.glove ? 1 : 0].join('|'); let g = this.geo.get(k); if (g) return g; const S = (n, f) => this.shell([s.g, n, q].join('|'), f), hat = (s.ex || []).some(e => /cap|beanie|helmet/.test(e));
    const L = [...S('h' + fk, () => this.head(s.g, F, q)), ...(hat && !/long|bob|pony|bun/.test(s.hair) ? [] : S('r' + s.hair + (near ? F.fid : ''), () => near ? this.hairFor(s.g, s.hair, q, F.fid) : this.hair(s.g, s.hair, q))), ...S('d' + (s.glove ? 1 : 0), () => this.hands(s.g, q, s.glove)), ...S('t' + s.top, () => this.top(s.g, s.top, q)), ...S('l' + s.legs, () => this.legs(s.g, s.legs, q)), ...S('s' + s.shoes, () => this.shoes(s.g, s.shoes, q))]; for (const e of s.ex || []) L.push(...S('e' + e, () => this.extra(s.g, e, q)));
    g = this.join(L); const n = g.attributes.position.count, J = new Float32Array(n * 3), B = new Float32Array(n * 3); let o = 0; for (const x of L) { if (!x) continue; const m = x.p.length / 3; if (x.d) for (let i = 0; i < m; i++) for (let k2 = 0; k2 < 3; k2++) { J[(o + i) * 3 + k2] = x.d[i * 6 + k2]; B[(o + i) * 3 + k2] = x.d[i * 6 + 3 + k2]; } o += m; } g.setAttribute('aJ', new THREE.BufferAttribute(J, 3)); g.setAttribute('aB', new THREE.BufferAttribute(B, 3)); g.userData.spec = k; this.geo.set(k, g); return g;
  };
  P.mat = function (pal, eye) {
    const fid = P._fid;
    const m = m0.call(this, pal, eye), u = m.userData.u; u.tSkin = { value: PH.tex('skin', true, { clamp: 1 }) }; u.tHair = { value: PH.tex('hair', false, { clamp: 1 }) }; u.tCl = { value: PH.tex('concN', false) }; u.uRest = { value: fid >= 5 ? 0.40 : 0.24 }; { const h = u.uPal.value[6], q = {}; h.getHSL(q); if (q.s > 0.55 && q.l > 0.12) h.lerp(new THREE.Color(0.17, 0.062, 0.022), 0.8); } if (fid != null) { const c = new THREE.Color(ID(fid).c); u.uPal.value[0].copy(c).multiplyScalar(fid % 5 === 2 ? 1.0 : 0.70); } m.side = THREE.DoubleSide; const b0 = m.onBeforeCompile;
    m.onBeforeCompile = sh => {
      b0.call(m, sh); sh.vertexShader = sh.vertexShader.replace('attribute float aP, aT;', 'attribute float aP, aT; attribute vec3 aJ, aB; uniform float uOpen, uRest;').replace('vPart = aP;', 'transformed += aJ * uTalk * 0.42 + aB * (uRest + (1.0 - uRest) * (1.0 - uOpen)); vPart = aP;');
      sh.fragmentShader = sh.fragmentShader.replace('uniform vec3 uPal[12]', 'uniform sampler2D tSkin, tHair, tCl; float phSk, phCl; uniform vec3 uPal[12]').replace('int pi = int(vPart + 0.5); vec3 pc = uPal[pi];', 'int pi = int(vPart + 0.5); phSk = 0.0; phCl = 0.0; vec3 pc = uPal[pi > 11 ? 0 : pi];')
        .replace('if (pi == 0) {', `if (pi == 12) { vec3 sk = texture2D(tSkin, vUv).rgb; float L = dot(sk, vec3(0.33)); sk = mix(vec3(L), sk, 1.08) * (1.0 - 0.22 * smoothstep(0.45, 0.8, L)); pc = sk * vColor * 0.86 * mix(1.55, 1.0, smoothstep(0.04, 0.30, L)); soRgh = clamp(0.56 - 0.12 * soN(vBp.xy * 60.0) + 0.05 * soN(vBp.xy * 900.0 + vBp.z * 700.0), 0.3, 0.8); phSk = 1.0; }
else if (pi == 13) { vec2 e = vUv - uLook * 0.16; float r = length(e); vec3 w = vec3(0.60, 0.565, 0.54) * (1.0 - 0.42 * smoothstep(0.35, 0.95, length(vUv))); w = mix(w, vec3(0.50, 0.24, 0.20), smoothstep(0.55, 0.95, abs(vUv.x)) * 0.35); float an = atan(e.y, e.x); vec3 ir = uEyeC * (1.1 + 2.6 * smoothstep(0.17, 0.44, r) * (0.4 + 0.6 * soN(vec2(an * 14.0, r * 6.0)))); w = mix(w, ir, smoothstep(0.50, 0.45, r)); w = mix(w, uEyeC * 0.10, smoothstep(0.36, 0.47, r) * smoothstep(0.52, 0.46, r) * 0.8); w = mix(w, vec3(0.006), smoothstep(0.20, 0.17, r)); w *= mix(1.0, 0.30, smoothstep(0.10, 0.48, vUv.y)); w *= mix(1.0, 0.72, smoothstep(-0.12, -0.42, vUv.y)); w += vec3(0.7) * smoothstep(0.075, 0.045, length(vUv - vec2(0.15, 0.17))); pc = w; soRgh = 0.06; }
else if (pi == 14) { vec4 hr = texture2D(tHair, vUv); if (hr.a < 0.36) discard; float L = hr.g; pc = (uPal[6] + 0.006) * (0.42 + 1.75 * L * L) * vColor; soRgh = 0.46; phCl = -1.0; }
else if (pi == 0) {`)
        .replace('soRgh = pi == 4 || pi == 5 ? 0.62 : 0.93;', 'soRgh = pi == 4 || pi == 5 ? 0.6 : 0.9; phCl = pi == 4 || pi == 5 ? 0.3 : 1.0;')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if (phCl < -0.5) normal = normalize(vNormal);
{ float D = distance(vSoW, cameraPosition), nr = 1.0 - smoothstep(2.0, 9.0, D); if (nr > 0.01 && (phCl > 0.0 || phSk > 0.5)) { // folds you can see in cloth, pores in skin
  vec3 q = vBp; float a = phCl > 0.0 ? 1.0 : 0.0; vec2 s1 = vec2(q.x * 26.0 + q.y * 9.0 + q.z * 13.0, q.y * 7.0 - q.x * 5.0 + q.z * 6.0); float e = 0.05; float f0 = soN(s1) + 0.5 * soN(s1 * 2.3 + 7.0), fx = soN(s1 + vec2(e, 0.0)) + 0.5 * soN((s1 + vec2(e, 0.0)) * 2.3 + 7.0), fy = soN(s1 + vec2(0.0, e)) + 0.5 * soN((s1 + vec2(0.0, e)) * 2.3 + 7.0); vec3 g = vec3((f0 - fx) / e, (f0 - fy) / e, 0.0) * 0.085 * a;
  vec2 s2 = phSk > 0.5 ? q.xy * 1500.0 + q.z * 900.0 : vec2(q.x + q.z, q.y) * 1100.0; float mn = 1.0 - smoothstep(0.6, 2.2, D); g.xy += (vec2(soN(s2), soN(s2 + 19.0)) - 0.5) * mn * (phSk > 0.5 ? 0.16 : 0.42 * phCl); normal = normalize(normal + (g.x * normalize(dFdx(vViewPosition) + 1e-6) * -0.0 + vec3(g.x, g.y, 0.0)) * nr); } }`)
        .replace('uRimC * fr *', 'uRimC * fr * 0.55 *');
    }; m.customProgramCacheKey = () => 'phBody'; return m;
  };
  P.dress = function (hum, s) {
    if (!s.face || s.face.fid == null) { const F = s.face || {}, k = (new THREE.Color(s.pal[1]).getHex() * 0.61803 + new THREE.Color(s.pal[6]).getHex() * 0.3247) % 1, hc = new THREE.Color(s.pal[6]), grey = Math.abs(hc.r - hc.b) < 0.05 && hc.g > 0.2; s = Object.assign({}, s, { face: Object.assign({}, F, { fid: F.id != null ? F.id : P.faceOf(s.g, s.pal[0], k, grey) }) }); }
P._fid = s.face.fid; try { return d0.call(this, hum, s); } finally { P._fid = null; }
  };
}
