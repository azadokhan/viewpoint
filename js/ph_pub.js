'use strict';
/* ph_pub.js: the public city. It is always in the list and there is no owner: the code of it is known to everybody, and whoever is inside keeps it going. If nobody is in it you are the first.
   Four people fit into one. When it is full the next one opens by itself, and whoever sits alone in the second one moves over when there is room again.
   You do not know the people in there, so: no voices, and everything goes over the message boards (ph_bus.js) and never directly, so nobody learns the internet address of somebody else.
   Everybody sees the username that you typed, and the card says so before you go in. No name or a rude one: you get the name of a plant, made from your number. */
const PHPub = {
  CODE: 'PUBCT', N: 8, R: new Map(), no: new Set(), said: 0, next: 0, was: 0, t0: 0, al: 0,
  A: ['Mossy', 'Sunny', 'Misty', 'Golden', 'Windy', 'Quiet', 'Brave', 'Lucky', 'Rainy', 'Tiny', 'Giant', 'Wild', 'Happy', 'Sleepy', 'Swift', 'Silver'], B: ['Fern', 'Ivy', 'Maple', 'Cactus', 'Clover', 'Bamboo', 'Lotus', 'Willow', 'Tulip', 'Acorn', 'Poppy', 'Cedar', 'Basil', 'Daisy', 'Olive', 'Thistle'],
  is(c) { return typeof c === 'string' && c.length === 6 && c.startsWith(this.CODE) && c[5] >= '2' && c[5] <= '9'; },
  no_(c) { return this.is(c) ? +c[5] - 1 : 0; }, code(r) { return this.CODE + (r + 1); },
  nick(id) { let v = 2166136261; for (const c of String(id)) v = Math.imul(v ^ c.charCodeAt(0), 16777619) >>> 0; v ^= v >>> 15; return this.A[v & 15] + ' ' + this.B[(v >>> 5) & 15]; },
  /* rude words, also written with numbers and signs in between. It is looked at by the one who reads the name, so nobody gets around it */
  BAD: /f+u+c+k|s+h+i+t|b+i+t+c+h|n+i+g+(g|a|e)|f+a+g+(g|o|s|$)|c+u+n+t|d+i+c+k|c+o+c+k(?!p|t|r)|p+u+s+s+y|p+e+n+i+s|v+a+g+i+n|p+o+r+n|r+a+p+(e|i)(?!r)|s+l+u+t|w+h+o+r+e|h+i+t+l+e+r|n+a+z+i|k+k+k|r+e+t+a+r+d|^s+e+x|s+e+x+(y|$)|a+s+s+h+o+l|^a+s+s+$|c+u+m+$|k+y+s+$|t+i+t+s|b+o+o+b|d+i+l+d|j+i+z+z|t+w+a+t|w+a+n+k/,
  clean(n, id) { n = PHNet.name(n); const q = n.toLowerCase().normalize('NFKD').replace(/[0134578]/g, c => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b' })[c]).replace(/[^a-z]/g, ''); return n === 'Friend' || this.BAD.test(q) || (n.match(/\d/g) || []).length > 6 ? this.nick(id) : n; },
  get mine() { return this.clean(Save.data.username || '', this.me); },
  get here() { return PHNet.on ? this.no_(PHNet.code) : 0; }, get me() { return 'pub-' + PHOnline.id; },
  /* the others in city r, and how many there are in all of them */
  in(r) { const n = Date.now(); let c = 0; for (const q of this.R.values()) if (q.r === r && n - q.t < 17000) c++; return c; }, get all() { let c = this.here ? 1 : 0; for (let r = 1; r <= this.N; r++) c += this.in(r); return c; },
  /* the fullest one that still has room */
  pick(not = 0) { let b = 0, n = -1; for (let r = 1; r <= this.N; r++) { const c = this.in(r); if (r !== not && c < PHNet.MAX && c > n) { b = r; n = c; } } return b || 1; },
  /* looks like a room of ph_wire.js, but there is no direct line in it */
  room() { const f = () => { }; return { onError: f, onUserJoin: f, onUserLeave: f, onPeerStream: f, addStream: async () => { }, makeAction: () => ({ send: f, onMessage: f }), getSelf: async () => ({ userId: this.me }), leave: async () => { } }; },
  /* ---------- who is in which one ---------- */
  say(r) { this.next = Date.now() + 5000; PHOnline.say('p' + r + Math.floor(PHNet.at || 0).toString(36).padStart(9, '0').slice(-9)); },
  hear(m) { const id = m.slice(0, 16), r = +m[17], at = parseInt(m.slice(18), 36); if (!/^[0-9a-f]{16}p[0-8][0-9a-z]{9}$/.test(m) || id === PHOnline.id) return; if (!r) this.R.delete(id); else if (this.R.has(id) || this.R.size < 200) this.R.set(id, { r, at, t: Date.now() }); },
  tick() {
    const now = Date.now(), r = this.here; for (const [id, q] of this.R) if (now - q.t > 17000) this.R.delete(id); if (r !== this.was) { this.was = r; this.t0 = now; this.al = now; this.say(r); } else if (r && now >= this.next) this.say(r); if (!r || PHNet.want) return; if (now - this.t0 < 25000 && PHNet.real) this.aside();
    const busy = PHGames.cur || PHGames.ask; if (now - this.t0 > 4000 && this.in(r) >= PHNet.MAX && !busy) { let k = 0; for (const [id, q] of this.R) if (q.r === r && (q.at < PHNet.at || q.at === PHNet.at && id < PHOnline.id)) k++; if (k >= PHNet.MAX) { this.move(this.pick(r), 'That city was full'); return; } }
    if (PHNet.real || busy) { this.al = now; return; } if (now - this.al > 15000) { this.al = now; let b = 0, n = 0; for (let q = 1; q <= this.N; q++) { const c = this.in(q); if (q !== r && c > n && c < PHNet.MAX) { b = q; n = c; } } if (b && !this.in(r) && (n > 1 || b < r)) this.move(b, 'There are people in the next city'); }
  },
  /* everybody starts on the same roof: whoever came last takes a step to the side, so that two people do not stand inside each other */
  aside() {
    const P = Player.pos, v = Player.vel; if (!Player.onGround || Math.hypot(v.x, v.z) > 0.5 || PHRide.on || PHGames.cur) return; let n = 0; for (const f of PHNet.F.values()) if (f.known && f.p.distanceTo(P) < 0.9 && (f.at < PHNet.at || f.at === PHNet.at && f.id < PHNet.id)) n++; if (!n) return;
    for (let i = 0; i < 8; i++) { const a = (i + this.R.size % 3) * 2.39996, r = 1.7 + 0.5 * (n - 1), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r, s = FlyEnv.surf(x, z, P.y + 1.2); if (!s || Math.abs(s.y - P.y) > 0.12 || vpRay(V3(P.x, P.y + 1, P.z), V3(Math.cos(a), 0, Math.sin(a)), r + 0.5) || [...PHNet.F.values()].some(f => f.known && Math.hypot(f.p.x - x, f.p.z - z) < 0.9)) continue; P.x = x; P.z = z; return; }
  },
  move(r, why) { PHNet.join(this.code(r), 0, { hop: why }); },
  /* somebody is annoying: he is gone for you, and whatever he does does not reach you any more */
  hide(id) { const f = PHNet.F.get(id); this.no.add(id); if (!f) return; const n = f.n; f.known = 0; PHNet.bye(id); PHNet.say(n + ' is hidden', 'You do not see them any more', 4); },
  /* ---------- the card in the list, and the page in the menu ---------- */
  card(go) {
    const s = h('span', {}), b = h('button', { class: 'btn' }, 'Join'), c = h('div', { class: 'c w l phpb' }, h('div', { class: 'ro' }, h('i'), h('b', {}, 'Public city'), s, b), h('span', { class: 'd' }, 'Always open and anybody can come in. There are no voices.'));
    const i = h('input', { maxlength: 14, 'aria-label': 'Your username', placeholder: this.nick(this.me), autocomplete: 'off', spellcheck: 'false', value: PHLobby.name() === 'Friend' ? '' : PHLobby.name() }), w = h('span', { class: 'd' }); i.value = PHLobby.name() === 'Friend' ? '' : PHLobby.name();
    const nm = () => { const t = $('#slt input'); if (t && t !== i) { t.value = i.value; t.dispatchEvent(new Event('input', { bubbles: true })); t.dispatchEvent(new Event('change', { bubbles: true })); } Save.data.username = i.value.trim() ? PHNet.name(i.value) : ''; Save.write(); const v = this.mine; w.textContent = v === PHNet.name(i.value) ? 'Everybody in there sees it. Do not use your real name.' : `You are ${v} in there. Type a username if you want a different one.`; }; i.addEventListener('input', nm); for (const k of ['keydown', 'keyup', 'keypress']) i.addEventListener(k, e => e.stopPropagation()); c.append(h('div', { class: 'nm' }, h('span', { class: 'd' }, 'Your username'), i), w); { const v = this.mine; w.textContent = v === PHNet.name(i.value) ? 'Everybody in there sees it. Do not use your real name.' : `You are ${v} in there. Type a username if you want a different one.`; }
    b.onclick = () => go(this.code(this.pick()), 0); const draw = () => { const n = this.all, t = !PHOnline.n ? 'Always open' : n ? n + (n === 1 ? ' person inside' : ' people inside') : 'Nobody inside yet'; if (s.textContent !== t) s.textContent = t; }; draw(); const iv = setInterval(() => { if (c.isConnected) c._in = 1; else if (c._in) { clearInterval(iv); return; } draw(); }, 500); return c;
  },
  page(pg) {
    const N = PHNet; pg.append(h('h2', {}, 'Public city'), h('p', { class: 'ld' }, `You are ${this.mine} in here. Up to ${N.MAX} people and no voices.`)); const row = (t, d, b, f) => pg.append(SLMenu.row({ n: '', t, d, b, f }));
    for (const f of [...N.F.values()]) if (f.known) row(f.n, f.away || f.idle ? 'Not looking at the game' : 'Playing', 'Hide them', () => { this.hide(f.id); SLMenu.draw(); }); if (!N.real) pg.append(h('p', { class: 'ld' }, PHLink.why(0, (performance.now() - N.t0) / 1000)[1])); row('Leave the public city', 'You stay in the city, on your own', 'Leave', () => { SLMenu.close(); N.leave(); });
  }
};
{
  const N = PHNet, P = PHPub, O = PHOnline;
  { const f = O.hear; O.hear = function (w, b) { if (b.length === 27) { P.hear(new TextDecoder().decode(b)); return; } const r = f.apply(this, arguments); if (b.length === 17 && b[16] === 63 && P.here) P.next = Math.min(P.next, Date.now() + 100 + Math.random() * 900); else if (b.length === 17 && b[16] === 120) P.R.delete(new TextDecoder().decode(b.slice(0, 16))); return r; }; }
  { const f = O.tick; O.tick = function () { const r = f.apply(this, arguments); P.tick(); return r; }; }
  { const f = N.got; N.got = function (k, d, id) { if (this.pub) { if (P.no.has(id) || typeof id !== 'string' || !/^pub-[0-9a-f]{16}$/.test(id)) return; if (k === 'h' && d && typeof d === 'object') { d.n = P.clean(d.n, id); d.m = 0; } if (k === 'e') { const n = performance.now(), q = this.F.get(id); if (q) { if (n - (q.eT || 0) > 2000) { q.eT = n; q.eN = 0; } if (++q.eN > 90) return; } if (Array.isArray(d) && d[0] === 'g' && d[1] === 'sm') return; } } return f.apply(this, arguments); }; }
  { const f = N.hello; N.hello = function (to) { if (!this.pub) return f.apply(this, arguments); const u = Save.data.username; Save.data.username = P.mine; try { return f.apply(this, arguments); } finally { Save.data.username = u; } }; }
  { const f = N.keep; N.keep = function () { if (!this.pub) return f.apply(this, arguments); }; }
  { const f = PHVoice.mic; PHVoice.mic = async function () { if (N.pub) { N.say('No voices in the public city', 'Make your own server to talk with your friends', 5); return; } return f.apply(this, arguments); }; }
  { const f = PHLink.why; PHLink.why = function (made, s) { const w = f.apply(this, arguments); return N.pub && !/internet|blocks multi/.test(w[0]) ? s < 6 ? ['looking who is here', 'One moment.'] : ['nobody else is here yet', 'You are in. Play, and whoever comes in shows up here.'] : w; }; }
  { const f = PHNetUI.draw; PHNetUI.draw = function () { const r = f.apply(this, arguments); if (this.ls) { this.mb.style.display = N.pub ? 'none' : ''; if (N.pub) this.ls.firstChild.textContent = 'Public city'; } return r; }; }
  { const f = PHNetUI.page; PHNetUI.page = function (pg) { if (N.on && N.pub) P.page(pg); else f.apply(this, arguments); }; }
  { const f = PHNetUI.start; PHNetUI.start = function (go) { const b = f.apply(this, arguments), l = b.querySelector('.c.w.l'); if (l) l.before(P.card(go)); return b; }; }
  $('#slStyle').textContent += '.phpb{box-shadow:inset 0 0 0 2px #a9cf5c88}.phpb .ro{display:flex;align-items:center;gap:12px}.phpb .ro i{flex:none;width:10px;height:10px;border-radius:50%;background:#a9cf5c;box-shadow:0 0 0 4px #a9cf5c33}.phpb .ro span{margin-left:auto}.phpb .ro .btn{background:#a9cf5c!important;color:#16200a!important}.phpb .d{font-size:15px!important}.phpb .nm{display:flex;align-items:center;gap:12px}.phpb .nm input{width:190px!important;text-transform:none!important;letter-spacing:0!important;font-size:17px!important}';
}
