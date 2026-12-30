'use strict';
/* ph_ghost.js: race against yourself. Your best run of every race is kept, move for move, and runs next to you the next time: the same leaps, the same vines, half there and half not.
   At every wreath you see how far ahead or behind you are. */
const PHSelf = {
  f: null, S: null, i: 0, R: null, lt: 0, sp: [], d: null, dT: 0, K: 'vp_ghost_',
  load(id) { try { const g = JSON.parse(localStorage.getItem(this.K + id) || 'null'); return g && g.v === 1 && Array.isArray(g.S) && g.S.length > 8 && Array.isArray(g.sp) ? g : null; } catch (e) { return null; } },
  save(id, g) { try { localStorage.setItem(this.K + id, JSON.stringify(g)); } catch (e) { /* no room: the time is still kept */ } },
  /* the same body, but you can see the street through it */
  sheer(o) {
    o.traverse(m => { if (!m.isMesh) return; m.castShadow = false; const one = a => { if (!a) return a; const u = a.userData; a.userData = {}; let b; try { b = a.clone(); } finally { a.userData = u; } b.userData = u; b.onBeforeRender = a.onBeforeRender; const f = a.onBeforeCompile, k = a.customProgramCacheKey; b.onBeforeCompile = function (sh, r) { f.call(this, sh, r); const s = sh.fragmentShader, n = s.lastIndexOf('}'); if (n > 0) sh.fragmentShader = s.slice(0, n) + '  if (fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) > 0.46) discard; gl_FragColor.rgb = gl_FragColor.rgb * 0.45 + vec3(0.34, 0.58, 0.40) * (0.25 + dot(gl_FragColor.rgb, vec3(0.6)));\n}'; }; b.customProgramCacheKey = function () { return k.call(a) + 'self'; }; return b; }; m.material = Array.isArray(m.material) ? m.material.map(one) : one(m.material); });
  },
  begin(C) {
    this.drop(); this.id = C.id; this.R = []; this.sp = []; this.lt = -1; this.d = null; this.dT = 0; const g = this.S = this.load(C.id); this.i = 0; if (!g || Save.data.settings.ghost === false) { this.S = g && { sp: g.sp, t: g.t }; return; }
    const f = this.f = new PHFriend('self'); f.known = 1; f.n = 'Your best'; f.k0 = SLP.d.team | 0; f.ap = Object.assign({}, Save.data.ap);
  },
  /* t: seconds since the start */
  tick(dt, t, done) {
    if (this.R && !done && t - this.lt >= 0.1 && this.R.length < 3000) { this.lt = t; const s = PHNet.me(); s[0] = Math.round(t * 1000); this.R.push(s); }
    if (this.dT > 0) this.dT -= dt; const f = this.f; if (!f || !this.S || !this.S.S) return; const L = this.S.S, now = performance.now(), T = t * 1000; while (this.i < L.length && L[this.i][0] <= T + 450) f.buf.push(L[this.i++].slice());
    f.off = now - 115 - T; f.rt = now; if (T > L[L.length - 1][0] + 400) { this.gone(); return; } try { f.update(dt, now); if (f.b && !f._sh) { f._sh = 1; this.sheer(f.b.h.root); } } catch (e) { console.error(e); this.gone(); }
  },
  /* you are through a wreath: how does it compare */
  split(i, t) { this.sp[i] = +t.toFixed(2); const o = this.S && this.S.sp[i]; if (o == null) return; const d = t - o; this.d = d; this.dT = 2.6; if (d < 0) PHGames.tone(1180, 0.05, 0.16); },
  text() { return this.dT > 0 && this.d != null ? (this.d <= 0 ? '−' : '+') + Math.abs(this.d).toFixed(2) + (this.d <= 0 ? ' ahead of your best' : ' behind your best') : ''; },
  finish(t) { const o = this.load(this.id); if (this.R && this.R.length > 8 && (!o || t < o.t)) this.save(this.id, { v: 1, t: +t.toFixed(2), sp: this.sp, S: this.R }); this.R = null; },
  gone() { if (this.f) { try { this.f.kill(); } catch (e) { console.error(e); } this.f = null; } },
  drop() { this.gone(); this.S = null; this.R = null; this.d = null; this.dT = 0; }
};
{
  const R = PHRace, G = PHGames, b0 = R.begin, t0 = R.tick, f0 = R.finish, e0 = R.end, p0 = G.top;
  R.begin = function () { const r = b0.apply(this, arguments); if (r === false) return r; try { if (this.I.size < 2) PHSelf.begin(this.C); else PHSelf.drop(); } catch (e) { console.error(e); } return r; };
  R.tick = function (dt) { const i = this.i, r = t0.apply(this, arguments); if (this.I && this.I.size < 2 && !(this.cd > 0) && PHSelf.id) { if (this.i > i) PHSelf.split(this.i - 1, this.t); PHSelf.tick(Math.min(dt, 0.1), this.t, this.done); } return r; };
  R.finish = function () { const s = this.I.size < 2; if (s) PHSelf.split(this.P.length - 1, this.t); const r = f0.apply(this, arguments); if (s) PHSelf.finish(this.t); return r; };
  R.end = function () { PHSelf.drop(); return e0.apply(this, arguments); };
  G.top = function (a, b) { const x = a && this.cur === R ? PHSelf.text() : ''; return p0.call(this, a, x || b); };
  const ps = SLMenu.pSettings; SLMenu.pSettings = function (pg) { const r = ps.apply(this, arguments), s = Save.data.settings, w = h('div', { class: 'look' }); for (const [q, v] of [['On', true], ['Off', false]]) w.append(h('button', { class: (s.ghost !== false) === v ? 'on' : '', onclick: () => { s.ghost = v; Save.write(); Sfx.click(); this.draw(); } }, q)); const e = h('div', { class: 'st1' }, h('div', {}, h('b', {}, 'Race yourself'), h('span', {}, 'Your best run goes next to you in a race.')), w), a = [...pg.children].filter(c => c.className === 'st1'); if (a.length) { const k = [...pg.querySelectorAll('h4.gp')][1]; pg.insertBefore(e, k || null); } else pg.append(e); return r; };
}
