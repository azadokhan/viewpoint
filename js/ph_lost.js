'use strict';
/* ph_lost.js: the story. There is one day that nobody in Sora remembers, and it hangs over the city, upside down. Nothing is locked, nobody sends you anywhere and there is no list of missions: you look at things, you bring
   things down from up there, and you find out who they belong to. Time only goes forward, and what you give back stays given back.
   This file is the machine: the clock, the clue board, ferns that remember what was said next to them, things that you can carry and show, people with somewhere to be, and the little stage manager. The words are in ph_lost2.js.
   SoStory.mode is 'lost' while it runs. Everything that asks for the old story ('story') says no, so vines and powers work from the first minute. */
const PHLost = {
  __proto__: PHDay, // the board, the notes and the little pictures are the ones from ph_day.js
  N: {}, F: {}, E: [], Q: [], L: [], fresh: {}, bd: null, nt: null, sel: null, px: null, py: null, sc: null,
  seq: null, cb: null, mem: '', ask: null, people: {}, ferns: [], signs: [], things: [], W2: null,
  DAYS: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
  get on() { return SoStory.mode === 'lost'; }, get hub() { return null; }, get C() { return null; },
  /* everything that has to survive closing the game. k: what you know. it: things you found (1 you carry it, 2 you gave it back). rem: who remembers. s: where the day is */
  get d() { return SLP.d.lost || (SLP.d.lost = { v: 1, n: 1, o: 0, k: {}, met: {}, it: {}, rem: {}, asked: {}, done: 0, s: this.day() }); },
  get s() { return this.d.s || (this.d.s = this.day()); },
  get h() { return this.s.h; }, get dow() { return this.DAYS[(this.d.n - 1) % 7]; },
  /* time stands still while you read, talk or think */
  get hold() { const S = SoStory; return !!(this.seq || this.ask || this.bellUI || S.lines || S.cdT != null || this.paper || (this.bd && !this.bd.hidden) || (SLMenu.el && !SLMenu.el.hidden) || PHOver.f || this.fading); },
  day() { return { h: 7, clap: 0, hung: 0, rung: 0, ans: 0, shun: 0, said: {}, met: {}, still: 0, ev: {} }; },
  time(h = this.h) { const m = Math.floor(h * 60 + 1e-6); return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); },
  /* the light: a long day, a slow evening, and a night that is over before you miss anything */
  sun(h = this.s.h) { return h < 5 ? 20 : h < 6 ? lerp(4.6, 6.4, h - 5) : h < 15 ? Math.max(6.4, h) : h < 20 ? 15 + (h - 15) * 0.56 : h < 21 ? lerp(17.8, 19.4, h - 20) : 20; },
  all(...L) { return L.every(f => this.know(f)); },

  /* ---------- waking up, and letting time go by ---------- */
  setup(W) {
    delete SLP.d.loop; this.W2 = W; this.seq = null; this.cb = null; this.ask = null; this.fading = 0; this.build(W); PHStuff.side(0); const s = this.s; if (s.h > 20.5 || s.h < 6) { if (s.h > 12) this.d.n++; s.h = 7; s.met = {}; } this.wake(!this.d.in);
  },
  /* on the roof, at home */
  wake(first) {
    const S = SoStory, b = this.places.bed(), f = this.places.table(); this.s.still = 0; if (PHAbove.side) { PHOver.f = null; PHOver.roll = 0; PHOver.put(0); } PHOver.armed = true; PHOver.lock = -1; PHAsleep.gone = false; Realism.hour = this.sun(); Realism.raining = Realism.rainTarget = 0; Realism.weatherT = 900; S.dark(1);
    if (OpenWorld.car) OpenWorld.exitCar(true); if (PHRide.on) PHRide.stop('cut'); if (PHRide.main) { PHRide.main.clear(); PHRide.legs.clear(); } for (const e of Enemies.list.slice()) if (e.isFoe || e.civ && !e.keep) Enemies.remove(e);
    Player.reset(b.clone().add(V3(0, 0.1, 0)), Math.atan2(b.x - f.x, b.z - f.z)); Player.vel.set(0, 0, 0); Player.hp = Player.maxHp; PHBud.to = 0; PHPollen.to = PHPollen.k = 0; if (this.wave) this.wave.visible = false; this.cast(true);
    this.eyes(1); this.seq = this.waking(first); this.sT = 0;
  },
  *waking(first) {
    const S = SoStory; Player.enabled = false; if (first) { S.card('SORA', ['You are Ren. You carry noodles, and a plant lives in your arm.', 'Two years ago a second city appeared in the sky. Nobody remembers the day that it came.', 'Nobody will tell you what to do. Look at things. Talk to people. Find out.']); this.cb = () => { }; yield () => S.cdT == null; this.d.in = 1; }
    Sfx.tone({ freq: 1046, to: 1040, type: 'sine', gain: 0.05, dur: 2.4 }); for (let t = 0; t < 1.3;) { this.eyes(Math.max(0.001, 1 - smooth(t / 1.3))); t += yield 0; } this.eyes(0); PHMis.free();
    if (first) { PHChat.push('you', 'Every morning I wake up and think that I am late for something.'); PHChat.push('you', '...That fern next to my bed is glowing. Ferns do not do that.'); } else S.big(this.dow.toUpperCase()); this.save();
  },
  save() { SLP.save(); },
  /* a new morning: people say hello again */
  turn() { this.d.n++; this.s.met = {}; },
  /* knocked out: somebody carries you home */
  home() { if (this.seq) return; this.shut(); this.noAsk(); this.seq = this.homing(); },
  *homing() { const s = this.s; Player.enabled = false; Player.vel.set(0, 0, 0); PHChat.clear(); for (let t = 0; t < 0.8;) { this.eyes(t / 0.8); t += yield 0; } this.eyes(1); yield 0.4; s.h += 1; if (s.h > 20.5 || s.h < 6) { if (s.h > 12) this.turn(); s.h = 7; } PHChat.push('mags', 'Otis found you on the road, love. You have got to stop landing on your head.'); this.wake(false); },
  /* let time go by. More than 24 is tomorrow */
  skip(to) { if (this.seq || !this.on) return; this.shut(); this.seq = this.waiting(to); },
  *waiting(to) { const s = this.s; Player.enabled = false; for (let t = 0; t < 0.6;) { this.eyes(t / 0.6); t += yield 0; } this.eyes(1); if (to > 24) { if (s.h > 5) this.turn(); s.h = to - 24; } else s.h = Math.max(s.h, to); Realism.hour = this.sun(); this.cast(true); yield 0.5; for (let t = 0; t < 0.9;) { this.eyes(Math.max(0.001, 1 - smooth(t / 0.9))); t += yield 0; } this.eyes(0); PHMis.free(); if (to > 24) SoStory.big(this.dow.toUpperCase()); this.save(); },
  /* a cut to another place, behind closed eyes */
  *cut(f) { Player.enabled = false; for (let t = 0; t < 0.4;) { this.eyes(t / 0.4); t += yield 0; } this.eyes(1); yield 0.15; f(); yield 0.35; for (let t = 0; t < 0.5;) { this.eyes(Math.max(0.001, 1 - smooth(t / 0.5))); t += yield 0; } this.eyes(0); PHMis.free(); },
  to(p, yaw, f) { if (this.seq) return; this.seq = this.cut(() => { if (OpenWorld.car) OpenWorld.exitCar(true); Player.reset(p.clone().add(V3(0, 0.06, 0)), yaw); Player.vel.set(0, 0, 0); if (Snap.cam) Snap.cam.init = false; if (f) f(); }); },
  /* the little stage manager: a scene is a generator that gives back how long to wait, or what to wait for */
  run(dt) { const q = this.seq; if (!q) return; if (this.sW) { if (typeof this.sW === 'function') { if (!this.sW()) return; } else if ((this.sT += dt) < this.sW) return; } this.sW = null; this.sT = 0; const r = q.next(dt); if (this.seq !== q) { this.sW = null; return; } if (r.done) { this.seq = null; this.sW = null; } else this.sW = r.value || null; },

  tick(dt) {
    if (!this.on || !this.W2 || World.cur !== this.W2) return; const s = this.s, side = PHAbove.side | 0; this.run(dt); if (!this.on) return; if (this.shot0) SoStory.shot = this.shot0;
    /* a day is about eighteen minutes long, and a night is two */
    if (!this.hold && !OpenWorld.downing) { const h0 = s.h; s.h += dt / (s.h > 6 && s.h < 21 ? 72 : 13); if (s.h >= 24) s.h -= 24; if (h0 < 5 && s.h >= 5) this.turn(); if ((this.svT = (this.svT || 0) + dt) > 15) { this.svT = 0; this.save(); } }
    if (!this.film) { Realism.hour = side ? 17.75 : this.sun(); Realism.raining = Realism.rainTarget = 0; PHBud.to = side ? 1 : s.h > 19.5 || s.h < 6 ? 0.45 : 0.06; PHPollen.to = side ? 1 : 0; if (this.wave) this.wave.visible = false; } VPCity.evT = 60; if (VPCity.ev) VPCity.end(false); if (Wanted.stars) Wanted.clear();
    this.cast(); this.sea(dt); this.door(dt); this.plants(dt); this.finds(dt); this.events(dt);
    if (side !== this.side0) { this.side0 = side; this.cast(true); if (side) this.learn(['sky.b']); PHStuff.side(side); }
    const bus = side || s.h > 16.6 && s.h < 21 ? 1 : 0; if (bus !== this.bus0 && !this.film) { this.bus0 = bus; try { PHTale.noBus(); if (bus) PHTale.parkBus(this.places.bus()); } catch (e) { console.error(e); } }
  },
  water() { if (this.wave) return this.wave; const L = PHStuff.L.find(l => l.name === 'wave'), a = PHStuff.get('stone'), b = PHStuff.get('wave'), d = b.clone().sub(a).setY(0).normalize(); this.wd = d; this.w0 = a; this.wave = L.make(b); this.wave.visible = false; this.W2.scene.add(this.wave); return this.wave; },
  once(k, f) { if (this.s.ev[k]) return; this.s.ev[k] = 1; f(); }, events() { },

  /* ---------- people with somewhere to be ---------- */
  slot(k) { const L = this.people[k], s = this.s, up = PHAbove.side | 0; for (const q of L) if ((q.up | 0) === up && s.h >= (q.from || 0) && s.h < (q.to || 25) && (!q.if || q.if(s))) return q; return null; },
  cast(now) {
    if (!now && (this.cT = (this.cT || 0) - 1) > 0) return; this.cT = 20; if (this.film) return; const S = SoStory, P = Player.pos; for (const k in this.people) { const q = this.slot(k), n = S.npcs.get(k), at = n && n.h.root.visible ? n.p : null, p = q ? this.pos(q) : null; if (!q && !at) continue; if (p && at && phFlat(p, at) < 0.5 && Math.abs(p.y - at.y) < 0.5) continue; if (!now && (at && phFlat(at, P) < 45 || p && phFlat(p, P) < 22)) continue; if (p) { S.npc(k, p); if (q.yaw != null) S.npcs.get(k).yaw = q.yaw; } else n.h.root.visible = false; }
  },
  pos(q) { if (q._W !== this.W2) { q._W = this.W2; q._p = q.at(); } return q._p; },
  /* who can hear you */
  near() { const P = Player.pos; let b = null, bd = 3.1; for (const k in this.people) { const n = SoStory.npcs.get(k); if (!n || !n.h.root.visible || !this.slot(k) || Math.abs(n.p.y - P.y) > 1.8) continue; const d = phFlat(n.p, P); if (d < bd) { bd = d; b = k; } } return b; },
  T: {},
  meet(k) {
    const S = SoStory, n = S.npcs.get(k), T = this.T[k], s = this.s; if (!n || !T) return; const again = s.met[k]; s.met[k] = 1; const first = !this.d.met[k]; this.d.met[k] = (this.d.met[k] | 0) + 1; const hi = !again && T.hi(first, this.d.met[k]); if (hi) this.say(hi.say || hi, n, () => { if (hi.f) this.learn(hi.f); this.topics(k); }); else this.topics(k);
  },
  /* somebody says something. n: who you are standing in front of, or nobody */
  say(L, n, then) { this.cb = then || (() => { }); SoStory.talk(L, n || null); },
  /* list: another list than the usual one, with a way back */
  topics(k, list) {
    const S = SoStory, n = S.npcs.get(k), T = this.T[k], L = list || (typeof T.ask === 'function' ? T.ask() : T.ask).filter(a => !a.if || a.if(this.s)), said = this.s.said; /* never a list that covers the person you talk to: what you have already asked goes first */ while (!list && L.length > 6) { const i = L.findIndex(a => said[k + (a.key || a.t)]); if (i < 0) break; L.splice(i, 1); } if (!list && !(T.no && T.no()) && this.carry().length) L.push({ t: 'Show something that I found', key: '>', sub: 1 }); if (!L.length) { this.noAsk(); PHMis.free(); return; }
    this.noAsk(1); const e = this.ask = h('div', { id: 'lpask' }, h('b', {}, SoCast[k].name)), pick = i => { const a = L[i]; if (!this.ask) return; if (!a) { if (list) { this.noAsk(1); this.topics(k); } else this.noAsk(); return; } Sfx.click(); this.noAsk(1); if (a.sub) { this.topics(k, this.carry().map(id => ({ t: this.THINGS.find(q => q.id === id).name, key: '+' + id, give: id }))); return; } said[k + (a.key || a.t)] = 1; if (a.give) { this.give(k, a.give, n); return; } this.say(typeof a.say === 'function' ? a.say(this.s) : a.say, n, () => { if (a.f) this.learn(typeof a.f === 'function' ? a.f() : a.f); if (a.do) { a.do(this.s); if (a.stop || this.seq) return; } this.topics(k); }); };
    L.forEach((a, i) => { const b = h('button', { class: (said[k + (a.key || a.t)] ? 'old' : '') + (a.sub ? ' sh' : '') }, h('i', {}, String(i + 1)), a.t); b.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); pick(i); }); e.append(b); }); const x = h('button', { class: 'bye' }, h('i', {}, 'E'), list ? 'Something else' : 'Goodbye'); x.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); pick(-1); }); e.append(x); document.body.append(e); this.askPick = pick; this.askT = 0; Player.enabled = false; Input.mouse.l = Input.mouse.r = false; Game.suppressPause = true; Input.unlock(); { const p = n.p, P = Player.pos, a = Math.atan2(P.x - p.x, P.z - p.z) + 0.5, sz = SoCast[k].size || 1; this.shot0 = { p: V3(p.x + Math.sin(a) * 2.3, p.y + 1.6 * sz, p.z + Math.cos(a) * 2.3), l: V3(p.x - Math.cos(a) * 0.35, p.y + 1.42 * sz, p.z + Math.sin(a) * 0.35), f: 38 }; } document.body.classList.add('lpon');
  },
  /* ---------- things that you can find, carry and give back ---------- */
  THINGS: [], GIVE: {}, NO: {}, SEE: {},
  carry() { const it = this.d.it; return this.THINGS.filter(o => it[o.id] === 1).map(o => o.id); },
  get memos() { return Object.keys(this.d.rem).length; },
  give(k, id, n) {
    const G = this.GIVE[k], o = this.THINGS.find(q => q.id === id); if (!G || G.item !== id) { const L = this.SEE[k + '+' + id] || [[k, this.NO[k] || 'That is not mine.'], [k, o.hint]]; this.say(L, n, () => this.topics(k)); return; }
    [[523, 0], [659, 0.18], [784, 0.36], [1046, 0.62]].forEach(([f, d]) => Sfx.tone({ freq: f, to: f, type: 'sine', gain: 0.05, dur: 2.2, delay: d, attack: 0.05 })); this.d.it[id] = 2;
    this.say(G.say, n, () => { if (!G.only) this.d.rem[k] = 1; if (G.f) this.learn(G.f); if (!G.only) { this.learn(['day.d']); VPCity.say(`${SoCast[k].name} remembers`, `${this.memos} of 7 people have that Sunday back`, 5); } this.save(); this.topics(k); });
  },
  thing(o) { // { id, up, at, name, title, text, make }
    const g = new THREE.Group(), p = this.pos(o); PHStuff.box(g, 0.62, 0.44, 0.62, 0, 0.22, 0, '#6b5439'); PHStuff.box(g, 0.68, 0.05, 0.68, 0, 0.46, 0, '#7d6446'); const q = new THREE.Group(); q.position.y = 0.49; o.make(q); g.add(q); o.gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow('255,214,130', '236,170,70'), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, toneMapped: false })); o.gl.position.y = 0.66; o.gl.scale.setScalar(1.8); g.add(o.gl); g.position.copy(p); g.rotation.y = o.yaw || 0.4; this.W2.scene.add(g); o.g = g; o.q = q; this.things.push(o);
  },
  finds(dt) {
    const P = Player.pos, up = PHAbove.side | 0, t = this.clk || 0; this.tn = null; let bd = 2.5; for (const o of this.things) { const has = this.d.it[o.id], v = (o.up | 0) === up; if (o.g.visible !== v) o.g.visible = v; if (!v) continue; o.q.visible = o.gl.visible = !has; if (has) continue; const p = o.g.position, d = Math.hypot(p.x - P.x, p.y - P.y, p.z - P.z); o.gl.material.opacity = 0.42 + 0.16 * Math.sin(t * 2.1 + p.x); o.gl.scale.setScalar(1.7 + Math.min(6, d * 0.045)); if (d < bd) { bd = d; this.tn = o; } }
  },
  take(o) { Sfx.tone({ freq: 660, to: 880, type: 'sine', gain: 0.06, dur: 0.5 }); this.read({ title: o.title, text: o.text, f: o.f, do: () => { this.d.it[o.id] = 1; this.save(); this.once('take', () => PHChat.push('you', 'This belongs to somebody. Somebody down there must know it.')); VPCity.say(`You have ${o.name[0].toLowerCase() + o.name.slice(1)}`, 'Show it to the right person, down in the city', 5); } }); },
  noAsk(on) { if (!this.ask) return; this.ask.remove(); this.ask = null; this.shot0 = null; SoStory.shot = null; document.body.classList.remove('lpon'); Input.lock(); setTimeout(() => { Game.suppressPause = false; }, 400); if (!on) PHMis.free(); },

  /* ---------- ferns that remember ---------- */
  glow(a = '226,255,180', b = '170,240,110') { const C = this._gl || (this._gl = {}); if (C[a]) return C[a]; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, `rgba(${a},.95)`); q.addColorStop(0.25, `rgba(${b},.38)`); q.addColorStop(1, `rgba(${b},0)`); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return C[a] = new THREE.CanvasTexture(c); },
  curl(sz = 1) { // a young fern that has not opened yet
    const P = [], n = 46; for (let i = 0; i <= n; i++) { const u = i / n; if (u < 0.45) P.push(V3(0.10 * Math.sin(u * 5), u / 0.45 * 0.95, 0)); else { const v = (u - 0.45) / 0.55, a = -Math.PI / 2 + Math.PI / 2 + v * 4.1 * Math.PI, r = 0.26 * (1 - v * 0.86); P.push(V3(0.08 + 0.26 - Math.cos(a) * r, 0.95 + Math.sin(a) * r, v * 0.03)); } } const C = new THREE.CatmullRomCurve3(P), g = new THREE.TubeGeometry(C, 90, 0.045, 8, false), p = g.attributes.position, c = V3(); for (let i = 0; i <= 90; i++) { C.getPoint(i / 90, c); const k = (1 - 0.72 * i / 90) * sz; for (let j = 0; j <= 8; j++) { const q = i * 9 + j; p.setXYZ(q, (c.x + (p.getX(q) - c.x) * k) * 1, (c.y + (p.getY(q) - c.y) * k), (c.z + (p.getZ(q) - c.z) * k)); } } g.scale(sz, sz, sz); g.computeVertexNormals(); return g;
  },
  fern(o) { // { id, up, at, say, f }
    const g = new THREE.Group(), p = this.pos(o), G = this._cg || (this._cg = [this.curl(1), this.curl(0.68), this.curl(0.5)]); o.m = new THREE.MeshStandardMaterial({ color: '#5d8a34', roughness: 0.6, emissive: '#a9f05c', emissiveIntensity: 0.26 }); [[0, 0, 0, 0], [0.24, 0.10, 2.2, 1], [-0.20, 0.16, 4.0, 2], [0.02, -0.24, 5.3, 1]].forEach(([x, z, r, i]) => { const m = new THREE.Mesh(G[i], o.m); m.position.set(x, -0.03, z); m.rotation.y = r; m.castShadow = true; g.add(m); });
    o.gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow(), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, toneMapped: false })); o.gl.position.y = 0.85; o.gl.scale.setScalar(2.4); g.add(o.gl); g.position.copy(p); this.W2.scene.add(g); o.g = g; this.ferns.push(o);
  },
  plants(dt) {
    const P = Player.pos, up = PHAbove.side | 0, t = this.clk = (this.clk || 0) + dt; this.fn = null; let bd = 2.4; for (const o of this.ferns) { const v = !this.film && (o.up | 0) === up && (!o.if || o.if(this.s)); if (o.g.visible !== v) o.g.visible = v; if (!v) continue; const p = o.g.position, d = Math.hypot(p.x - P.x, p.y - P.y, p.z - P.z); if (d > 160) continue; const k = (this.d.k['~' + o.id] ? 0.42 : 1) * (0.8 + 0.2 * Math.sin(t * 1.7 + p.x)); o.m.emissiveIntensity = 0.26 * k; o.gl.material.opacity = 0.55 * k; o.gl.scale.setScalar(2.2 + Math.min(5, d * 0.035)); if (d < bd) { bd = d; this.fn = o; } if (d < 16 && !this.hold && (o.hT = (o.hT || 0) - dt) <= 0) { o.hT = 2.6; const v2 = 0.028 * (1 - d / 16) * (this.d.k['~' + o.id] ? 0.4 : 1); Sfx.tone({ freq: 392, to: 392, type: 'sine', gain: v2, dur: 2.2, attack: 0.6 }); Sfx.tone({ freq: 587, to: 590, type: 'sine', gain: v2 * 0.7, dur: 2.0, attack: 0.8, delay: 0.3 }); } }
    this.sg = null; bd = 2.6; for (const o of this.signs) { const v = (o.up | 0) === up && (!o.if || o.if(this.s)); if (o.g && o.g.visible !== v) o.g.visible = v; if (!v) continue; const p = this.pos(o), d = Math.hypot(p.x - P.x, p.z - P.z); if (d < (o.r || bd) && Math.abs(p.y - P.y) < 2.2 && (!o.if || o.if(this.s))) { bd = d; this.sg = o; } }
  },
  listen(o) { this.mem = 'some time ago'; Sfx.tone({ freq: 392, to: 784, type: 'sine', gain: 0.06, dur: 0.8, attack: 0.1 }); this.d.k['~' + o.id] = 1; this.say(o.say, null, () => { this.mem = ''; if (o.f) this.learn(o.f); if (o.do) o.do(); this.save(); }); },
  /* something written down */
  read(o) {
    const e = this.paper = h('div', { id: 'lpp' }), b = h('div', { class: 'pp' }, h('h3', {}, o.title)); for (const l of typeof o.text === 'function' ? o.text() : o.text) b.append(h('p', { class: l[0] === '~' ? 'hw' : '' }, l.replace(/^~/, ''))); b.append(h('small', {}, phT() ? 'Tap to put it back' : 'Click or press E to put it back')); e.append(b); document.body.append(e); Player.enabled = false; Input.mouse.l = Input.mouse.r = false; this.paT = 0; Sfx.noise({ type: 'bandpass', freq: 2600, q: 1.2, gain: 0.05, dur: 0.12 }); const off = this.paOff = () => { if (!this.paper || this.paT < 0.35) return; this.paper.remove(); this.paper = null; PHMis.free(); if (o.f) this.learn(o.f); if (o.do) o.do(); }; e.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); off(); });
  },
  /* a board on two legs with something printed on it */
  board(o) {
    const g = new THREE.Group(), p = this.pos(o), X = PHStuff, w = o.w || 1.3, t = X.tex(512, 340, (q, W, H) => { q.fillStyle = o.bg || '#e9e2cf'; q.fillRect(0, 0, W, H); q.fillStyle = o.ink || '#25382c'; q.fillRect(0, 0, W, 62); q.fillStyle = o.bg || '#e9e2cf'; q.font = '700 34px Georgia, serif'; q.textAlign = 'center'; q.fillText(o.title.toUpperCase().slice(0, 24), W / 2, 43); q.fillStyle = o.ink || '#25382c'; const r = mulberry32(o.title.length * 31); for (let i = 0; i < 8; i++) q.fillRect(34, 92 + i * 29, 190 + r() * 250, 9); }); for (const x of [-w * 0.42, w * 0.42]) X.box(g, 0.07, 1.5, 0.07, x, 0.75, -0.03, '#5b4a36'); X.box(g, w, w * 0.68, 0.06, 0, 1.42, 0, '#5b4a36'); const f = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.94, w * 0.62), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 })); f.position.set(0, 1.42, 0.035); g.add(f); g.position.copy(p); g.rotation.y = o.yaw ? o.yaw() : 0; this.W2.scene.add(g); o.g = g;
  },
  build(W) {
    if (this.bW === W) return; this.bW = W; this.ferns = []; this.signs = []; this.things = []; for (const o of this.THINGS) this.thing(o); for (const o of this.FERNS) this.fern(o); for (const o of this.SIGNS) { if (!o.bare) this.board(o); this.signs.push(o); } try { this.mkBell(W); this.mkDoor(W); this.mkHeart(W); } catch (e) { console.error(e); }
  },
  door() { }, sea() { }, mkBell() { }, mkDoor() { }, mkHeart() { }, option() { return null; }, FERNS: [], SIGNS: [], places: {},

  /* ---------- the board: what you know, and what you have only heard of ---------- */
  leadsOf(n) { const N = this.N[n]; return !this.seen(n) && (N.hint || []).some(f => this.know(f)) ? [{ t: N.ask, node: n, again: 1 }] : []; },
  draw() {
    PHDay.draw.call(this); const B = this.bd, ft = B.querySelector('.f'), q = B.querySelector('.h>span'); if (q) q.textContent = `${this.dow}, ${this.time()}`; if (!ft) return; const W = [[12, 'Wait until noon'], [17.5, 'Wait until evening']].find(w => this.h > 6 && this.h < w[0] - 0.1) || [31, 'Wait until morning'], b = h('button', {}, W[1]); if (!PHAbove.side) { b.onclick = () => this.skip(W[0]); ft.prepend(b); }
  },
  side(n) {
    const N = this.N[n], S = h('div', { class: 'sd', style: `--c:${this.G[N.g]}` }, h('b', {}, this.seen(n) ? N.t : '?')); if (!this.seen(n)) S.append(h('p', {}, N.ask)); this.F[n].forEach((t, i) => { if (this.know(n + '.' + 'abcdef'[i])) S.append(h('p', {}, t)); }); if (this.seen(n) && this.F[n].some((_, i) => !this.know(n + '.' + 'abcdef'[i]))) S.append(h('p', { class: 'mo' }, 'There is more to find out about this.'));
    if (N.at) { const b = h('div', { class: 'ld' }, h('small', {}, N.where)), k = h('button', {}, 'Mark it on my map'); k.onclick = () => { const p = N.at(); VPWay.set(p.x, p.z); this.shut(); VPCity.say(N.where, 'Marked on your map', 3); }; b.append(k); S.append(b); } S.addEventListener('pointerdown', e => e.stopPropagation()); return S;
  },
  redraw() { },
  /* ---------- where the mouse and the keys go ---------- */
  opt() {
    const s = this.s; if (this.seq || this.ask || this.bellUI || this.paper || SoStory.lines || SoStory.cdT != null || !Player.enabled || OpenWorld.car) return null; const o = this.option(s); if (o) return o; let k = this.near(); if (k) { const P = Player.pos, m = phFlat(SoStory.npcs.get(k).p, P), q = this.tn ? this.tn.g.position : this.fn ? this.fn.g.position : this.sg ? this.pos(this.sg) : null; if (q && phFlat(q, P) < m) k = null; /* the nearest thing wins, so nobody can stand in front of a clue */ } if (k) { const n = SoStory.npcs.get(k); return { id: 'lp' + k, text: 'Talk to ' + SoCast[k].name, at: V3(n.p.x, n.p.y + 1.7, n.p.z), fn: () => this.meet(k) }; }
    if (this.tn) { const q = this.tn, p = q.g.position; return { id: 'lt' + q.id, text: 'Look at ' + q.name[0].toLowerCase() + q.name.slice(1), at: V3(p.x, p.y + 1.0, p.z), fn: () => this.take(q) }; }
    if (this.fn) { const f = this.fn, p = f.g.position; return { id: 'lf' + f.id, text: this.d.k['~' + f.id] ? 'Listen to the fern again' : 'Listen to the fern', at: V3(p.x, p.y + 1.1, p.z), fn: () => this.listen(f) }; } if (this.sg) { const q = this.sg, p = this.pos(q); return { id: 'ls' + q.id, text: q.verb || 'Read it', at: V3(p.x, p.y + 1.5, p.z), fn: () => this.read(q) }; } return null;
  },
  keys(dt) {
    if (!this.ck) this.mk(); const I = Input, ty = document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName), rp = k => !ty && I.rawPressed && I.rawPressed(k), see = this.on && Game.mode === OpenWorld && !this.film && !SLTitle.el && !VPCine.on && SoStory.cdT == null && !(SLMenu.el && !SLMenu.el.hidden) && !(this.bd && !this.bd.hidden); if (this.ck.hidden === see) this.ck.hidden = !see; if (this.bb.hidden === see) this.bb.hidden = !see; if (!this.on) return;
    const t = PHAbove.side ? 'Sunday, up there' : this.dow.slice(0, 3) + ' ' + this.time(); if (t !== this.lt) { this.lt = t; this.ck.textContent = t;  } const nw = Object.keys(this.fresh).length ? 'new' : ''; if (this.bb.className !== nw) this.bb.className = nw;
    if (this.paper) { this.paT += dt; if (rp('KeyE') || rp('Escape')) this.paOff(); return; } if (this.ask) { this.askT += dt; if (this.askT > 0.25) { for (let i = 0; i < 9; i++) if (rp('Digit' + (i + 1)) && i < this.ask.querySelectorAll('button').length - 1) return this.askPick(i); if (rp('KeyE') || rp('Escape')) this.askPick(-1); } return; } if (rp('KeyB') && !this.seq) this.toggle(); else if (this.bd && !this.bd.hidden && rp('Escape')) this.shut();
  },
  mk() { const a = this.ck = h('div', { id: 'lpck', hidden: true }), b = this.bb = h('button', { id: 'lpbb', hidden: true, 'aria-label': 'What do I know?' }); b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3" y="4" width="7" height="6" rx="1"/><rect x="14" y="6" width="7" height="6" rx="1"/><rect x="7" y="15" width="7" height="6" rx="1"/><path d="M10 7l4 2M17 12l-4 4M7 10l3 5"/></svg><span>Clues</span><i></i>'; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (!this.seq && !this.ask && !this.paper) this.show(); }); document.body.append(a, b); }
};
{
  const L = PHLost, S = SoStory, oops = e => { if ((L._w = (L._w | 0) + 1) < 6) console.error(e); };
  const up = OpenWorld.update; OpenWorld.update = function (dt) { const r = up.apply(this, arguments); if (Game.mode === this && this.active && L.on) try { L.tick(Math.min(dt, 0.05)); } catch (e) { oops(e); } return r; };
  const fr = Game.frame; Game.frame = function (dt) { const r = fr.apply(this, arguments); try { L.keys(dt || 0.016); } catch (e) { oops(e); } return r; };
  const fo = OpenWorld.footOptions; OpenWorld.footOptions = function () { if (L.on) { try { const o = L.opt(), B = document.body.classList; if (B.contains('lpopt') !== !!o) B.toggle('lpopt', !!o); if (o) return o; } catch (e) { oops(e); } } return fo.apply(this, arguments); };
  /* when somebody has finished talking the story decides what comes next, not the old list of chapters */
  const nx = S.next; S.next = function () { if (!L.on) return nx.apply(this, arguments); this.lines = null; const f = L.cb; L.cb = null; if (f) try { f(); } catch (e) { oops(e); } };
  const ln = S.line; S.line = function () { const r = ln.apply(this, arguments); if (L.on && this.lines && !this.tn && this.box) { const q = this.box.querySelector('.n small'); if (q) q.textContent = L.mem; } return r; };
  /* knocked out */
  const dn = OpenWorld.down; OpenWorld.down = function () { if (!L.on) return dn.apply(this, arguments); if (L.seq) return; Player.hp = Player.maxHp; L.home(); };
  /* the flower on the Spire */
  const bt = PHBud.tick; PHBud.tick = function (dt) { if (!L.on) return bt.apply(this, arguments); const W = SoCity.W; if (!W) return; if (!this.g || this.W !== W) { this.make(); this.W = W; W.scene.add(this.g); this.o = 0; } this.g.visible = !(L.film === 'after'); const t = this.T = (this.T || 0) + dt; if (Math.abs(this.o - this.to) > 0.002 || this.g.position.distanceTo(R.camera.position) < 400) this.set(damp(this.o, this.to, 1.4, dt), t); this.m.emissiveIntensity = 0.55 + 0.3 * Math.sin(t * 1.4) + this.o * 0.9; if (this.gl) { const q = this.o * (0.34 + 0.08 * Math.sin(t * 1.4)); this.gl.material.opacity = q; this.gl.visible = q > 0.01; this.gl.scale.setScalar(46 + 30 * this.o); } };
  /* things from the old story that do not belong to this one */
  const sd = PHStuff.side; PHStuff.side = function () { const r = sd.apply(this, arguments); for (const q of this.L) if (q.o && /^(stone|bed)$/.test(q.name)) q.o.visible = false; return r; };
  $('#slStyle').textContent += `#lpck{position:fixed;z-index:14;right:calc(var(--phmp,176px) + 10px);top:18px;color:#fff;font:600 17px var(--ui);text-shadow:0 1px 6px #000c;pointer-events:none;font-variant-numeric:tabular-nums}#lpck[hidden],#lpbb[hidden]{display:none}
#lpbb{position:fixed;z-index:24;right:calc(var(--phmp,176px) + 8px);top:44px;height:46px;display:flex;align-items:center;gap:8px;border-radius:12px;border:1px solid #ffffff2b;background:#14181ab8;color:#fff;padding:0 14px 0 11px;font:600 15px var(--ui);touch-action:manipulation;cursor:pointer}#lpbb svg{width:23px;height:23px}#lpbb i{position:absolute;right:-4px;top:-4px;width:12px;height:12px;border-radius:50%;background:#e3b04b;display:none}#lpbb.new i{display:block;animation:phck 1.1s ease-in-out infinite}
#lpask{position:fixed;z-index:41;left:50%;bottom:max(26px,env(safe-area-inset-bottom,0px));transform:translateX(-50%);width:min(560px,92vw);display:flex;flex-direction:column;gap:6px;font-family:var(--ui)}#lpask>b{color:#fff;font:600 15px var(--disp);text-shadow:0 1px 6px #000c;padding-left:4px}#lpask button{display:flex;align-items:center;gap:12px;min-height:46px;padding:6px 14px 6px 10px;border-radius:10px;border:1px solid #ffffff1f;background:#101316e0;color:#fff;font:500 16px/1.3 var(--ui);text-align:left;cursor:pointer;touch-action:manipulation}#lpask button:hover{background:#263038f0}#lpask i{flex:none;width:26px;height:26px;border-radius:7px;background:#ffffff1c;display:grid;place-items:center;font:600 13px var(--ui)}#lpask .old{color:#aab3b8}#lpask .sh{border-color:#e3b04b88}#lpask .sh i{background:#e3b04b55}#lpask .bye{color:#c9d1d6;background:#101316a8}
body.lpon #sl,body.lpon #owHud,body.lpon #slk,body.lpon #phmv,body.lpon #phml,body.lpon #phx,body.lpon #phch,body.lpon .pow,body.lpon #vpmp,body.socine #lpck,body.socine #lpbb,body.socine #phln,body.lpon #vpp,body.lpon #lpbb,body.lpon #lpck{visibility:hidden!important}
body.lpfilm #lpck,body.lpfilm #lpbb,body.lpfilm #phln,body.lpfilm #phch,body.lpfilm #vpp{visibility:hidden!important}@media (max-height:520px){body.lpopt #phch{margin-bottom:58px}body.lpon #phln{visibility:hidden!important}}
#lpp{position:fixed;inset:0;z-index:58;background:#0009;display:grid;place-items:center;padding:20px;cursor:pointer}#lpp .pp{background:#efe8d6;color:#26241e;max-width:560px;width:100%;max-height:86vh;overflow:auto;padding:26px 32px 20px;border-radius:3px;box-shadow:0 20px 60px #000a;transform:rotate(-.5deg)}#lpp h3{margin:0 0 12px;font:700 22px/1.2 Georgia,serif}#lpp p{margin:0 0 9px;font:400 17px/1.45 Georgia,serif}#lpp .hw{font:600 18px/1.35 var(--hand);color:#7a2f1c}#lpp small{display:block;margin-top:14px;font:500 13px var(--ui);color:#6d675a}
#lpbell{position:fixed;z-index:41;left:50%;bottom:max(30px,env(safe-area-inset-bottom,0px));transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:12px;font-family:var(--ui);color:#fff}#lpbell .p{display:flex;gap:10px;align-items:center;height:34px}#lpbell .p i{width:14px;height:14px;border-radius:50%;border:2px solid #ffffff80}#lpbell .p i.l{background:#e3b04b;border-color:#e3b04b;transform:translateY(8px)}#lpbell .p i.h{background:#bfe0ff;border-color:#bfe0ff;transform:translateY(-8px)}#lpbell .r{display:flex;gap:10px}#lpbell button{min-width:112px;min-height:58px;border-radius:14px;border:1px solid #ffffff30;background:#1a211ce8;color:#fff;font:600 17px var(--ui);cursor:pointer;touch-action:manipulation}#lpbell button.x{min-width:80px;font-size:15px;background:#101316a8}
@media (max-width:760px){#lpbb span{display:none}#lpbb{padding:0 11px}}@media (max-height:430px){#lpask button{min-height:40px;font-size:15px}#lpask{gap:4px;bottom:10px}#lpbb{height:40px;top:40px}#lpck{font-size:14px}#lpp .pp{padding:16px 22px}#lpp p{font-size:15px;margin-bottom:6px}}`;
}
