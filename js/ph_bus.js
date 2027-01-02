'use strict';
/* ph_bus.js: the way round. Two browsers talk directly whenever they can (ph_wire.js). Some networks (phone data, school, some routers) let nobody in, and the free relay that used to help
   is gone. So everybody in a server also leaves a sign of life on a public message board (MQTT brokers that are free for everybody), and if two of them have not found each other after a few
   seconds, what they have to say to each other goes over that board. It is slower and has no voices, but it gets through everywhere a web page does.
   The board sees only noise: the name of the topic and the key both come out of the code of the server, and everything is locked with that key (AES-GCM). */
const PHBus = {
  URLS: ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'], WAIT: 8000, GONE: 26000, s: null,
  /* how many boards answer, and is this one reached over them */
  up() { let n = 0; if (this.s) for (const w of this.s.W.values()) if (w.ok) n++; return n; }, on(id) { const p = this.s && this.s.P.get(id); return !!(p && p.on); }, get any() { if (this.s) for (const p of this.s.P.values()) if (p.on) return true; return false; },

  /* ---------- in and out ---------- */
  async start(code, id) {
    this.stop(); if (!id || typeof WebSocket === 'undefined' || !(window.crypto && crypto.subtle)) return; const s = this.s = { id, W: new Map(), P: new Map(), D: new Set(), n: 0, tS: 0, tF: 0, tP: 0, key: null, top: '' }, e = new TextEncoder();
    try { const k = await crypto.subtle.importKey('raw', e.encode('vp-' + code), 'PBKDF2', false, ['deriveBits']), b = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: e.encode(PHNet.APP + '-bus-1'), iterations: 150000 }, k, 384)); s.key = await crypto.subtle.importKey('raw', b.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']); s.top = 'vpb1/' + [...b.slice(32)].map(v => v.toString(16).padStart(2, '0')).join(''); } catch (x) { PHNet.oops(x); return; }
    if (this.s !== s) return; s.iv = setInterval(() => { if (this.s === s) this.tick(s); }, 1000); this.tick(s);
  },
  stop() { const s = this.s; if (!s) return; if (s.key) this.post('x', 0, '', s).then(() => this.shut(s), () => this.shut(s)); else this.shut(s); this.s = null; clearInterval(s.iv); },
  shut(s) { setTimeout(() => { for (const w of s.W.values()) { w.dead = 1; try { w.c.close(); } catch (e) { } } s.W.clear(); }, 250); },
  /* the direct line to somebody is there, or it is gone */
  direct(id, on) { const s = this.s; if (!s) return; const p = s.P.get(id); if (on) { s.D.add(id); if (p) p.on = 0; const f = PHNet.F.get(id); if (f) f.lag = 0; } else { s.D.delete(id); if (p) { p.t0 = Date.now(); p.on = 0; } } },

  /* ---------- once a second ---------- */
  tick(s) {
    const now = Date.now(); this.keep(s);
    let alone = s.P.size === 0; for (const [id, p] of s.P) { if (now - p.at > this.GONE) { s.P.delete(id); if (p.on) PHNet.bye(id); continue; } if (p.on || s.D.has(id)) continue; alone = true; if (PHNet.pub || now - p.t0 > this.WAIT || PHLink.bad && now - PHLink.bad < 20000 && now - p.t0 > 1500) this.meet(s, id, p); }
    if (now - s.tP > (alone || this.any ? 3500 : 9000)) { s.tP = now; this.post('!', 0, ''); }
  },
  /* the lines to the boards stay open, or are opened again */
  keep(s) {
    const now = Date.now(); for (const u of this.URLS) { const w = s.W.get(u); if (!w || w.dead && now > w.re) this.open(s, u, w ? Math.min(40000, w.wt * 2) : 4000); else if (w.ok && now - w.pt > 25000) { w.pt = now; this.raw(w, [0xC0, 0]); } else if (!w.ok && !w.dead && now - w.t0 > 15000) { try { w.c.close(); } catch (e) { } this.lost(w); } }
  },
  /* from now on these two talk over the board */
  meet(s, id, p) { if (p.on || s.D.has(id)) return; if (!PHNet.F.has(id) && PHNet.real >= PHNet.MAX - 1) return; p.on = 1; PHLink.bad = 0; PHNet.hello(id); },

  /* ---------- saying something ---------- */
  send(k, d, to) {
    const s = this.s; if (!s || !s.key || (to ? !this.on(to) : !this.any)) return; const now = performance.now(); if (k === 's') { if (now - s.tS < 115) return; s.tS = now; } else if (k === 'f') { if (now - s.tF < 260) return; s.tF = now; }
    this.post(k, d, to || '');
  },
  async post(k, d, to, s = this.s) {
    if (!s || !s.key) return; const L = new Set(), now = Date.now(); if (k !== '!' && k !== 'x') for (const [id, p] of s.P) { if (!p.on || to && id !== to) continue; for (const u of this.URLS) { const w = s.W.get(u); if (w && w.ok && now - (p.via[u] || 0) < 15000) { L.add(w); break; } } } if (!L.size) for (const w of s.W.values()) if (w.ok) L.add(w); if (!L.size) return;
    try { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, s.key, new TextEncoder().encode(JSON.stringify([s.id, to, ++s.n, k, d])))), t = this.str(s.top), b = new Uint8Array(t.length + 12 + c.length); b.set(t); b.set(iv, t.length); b.set(c, t.length + 12); for (const w of L) if (w.ok && !((k === 's' || k === 'f') && w.c.bufferedAmount > 24000)) this.raw(w, this.pack(0x30, b)); } catch (e) { PHNet.oops(e); }
  },
  /* ---------- hearing something ---------- */
  async hear(s, w, b) {
    if (b.length < 30 || b.length > 24000) return; let m; try { m = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, s.key, b.slice(12)))); } catch (e) { return; }
    if (this.s !== s || !Array.isArray(m)) return; const [id, to, n, k, d] = m; if (typeof id !== 'string' || !id || id.length > 80 || id === s.id || typeof n !== 'number' || to && to !== s.id) return; const now = Date.now(); let p = s.P.get(id); if (!p) { if (k === 'x' || s.P.size > 11) return; p = { t0: now, at: now, on: 0, via: {}, hi: 0, H: new Set() }; s.P.set(id, p); s.tP = Math.min(s.tP, now - 3000); }
    p.via[w.u] = now; if (n <= p.hi - 300 || p.H.has(n)) return; p.H.add(n); if (n > p.hi) p.hi = n; if (p.H.size > 400) for (const v of p.H) if (v < p.hi - 300) p.H.delete(v); p.at = now;
    if (k === 'x') { s.P.delete(id); if (p.on) PHNet.bye(id); return; } if (k === '!' || s.D.has(id) || !['s', 'f', 'e', 'h'].includes(k)) return; if (!p.on) this.meet(s, id, p); if (!p.on) return; try { PHNet.got(k, d, id); } catch (e) { PHNet.oops(e); } const f = PHNet.F.get(id); if (f) f.lag = 330;
  },

  /* ---------- the board: just enough MQTT 3.1.1 for one topic ---------- */
  str(t) { const b = new TextEncoder().encode(t); return new Uint8Array([b.length >> 8, b.length & 255, ...b]); },
  pack(h, b) { const l = []; let n = b.length; do { let d = n % 128; n = Math.floor(n / 128); if (n) d |= 128; l.push(d); } while (n); const o = new Uint8Array(1 + l.length + b.length); o[0] = h; o.set(l, 1); o.set(b, 1 + l.length); return o; },
  raw(w, b) { try { if (w.c.readyState === 1) w.c.send(b instanceof Uint8Array ? b : new Uint8Array(b)); } catch (e) { } },
  lost(w) { if (w.dead) return; w.dead = 1; w.ok = 0; w.re = Date.now() + w.wt; },
  open(s, u, wt) {
    const w = { u, wt, ok: 0, dead: 0, re: 0, t0: Date.now(), pt: Date.now(), c: null, b: new Uint8Array(0) }; s.W.set(u, w); let c; try { c = w.c = new WebSocket(u, 'mqtt'); } catch (e) { w.c = { close() { } }; this.lost(w); return; } c.binaryType = 'arraybuffer'; c.onclose = c.onerror = () => this.lost(w);
    c.onopen = () => this.raw(w, this.pack(0x10, [...this.str('MQTT'), 4, 2, 0, 60, ...this.str('vp' + Array.from(crypto.getRandomValues(new Uint8Array(8)), v => v.toString(16).padStart(2, '0')).join(''))]));
    c.onmessage = e => {
      if (w.dead || !(e.data instanceof ArrayBuffer)) return; let a = new Uint8Array(e.data); if (w.b.length) { const q = new Uint8Array(w.b.length + a.length); q.set(w.b); q.set(a, w.b.length); a = q; } let i = 0;
      while (i + 1 < a.length) { let n = 0, f = 1, j = i + 1, v = 128; while (v & 128) { if (j >= a.length || j > i + 4) { v = -1; break; } v = a[j++]; n += (v & 127) * f; f *= 128; } if (v < 0 || j + n > a.length) break; const k = a[i] >> 4, b = a.subarray(j, j + n); i = j + n; if (k === 2) { if (b[1]) { c.close(); this.lost(w); return; } this.raw(w, this.pack(0x82, [0, 1, ...this.str(s.top), 0])); } else if (k === 9) { w.ok = 1; w.wt = 4000; s.tP = 0; } else if (k === 3) { const t = b[0] << 8 | b[1]; if (s.hear) s.hear(w, b.slice(2 + t)); else this.hear(s, w, b.slice(2 + t)); } }
      w.b = a.slice(i); if (w.b.length > 60000) { c.close(); this.lost(w); }
    };
  }
};
