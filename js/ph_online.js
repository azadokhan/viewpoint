'use strict';
/* ph_online.js: how many people have the game open right now, also the ones who play alone. Everybody says "I am here" every 20 seconds on the same free message boards that ph_bus.js uses.
   It is a random number that is new every time the game is loaded: no name, no place, nothing about the player. No answer from the boards (no internet, a plane): no number. */
const PHOnline = {
  TOPIC: 'viewpoint-sora-online-1', EVERY: 20000, GONE: 65000, AWAY: 180000, MAX: 400, s: null, P: new Map(), id: Array.from(crypto.getRandomValues(new Uint8Array(8)), v => v.toString(16).padStart(2, '0')).join(''), at: 0, next: 0, hid: 0, off: false, old: null,
  /* everybody, and me too. Zero as long as we do not know */
  get n() { return this.at && Date.now() - this.at > 2600 && this.up() ? this.P.size + 1 : 0; },
  up() { if (this.s) for (const w of this.s.W.values()) if (w.ok) return true; return false; },
  text(n = this.n) { return !n ? '' : n === 1 ? 'Only you online right now' : n + ' people online now'; },
  say(k) { const s = this.s; if (!s) return; const t = PHBus.str(this.TOPIC), p = new TextEncoder().encode(this.id + k), b = new Uint8Array(t.length + p.length); b.set(t); b.set(p, t.length); const m = PHBus.pack(0x30, b); for (const w of s.W.values()) if (w.ok) PHBus.raw(w, m); },
  hear(w, b) {
    if (b.length !== 17) return; const m = new TextDecoder().decode(b), id = m.slice(0, 16), k = m[16]; if (!/^[0-9a-f]{16}$/.test(id) || id === this.id) return; if (k === 'x') { this.P.delete(id); this.draw(); return; } if (k !== '?' && k !== '.') return;
    if (!this.P.has(id) && this.P.size >= this.MAX) return; this.P.set(id, Date.now()); /* somebody new wants to know who is there: not everybody at once */ if (k === '?') this.next = Math.min(this.next, Date.now() + 150 + Math.random() * 1700); this.draw();
  },
  tick() {
    const now = Date.now(), away = document.hidden && !PHNet.on; if (!away) this.hid = 0; else if (!this.hid) this.hid = now; const gone = away && now - this.hid > this.AWAY;
    if (gone || navigator.onLine === false) { if (this.s) this.stop(); this.draw(); return; }
    if (!this.s) { this.s = { top: this.TOPIC, W: new Map(), tS: 0, hear: (w, b) => this.hear(w, b) }; this.at = 0; }
    const s = this.s; PHBus.keep(s); for (const w of s.W.values()) if (w.ok && !w.hi) { w.hi = 1; if (!this.at) this.at = now; this.say('?'); this.next = now + this.EVERY; } for (const [id, t] of this.P) if (now - t > this.GONE) this.P.delete(id);
    if (now >= this.next) { this.next = now + this.EVERY * (this.P.size > 100 ? 2.5 : 1); this.say('.'); } this.draw();
  },
  stop() { const s = this.s; if (!s) return; this.say('x'); this.s = null; this.at = 0; this.P.clear(); PHBus.shut(s); },
  /* the number on the title screen and in the list of servers */
  draw() { const t = this.text(); if (t === this.old) return; this.old = t; for (const e of document.querySelectorAll('.phon')) { e.hidden = !t; e.lastChild.textContent = t; } },
  tag() { const t = this.text(); return h('span', { class: 'phon', hidden: !t }, h('i'), h('span', {}, t)); }
};
{
  const O = PHOnline, bt = $('#slt .bt'); if (bt) bt.before(O.tag());
  $('#slStyle').textContent += '.phon{display:flex;align-items:center;gap:9px;font:600 15px/1.3 var(--ui);color:#fff}.phon[hidden]{display:none}.phon i{flex:none;width:9px;height:9px;border-radius:50%;background:#a8e06a;box-shadow:0 0 0 4px #a8e06a33}#slt .ft .phon{position:absolute;left:4px;bottom:calc(100% + 14px);text-shadow:0 1px 6px #000a;transition:opacity .2s}#slt:not(.ok) .phon,#slt.go2 .phon,#slt.bad .phon{opacity:0}.phsv .phon span{font-size:15px;color:#cfe8ae}';
  const st = PHNetUI.start; PHNetUI.start = function () { const b = st.apply(this, arguments), l = b.querySelector('.c.w.l'); if (l) l.firstChild.after(O.tag()); return b; };
  setInterval(() => { try { O.tick(); } catch (e) { PHNet.oops(e); } }, 1000); setTimeout(() => O.tick(), 0);
  addEventListener('pagehide', () => O.stop()); addEventListener('offline', () => O.tick());
}
