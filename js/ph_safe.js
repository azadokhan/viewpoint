'use strict';
/* ph_safe.js: so that no browser has to give up. Three things: shapes of people who have long walked away are thrown away again (each one is a megabyte and a half, twice), a computer that is not
   made for this starts with a simpler picture and gets a simpler one still when it can hardly draw at all, and if the graphics card stops, the game says so instead of staying black. */
const PHSafe = {
  ORD: ['low', 'medium', 'high', 'ultra'], KEY: 'vpRun', MAX: SL_TOUCH ? 44 : 72, n: 0, tM: 0, tS: 0, tC: 8, t0: 0, was: false,

  /* ---------- memory ---------- */
  /* the shapes are shared, so their own dispose does nothing. This one does */
  drop(g) { THREE.BufferGeometry.prototype.dispose.call(g); },
  tidy() {
    const G = SoPeople.geo, S = SoPeople.sh, now = performance.now(), W = World.cur; if (S && S.size > 320) for (const k of [...S.keys()].slice(0, 120)) S.delete(k); if (!G || G.size <= this.MAX || !W) return 0;
    const use = new Set(), u = g => { if (g) use.add(g); }, hum = h => { if (h) { u(h.loG); u(h.hiG); if (h.sk) u(h.sk.geometry); } }; W.scene.traverse(o => { if (o.isSkinnedMesh) { u(o.geometry); hum(o.soH); } }); for (const e of Enemies.list) { hum(e.hum); hum(e.sb && e.sb.h); } for (const f of PHNet.F.values()) if (f.b) hum(f.b.h); for (const g of SoGhost.L) if (g.t > 0) u(g.m.geometry);
    const L = []; for (const [k, g] of G) { const d = g.userData; if (use.has(g) || d.seen == null) d.seen = now; if (!use.has(g)) L.push([d.seen, k, g]); } L.sort((a, b) => a[0] - b[0]); let n = 0; for (const [t, k, g] of L) { if (G.size <= this.MAX * 0.8) break; if (now - t < 9000) break; G.delete(k); this.drop(g); n++; } return n;
  },
  /* the picture that holds somebody's bones goes with him. Should he come back, a new one is made by itself */
  bones(root) {
    if (!root) return; const out = g => { if (g && g.userData.spec && SoPeople.geo.get(g.userData.spec) !== g) this.drop(g); };
    root.traverse(o => { if (!o.isSkinnedMesh) return; if (o.skeleton && o.skeleton.dispose) o.skeleton.dispose(); const H = o.soH; out(o.geometry); if (H) { out(H.loG); out(H.hiG); } });
  },

  /* ---------- slow computers ---------- */
  weak() {
    let c, g, r = ''; try { c = document.createElement('canvas'); g = c.getContext('webgl2') || c.getContext('webgl'); if (!g) return null; const e = g.getExtension('WEBGL_debug_renderer_info'); r = String(e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER)); const l = g.getExtension('WEBGL_lose_context'); if (l) l.loseContext(); } catch (e) { return null; } this.gpu = r;
    if (/swiftshader|llvmpipe|softpipe|basic render|software/i.test(r)) return 'low'; if (/intel(?!.*\barc\b)|\bu?hd graphics|iris|mali|adreno|powervr|videocore|radeon\(tm\) graphics|radeon (r[2-7]|hd|vega)|geforce (gt|gts|mx ?\d*|[6-9]\d\dm?)\b/i.test(r) || navigator.deviceMemory && navigator.deviceMemory <= 4) return 'medium'; return null;
  },
  lower(why) { const S = Gfx.s, i = this.ORD.indexOf(S.gfx); if (i < 1) return false; Gfx.set('gfx', this.ORD[i - 1]); if (why) PHNet.say('A simpler picture', why, 8); return true; },
  /* d: how long the last picture took. The governor in vp_perf.js leaves out everything over a quarter of a second, because that is a hitch. Eight of them nearly in a row are not */
  slow(d, now) {
    if (d < 250) { this.n = Math.max(0, this.n - 0.5); return; } if (d > 9000 || now - this.t0 < 6000) return; if (++this.n < 8 || now - this.tS < 5000) return; this.n = 0; this.tS = now; if (Gfx.s.sharp) return; VPPerf.half = true;
    if ((Gfx.dyn || 1) > 0.66) { Gfx.dyn = 0.62; VPPerf.set(); } else if (!this.lower('This computer had a hard time. You can change it back in the settings')) { if (Gfx.dyn > 0.5) Gfx.dyn = VPPerf.LO2; VPPerf.shed = 2; VPPerf.set(); }
  },

  /* ---------- when it goes wrong ---------- */
  /* a mark that stands while somebody is playing. If it is still there at the next start, twice, the browser went down with the game */
  mark(on) { try { if (on) localStorage.setItem(this.KEY, String(this.bad + 1)); else localStorage.removeItem(this.KEY); } catch (e) { } }, bad: 0,
  lost() {
    if (this.box || document.hidden) return; const S = Gfx.s, i = this.ORD.indexOf(S.gfx); if (i > 0) { S.gfx = this.ORD[i - 1]; try { Save.write(); } catch (e) { } } this.mark(0); const b = h('button', { class: 'btn' }, 'Load it again'); b.onclick = () => location.reload();
    this.box = h('div', { id: 'phgd' }, h('b', {}, 'Your graphics card stopped'), h('p', {}, 'That happens when a picture is too much for it. The game starts again with a simpler one, and what you have is saved.'), b); document.body.append(this.box); try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { }
  },
  tick(dt) {
    const on = Game.mode === OpenWorld && !document.hidden; if (on && !this.was) { this.t0 = performance.now(); this.mark(1); } this.was = on; if (!on) return; if (!this.cv && R.renderer) { const c = this.cv = R.renderer.domElement; let t = 0; c.addEventListener('webglcontextlost', () => { clearTimeout(t); t = setTimeout(() => this.lost(), 3000); }); c.addEventListener('webglcontextrestored', () => clearTimeout(t)); }
    if ((this.tC -= dt) <= 0) { this.tC = 7; this.tidy(); }
  }
};
{
  if (!SL_TOUCH) { const w = PHSafe.weak(); if (w) SETTING_DEFAULTS.gfx = w; }
  try { PHSafe.bad = Math.min(3, parseInt(localStorage.getItem(PHSafe.KEY), 10) || 0); } catch (e) { }
  const oops = e => { if (!PHSafe._w) { PHSafe._w = 1; console.error(e); } };
  const fr = Game.frame; Game.frame = function (dt) { const r = fr.apply(this, arguments); try { PHSafe.tick(Math.min(0.1, dt || 0.016)); } catch (e) { oops(e); } return r; };
  const ck = VPPerf.clock; VPPerf.clock = function (now) { const d = now - this.last; if (this.last && !document.hidden && Game.mode === OpenWorld && Game.fps && !UI.menuOpen) try { PHSafe.slow(d, now); } catch (e) { oops(e); } return ck.apply(this, arguments); };
  const rd = SLTitle.ready; SLTitle.ready = function () { const r = rd.apply(this, arguments); if (PHSafe.bad >= 2) { PHSafe.bad = 0; PHSafe.mark(0); PHSafe.lower(''); } return r; };
  { const d = SoPeople.dress; SoPeople.dress = function (hum) { const r = d.apply(this, arguments); if (hum && hum.sk) hum.sk.soH = hum; return r; }; }
  const rm = Enemies.remove; Enemies.remove = function (e) { const r = rm.apply(this, arguments); try { if (e) { PHSafe.bones(e.root); PHSafe.bones(e.sb && e.sb.h && e.sb.h.root); PHSafe.bones(e.hum && e.hum.root); } } catch (x) { oops(x); } return r; };
  const kl = SLBody.prototype.kill; SLBody.prototype.kill = function (all) { const r = kl.apply(this, arguments); if (all && this.h) try { PHSafe.bones(this.h.root); } catch (x) { oops(x); } return r; };
  addEventListener('pagehide', () => PHSafe.mark(0)); document.addEventListener('visibilitychange', () => { if (document.hidden) { PHSafe.mark(0); PHSafe.was = false; } });
  document.head.append(h('style', {}, '#phgd{position:fixed;inset:0;z-index:99;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;text-align:center;background:#0b0f12;color:#fff;font:400 18px/1.45 var(--ui,system-ui)}#phgd b{font-size:28px;font-weight:600}#phgd p{max-width:440px;margin:0;color:#cfd6da}#phgd button{font-size:18px;min-height:48px;padding:0 24px}'));
}
