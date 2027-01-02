'use strict';
/* ph_games.js: things to do together, or against the clock on your own. A vine race, where every wreath you fly through gives some of your vine back. Hide and seek is in
   ph_hide.js. They pay seeds, and seeds are what your garden (ph_base.js) is made of. */
const PHGames = {
  cur: null, ask: null, hold: 0, T: {},
  free() { return Game.mode === OpenWorld && OpenWorld.active && SoStory.mode === 'free' && !!Snap.body && !SLTitle.el && !(typeof PHSide !== 'undefined' && PHSide.cur) && !SLJobs.cur && !(Inside && Inside.cur) && !(PHAbove.side | 0) && !VPCine.on && !Player.downed && !OpenWorld.downing; },
  get seeds() { if (SLP.d.seeds == null) SLP.d.seeds = 14; return SLP.d.seeds; }, set seeds(v) { SLP.d.seeds = Math.max(0, Math.round(v)); SLP.save(); },
  give(n) { this.seeds = this.seeds + n; return `+${n} ${n === 1 ? 'seed' : 'seeds'}`; },
  name(id) { const f = PHNet.F.get(id); return f ? f.n : 'You'; }, /* with friends the clock is the real one, so a slow machine gets no extra time */
  real(dt) { if (this.who.length < 2) return dt; const n = performance.now(), d = (n - (this.n0 || n)) / 1000; this.n0 = n; return Math.min(d, 60); },
  me() { return PHNet.on ? PHNet.id : 'me'; },
  clock(t) { t = Math.max(0, t); const s = Math.floor(t % 60); return Math.floor(t / 60) + ':' + (s < 10 ? '0' : '') + s; }, exact(t) { return this.clock(t) + '.' + Math.floor(t * 10 % 10); },
  tone(f, g = 0.08, d = 0.25) { Sfx.tone({ freq: f, to: f, type: 'sine', gain: g, dur: d }); },

  /* ---------- asking the others ---------- */
  invite(type, data) {
    if (!this.free()) { VPCity.say('Not right now', 'Finish what you are doing first', 4); return; } this.stop(); const friends = PHNet.on ? [...PHNet.F.values()].filter(f => f.known && !f.away) : []; if (!friends.length) { this.go(type, data, [this.me()]); return; }
    this.ask = { type, data, yes: [PHNet.id], no: [], t: 25, host: 1, n: friends.length }; PHNet.ev('g', 'in', type, data); this.wait();
  },
  wait() { const a = this.ask, w = a.yes.slice(1).map(i => this.name(i)); const c = this.T[a.type]; this.card(c.n, w.length ? w.join(' and ') + (w.length > 1 ? ' are in' : ' is in') : 'Asking your friends', [], w.length || c.solo ? [w.length ? 'Start' : c.alone || 'Race alone', () => this.launch()] : null, ['Cancel', () => { PHNet.ev('g', 'x'); this.stop(); }]); },
  launch() { const a = this.ask; if (!a || !a.host) return; if (!this.T[a.type].solo && a.yes.length < 2) { PHNet.ev('g', 'x'); this.stop(); VPCity.say('Nobody else is in', 'You need two people for this', 4); return; } if (!this.T[a.type].solo) { a.data.s = a.yes[Math.floor(Math.random() * a.yes.length)]; } PHNet.ev('g', 'go', a.type, a.data, a.yes); this.go(a.type, a.data, a.yes); },
  go(type, data, who) { this.ask = null; this.shut(); if (SLMenu.el && !SLMenu.el.hidden) SLMenu.close(); this.cur = this.T[type]; this.who = who; this.n0 = performance.now(); this.calm(); if (this.cur.begin(data, who) === false) { this.cur = null; VPCity.say('That did not work here', 'Try it somewhere else', 4); } },
  stop() { const c = this.cur; this.cur = null; this.ask = null; this.shut(); if (c) c.end(); this.big(''); this.top(''); this.goal(null); if (this.hold) { this.hold = 0; Player.enabled = true; } PHGang.t = Math.min(PHGang.t, 14); VPCity.evT = Math.min(VPCity.evT, 25); },
  calm() { PHGang.clear(); PHGang.t = 60; VPCity.evT = 60; },
  net(d, f) {
    const k = d[1], num = PHNet.num; if (!f.known) return;
    if (k === 'in') { if (!Object.prototype.hasOwnProperty.call(this.T, d[2]) || !d[3] || typeof d[3] !== 'object') return; if (this.cur || this.ask || !this.free()) { PHNet.ev('g', 'no', f.id); return; } this.ask = { type: d[2], from: f.id, t: 24 }; this.tone(660); this.card(f.n + this.T[d[2]].inv, this.T[d[2]].d, [], ['Join', () => { PHNet.ev('g', 'ok', f.id); this.card('You are in', 'Waiting for ' + f.n + ' to start', [], null, null); }], ['Not now', () => { PHNet.ev('g', 'no', f.id); this.ask = null; this.shut(); }]); }
    else if (k === 'ok' || k === 'no') { const a = this.ask; if (!a || !a.host || d[2] !== PHNet.id) return; if (k === 'ok') { if (!a.yes.includes(f.id)) a.yes.push(f.id); this.tone(784); } else if (!a.no.includes(f.id)) a.no.push(f.id); if (a.yes.length - 1 + a.no.length >= a.n) { if (a.yes.length > 1) this.launch(); else { this.stop(); VPCity.say('Not now', 'Your friends are busy', 3); } } else this.wait(); }
    else if (k === 'go') { const a = this.ask; if (!a || a.from !== f.id || !Array.isArray(d[4])) return; const w = d[4].map(String).slice(0, 4); if (!w.includes(PHNet.id)) { this.ask = null; this.shut(); return; } this.go(a.type, d[3], w); }
    else if (k === 'x') { if (this.ask && this.ask.from === f.id) { this.ask = null; this.shut(); VPCity.say(f.n + ' cancelled it', '', 3); } }
    else if (k === 'b' || k === 'b2' || k === 'b3' || k === 'bx' || k === 'be') { if (typeof PHBase !== 'undefined') PHBase.net(k, d, f); }
    else if (this.cur && this.who.includes(f.id)) this.cur.net(d, f, num);
  },
  left(id) { if (this.ask && this.ask.from === id) { this.ask = null; this.shut(); } if (this.cur && this.who.includes(id)) { this.who = this.who.filter(q => q !== id); this.cur.left(id); } if (typeof PHBase !== 'undefined') PHBase.drop(id); },

  /* ---------- what is on the glass ---------- */
  el(k, cls) { const q = '_' + k; if (!this[q]) { const e = this[q] = h('div', { id: k }); if (cls) e.className = cls; (k === 'phcard' ? document.body : $('#sl')).append(e); } return this[q]; },
  top(a, b) { const e = this.el('phtop'), t = a + '|' + (b || ''); if (this.t0 === t) return; this.t0 = t; e.innerHTML = ''; e.style.display = a ? '' : 'none'; if (a) e.append(h('b', {}, a), h('span', {}, b || '')); },
  big(a, b) { const e = this.el('phbig'), t = a + '|' + (b || ''); if (this.b0 === t) return; this.b0 = t; e.innerHTML = ''; e.style.display = a ? '' : 'none'; if (a) e.append(h('b', {}, a), h('span', {}, b || '')); },
  /* a card with two buttons. Enter is the first one, Backspace the second */
  card(t, d, rows, a, b) {
    const e = this.el('phcard'); e.innerHTML = ''; e.style.display = ''; this.kA = a && a[1]; this.kB = b && b[1]; e.append(h('h3', {}, t)); if (d) e.append(h('p', {}, d)); for (const r of rows) e.append(h('div', { class: 'r' + (r[2] ? ' me' : '') }, h('span', {}, r[0]), h('b', {}, r[1]))); const f = h('div', { class: 'f' }); for (const [q, c, key] of [[a, 'go', 'Enter'], [b, '', 'Backspace']]) if (q) { const x = h('button', { class: c }, q[0]); if (!phT()) x.append(h('kbd', {}, key === 'Enter' ? '↵' : '⌫')); let u = 0; const hit = v => { v.preventDefault(); v.stopPropagation(); if (u) return; u = 1; setTimeout(() => { u = 0; }, 350); q[1](); }; x.addEventListener('pointerup', hit); x.addEventListener('click', hit); f.append(x); } e.append(f); for (const k of ['pointerdown', 'touchstart']) f.addEventListener(k, v => v.stopPropagation(), { passive: true });
  },
  shut() { if (this._phcard) this._phcard.style.display = 'none'; this.kA = this.kB = null; },
  goal(p, n) { const e = this.el('phgoal'); if (!p) { if (this.g0 !== 0) { this.g0 = 0; e.style.display = 'none'; } return; } if (this.g0 !== 1) { this.g0 = 1; e.style.display = ''; e.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 20L4 9h16z"/></svg><span></span>'; } const q = this.q || (this.q = V3()), W = innerWidth, H = innerHeight; q.copy(p).project(R.camera); let x = q.x, y = q.y; const back = q.z > 1; if (back) { x = -x; y = -Math.abs(y) - 0.2; } const k = Math.max(Math.abs(x) / 0.88, y > 0 ? y / 0.72 : -y / 0.6); if (k > 1 || back) { x /= Math.max(k, 0.01); y /= Math.max(k, 0.01); } e.style.transform = `translate3d(${((x * 0.5 + 0.5) * W).toFixed(1)}px,${((0.5 - y * 0.5) * H).toFixed(1)}px,0) translate(-50%,-100%)`; const m = Math.round(p.distanceTo(Player.pos)) + ' m'; if (this.gm !== m) { this.gm = m; e.lastChild.textContent = m; } },

  /* a low ring of light on the ground shows how far it goes */
  edge() { const W = World.cur; if (!this.eg || this.eg.userData.W !== W) { const g = new THREE.CylinderGeometry(this.R, this.R, 5, 96, 1, true), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying float y; void main(){ y = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying float y; void main(){ gl_FragColor = vec4(0.66, 0.85, 0.30, 0.34 * pow(1.0 - y, 2.5)); }' }); this.eg = new THREE.Mesh(g, m); this.eg.userData.W = W; W.scene.add(this.eg); } this.eg.visible = true; this.eg.position.set(this.c.x, 2.5, this.c.z); },

  tick(dt) {
    { const D = document.body.classList, a = !!this.t0 && this.t0 !== '|', e = typeof PHBase !== 'undefined' && !!PHBase.edit, b = e || typeof PHHide !== 'undefined' && !!PHHide.on || !!this.ask || PHG.L.length > 0; if (a !== this.c1) D.toggle('phup', this.c1 = a); if (b !== this.c2) D.toggle('phlow', this.c2 = b); if (e !== this.c3) D.toggle('phbld', this.c3 = e); }
    if (!$('#sl')) return; const c = this.cur, a = this.ask; if (a && (a.t -= dt) <= 0) { if (a.host) { if (a.yes.length > 1) this.launch(); else { PHNet.ev('g', 'x'); this.stop(); VPCity.say('Nobody answered', '', 3); } } else { this.ask = null; this.shut(); } }
    if (this.kA && Input.rawPressed && Input.rawPressed('Enter')) { const f = this.kA; f(); } else if (this.kB && Input.rawPressed && Input.rawPressed('Backspace')) { const f = this.kB; f(); }
    if (!c) return; if (!OpenWorld.active || SoStory.mode !== 'free' || (Inside && Inside.cur)) { this.stop(); return; } PHGang.t = Math.max(PHGang.t, 20); VPCity.evT = Math.max(VPCity.evT, 20); if (this.hold) { Player.enabled = false; Player.vel.set(0, Math.min(0, Player.vel.y), 0); }
    c.tick(dt);
  }
};

/* ---------- the race ---------- */
const PHRace = {
  L: [{ id: 'roof', n: 'Rooftop run', d: 'Ten wreaths over the middle of the city', at: [-236, -58], s: 41, c: 10 }, { id: 'river', n: 'Riverside', d: 'Ten wreaths down by the water', at: [120, 180], s: 77, c: 10 }, { id: 'park', n: 'Round the park', d: 'Twelve wreaths, with trees in the way', at: [240, -120], s: 23, c: 12 }, { id: 'long', n: 'The long way', d: 'Eighteen wreaths. Save your vine', at: [-60, 60], s: 95, c: 18 }],
  R: 5.4,
  /* the same way every time: each wreath hangs over whatever is there, never further up than a vine can climb */
  path(C) {
    if (C.P && C.W === World.cur) return C.P; const W = World.cur, net = W.net, r = mulberry32(C.s), n0 = net.nearest(C.at[0], C.at[1]), S = V3(n0.x, 0.3, n0.z), P = []; let l = S.clone(), a = r() * TAU, y0 = 0; const top = (x, z) => { let hi = -9, lo = 999, wet = false; for (const [i, j] of [[0, 0], [3.4, 0], [-3.4, 0], [0, 3.4], [0, -3.4]]) { const q = FlyEnv.surf(x + i, z + j, 300); if (q.water) wet = true; hi = Math.max(hi, q.y); lo = Math.min(lo, q.y); } return { hi, lo, wet }; };
    for (let i = 0; i < C.c; i++) { let ok = null; for (let g = 0; g < 160 && !ok; g++) { const b = a + (r() - 0.5) * (1.3 + g * 0.04), d = 48 + r() * 30, x = l.x + Math.sin(b) * d, z = l.z + Math.cos(b) * d, m = net.nearest(x, z); if (Math.hypot(m.x - x, m.z - z) > 62) continue; const t = top(x, z); if (t.wet || t.hi > 58 || t.hi - y0 > 24 || (t.hi - t.lo > 9 && g < 110) || P.some(p => Math.hypot(p.x - x, p.z - z) < 30)) continue; ok = V3(x, t.hi + 6.5, z); a = b; y0 = t.hi; } if (!ok) break; P.push(ok); l = ok; }
    C.W = W; C.S = S; return C.P = P;
  },
  wreath() {
    const g = new THREE.Group(), N = 74, I = new THREE.InstancedMesh(PHVine.leaf(), PHVine.mat(), N), r = mulberry32(5), M = PHVine.M, C = new THREE.Color(), X = V3(), Y = V3(), Z = V3(); for (let i = 0; i < N; i++) { const a = i / N * TAU + r() * 0.05, k = 0.42 + r() * 0.34, o = 3.5 + (r() - 0.5) * 0.5, s = r() < 0.5 ? 1 : -1; Y.set(-Math.sin(a) * s + Math.cos(a) * (0.3 + r() * 0.8), Math.cos(a) * s + Math.sin(a) * (0.3 + r() * 0.8), (r() - 0.5) * 0.7).normalize(); Z.set((r() - 0.5) * 0.7, 0.2, r() < 0.5 ? 1 : -1); Z.addScaledVector(Y, -Z.dot(Y)).normalize(); X.crossVectors(Y, Z); M.set(X.x * k, Y.x * k, Z.x * k, Math.cos(a) * o, X.y * k, Y.y * k, Z.y * k, Math.sin(a) * o, X.z * k, Y.z * k, Z.z * k, (r() - 0.5) * 0.3, 0, 0, 0, 1); I.setMatrixAt(i, M); I.setColorAt(i, C.set(PHVine.C[Math.floor(r() * PHVine.C.length)]).multiplyScalar(0.8 + r() * 0.5)); } I.frustumCulled = false; g.add(I);
    for (let k = 0; k < 2; k++) { const R0 = new PHVineRope({ seg: 34, leaves: 2, seed: 3 + k, thick: 3.4, col: ['#6d5236', '#5f6a34'] }), P = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * TAU + k; P.push(V3(Math.cos(a) * (3.45 + 0.12 * Math.sin(a * 5 + k * 2)), Math.sin(a) * (3.45 + 0.12 * Math.sin(a * 5 + k * 2)), 0.14 * Math.cos(a * 4 + k * 3))); } R0.set(P, 1); g.add(R0.m); }
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.7, 0.7), transparent: true, opacity: 0.9, depthWrite: false }), t = new THREE.Mesh(new THREE.TorusGeometry(3.02, 0.045, 6, 60), m); g.add(t); g.userData = { m, W: World.cur }; g.visible = false; World.cur.scene.add(g); return g;
  },
  begin(d, who) {
    const C = this.L.find(q => q.id === (d && d.id)); if (!C) return false; let P = null; if (d.P) { P = (Array.isArray(d.P) ? d.P : []).slice(0, 24).map(q => V3(PHNet.num(q[0]), PHNet.num(q[1], 0, 200), PHNet.num(q[2]))); this.path(C); } else P = this.path(C); if (!P || P.length < 4) return false; this.C = C; this.P = P; this.i = 0; this.t = 0; this.cd = 3.6; this.done = 0; this.T = new Map(); this.I = new Map(); for (const id of who) this.I.set(id, 0); if (!this.w || this.w[0].userData.W !== World.cur) this.w = [this.wreath(), this.wreath()];
    const n = Math.max(0, who.indexOf(PHGames.me())), a = Math.atan2(P[0].x - C.S.x, P[0].z - C.S.z), o = (n - (who.length - 1) / 2) * 2.2, x = C.S.x + Math.cos(a) * o, z = C.S.z - Math.sin(a) * o; Player.reset(V3(x, FlyEnv.surf(x, z, 3).y + 0.1, z), a + Math.PI); Player.yaw = a + Math.PI; Player.pitch = 0.12; PHStam.v = PHStam.max(); PHStam.tired = false; PHGames.hold = 1; this.show(); PHGames.goal(P[0]);
  },
  show() { const W = this.w; if (!W) return; for (let k = 0; k < 2; k++) { const p = this.P[this.i + k], g = W[k]; g.visible = !!p && !this.done; if (!p) continue; const l = this.P[this.i + k - 1] || this.C.S; g.position.copy(p); g.rotation.set(0, Math.atan2(p.x - l.x, p.z - l.z), 0); g.userData.m.opacity = k ? 0.25 : 0.95; } },
  rank() { const me = PHGames.me(), my = this.i * 1000 - Player.pos.distanceTo(this.P[this.i] || Player.pos); let r = 1; for (const [id, i] of this.I) { if (id === me) continue; if (this.T.has(id) && !this.done) { r++; continue; } const f = PHNet.F.get(id); if (f && !this.done && i * 1000 - f.p.distanceTo(this.P[i] || f.p) > my) r++; } return r; },
  tick(dt) {
    dt = PHGames.real(dt); const G = PHGames, P = this.P; if (this.cd > 0) { const a = Math.ceil(this.cd - 0.6); this.cd -= dt; const b = Math.ceil(this.cd - 0.6); if (a !== b || !this.sd) { this.sd = 1; if (b > 0) { G.big(String(b), this.C.n); G.tone(440, 0.08, 0.16); } else { G.big('Go'); G.tone(880, 0.1, 0.5); G.hold = 0; Player.enabled = true; } } if (this.cd <= 0) { this.sd = 0; G.big(''); } if (G.hold) return; }
    this.t += dt; if (!this.done) {
      const p = P[this.i], q = Player.pos; if (Math.hypot(q.x - p.x, q.z - p.z) < this.R && Math.abs(q.y + 0.9 - p.y) < 5.6) { this.i++; this.I.set(G.me(), this.i); PHStam.v = Math.min(PHStam.max(), PHStam.v + PHStam.max() * 0.38); PHStam.tired = false; PHStam.full = 0; PHWind.burst(p, 16, 5); PHRustle(0.07, 6); G.tone(520 + this.i * 28, 0.08, 0.2); PHNet.ev('g', 'p', this.i); if (this.i >= P.length) this.finish(); else { this.show(); } }
      if (!this.done) { const n = this.I.size, r = n > 1 ? ['1st', '2nd', '3rd', '4th'][this.rank() - 1] + '  ' : ''; G.top(r + G.clock(this.t), `Wreath ${this.i + 1} of ${P.length}`); G.goal(P[this.i]); const s = 1 + Math.sin(this.t * 4) * 0.02; this.w[0].scale.set(s, s, 1); } if (this.t > 420) { G.stop(); VPCity.say('Time is up', '', 3); return; }
    } else if (this.I.size > 1 && !this.over) { this.wt -= dt; const l = [...this.I.keys()].filter(id => !this.T.has(id)); G.top(G.exact(this.T.get(G.me())), l.length ? 'Waiting for ' + l.map(i => G.name(i)).join(' and ') : ''); if (!l.length || this.wt <= 0) this.result(); }
  },
  finish() { const G = PHGames; this.done = 1; this.wt = 75; this.over = 0; this.T.set(G.me(), this.t); PHNet.ev('g', 'f', +this.t.toFixed(2)); this.show(); G.goal(null); if (this.I.size > 1) G.big(this.T.size === 1 ? 'First' : 'Finished', G.exact(this.t)); setTimeout(() => { if (PHGames.cur === PHRace) PHGames.big(''); }, 2200); if (this.I.size < 2) this.result(); },
  result() {
    const G = PHGames, B = SLP.d.race || (SLP.d.race = {}), me = G.me(), t = this.T.get(me), old = B[this.C.id], nb = !old || t < old; if (nb) B[this.C.id] = +t.toFixed(2); const S = [...this.T].sort((a, b) => a[1] - b[1]), win = this.I.size > 1 && S[0][0] === me; const s = 2 + (nb ? 2 : 0) + (win ? 3 : 0); this.over = 1; SLP.save(); const rows = S.map(([id, q], i) => [`${i + 1}. ${id === me ? 'You' : G.name(id)}`, G.exact(q), id === me]); for (const id of this.I.keys()) if (!this.T.has(id)) rows.push([G.name(id), 'Still out there', 0]); if (this.I.size < 2) rows.push(['Your best', G.exact(B[this.C.id]), 0]);
    const id = this.C.id; G.top(''); G.card(win ? 'You won' : this.I.size > 1 ? this.C.n : nb && old ? 'New best time' : 'Finished', G.give(s), rows, ['Again', () => { G.stop(); PHRace.start(id); }], ['Done', () => G.stop()]);
  },
  start(id) { const C = this.L.find(q => q.id === id); if (!C || !World.cur.net) return; const P = this.path(C); PHGames.invite('race', { id, P: PHNet.on ? P.map(p => [+p.x.toFixed(1), +p.y.toFixed(1), +p.z.toFixed(1)]) : null }); },
  net(d, f, num) { if (d[1] === 'p') this.I.set(f.id, num(d[2], 0, 24) | 0); else if (d[1] === 'f' && !this.T.has(f.id)) { this.T.set(f.id, num(d[2], 1, 900)); if (!this.done) VPCity.say(f.n + ' is in', PHGames.exact(this.T.get(f.id)), 3); } },
  left(id) { this.I.delete(id); this.T.delete(id); }, end() { if (this.w) for (const g of this.w) g.visible = false; }
};

PHRace.n = 'Vine race'; PHRace.inv = ' wants to race'; PHRace.solo = 1; PHRace.d = 'Fly through every wreath. Each one gives some of your vine back.'; PHGames.T.race = PHRace;
{
  const G = PHGames, N = PHNet, oops = e => { if ((G._w = (G._w | 0) + 1) < 8) console.error(e); };
  const tk = N.tick; let t1 = 0; N.tick = function () { const r = tk.apply(this, arguments), n = performance.now(), dt = Math.min(0.1, (n - (t1 || n)) / 1000); t1 = n; if (Game.mode === OpenWorld && World.cur && World.cur.sora) try { G.tick(dt); if (typeof PHBase !== 'undefined') PHBase.tick(dt); } catch (e) { oops(e); } return r; };
  const by = N.bye; N.bye = function (id) { const f = this.F.get(id), r = by.apply(this, arguments); if (f) try { G.left(id); } catch (e) { oops(e); } return r; }; const lv = N.leave; N.leave = function () { const on = this.on, r = lv.apply(this, arguments); if (on) { if (G.cur || G.ask) G.stop(); if (typeof PHBase !== 'undefined') PHBase.drop(); } return r; };
  /* nobody gets hurt while he is in another tab */
  { const f = PHG.hit; PHG.hit = function () { if (document.hidden) return false; return f.apply(this, arguments); }; }
  const wo = PHGang.won; PHGang.won = function (g) { const r = wo.apply(this, arguments); G.seeds = G.seeds + 2; return r; };
  /* a page of its own in the menu */
  { const T = Object.getOwnPropertyDescriptor(SLMenu, 'T'); Object.defineProperty(SLMenu, 'T', { configurable: true, get() { const L = T.get.call(this); return SoStory.mode === 'free' && !L.includes('Play') ? [L[0], 'Play', ...L.slice(1)] : L; } }); }
  SLMenu.pPlay = function (pg) {
    const row = (t, d, b, f, s) => pg.append(this.row({ n: '', t, d, b, f, s: s || '' })), go = f => () => { SLMenu.close(); try { f(); } catch (e) { oops(e); } }, B = SLP.d.race || {}, fr = N.on ? N.F.size : 0; pg.append(h('h2', {}, 'Play'), h('p', { class: 'ld' }, `You have ${G.seeds} seeds. Win more here and spend them on your garden.` + (fr ? ' Whatever you start, your friends get asked.' : ''))); if (G.cur) { row(G.cur.n, 'You are in the middle of it', 'Give up', go(() => G.stop())); return; }
    if (typeof PHBase !== 'undefined') PHBase.rows(row, go); for (const C of PHRace.L) row(C.n, C.d, fr ? 'Race' : 'Start', go(() => PHRace.start(C.id)), B[C.id] ? 'Best ' + G.exact(B[C.id]) : ''); row('Hide and seek', 'Turn into a chair, a fridge or a piano. Everybody gets a turn at looking' + (fr ? '' : '. Three bots play along'), 'Play', go(() => PHHide.start())); if (typeof PHMore !== 'undefined') PHMore.rows(row, go, fr);
  };
  $('#slStyle').textContent += `body.phup #vpsay{top:max(24%,104px)}body.phlow #sl .tip,body.phlow #phwt,body.phbld #phmv{display:none!important}#phtop{position:absolute;left:50%;top:max(16px,env(safe-area-inset-top,0px));transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;font-family:var(--ui);color:#fff;text-shadow:0 1px 6px #000c;pointer-events:none;white-space:pre}#phtop b{font-size:30px;font-weight:600;font-variant-numeric:tabular-nums}#phtop span{font-size:16px}
#phbig{position:absolute;left:0;right:0;top:27%;display:flex;flex-direction:column;align-items:center;font-family:var(--ui);color:#fff;text-shadow:0 2px 16px #000c;pointer-events:none}#phbig b{font-size:clamp(56px,11vw,104px);font-weight:600;line-height:1}#phbig span{font-size:20px;margin-top:8px}
#phgoal{position:absolute;left:0;top:0;pointer-events:none;display:flex;flex-direction:column;align-items:center;font:600 15px var(--ui);color:#fff;text-shadow:0 1px 5px #000d}#phgoal svg{order:2;width:24px;height:24px;fill:#c9ea7c;filter:drop-shadow(0 1px 3px #000a)}
#phcard{position:fixed;z-index:56;left:50%;top:46%;transform:translate(-50%,-50%);width:min(400px,88vw);box-sizing:border-box;padding:22px 24px;border-radius:18px;background:#12161aee;color:#fff;font-family:var(--ui);box-shadow:0 14px 50px #0009}#phcard h3{font-size:24px;font-weight:600;margin:0 0 6px}#phcard p{font-size:16px;line-height:1.4;margin:0 0 14px;color:#d6dbe0}#phcard .r{display:flex;justify-content:space-between;gap:16px;font-size:17px;padding:8px 0;border-top:1px solid #ffffff1f}#phcard .r b{font-weight:600;font-variant-numeric:tabular-nums}#phcard .r.me{color:#c9ea7c}#phcard .f{display:flex;gap:10px;margin-top:16px}#phcard button{flex:1;min-height:50px;border-radius:12px;border:0;background:#ffffff24;color:#fff;font:600 17px var(--ui);cursor:pointer;touch-action:manipulation}#phcard button.go{background:#a9cf5c;color:#16200a}#phcard kbd{margin-left:9px;font:600 13px var(--ui);opacity:.65}
#phdark{position:fixed;inset:0;z-index:23;background:#050706;color:#fff;font-family:var(--ui);display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none}#phdark b{font-size:110px;font-weight:600;line-height:1}#phdark span{font-size:20px;margin-top:10px}`;
}
