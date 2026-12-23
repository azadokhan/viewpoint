'use strict';
/* so_main.js: plugs the new city into the game. */
buildOahu = () => SoCity.build();
{
  const su = Realism.skyUpdate; Realism.skyUpdate = function (dt) { const r = su.apply(this, arguments), W = this.W; if (W && W.sora) { SoSky.tick(W); if (this.sky && this.sky.stars) this.sky.stars.visible = false; } return r; };
  OCFort.build = function () { }; Fly.spots = [['hummingbird', 0, 0, 0, 0], ['riptide', 0, 0, 0, 0], ['wavedart', 0, 0, 0, 0]];
  const po = Fly.populate; Fly.populate = function () { const W = World.cur; if (!W || !W.sora) return po.apply(this, arguments); this.clear(); const S = [['riptide', 40, 0, 672, Math.PI], ['wavedart', 22, 0, 612, Math.PI], ['riptide', -122, 0, 120, 0], ['wavedart', 712, 0, 330, 0], ['hummingbird', 36, 0, 606, 0]]; for (const [id, x, y, z, h] of S) this.add(id, x, y, z, h); };
  // rays only look at the walls they pass
  const along = (o, d, L, W) => { if (L < 40) return W.grid.near(o.x + d.x * L / 2, o.z + d.z * L / 2, L * Math.hypot(d.x, d.z) / 2 + 1); const out = [], s = 24, n = Math.ceil(L * Math.hypot(d.x, d.z) / s) || 1, st = new Set(); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * L; for (const b of W.grid.near(o.x + d.x * t, o.z + d.z * t, s / 2 + 1)) if (!st.has(b)) { st.add(b); out.push(b); } } return out; };
  const rc = Combat.raycast; Combat.raycast = function (o, d, m = 150) { const W = World.cur; if (!W || !W.sora) return rc.apply(this, arguments); const B = W.boxes; W.boxes = along(o, d, m, W); try { return rc.call(this, o, d, m); } finally { W.boxes = B; } };
  losClear = function (a, b) { const W = World.cur, d = b.clone().sub(a), L = d.length(); if (L < 1e-4) return true; d.multiplyScalar(1 / L); for (const x of W && W.grid ? along(a, d, L, W) : W ? W.boxes : []) if (!x.noBullet && rayBox(a, d, x, L) < L) return false; return true; };
  if (typeof Quests !== 'undefined') { Quests.event = function () { }; Quests.update = function () { }; }
}
