'use strict';
/* ph_cars.js: cars are as solid as they look. Every kind of vehicle is measured once from its own bodywork: how wide it is at each height, and how high each
   spot on top of it is. That shape turns with the car, so you slide along the real door, stand on the real bonnet, boot and roof, and a shot past the wing goes past. */
const PHCar = {
  K: 0.05, UP: 28, kinds: {}, hit: null, O: [0, 0, 0, 0, 0],
  /* every panel, window, bumper and wheel of a kind of vehicle, nine numbers to a triangle */
  tris(type) {
    const tp = carTemplate(type), T = CAR_TYPES[type], L = [];
    for (const g of [tp.paint, tp.trim, tp.glass, tp.vx]) { if (!g || !g.attributes || !g.attributes.position) continue; const p = g.attributes.position.array, ix = g.index && g.index.array, n = ix ? ix.length : p.length / 3; for (let i = 0; i < n; i++) { const a = (ix ? ix[i] : i) * 3; L.push(p[a], p[a + 1], p[a + 2]); } }
    for (const w of tp.wheels || []) { const N = 18, a = w.x - (tp.tw || 0.2) / 2, b = w.x + (tp.tw || 0.2) / 2, r = T.wr, y = k => r + Math.cos(k / N * TAU) * r, z = k => w.z + Math.sin(k / N * TAU) * r; for (let k = 0; k < N; k++) { L.push(a, y(k), z(k), b, y(k), z(k), b, y(k + 1), z(k + 1), a, y(k), z(k), b, y(k + 1), z(k + 1), a, y(k + 1), z(k + 1)); for (const x of [a, b]) L.push(x, r, w.z, x, y(k), z(k), x, y(k + 1), z(k + 1)); } }
    return new Float32Array(L);
  },
  /* the measuring: half-width by height and length, height of the top by length and width, and where the nose and tail end at each height */
  make(type) {
    const A = this.tris(type), K = this.K, T = CAR_TYPES[type]; let hx = 0, hy = 0, hz = 0; for (let i = 0; i < A.length; i += 3) { hx = Math.max(hx, Math.abs(A[i])); hy = Math.max(hy, A[i + 1]); hz = Math.max(hz, Math.abs(A[i + 2])); }
    const m = Math.ceil(hz / K), nz = 2 * m + 1, z0 = -m * K, ny = Math.ceil(hy / K) + 1, nx = Math.ceil(hx / K) + 1, W = new Float32Array(ny * nz), H = new Float32Array(nx * nz).fill(-1), zf = new Float32Array(ny).fill(-99), zr = new Float32Array(ny).fill(99), E = [0, 0, 0, 0];
    for (let q = 0; q < A.length; q += 9) {
      const xa = A[q], ya = A[q + 1], za = A[q + 2], xb = A[q + 3], yb = A[q + 4], zb = A[q + 5], xc = A[q + 6], yc = A[q + 7], zc = A[q + 8];
      for (let e = 0; e < 3; e++) { const y1 = A[q + e * 3 + 1], z1 = A[q + e * 3 + 2], f = (e + 1) % 3, y2 = A[q + f * 3 + 1], z2 = A[q + f * 3 + 2], lo = Math.min(y1, y2), hi = Math.max(y1, y2), dy = y2 - y1; for (let b = Math.max(0, Math.floor(lo / K)); b < ny && b * K <= hi; b++) for (const y of [Math.max(lo, b * K), Math.min(hi, (b + 1) * K)]) { const z = Math.abs(dy) < 1e-6 ? z1 : z1 + (z2 - z1) * (y - y1) / dy; if (z > zf[b]) zf[b] = z; if (z < zr[b]) zr[b] = z; if (Math.abs(dy) < 1e-6) { if (z2 > zf[b]) zf[b] = z2; if (z2 < zr[b]) zr[b] = z2; } } }
      const j0 = Math.ceil((Math.min(za, zb, zc) - z0) / K - 1e-6), j1 = Math.floor((Math.max(za, zb, zc) - z0) / K + 1e-6);
      for (let j = Math.max(0, j0); j <= j1 && j < nz; j++) { if (!this.cut(A, q, z0 + j * K, E)) continue; const [x1, y1, x2, y2] = E, dy = y2 - y1; for (let b = Math.max(0, Math.floor(y1 / K)); b < ny && b * K <= y2; b++) { const u = dy < 1e-6 ? 0 : clamp((b * K - y1) / dy, 0, 1), v = dy < 1e-6 ? 1 : clamp(((b + 1) * K - y1) / dy, 0, 1), w = Math.max(Math.abs(x1 + (x2 - x1) * u), Math.abs(x1 + (x2 - x1) * v)), k = b * nz + j; if (w > W[k]) W[k] = w; } }
      const D = (xb - xa) * (zc - za) - (xc - xa) * (zb - za); if (Math.abs(D) < 1e-9) continue; const i1 = Math.min(nx - 1, Math.floor(Math.max(xa, xb, xc) / K + 1e-6));
      for (let i = Math.max(0, Math.ceil(Math.min(xa, xb, xc) / K - 1e-6)); i <= i1; i++) for (let j = Math.max(0, j0); j <= j1 && j < nz; j++) { const x = i * K - xa, z = z0 + j * K - za, u = (x * (zc - za) - (xc - xa) * z) / D, v = ((xb - xa) * z - x * (zb - za)) / D; if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue; const y = ya + (yb - ya) * u + (yc - ya) * v, k = i * nz + j; if (y > H[k]) H[k] = y; }
    }
    const S = { type, T, A, nx, ny, nz, z0, W, H, zf, zr, P: [], hx, hy, hz, rad: Math.hypot(hx, hz), bot: 0.16 }, B = this.outline(S, 6); S.base = B; S.hull = this.convex(B.P);
    // wing mirrors are for looking in, not for standing on
    if (!T.bike) for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (H[i * nz + j] >= 0 && i * K > S.ow[j] + 0.03) H[i * nz + j] = -1;
    return S;
  },
  /* where a flat cut across the car at this z meets one triangle: x, y low end, x, y high end */
  cut(A, q, z, E) { let n = 0; for (let e = 0; e < 3; e++) { const a = q + e * 3, b = q + (e + 1) % 3 * 3, za = A[a + 2] - z, zb = A[b + 2] - z; if (za * zb > 0 || za === zb) continue; const t = za / (za - zb), x = A[a] + (A[b] - A[a]) * t, y = A[a + 1] + (A[b + 1] - A[a + 1]) * t; if (!n) { E[0] = E[2] = x; E[1] = E[3] = y; } else { if (y < E[1]) { E[0] = x; E[1] = y; } if (y > E[3] || (n === 1 && y === E[3])) { E[2] = x; E[3] = y; } } n++; } return n > 1; },
  wide(A, z, lo, hi) { let w = 0; const E = [0, 0, 0, 0]; for (let q = 0; q < A.length; q += 9) { if ((A[q + 2] < z && A[q + 5] < z && A[q + 8] < z) || (A[q + 2] > z && A[q + 5] > z && A[q + 8] > z) || !this.cut(A, q, z, E) || E[3] < lo || E[1] > hi) continue; const d = E[3] - E[1], at = y => Math.abs(d < 1e-6 ? E[0] : E[0] + (E[2] - E[0]) * (clamp(y, E[1], E[3]) - E[1]) / d); w = Math.max(w, at(lo), at(hi)); } return w; },
  /* the outline seen from above of whatever stands between this height and a person's height above it */
  outline(S, b) {
    b = clamp(b, 0, S.ny); if (S.P[b] !== undefined) return S.P[b]; const { nz, ny, W, z0 } = S, K = this.K, w = new Float32Array(nz), hi = Math.min(ny, b + this.UP); let f = -99, r = 99; for (let q = b; q < hi; q++) { f = Math.max(f, S.zf[q]); r = Math.min(r, S.zr[q]); for (let j = 0; j < nz; j++) { const v = W[q * nz + j]; if (v > w[j]) w[j] = v; } } if (f - r < 0.04) return S.P[b] = null;
    const j0 = Math.ceil((r - z0) / K - 1e-6), j1 = Math.floor((f - z0) / K + 1e-6), o = w.slice(), L = 6;
    if (!S.T.bike && j1 - j0 > L) { o.fill(0); for (let s = j0; s + L <= j1; s++) { let m = 9; for (let j = s; j <= s + L; j++) if (w[j] < m) m = w[j]; for (let j = s; j <= s + L; j++) if (m > o[j]) o[j] = m; } } if (b === 6) S.ow = o;
    const lo = b * K, top = hi * K, wr = Math.min(this.wide(S.A, r + 0.012, lo, top), j0 <= j1 ? o[j0] + 0.03 : 9), wf = Math.min(this.wide(S.A, f - 0.012, lo, top), j0 <= j1 ? o[j1] + 0.03 : 9), P = [[Math.max(0.03, wr), r]]; for (let j = j0; j <= j1; j++) { const z = z0 + j * K; if (z - r > 0.006 && f - z > 0.006) P.push([Math.max(0.03, o[j]), z]); } P.push([Math.max(0.03, wf), f]);
    const Q = this.thin(P, 0.004); return S.P[b] = PHPrism.make([...Q, ...Q.slice().reverse().map(p => [-p[0], p[1]])], 0, 1);
  },
  thin(P, e) { if (P.length < 3) return P; const a = P[0], b = P[P.length - 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1; let m = 0, k = 0; for (let i = 1; i < P.length - 1; i++) { const d = Math.abs((P[i][0] - a[0]) * dz - (P[i][1] - a[1]) * dx) / L; if (d > m) { m = d; k = i; } } return m <= e ? [a, b] : [...this.thin(P.slice(0, k + 1), e).slice(0, -1), ...this.thin(P.slice(k), e)]; },
  convex(P) { const Q = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), x = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), h = L => { const r = []; for (const p of L) { while (r.length > 1 && x(r[r.length - 2], r[r.length - 1], p) <= 1e-5) r.pop(); r.push(p); } r.pop(); return r; }; return [...h(Q), ...h(Q.reverse())]; },
  of(c) { if (c.isCraft || !c.tp || !c.type) return null; let S = this.kinds[c.type]; if (S === undefined) { try { S = this.make(c.type); } catch (e) { console.error(e); S = null; } this.kinds[c.type] = S; } return S; },
  /* height of the bodywork over a spot, in the car's own space, or -1 where there is no car */
  top(S, x, z) { const K = this.K; x = Math.abs(x) / K; z = (z - S.z0) / K; const i = Math.floor(x), j = Math.floor(z), nz = S.nz, H = S.H; if (i >= S.nx || j < 0 || j >= nz) return -1; const u = x - i, v = z - j; let w = 0, s = 0, h = H[i * nz + j], k = (1 - u) * (1 - v); if (h >= 0) { w += k; s += h * k; } if (j + 1 < nz) { h = H[i * nz + j + 1]; k = (1 - u) * v; if (h >= 0) { w += k; s += h * k; } } if (i + 1 < S.nx) { h = H[(i + 1) * nz + j]; k = u * (1 - v); if (h >= 0) { w += k; s += h * k; } if (j + 1 < nz) { h = H[(i + 1) * nz + j + 1]; k = u * v; if (h >= 0) { w += k; s += h * k; } } } return w > 0.02 ? s / w : -1; },
  /* the body leans on its springs, and so does whoever stands on it */
  lean(c, x, z) { return c.body && !c.T.bike ? c.body.position.y - z * (c.sp || 0) + x * (c.sr || 0) : 0; }
};
{
  const old = { groundAt: CarShape.groundAt, resolve: CarShape.resolve, topAt: CarShape.topAt }, O = PHCar.O, FLIP = 0.24;
  /* pushed out of the real side of the car */
  CarShape.resolve = function (e, c) {
    if (c.disposed || (e === Player && OpenWorld.car === c)) return; const S = PHCar.of(c); if (!S) return old.resolve.apply(this, arguments); const dx = e.pos.x - c.pos.x, dz = e.pos.z - c.pos.z, R = e.R, q = S.rad + R; if (dx * dx + dz * dz > q * q) return;
    const f = e.pos.y - c.y; if (f + e.H <= S.bot || f >= S.hy - 0.3) return; const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw), x = dx * cs - dz * sn, z = dx * sn + dz * cs; if (Math.abs(x) > S.hx + R || Math.abs(z) > S.hz + R) return;
    let P = S.base; if (c.flipped) { if (f >= S.T.h - FLIP - 0.37) return; } else P = PHCar.outline(S, Math.ceil((f + 0.37 - PHCar.lean(c, x, z)) / PHCar.K - 0.01)); if (!P) return;
    const i = PHPrism.in(P, x, z); PHPrism.near(P, x, z, O); const d = Math.sqrt(O[0]); if (!i && d >= R) return; const k = d > 1e-5 ? (i ? -1 : 1) / d : 0, nx = k ? (x - O[1]) * k : O[3], nz = k ? (z - O[2]) * k : O[4], X = O[1] + nx * R, Z = O[2] + nz * R;
    e.pos.x = c.pos.x + X * cs + Z * sn; e.pos.z = c.pos.z - X * sn + Z * cs; if (e === Player) { const h = PHCar.hit || (PHCar.hit = { x: 0, z: 0, c: null }); h.x = nx * cs + nz * sn; h.z = -nx * sn + nz * cs; h.c = c; }
  };
  /* what your feet find: the panel under you, or the edge you are just over */
  CarShape.groundAt = function (c, x, z, k, yMax) {
    if (c.disposed) return null; const S = PHCar.of(c); if (!S) return old.groundAt.apply(this, arguments); const dx = x - c.pos.x, dz = z - c.pos.z; if (dx * dx + dz * dz > (S.rad + k) * (S.rad + k)) return null; const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw), X = dx * cs - dz * sn, Z = dx * sn + dz * cs; if (Math.abs(X) > S.hx + k || Math.abs(Z) > S.hz + k) return null;
    if (c.flipped) { const y = c.y + S.T.h - FLIP; return y <= yMax && PHPrism.in(S.base, X, Z) ? y : null; } if (c.air && Math.abs(c.pitch) + Math.abs(c.roll) > 0.5) return null;
    const L = c.y + PHCar.lean(c, X, Z); let h = PHCar.top(S, X, Z), m = -1; if (h >= 0 && L + h > yMax) h = -1; const r = Math.min(k, 0.12); for (let i = 0; i < 4; i++) { const t = PHCar.top(S, X + (i === 0 ? r : i === 1 ? -r : 0), Z + (i === 2 ? r : i === 3 ? -r : 0)); if (t > m && L + t <= yMax) m = t; } if (m >= 0 && (h < 0 || m - h > 0.2)) h = m; return h < 0 ? null : L + h;
  };
  CarShape.topAt = function (c, x, z) { const S = c.disposed ? null : PHCar.of(c); if (!S) return old.topAt.apply(this, arguments); const l = c.local({ x, z }), h = PHCar.top(S, l.x, l.z); return h < 0 ? null : c.y + h; };
}
