'use strict';
/* ph_tidy.js: nothing he grows is left lying about. A minute after it grew, a vine withers from its oldest end to its newest, a tree folds up, leaves drop and a
   bridge lets go. What he is standing on, or riding, waits until he has left it. */
const PHTidy = { LIFE: 60, OUT: 1.4 };
{
  const oops = e => { if (!PHTidy.w) { PHTidy.w = 1; console.error(e); } }, S = PHStalk.prototype, T = PHTidy;
  /* how many rings, counted back from the newest, are still alive */
  const put = S.put; S.put = function () { const r = put.apply(this, arguments); this.al = Math.min(this.N - 1, (this.al || 0) + 1); return r; };
  const tip = S.tip; S.tip = function (L) { const a = this.al || 0; tip.apply(this, arguments); this.al = Math.min(a, this.N - L.length - 3); };
  const clr = S.clear; S.clear = function () { this.al = 0; return clr.apply(this, arguments); };
  S.wither = function () {
    const N = this.N; let i = (this.h - (this.al || 0) + N) % N, n = 0; const i0 = i; while (n < this.al && n < 70) { const a = this.t - this.b[i] - T.LIFE; if (a <= 0) break; const z = this.k[i] ? clamp(1 - a / T.OUT, 0, 1) : 0; this.z[i] = z; if (z <= 0) this.k[i] = 0; i = (i + 1) % N; n++; } if (!n) return;
    i = i0; let gone = 0, all = true; for (let q = 0; q < n; q++, i = (i + 1) % N) { this.ring(i); this.leaf(i, this.z[i] > 0 ? 1 : 0); if (all && this.z[i] <= 0) gone++; else all = false; } const K = this.K, wrap = i0 + n > N, a = wrap ? 0 : i0, m = wrap ? N : n; for (const [at, w] of [[this.P, 3], [this.M, 3], [this.U, 2], [this.Y, 1]]) this.mark(at, a * K * w, m * K * w, N * K * w); if (this.L) this.mark(this.L.instanceMatrix, a * this.lp * 16, m * this.lp * 16, N * this.lp * 16); this.al -= gone;
  };
  /* a tree remembers its own trunk */
  const dn = PHPerch.done; PHPerch.done = function () { const U = this.up, had = this.L.length ? this.L[this.L.length - 1] : null, r = dn.apply(this, arguments), M = PHRide.main, p = this.L[this.L.length - 1]; if (U && p && p !== had) { p.age = 0; p.i0 = (U.i0 - 3 + M.N) % M.N; p.n = Math.min(M.N - 1, (M.h - p.i0 + M.N) % M.N); } return r; };
  const near = (p, P) => p.side === (PHAbove.side | 0) && Math.hypot(P.x - p.x, P.z - p.z) < p.r + 0.6 && Math.abs(P.y - p.y) < 3, onB = (b, P) => { const dx = P.x - b.x0, dz = P.z - b.z0, s = dx * b.dx + dz * b.dz; return b.side === (PHAbove.side | 0) && s > -1.5 && s < b.LT + 1.5 && Math.abs(dx * b.dz - dz * b.dx) < 1.9 && Math.abs(P.y - PHBridge.pt(b, clamp(s, 0, b.LT), 0).y) < 3; };
  const tick = PHRide.tick; PHRide.tick = function (dt) {
    const r = tick.apply(this, arguments); if (!this.main) return r; try {
      const P = Player.pos, M = this.main; for (const p of PHPerch.L) { if (p.age == null || p.die > 0) continue; p.age += dt; if (near(p, P) && p.age > T.LIFE - 6) p.age = T.LIFE - 6; if (p.age > T.LIFE) { PHPerch.fall(p); continue; } const t = M.t - p.age; if (M.t - M.b[(p.i0 + 4) % M.N] > p.age + 0.5) for (let q = 0; q < p.n; q++) { const i = (p.i0 + q) % M.N; if (M.k[i] && M.b[i] < t) M.b[i] = t; } for (const l of p.C) if (l) l.old = p.age; }
      M.wither(); this.legs.wither(); if (PHRoots.S) PHRoots.S.wither();
      for (const l of PHCrown.L) if (l && l.die == null) { l.old = (l.old || 0) + dt; if (l.old > T.LIFE) { l.die = 0.6; l.on = 1; } }
      const B = PHBridge; for (let i = B.L.length - 1; i >= 0; i--) { const b = B.L[i]; if (b.keep || !(b.g >= 1)) continue; b.age = (b.age || 0) + dt; if (onB(b, P) && b.age > T.LIFE - 5) b.age = T.LIFE - 5; if (b.age > T.LIFE) { B.wilt(b, true); B.save(); } }
    } catch (e) { oops(e); } return r;
  };
  /* only the bridge somebody lives by is written down */
  const sv = PHBridge.save; PHBridge.save = function () { const a = this.L; this.L = a.filter(b => b.g >= 1 && b.keep); try { sv.call(this); } finally { this.L = a; } };
}
