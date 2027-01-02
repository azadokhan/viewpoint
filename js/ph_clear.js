'use strict';
/* ph_clear.js: what the city has standing on a roof makes way for what you build there. Put a floor, a wall or a bed where a cooling machine, a planter, a hedge or a small stair house stands and it
   is gone, the whole thing, and it does not stick out of your living room. Take yours away again, or give the plot up, and it comes back. Nothing is saved: it follows from the list of what
   stands on the plot, so your friends see the same.
   The city is a few very long lists of triangles on the graphics chip (ph_fast.js). Here the ones of a roof are read back once, and those in the way are folded up to nothing. */
const PHClear = {
  N: 272, C: 0.25, P: new Map(), wait: 0,
  /* something small that stands on this roof, no wall and no storey of a house */
  junk(s, b) { if (s.hedge || s.car || s.thing) return false; const o = s.jk; if (o) return true; const w = s.max.x - s.min.x, d = s.max.z - s.min.z, h = s.max.y - s.min.y; return s.min.y > b.y - 0.7 && s.min.y < b.y + 5 && s.max.y > b.y + 0.03 && s.max.y < b.y + 7 && h < 6 && w < 7 && d < 7 && w * d < 26 && !s.pr; },
  /* where something stands: [x, z, half width, half depth, cos, sin, from, to] in metres above the roof */
  foot(b, e) {
    const D = PHBase.D[e[0]], y = e[4] || 0; if (!D) return null; if (!D.mk) return [b.x + e[1], b.z + e[2], D.r * 0.7, D.r * 0.7, 1, 0, y + 0.35, y + 2.2, 1]; const p = PHMake.parts(e[0], e[5] | 0), lo = p.lo, hi = p.hi, c = Math.cos(e[3]), s = Math.sin(e[3]), f = PHBuild.F[e[0]], mx = (lo.x + hi.x) / 2, mz = (lo.z + hi.z) / 2; if (f === 'l') return null;
    return [b.x + e[1] + mx * c + mz * s, b.z + e[2] - mx * s + mz * c, Math.max(0.14, (hi.x - lo.x) / 2 - 0.02), Math.max(0.14, (hi.z - lo.z) / 2 - 0.02), c, s, f ? y - 0.1 : y + 0.1, y + (f === 'f' ? 2.6 : Math.max(0.5, hi.y))];
  },
  bits(a, b) { const i = clamp(Math.floor(a / 0.5), 0, 31), j = clamp(Math.ceil(b / 0.5) - 1, 0, 31); let m = 0; for (let k = i; k <= j; k++) m |= 1 << k; return m; },
  paint(m, b, F, g = 0) { const N = this.N, C = this.C, h = N * C / 2, R0 = Math.hypot(F[2], F[3]) + g, X = F[0] - b.x + h, Z = F[1] - b.z + h, w = this.bits(F[6], F[7]), x1 = Math.min(N - 1, Math.floor((X + R0) / C)), z1 = Math.min(N - 1, Math.floor((Z + R0) / C)); for (let i = Math.max(0, Math.floor((X - R0) / C)); i <= x1; i++) for (let j = Math.max(0, Math.floor((Z - R0) / C)); j <= z1; j++) { const x = (i + 0.5) * C - X, z = (j + 0.5) * C - Z; if (Math.abs(x * F[4] - z * F[5]) <= F[2] + g && Math.abs(x * F[5] + z * F[4]) <= F[3] + g) m[j * N + i] |= w; } },
  at(m, b, x, z) { const N = this.N, h = N * this.C / 2, i = Math.floor((x - b.x + h) / this.C), j = Math.floor((z - b.z + h) / this.C); return i < 0 || j < 0 || i >= N || j >= N ? 0 : m[j * N + i]; },
  /* every small thing of the city on this roof, and every triangle of it */
  read(b, W) {
    const Z = { b, W, k: b.x + ',' + b.y + ',' + b.z, J: [], T: [], M: [] }, R1 = PHBase.R + 3, seen = new Set(); for (let x = -R1; x <= R1; x += 6) for (let z = -R1; z <= R1; z += 6) for (const s of W.grid.near(b.x + x, b.z + z, 4.3)) { if (seen.has(s)) continue; seen.add(s); if (this.junk(s, b) && Math.hypot((s.min.x + s.max.x) / 2 - b.x, (s.min.z + s.max.z) / 2 - b.z) < R1) Z.J.push(s); }
    Z.T = PHTree.T.filter(t => t.base == null && Math.hypot(t.x - b.x, t.z - b.z) < R1 && t.y > b.y - 1 && t.y < b.y + 4);
    const gl = R.renderer.getContext(), C = SoCells.C; if (!C || W !== SoCity.W || !gl.getBufferSubData) return Z; const y0 = b.y + 0.07, y1 = b.y + 15.5;
    for (const m of SoCells.all) {
      const g = m.geometry; if (!g.gbI || !g.gbP || /^(road|walk|grass|mark)$/.test(m.soM)) continue; const E = m.soE, big = m.soB === 4, I = [], O = [], V = []; gl.bindBuffer(gl.COPY_READ_BUFFER, g.gbI); const L = []; let lo = 1e9, hi = -1;
      for (let i = 0; i < E.n; i++) { const c = E.c[i]; if (E.y[i] < y0 || C.x1[c] < b.x - R1 || C.x0[c] > b.x + R1 || C.z1[c] < b.z - R1 || C.z0[c] > b.z + R1 || C.x1[c] - C.x0[c] > 150) continue; const a = new (big ? Uint32Array : Uint16Array)(E.k[i]); gl.getBufferSubData(gl.COPY_READ_BUFFER, E.s[i] * m.soB, a); L.push([E.s[i], a]); }
      if (!L.length) { gl.bindBuffer(gl.COPY_READ_BUFFER, null); continue; }
      /* the corners lie close together in the list, but not in one piece: blocks of four thousand, each read once */
      gl.bindBuffer(gl.COPY_READ_BUFFER, g.gbP); const B = new Map(), K = 4096, n = gl.getBufferParameter(gl.COPY_READ_BUFFER, gl.BUFFER_SIZE) / 12, at = v => { const k = v >> 12; let q = B.get(k); if (!q) { q = new Float32Array(Math.min(K, n - k * K) * 3); gl.getBufferSubData(gl.COPY_READ_BUFFER, k * K * 12, q); B.set(k, q); } return q; };
      for (const [s, a] of L) for (let t = 0; t < a.length; t += 3) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, yy = 0, my = -1e9; for (let j = 0; j < 3; j++) { const v = a[t + j], q = at(v), o = (v & 4095) * 3, x = q[o], y = q[o + 1], z = q[o + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; yy += y / 3; if (y > my) my = y; } const x = (x0 + x1) / 2, z = (z0 + z1) / 2; if (my < y0 || yy > y1 || x1 - x0 > 6.5 || z1 - z0 > 6.5 || Math.hypot(x - b.x, z - b.z) > R1) continue; I.push(s + t); O.push(a[t], a[t + 1], a[t + 2]); V.push(x, yy - b.y, z); }
      gl.bindBuffer(gl.COPY_READ_BUFFER, null); if (I.length) Z.M.push({ g, big, I: Uint32Array.from(I), O: Uint32Array.from(O), V: Float32Array.from(V), off: new Uint8Array(I.length) }); void lo; void hi;
    } return Z;
  },
  /* fold up what is in the way, unfold what is not any more */
  set(Z, L) {
    const b = Z.b, m = new Uint32Array(this.N * this.N), F = []; for (const e of L) { const f = this.foot(b, e); if (f) { F.push(f); if (!f[8]) this.paint(m, b, f); } }
    for (const s of Z.J) {
      const o = s.jk || { y0: s.min.y, y1: s.max.y, Z }, lo = o.y0 - b.y, hi = o.y1 - b.y; let hit = 0; for (const f of F) { if (f[6] >= hi - 0.04 || f[7] <= lo + 0.05) continue; /* does it touch? */ const mx = clamp(f[0], s.min.x, s.max.x), mz = clamp(f[1], s.min.z, s.max.z); for (const [x, z] of [[mx, mz], [(s.min.x + s.max.x) / 2, (s.min.z + s.max.z) / 2], [s.min.x, s.min.z], [s.max.x, s.min.z], [s.min.x, s.max.z], [s.max.x, s.max.z], [s.min.x, mz], [s.max.x, mz], [mx, s.min.z], [mx, s.max.z]]) { const u = x - f[0], v = z - f[1]; if (Math.abs(u * f[4] - v * f[5]) < f[2] - 0.05 && Math.abs(u * f[5] + v * f[4]) < f[3] - 0.05) { hit = 1; break; } } if (hit) break; }
      if (hit) { this.paint(m, b, [(s.min.x + s.max.x) / 2, (s.min.z + s.max.z) / 2, (s.max.x - s.min.x) / 2, (s.max.z - s.min.z) / 2, 1, 0, Math.max(0, lo), hi + 1.6], 0.22); if (!s.jk) { s.jk = o; s.min.y = -998; s.max.y = -997; } } else if (s.jk && o.Z === Z) { s.min.y = o.y0; s.max.y = o.y1; s.jk = null; }
    }
    const gl = R.renderer.getContext(), z = new Uint32Array(3), z2 = new Uint16Array(3), w4 = new Uint32Array(3), w2 = new Uint16Array(3); let n = 0; for (const q of Z.M) { let on = 0; for (let i = 0; i < q.I.length; i++) { const y = q.V[i * 3 + 1], k = this.at(m, b, q.V[i * 3], q.V[i * 3 + 2]) >>> Math.min(31, Math.max(0, Math.floor(y / 0.5))) & 1; if (k === q.off[i]) continue; if (!on) { on = 1; gl.bindBuffer(gl.COPY_WRITE_BUFFER, q.g.gbI); } q.off[i] = k; n++; const w = q.big ? w4 : w2; for (let j = 0; j < 3; j++) w[j] = q.O[i * 3 + j]; gl.bufferSubData(gl.COPY_WRITE_BUFFER, q.I[i] * (q.big ? 4 : 2), k ? (q.big ? z : z2) : w); } if (on) gl.bindBuffer(gl.COPY_WRITE_BUFFER, null); }
    let tr = 0; for (const t of Z.T) { const k = this.at(m, b, t.x, t.z) ? 1 : 0; if (k === (t.jk | 0)) continue; t.jk = k; tr = 1; if (k) PHTree.T = PHTree.T.filter(a => a !== t); else PHTree.T.push(t); } if (tr) PHTree.lx = 1e9; this.n = n; return n;
  },
  /* once in a while: is there a plot where something has changed? */
  sig(b) { let h = b.L.length; for (const e of b.L) h = (h * 33 + Math.round(e[1] * 10) * 7 + Math.round(e[2] * 10) * 13 + Math.round((e[4] || 0) * 10) + e[0].length + (e[3] * 10 | 0)) % 2147483647; return h; },
  tick(dt) {
    if ((this.wait -= dt) > 0 || typeof SoCity === 'undefined') return; this.wait = PHBase.edit ? 0.12 : 0.6; const W = World.cur, c = R.camera.position; for (const [k, Z] of this.P) { const q = PHBase.B.get(k); if (!q || Z.W !== W || Z.k !== q.b.x + ',' + q.b.y + ',' + q.b.z) { if (Z.W === W) this.set(Z, []); this.P.delete(k); } }
    for (const [k, q] of PHBase.B) { const b = q.b; if (!b.L.length || Math.hypot(b.x - c.x, b.z - c.z) > 420) continue; const s = this.sig(b); let Z = this.P.get(k); if (Z && Z.s === s) continue; if (!Z) { Z = this.read(b, W); this.P.set(k, Z); } Z.b = b; Z.s = s; this.set(Z, b.L); if (PHBuild.gr) PHBuild.gr = null; return; }
  }
};
{ const t = PHBase.tick; PHBase.tick = function (dt) { const r = t.apply(this, arguments); try { PHClear.tick(dt); } catch (e) { if (!PHClear._e) { PHClear._e = 1; console.error(e); } PHClear.wait = 5; } return r; }; }
