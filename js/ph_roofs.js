'use strict';
/* ph_roofs.js: what stands and lies on a city roof. Every roof gets its own covering (tar, felt gone grey, a silver coat, gravel), pipes along the parapet, vents, a hatch,
   drains and machines that cool the floors below. Small things keep low; anything you could walk into is solid, in exactly the shape you see. Nothing stands in the middle. */
const PHRoofs = {
  C: ['#47443f', '#6f6b65', '#98958e', '#5f564d', '#7f786c', '#524e49'], n: 0,
  hash(P) { let h = 7; for (const p of P) h = (h * 31 + Math.round(p[0] * 3) * 17 + Math.round(p[1] * 3)) % 1000003; return Math.abs(h); },
  dress(B, P, y, r, cov) {
    const A = Math.abs(so_area(P)), m = so_mid(P); if (A < 70) return; const I = so_inset(P, 0.95); if (I.length < 3) return; const n = I.length, G = '#8b9093', D = '#5c6063'; this.n++;
    // a pipe or a cable tray along one or two sides, with feet and an elbow over the edge
    for (let k = 0, i = Math.floor(r() * n); k < (A > 260 ? 2 : 1); k++, i = (i + 1 + Math.floor(r() * (n - 1))) % n) {
      const a = I[i], b = I[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 6) continue; const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], s0 = 0.6 + r() * 1.2, s1 = L - 0.6 - r() * L * 0.35, p = s => [a[0] + u[0] * s, a[1] + u[1] * s], q0 = p(s0), q1 = p(s1), rd = r() < 0.5 ? 0.055 : 0.035, c = r() < 0.4 ? '#7c6a58' : G; B.bar('metal', [q0[0], y + 0.13, q0[1]], [q1[0], y + 0.13, q1[1]], rd, c, false, 5); if (r() < 0.6) { const o = [u[1] * -0.16, u[0] * 0.16]; B.bar('metal', [q0[0] + o[0], y + 0.12, q0[1] + o[1]], [q1[0] + o[0], y + 0.12, q1[1] + o[1]], 0.03, G, false, 4); } for (let s = s0 + 0.4; s < s1; s += 4.2) { const f = p(s); B.box('solid', f[0], y, f[1], 0.34, 0.09, 0.12, '#6b5a48', Math.atan2(-u[1], u[0]), 3); }
      B.bar('metal', [q1[0], y + 0.13, q1[1]], [q1[0], y - 0.02, q1[1]], rd, c, false, 5);
    } if (cov) return;
    // mushroom vents and plumbing stacks
    for (let i = 0, k = 2 + Math.floor(r() * 2) + (A > 300 ? 1 : 0); i < k; i++) { const e = I[Math.floor(r() * n)], t = 0.18 + r() * 0.30, x = lerp(e[0], m[0], t), z = lerp(e[1], m[1], t); if (Math.hypot(x - m[0], z - m[1]) < 4.2) continue; if (r() < 0.55) { B.cyl('metal', x, y, z, 0.05, 0.05, 0.34 + r() * 0.2, '#4c4a47', 6); B.cyl('metal', x, y, z, 0.15, 0.09, 0.05, '#3c3b39', 6, false); } else { B.cyl('metal', x, y, z, 0.10, 0.10, 0.22, G, 7, false); B.cyl('metal', x, y + 0.22, z, 0.19, 0.06, 0.10, '#a2a7a9', 8); } }
    // a hatch or a skylight, low
    if (r() < 0.6) { const e = I[Math.floor(r() * n)], x = lerp(e[0], m[0], 0.30), z = lerp(e[1], m[1], 0.30), ry = Math.atan2(P[1][0] - P[0][0], P[1][1] - P[0][1]); if (Math.hypot(x - m[0], z - m[1]) > 4.5) { B.box('solid', x, y, z, 1.15, 0.24, 0.95, '#7d7a74', ry, 3); B.box('metal', x, y + 0.24, z, 1.25, 0.05, 1.05, r() < 0.5 ? '#9aa0a3' : '#55707c', ry, 7); } }
    // machines: a cabinet with a fan on top, on two rails, near an edge and away from corners
    for (let i = 0, k = A > 170 ? 1 + Math.floor(r() * 2) + (A > 420 ? 1 : 0) : 0; i < k; i++) { const j = Math.floor(r() * n), a = I[j], b = I[(j + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 9) continue; const t = 0.28 + r() * 0.44, ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, big = r() < 0.4, w = big ? 1.9 : 1.0, d = big ? 1.1 : 0.95, h = big ? 1.25 : 0.9; let x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t); { let nx = -uz, nz = ux; if ((m[0] - x) * nx + (m[1] - z) * nz < 0) { nx = -nx; nz = -nz; } x += nx * d / 2; z += nz * d / 2; } if (Math.hypot(x - m[0], z - m[1]) < 5) continue; const ry = Math.atan2(-uz, ux), c = ['#c3c4c0', '#a7aba9', '#b8b2a4'][Math.floor(r() * 3)], cs = Math.cos(ry), sn = Math.sin(ry), W = (e, f) => [x + e * cs + f * sn, z - e * sn + f * cs];
      for (const f of [-d * 0.36, d * 0.36]) { const q = W(0, f); B.box('metal', q[0], y, q[1], w + 0.1, 0.10, 0.09, '#55585a', ry, 3); } B.box('metal', x, y + 0.10, z, w, h, d, c, ry, 3); B.box('metal', x, y + 0.10 + h * 0.18, z, w + 0.012, h * 0.62, d * 0.86, '#6d7274', ry, 1); for (const e of big ? [-w * 0.25, w * 0.25] : [0]) { const q = W(e, 0), R0 = Math.min(d, w / (big ? 2 : 1)) * 0.38; B.cyl('metal', q[0], y + 0.10 + h, q[1], R0, R0, 0.09, '#3f4446', 10); B.cyl('metal', q[0], y + 0.19 + h, q[1], R0 * 0.32, R0 * 0.32, 0.015, c, 6); } const K = [W(-w / 2, -d / 2), W(w / 2, -d / 2), W(w / 2, d / 2), W(-w / 2, d / 2)]; SoCity.solid(so_area(K) < 0 ? K.reverse() : K, y, y + 0.10 + h);
      const q = W(w * 0.5, 0), e = I[(j + 1) % n]; B.bar('metal', [q[0], y + 0.3, q[1]], [lerp(q[0], e[0], 0.25), y + 0.06, lerp(q[1], e[1], 0.25)], 0.035, D, false, 5); }
  }
};
{
  const f0 = SoMesh.prototype.flat; SoMesh.prototype.flat = function (mat, P, y, col, tile, far) {
    if (mat !== 'roof' || this !== SoCity.B || P.length < 3) return f0.apply(this, arguments); const h = PHRoofs.hash(P); if (y > 6) PHRoofs.Q.push([P, y - 0.02, mulberry32(h + 11)]); return f0.call(this, mat, P, y, PHRoofs.C[h % PHRoofs.C.length], tile, far);
  };
  /* once every wall stands: a roof with another storey on it only gets the pipes; home and the tower keep what they have */
  const u0 = SoMesh.prototype.flush; SoMesh.prototype.flush = function () {
    if (this === SoCity.B) for (const _ of SoCity.pre(this)) void _;
    return u0.apply(this, arguments);
  };
  SoCity.pre = function* (B) { const Q = PHRoofs.Q; if (!Q.length) return; const keep = SoCity.lots.filter(l => l.kind === 'loft' || l.kind === 'spire'); PHRoofs.Q = []; for (let i = 0; i < Q.length; i++) { if (i % 60 === 59) yield; const [P, y, r] = Q[i], m = so_mid(P); if (keep.some(l => so_in(l.P, m[0], m[1]))) continue; let cov = false; for (let k = i + 1; k < Math.min(Q.length, i + 4) && !cov; k++) { const q = so_mid(Q[k][0]); cov = Q[k][1] > y + 1 && so_in(P, q[0], q[1]); } try { PHRoofs.dress(B, P, y, r, cov); } catch (e) { if (!PHRoofs._w) { PHRoofs._w = 1; console.error(e); } } } };
}
PHRoofs.Q = [];
