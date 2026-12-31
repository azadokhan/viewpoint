'use strict';
/* ph_quick.js: ready sooner. While you look at the title screen the city is already being built, a few thousandths of a second at a time, so that most of it stands when you press Play.
   If you are faster than that, the rest is done at once. PHQuick.log says how long things took. */
const PHQuick = {
  /* bodies are sculpted once and then kept in the browser, so that the second visit has them all from the start. A new build of the game sculpts them again */
  DB: 'viewpoint-shapes', open() { return new Promise((ok, no) => { const q = indexedDB.open(this.DB, 1); q.onupgradeneeded = () => q.result.createObjectStore('s'); q.onsuccess = () => ok(q.result); q.onerror = q.onblocked = () => no(q.error || Error('busy')); }); },
  async load() { const v = window.VP_BUILD; if (!v) return; try { const t = performance.now(), d = await this.open(), r = await new Promise((ok, no) => { const q = d.transaction('s').objectStore('s').get('all'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); d.close(); if (!r || r.v !== v || r.n !== r.L.length) return; let n = 0; for (const [k, s] of r.L) if (!SoPeople.sh.has(k)) { SoPeople.sh.set(k, s); n++; } this.had = r.n; this.log.push(['bodies', n, Math.round(performance.now() - t)]); } catch (e) { this.log.push(['no store', String(e && e.message).slice(0, 60)]); } },
  async save() { const v = window.VP_BUILD, S = SoPeople.sh; if (!v || S.size <= (this.had | 0) || this.sv) return; this.sv = 1; try { const d = await this.open(), L = [...S].slice(0, 260); await new Promise((ok, no) => { const t = d.transaction('s', 'readwrite'); t.objectStore('s').put({ v, n: L.length, L }, 'all'); t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error); }); d.close(); this.had = S.size; this.log.push(['kept', L.length]); } catch (e) { this.had = 1e9; this.log.push(['not kept', String(e && e.message).slice(0, 60)]); } this.sv = 0; },
  g: null, W: null, J: null, log: [], off: 0,
  start() { if (this.g || this.W || this.off || Game.mode === OpenWorld || SLTitle.busy || !SLTitle.el) return; this.t0 = performance.now(); this.g = SoCity.steps(); this.on = 0; this.next(); },
  next() { const f = d => this.run(d); if (window.requestIdleCallback && !SL_TOUCH) requestIdleCallback(f, { timeout: 120 }); else setTimeout(f, 12); },
  run() {
    if (SLTitle.busy || !SLTitle.el) return; if (document.hidden) { setTimeout(() => this.next(), 400); return; } const t = performance.now(); let n = 0;
    try { if (this.g) { let q; do { q = this.g.next(); } while (!q.done && performance.now() - t < 9); if (q.done) { this.W = q.value || SoCity.W; this.g = null; this.log.push(['city', Math.round(performance.now() - this.t0)]); this.J = this.jobs(); } n = 1; } else if (this.J && this.J.length) { this.J.shift()(); n = 1; } } catch (e) { console.error('early', e); if (this.g) { this.g = null; this.off = 1; } n = 1; }
    this.on = Math.max(this.on, performance.now() - t); if (n) this.next();
  },
  /* small things that would otherwise stop the game the first time you see them */
  jobs() {
    const J = [], add = f => J.push(f); for (const [t] of PHCrowd.types) add(() => PHCrowd.shape(t)); const N = {}; for (const e of ['taxi', 'compact', 'suv', 'hatch', 'coupe', 'post', 'bus', 'truck', 'van']) if (CAR_TYPES[e]) add(() => { if (VPPerf.kinds.has(e)) return; const C = CAR_TYPES[e].colors, c = C ? C[0] : '#888', r = buildCar(e, c); VPPerf.carG({ type: e, color: c, T: CAR_TYPES[e], meshes: r.meshes, wheels: r.wheels, tp: r.tp }); for (const g of r.own) g.dispose(); }); void N;
    for (let k = 0; k < 4; k++) add(() => PHTrunk.parts(k)); return J;
  },
  /* the game wants its city now */
  take() { if (this.g) { const t = performance.now(); try { let q; do q = this.g.next(); while (!q.done); this.W = q.value || SoCity.W; this.log.push(['rest', Math.round(performance.now() - t)]); } catch (e) { console.error('early', e); this.W = null; } this.g = null; } const W = this.W; this.W = null; this.J = null; return W; }
};
{
  const b0 = buildOahu; buildOahu = function () { return PHQuick.take() || b0.apply(this, arguments); };
  setInterval(() => { if (!document.hidden && !(Game.mode === OpenWorld && (Snap.sp > 4 || VPFight.hot > 0))) PHQuick.save(); }, 15000);
  const rd = SLTitle.ready; SLTitle.ready = function () { const r = rd.apply(this, arguments); if (!window.__noQuick) setTimeout(() => PHQuick.load().then(() => PHQuick.start()).catch(e => console.error(e)), 300); return r; };
}
