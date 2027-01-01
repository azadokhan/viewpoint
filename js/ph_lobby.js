'use strict';
/* ph_lobby.js: the list of servers that are open right now. The one who made a server says so every few seconds on the public relays (his name and how many are in, nothing else).
   Whoever wants to come in knocks, and the owner lets him in or not. Only then does he get the secret code of the room, locked so that nobody else can read it. */
const PHLobby = {
  TOPIC: 'viewpoint-sora-lobby-1', N: 7, S: new Map(), R: new Map(), seen: new Map(), no: new Set(), Q: [], look: 0, me: null, ask: null, tA: 0, tK: 0, t0: 0, last: 0,
  get host() { return PHNet.on && !!PHNet.made && SLP.d.hide !== 1 && this.live; }, live: false,
  name() { const i = $('#slt input'); return PHNet.name(i && i.value || Save.data.username || ''); },
  up() { let n = 0; for (const s of this.S.values()) if (s.readyState === 1) n++; return n; },
  b64(a) { return btoa(String.fromCharCode(...new Uint8Array(a))); }, un(s) { return Uint8Array.from(atob(String(s)), c => c.charCodeAt(0)); },

  /* ---------- the line to the relays: only open while somebody needs it ---------- */
  wire() {
    const need = this.look > Date.now() || this.host || !!this.ask; if (!need) { if (this.S.size) { for (const s of this.S.values()) { s.onclose = null; s.close(); } this.S.clear(); this.R.clear(); } return; } if (!this.me) this.me = PHWire.createSigner(); if (!this.S.size) this.t0 = Date.now();
    for (const u of PHNet.RELAYS.slice(0, this.N)) { const o = this.S.get(u); if (o && (o.readyState < 2 || Date.now() < o.re)) continue; let s; try { s = new WebSocket(u); } catch (e) { continue; } s.re = Date.now() + 5000; this.S.set(u, s); s.onopen = () => { s.send(JSON.stringify(['REQ', 'vpl', { kinds: [PHWire.topicToKind(this.TOPIC)], '#x': [this.TOPIC], since: Math.floor(Date.now() / 1000) - 60 }])); if (this.look > Date.now()) this.say({ t: '?' }, s); if (this.host) this.last = 0; }; s.onmessage = m => { this.hear(m.data); }; }
  },
  async say(o, only) { if (!this.me) return; try { const e = await PHWire.createEvent(this.TOPIC, JSON.stringify(o), this.me); for (const s of only ? [only] : this.S.values()) if (s.readyState === 1) s.send(e); } catch (e) { PHNet.oops(e); } },
  async hear(m) {
    if (typeof m !== 'string' || m.length > 4000) return; let e, d; try { const q = JSON.parse(m); if (q[0] !== 'EVENT') return; e = q[2]; if (!e || typeof e.id !== 'string' || e.pubkey === this.me.pubkey || this.seen.has(e.id) || Math.abs(Date.now() / 1000 - e.created_at) > 150) return; d = JSON.parse(e.content); } catch (x) { return; }
    this.seen.set(e.id, 1); if (this.seen.size > 500) this.seen.delete(this.seen.keys().next().value); if (!d || typeof d !== 'object' || d.to && d.to !== this.me.pubkey) return; if (d.t === '?') { if (this.host && Date.now() - this.last > 1200) this.tell(); return; } if (!['r', 'x', 'k', 'y', 'n', 'w'].includes(d.t) || d.t === 'r' && this.R.size > 60 && !this.R.has(e.pubkey)) return;
    if (!await PHWire.check(e)) return; const p = e.pubkey;
    if (d.t === 'r') this.R.set(p, { n: PHNet.name(d.n), c: PHNet.num(d.c, 1, 4, 1) | 0, at: Date.now() }); else if (d.t === 'x') this.R.delete(p);
    else if (d.t === 'k') { if (!this.host || !d.to) return; if (this.no.has(p)) { this.say({ t: 'n', to: p }); return; } if (this.Q.length > 5 || this.Q.some(q => q.p === p) || typeof d.q !== 'string') return; this.Q.push({ p, n: PHNet.name(d.n), q: d.q, at: Date.now() }); }
    else if (this.ask && p === this.ask.p && d.to) { const a = this.ask; if (d.t === 'n') { this.ask = null; a.f(null, 'They said not now.'); return; } if (d.t === 'w') { a.w = 1; return; } try { const k = await this.key(a.k.privateKey, d.q), b = this.un(d.c), c = PHNet.tidy(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, k, b.subarray(12)))); if (this.ask !== a || c.length !== 6) return; this.ask = null; a.f(c); } catch (x) { PHNet.oops(x); } }
  },
  async key(priv, pub) { return crypto.subtle.deriveKey({ name: 'ECDH', public: await crypto.subtle.importKey('raw', this.un(pub), { name: 'ECDH', namedCurve: 'P-256' }, false, []) }, priv, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); },
  pair() { return crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveKey']); }, async raw(k) { return this.b64(await crypto.subtle.exportKey('raw', k.publicKey)); },

  /* ---------- the owner ---------- */
  tell() { this.last = Date.now(); this.say({ t: 'r', n: this.name(), c: PHNet.F.size + 1 }); },
  async letin(q) { try { const k = await this.pair(), iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await this.key(k.privateKey, q.q), new TextEncoder().encode(PHNet.code))), b = new Uint8Array(12 + c.length); b.set(iv); b.set(c, 12); const m = { t: 'y', to: q.p, q: await this.raw(k), c: this.b64(b) }; this.say(m); setTimeout(() => this.say(m), 1500); PHNet.say(q.n + ' is coming in', 'Give it a few seconds', 5); } catch (e) { PHNet.oops(e); } },
  door() {
    this.Q = this.Q.filter(q => q === this.cur || Date.now() - q.at < (q.w ? 300000 : 80000)); const G = PHGames; if (this.cur && document.hidden) { if (!this.tl) this.tl = document.title; const t = Math.floor(Date.now() / 1000) % 2 ? this.cur.n + ' wants to come in' : 'VIEWPOINT'; if (document.title !== t) document.title = t; if (Date.now() - (this.tb || 0) > 6000) { this.tb = Date.now(); G.tone(660); } } else if (this.tl) { document.title = this.tl; this.tl = ''; } if (this.cur) { if (!G.kA || G.kA !== this.kf || !this.host || Date.now() - this.cur.at > 90000) { if (G.kA === this.kf) G.shut(); this.Q = this.Q.filter(q => q !== this.cur); this.cur = null; } return; }
    const q = this.Q[0]; if (!q) return; if (!this.host) { this.Q = []; return; } if (PHNet.F.size >= PHNet.MAX - 1) { this.say({ t: 'n', to: q.p }); this.Q.shift(); return; } if (G.cur || G.ask || G.kA || VPCine.on) { if (!q.w) { q.w = 1; this.say({ t: 'w', to: q.p }); PHNet.say(q.n + ' wants to come in', 'You can let them in when this is over', 5); } return; } if (q.w) q.at = Date.now(); this.cur = q; const end = () => { this.Q = this.Q.filter(x => x !== q); this.cur = null; G.shut(); }; G.tone(660); G.card(q.n + ' wants to come in', 'Only let in people you know.', [], ['Let in', () => { end(); this.letin(q); }], ['Not now', () => { end(); this.no.add(q.p); this.say({ t: 'n', to: q.p }); }]); this.kf = G.kA;
  },

  /* ---------- the one who wants to come in ---------- */
  async knock(p, f) { try { const k = await this.pair(), a = this.ask = { p, k, f, at: Date.now() }, m = { t: 'k', to: p, n: this.name(), q: await this.raw(k) }; if (this.ask !== a) return; this.say(m); a.again = setTimeout(() => { if (this.ask === a) this.say(m); }, 3000); } catch (e) { this.ask = null; f(null, 'That did not work. Update your browser.'); } },
  list(box, go) {
    const ul = h('div', { class: 'phro' }), no = h('p', { class: 'er2' }); box.append(ul, no); let old = ''; this.look = Date.now() + 3000; this.tK = 0; this.wire(); this.say({ t: '?' });
    const draw = () => {
      if (!box.isConnected) { if (box._in) { clearInterval(iv); if (this.ask && this.ask.box === box) this.ask = null; } return; } box._in = 1; this.look = Date.now() + 3000; this.tick(this.live); const now = Date.now(); for (const [p, r] of this.R) if (now - r.at > 22000) this.R.delete(p); const L = [...this.R].sort((a, b) => a[0] < b[0] ? -1 : 1).slice(0, 12), a = this.ask, s = JSON.stringify([L.map(q => [q[0], q[1].n, q[1].c]), a && a.p, a && a.w, this.up() > 0, now - this.t0 > 9000, now - this.t0 > 3500]); if (s === old) return; old = s; ul.innerHTML = '';
      if (!L.length) ul.append(h('span', {}, this.up() ? now - this.t0 > 3500 ? 'Nobody is playing right now. Make a server, or tell your friend to make one.' : 'Looking for servers.' : now - this.t0 > 9000 ? PHLink.why(0, 99, 0)[1] : 'Looking for servers.'));
      for (const [p, r] of L) { const full = r.c >= PHNet.MAX, me = a && a.p === p, b = h('button', { class: 'btn' }, me ? 'Asking' : full ? 'Full' : 'Join'); b.disabled = !!a || full; b.onclick = () => { no.textContent = ''; this.knock(p, (c, w) => { if (c) go(c, 0); else { no.textContent = w; old = ''; } }).then(() => { if (this.ask) this.ask.box = box; }); }; ul.append(h('div', { class: 'ro' }, h('i'), h('b', {}, r.n), h('span', {}, me ? a.w ? 'They are in the middle of something. Hold on' : 'Waiting until they let you in' : `${r.c} of ${PHNet.MAX}`), b)); }
    }, iv = setInterval(draw, 400); setTimeout(draw, 0);
  },
  tick(live) {
    this.live = live; const now = Date.now(); if (now < this.tK) return; this.tK = now + 300; this.wire(); if (this.host) { if (now - this.last > 7000) this.tell(); this.was = 1; } else if (this.was) { this.was = 0; this.say({ t: 'x' }); } this.door(); if (this.look > now && now > this.tA) { this.tA = now + 6000; this.say({ t: '?' }); }
    if (this.ask && now - this.ask.at > (this.ask.w ? 300000 : 85000)) { const a = this.ask; this.ask = null; a.f(null, 'No answer. They have to press Let in on their screen.'); }
  }
};
