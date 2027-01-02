'use strict';
/* ph_plots.js: sharing plots. Whoever owns a plot keeps the list of what stands on it and sends it round: ['g', 'b2', [plot, x, y, z, things, shared, who may]].
   A friend who may build there puts something down at once on his own screen and tells the owner: ['g', 'be', owner, plot, new, gone, 1 if he takes the coins himself]. The owner looks whether
   that is allowed, puts it into his list, and everybody gets the list again. Only what is different is built anew. Before a friend changes anything, the plot is kept as it was. */
Object.assign(PHBase, {
  put: new WeakSet(), ok: new Set(), tq: new Set(), tt: 0, sure: 0,
  /* one thing as a word, to compare two lists */
  kf(e) { return [e[0], e[1], e[2], e[3], e[4] || 0, e[5] || 0].join(); },
  clean(L, max = 12000) { const n = PHNet.num, O = []; if (Array.isArray(L)) for (const q of L.slice(0, max)) if (Array.isArray(q) && Object.prototype.hasOwnProperty.call(this.D, q[0])) O.push([q[0], n(q[1], -this.R - 4, this.R + 4), n(q[2], -this.R - 4, this.R + 4), n(q[3], -99, 99), n(q[4], 0, 25), n(q[5], 0, 20) | 0]); return O; },
  /* may this friend build on my plot, and may I build on that one */
  may(p, id) { return !!p.sh && (!PHNet.pub || this.ok.has(id)); },
  can(q) { return q.mine || !!q.b.sh && PHNet.on && PHNet.F.has(q.o) && (!PHNet.pub || (q.b.P || []).includes(PHNet.id)); },
  /* the plot under a point that you may build on */
  at(P) {
    let b = '', bd = 1e9; for (const [k, q] of this.B) { if (!this.can(q)) continue; const d = Math.hypot(P.x - q.b.x, P.z - q.b.z); if (d > this.R + 2 || P.y < q.b.y - 3 || P.y > q.b.y + 25) continue; if ((d > 19 || Math.abs(P.y - q.b.y) > 9) && !q.b.L.some(e => Math.hypot(q.b.x + e[1] - P.x, q.b.z + e[2] - P.z) < 4)) continue; const s = d - (q.mine ? 4 : 0); if (s < bd) { bd = s; b = k; } } return b;
  },
  /* ---------- out ---------- */
  soon(p) { this.tq.add(p); this.tt = Date.now() + 600 + Math.min(4000, p.L.length * 2); },
  tell(p) { if (!PHNet.on) return; const A = this.all; if (p && !A.includes(p)) return; (p ? [p] : A.slice()).forEach((b, i) => setTimeout(() => { if (PHNet.on && this.all.includes(b)) PHNet.ev('g', 'b2', [b.id, b.x, b.y, b.z, b.L.slice(0, this.PART).map(e => e.slice(0, 6)), b.sh ? 1 : 0, PHNet.pub && b.sh ? [...this.ok] : [], ...this.rest(b)]); }, i * 280)); },
  /* a big plot goes round in pieces: the first one comes with the rest of the news, the others follow as ['g', 'b3', [plot, which list, which piece, how many, things]] */
  PART: 280, pz: new Map(), rest(b) { const n = Math.min(44, Math.ceil(b.L.length / this.PART)); if (n < 2) return []; const v = (Math.random() * 1e9) | 0, L = b.L.slice(); for (let k = 1; k < n; k++) setTimeout(() => { if (PHNet.on && this.all.includes(b)) PHNet.ev('g', 'b3', [b.id, v, k, n, L.slice(k * this.PART, (k + 1) * this.PART).map(e => e.slice(0, 6))]); }, 90 * k); return [v, n]; },
  piece(f, a) { if (!Array.isArray(a) || !Array.isArray(a[4])) return; const z = this.pz.get(f.id + '~' + a[0]); if (!z || z.v !== a[1] || z.n !== a[3]) return; z.P[PHNet.num(a[2], 1, z.n - 1) | 0] = a[4]; for (let i = 0; i < z.n; i++) if (!z.P[i]) return; this.pz.delete(f.id + '~' + a[0]); const q = z.a.slice(0, 7); q[4] = [].concat(...z.P); this.got(f, q); },
  /* you have put something down or taken it away */
  did(b, add, del, r) { if (this.all.includes(b)) { if (b.bk) this.owe(b, del, add); this.soon(b); return; } const q = this.B.get(this.dk); if (!q || q.mine) return; q.ed = Date.now(); for (const e of add) this.put.add(e); const f = e => e.slice(0, 6); PHNet.ev('g', 'be', q.o, b.id, add.map(f), del.map(f), r ? 1 : 0); },
  /* coins and seeds that came back since the plot was kept as it was: putting it back costs them again, otherwise there is money in it */
  owe(p, del, add) { const o = p.bo || (p.bo = [0, 0]); o[0] += this.worth({ L: del }, 'co') - this.worth({ L: add }, 'co'); o[1] += this.worth({ L: del }) - this.worth({ L: add }); },
  /* ---------- in ---------- */
  mail() {
    const now = Date.now(); if (this.tq.size && now > this.tt) { const T = [...this.tq]; this.tq.clear(); for (const p of T) this.tell(p); }
    for (const q of this.B.values()) if (q.late && now - (q.ed || 0) > 2500) { const a = q.late, f = PHNet.F.get(q.o); q.late = null; if (f) this.got(f, a); }
  },
  net(k, d, f) {
    if (k === 'b2') { const a = d[2], n = Array.isArray(a) ? PHNet.num(a[8], 0, 44) | 0 : 0; if (n > 1) { if (this.pz.size > 40) this.pz.clear(); this.pz.set(f.id + '~' + a[0], { v: a[7], n, a, P: [a[4]] }); } else this.got(f, a); } else if (k === 'b3') this.piece(f, d[2]); else if (k === 'b') { /* somebody with an old version: he has one base and cannot share it */ const a = d[2]; if (Array.isArray(a) && ![...this.B.entries()].some(([x, q]) => q.o === f.id && x !== f.id + '~old')) this.got(f, ['old', a[0], a[1], a[2], a[3], 0, []]); }
    else if (k === 'bx') { const q = this.B.get(f.id + '~' + d[2]); if (q) { if (this.cur === f.id + '~' + d[2]) PHBuild.shut(); this.clear(q); this.B.delete(f.id + '~' + d[2]); } }
    else if (k === 'be' && d[2] === PHNet.id) this.from(f, d);
  },
  got(f, a) {
    if (!Array.isArray(a) || !/^[a-z0-9]{1,8}$/.test(String(a[0]))) return; const k = f.id + '~' + a[0], n = PHNet.num, L = this.clean(a[4]), sh = a[5] ? 1 : 0, P = Array.isArray(a[6]) ? a[6].slice(0, 8).map(String) : [], q = this.B.get(k), mine = [...this.B.values()].filter(o => o.o === f.id).length; if (!q && mine >= this.PLOTS) return;
    /* you are building there this very moment: his list may not know yet what you have just put down */
    if (q && Date.now() - (q.ed || 0) < 2500) { q.late = a; q.b.sh = sh; q.b.P = P; return; } const x = n(a[1]), y = n(a[2], 0, 300), z = n(a[3]), was = q && this.can(q);
    if (q && q.b.x === x && q.b.y === y && q.b.z === z) { q.n = f.n; q.b.sh = sh; q.b.P = P; this.diff(k, L); } else this.show(k, { id: a[0], x, y, z, L, sh, P }, f.n);
    const o = this.B.get(k); if (!o) return; const now = this.can(o); if (now && !was) this.say(`${f.n} lets you build on a plot`, 'Open the menu, go to Play and press Build', 6); else if (!q && !mine) this.say(`You can visit ${f.n}'s base`, 'It is in the menu, under Play', 5); if (was && !now && this.cur === k) { PHBuild.shut(); this.say(`${f.n} does not share this plot any more`, '', 4); }
  },
  /* only what is different */
  diff(k, L) { const q = this.B.get(k), A = new Set(q.b.L.map(this.kf)), N = new Set(L.map(this.kf)); this.apply(k, L.filter(e => !A.has(this.kf(e))), q.b.L.filter(e => !N.has(this.kf(e)))); },
  apply(k, add, del) {
    const q = this.B.get(k), b = q.b; if (!add.length && !del.length) return; let all = q.add && q.add.size > 40 && !this.edit; for (const e of del) { const i = b.L.indexOf(e); if (i < 0) continue; b.L.splice(i, 1); const g = q.add && q.add.get(e); if (g) PHBuild.minus(q, e, g); else all = 1; }
    for (const e of add) { b.L.push(e); if (all || !this.D[e[0]].mk) all = 1; else PHBuild.plus(q, e); } if (all) this.show(k, b, q.n);
  },
  /* a friend has built on one of my plots */
  from(f, d) {
    const p = this.all.find(b => b.id === d[3]); if (!p) return; if (!this.may(p, f.id)) { this.soon(p); return; } const now = Date.now(); if (!p.bk || now - (p.bt || 0) > 6e5) { p.bk = p.L.map(e => e.slice()); p.bo = [0, 0]; this.say(`${f.n} is building on your plot`, 'You can put it back in the menu, under Play', 6); } p.bt = now; p.bw = f.n;
    const H = new Set(p.L.map(this.kf)), A = this.clean(d[4], 90).filter(e => !H.has(this.kf(e)) && Math.hypot(e[1], e[2]) <= this.R + 3), W = new Set(this.clean(d[5], 40).map(this.kf)), X = p.L.filter(e => W.has(this.kf(e))); for (const e of A) if (e[0] === 'coins') e.push(Math.floor(now / 1000));
    if (!this.B.has(this.key(p))) this.show(this.key(p), p, null); this.apply(this.key(p), A, X); if (!d[6]) for (const e of X) { const D = this.D[e[0]]; if (D.co) PHCh.n = PHCh.n + D.co; else PHGames.seeds = PHGames.seeds + D.c; } if (!d[6]) this.owe(p, X, []); SLP.save(); this.soon(p);
  },
  /* as it was before the friends came */
  undo(p) { if (!p.bk) return; const o = p.bo || [0, 0]; PHCh.n = Math.max(0, PHCh.n - o[0]); PHGames.seeds = PHGames.seeds - o[1]; p.L = p.bk; delete p.bk; delete p.bo; delete p.bw; delete p.bt; SLP.save(); this.show(this.key(p), p, null); this.tell(p); this.say('It is how it was before', '', 4); },
  /* the whole plot comes to where you stand: the same roof or any other. What does not fit there you get back in coins and seeds */
  move(p) {
    const w = this.why(); if (w) { this.say(w[0], w[1], 5); return; } const P = Player.pos; for (const q of this.B.values()) if (q.b !== p && Math.hypot(q.b.x - P.x, q.b.z - P.z) < 24) { this.say(q.mine ? 'Another plot of yours is here' : 'This roof is taken', q.mine ? 'Go a bit further away from it' : `${q.n || 'Somebody'} lives here`, 4); return; }
    if (this.edit) PHBuild.shut(); const k = this.key(p), U = PHBuild, a0 = this.angOf(p), q0 = this.B.get(k); if (q0) { this.clear(q0); this.B.delete(k); } if (typeof PHClear !== 'undefined') { const Z = PHClear.P.get(k); if (Z) { PHClear.set(Z, []); PHClear.P.delete(k); } } const old = p.L, o = [p.x, p.y, p.z]; p.L = []; p.x = +P.x.toFixed(2); { const g = PHHome.bare(P.x, P.y, P.z); p.y = +(g != null && Math.abs(g - P.y) < 0.3 ? g : P.y).toFixed(2); } p.z = +P.z.toFixed(2); delete p.rm; delete p.bk; delete p.bo; delete p.bw; delete p.bt; SLP.d.pi = this.all.indexOf(p); this.cur = ''; U.gr = null; this.gk = ''; const da = this.angOf(p) - a0, c = Math.cos(da), s = Math.sin(da), r3 = v => Math.round(v * 1000) / 1000;
    /* from the bottom up, so that everything has something to stand on */
    const L = old.map(e => { const n = e.slice(); n[1] = r3(e[1] * c + e[2] * s); n[2] = r3(-e[1] * s + e[2] * c); n[3] = r3(Math.atan2(Math.sin(e[3] + da), Math.cos(e[3] + da))); return n; }), rank = e => (U.F[e[0]] === 'f' ? 0 : U.F[e[0]] ? 1 : 2), lost = []; L.sort((x, y) => Math.round(((x[4] || 0) - (y[4] || 0)) / 1.2) || rank(x) - rank(y) || (x[4] || 0) - (y[4] || 0));
    for (const e of L) { let ok; const hh = e[4] || 0, f = U.F[e[0]]; if (Math.hypot(e[1], e[2]) > this.R + 3) ok = 0; else if (f && f !== 'p') ok = !U.can(e, 1) && (hh < 0.3 || U.held(e[1], e[2], hh)); else { const g = U.ground(p.x + e[1], p.z + e[2]); ok = hh < 0.3 ? g != null && Math.abs(g - p.y) < 0.32 : p.L.some(q => (U.F[q[0]] || hh - (q[4] || 0) < 1.5) && (q[4] || 0) <= hh + 0.1 && hh - (q[4] || 0) < 3.1 && Math.hypot(q[1] - e[1], q[2] - e[2]) < 2.2); } if (ok) p.L.push(e); else lost.push(e); }
    if (lost.length) { PHCh.n = PHCh.n + this.worth({ L: lost }, 'co'); PHGames.seeds = PHGames.seeds + this.worth({ L: lost }); } void o; SLP.save(); this.show(k, p, null); this.tell(p); PHHome.q = null; PHHome.mv = 0; PHWind.burst(P, 26, 5); PHRustle(0.1, 12); this.say(this.all.length > 1 ? `Plot ${SLP.d.pi + 1} is here now` : 'Your base is here now', lost.length ? `${lost.length} ${lost.length === 1 ? 'thing' : 'things'} did not fit on this roof. You got the coins and seeds back` : 'Everything came along', 6);
  },
  quit(p) { const A = this.all, i = A.indexOf(p); if (i < 0) return; if (this.edit) PHBuild.shut(); const s = this.worth(p), c = this.worth(p, 'co'); PHGames.seeds = PHGames.seeds + s; PHCh.n = PHCh.n + c; A.splice(i, 1); SLP.d.pi = clamp((SLP.d.pi | 0) - (i <= (SLP.d.pi | 0) ? 1 : 0), 0, 9); SLP.save(); const q = this.B.get(this.key(p)); if (q) { this.clear(q); this.B.delete(this.key(p)); } if (PHNet.on) PHNet.ev('g', 'bx', p.id); this.say('You gave the plot up', `You got ${c} coins and ${s} seeds back`, 5); },
  /* ---------- the page in the menu ---------- */
  rows(row, go) {
    const A = this.all, H = PHHome, re = f => () => { f(); SLP.save(); SLMenu.draw(); }, nm = i => A.length > 1 ? `Plot ${i + 1}` : 'Your base';
    if (!A.length) row('Build your base', 'We find you a good roof and you can start right away. Or stand still on any roof you like, and it asks you', 'Start', go(() => H.start()));
    A.forEach((p, i) => {
      const g = () => { SLP.d.pi = i; }; row(nm(i), p.L.length === 1 ? '1 thing on it' : `${p.L.length} things on it`, 'Build', go(() => { g(); this.open(this.key(p)); })); if (A.length > 1) row(`Go to plot ${i + 1}`, '', 'Go', go(() => { g(); this.home(p); })); else row('Go there', '', 'Go', go(() => this.home(p)));
      row(`Move ${A.length > 1 ? 'plot ' + (i + 1) : 'it'}`, 'Go wherever you want it, on this roof or any other, and stand still. Everything on it comes along', 'Move it', go(() => H.move(p)));
      row(p.sh ? `Friends can build on ${A.length > 1 ? 'plot ' + (i + 1) : 'it'}` : `Only you can build on ${A.length > 1 ? 'plot ' + (i + 1) : 'it'}`, p.sh ? 'Everybody on your server can put things down and take them away. In the public city only the people you pick' : 'Share it, and your friends on the same server can build with you', p.sh ? 'Stop sharing' : 'Share it', re(() => { p.sh = p.sh ? 0 : 1; this.tell(p); }));
      if (p.bk) row(`${p.bw || 'A friend'} changed something here`, 'Puts everything back to how it was before. What you built since then goes too', 'Put it back', go(() => this.undo(p)));
      const s = this.sure === p.id; row(s ? 'Really? Everything on it goes away' : `Give ${A.length > 1 ? 'plot ' + (i + 1) : 'it'} up`, 'You get all the coins and seeds back', s ? 'Yes, give it up' : 'Give it up', s ? go(() => { this.sure = 0; this.quit(p); }) : re(() => { this.sure = p.id; }));
    });
    if (A.length && A.length < this.PLOTS) { row('Claim another roof', `You have ${A.length} of ${this.PLOTS}. Go to any roof you like and stand still there. Your old one stays`, 'Claim one', go(() => H.more())); if (!this.why() && ![...this.B.values()].some(q => Math.hypot(q.b.x - Player.pos.x, q.b.z - Player.pos.z) < 24)) row('Claim the roof you are on', `It is ${H.size(H.room(Player.pos.x, Player.pos.y, Player.pos.z))}`, 'Claim it', go(() => this.claim())); }
    if (PHNet.pub && A.some(p => p.sh)) for (const f of PHNet.F.values()) if (f.known) { const y = this.ok.has(f.id); row(y ? `${f.n} can build with you` : `Let ${f.n} build with you?`, 'On the plots that you share', y ? 'Stop' : 'Let them', re(() => { if (y) this.ok.delete(f.id); else this.ok.add(f.id); this.tell(); })); }
    for (const [k, q] of this.B) if (!q.mine) { if (this.can(q)) row(`${q.n || 'Friend'}'s plot`, `${q.b.L.length} things on it, and you can build here`, 'Build', go(() => this.open(k))); else row(`${q.n || 'Friend'}'s base`, `${q.b.L.length} things on it`, 'Visit', go(() => this.home(q.b))); }
  }
});
