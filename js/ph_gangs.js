'use strict';
/* ph_gangs.js: trouble you can find in free roam. Crews on corners and roofs, thieves round a parked car, Trellis patrols walking the block and gardeners with
   blades. They are there when you come round the corner, they fight if they see you, and they are gone when you have left. Nobody pops up to challenge you. */
const PHGang = {
  G: [], t: 5, MAX: SL_TOUCH ? 3 : 4, CAP: SL_TOUCH ? 12 : 16, last: '',
  get n() { return SLP.d.gang | 0; },
  get lv() { return clamp(Math.floor(this.n / 4), 0, 4); },
  K: {
    crew: { n: 'Street crew', k: 'crew', L: ['thug', 'bat', 'thug', 'thug', 'heavy', 'bat', 'thug'], c: 4 },
    cars: { n: 'Car thieves', k: 'crew', L: ['thug', 'bat', 'thug', 'heavy', 'bat', 'thug'], c: 3 },
    roof: { n: 'Rooftop crew', k: 'crew', L: ['bat', 'thug', 'thug', 'heavy', 'thug', 'bat'], c: 3 },
    patrol: { n: 'Trellis patrol', k: 'halo', L: ['guard', 'guard', 'gunner', 'shield', 'guard', 'heavy'], c: 4 },
    post: { n: 'Trellis lookout', k: 'halo', L: ['gunner', 'guard', 'shield', 'guard', 'gunner', 'heavy'], c: 3 },
    bots: { n: 'Gardeners', k: 'bot', L: ['bot', 'bot', 'bot', 'mower', 'bot', 'bot', 'mower'], c: 4 }
  },
  can() { const S = SoStory; return !!(World.cur && World.cur.sora && VPCity.W && VPCity.walks && Snap.body && S.mode === 'free' && !(typeof PHSide !== 'undefined' && PHSide.cur) && !SLJobs.cur && !(typeof Inside !== 'undefined' && Inside.cur) && !(PHAbove.side | 0) && !OpenWorld.downing && !VPCine.on && !(Coop.remotes && Coop.remotes.size)); },
  seen(p) { const v = this.v || (this.v = V3()); v.set(p.x, p.y + 1, p.z).project(R.camera); return v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.2; },
  /* somewhere round the corner, rather ahead of you than behind */
  spot(a, b) { const P = Player.pos, v = Player.vel, l = Math.hypot(v.x, v.z), f = l > 3 ? [v.x / l, v.z / l] : [-Math.sin(Player.yaw), -Math.cos(Player.yaw)]; let q = null, s = -9; for (let i = 0; i < 4; i++) { const c = VPCity.walkNear(P, a, b); if (!c || this.G.some(g => Math.hypot(g.x - c[0], g.z - c[1]) < 55) || VPCity.ev && Math.hypot(VPCity.ev.x - c[0], VPCity.ev.z - c[1]) < 45) continue; const d = Math.hypot(c[0] - P.x, c[1] - P.z), k = ((c[0] - P.x) * f[0] + (c[1] - P.z) * f[1]) / d + Math.random() * 0.8; if (k > s) { s = k; q = c; } } return q; },
  make(kind) {
    const K = this.K[kind], P = Player.pos, g = { kind, K, id: 'g' + Math.random(), foes: [], left: [], t: 0, far: 0, hot: 0, lv: this.lv }, n = Math.min(K.L.length, K.c + (g.lv + (Math.random() < 0.5 ? 1 : 0)));
    const list = K.L.slice(0, n), at = (x, z, o) => ({ x, z, o }), W = [];
    if (kind === 'roof' || kind === 'post') { const R = VPCity.roofs.filter(f => { const d = Math.hypot(f.x - P.x, f.z - P.z); return d > 45 && d < 130 && f.y < 46 && !VPCity.hide.some(h2 => h2.f === f) && !this.G.some(q => Math.hypot(q.x - f.x, q.z - f.z) < 60); }); if (!R.length) return null; const f = pick(R), hw = Math.min(f.w / 2 - 2.6, 7), hd = Math.min(f.d / 2 - 2.6, 7); g.x = f.x; g.z = f.z; g.y = f.y; list.forEach((k, i) => { const a = i / n * TAU + 0.5, rt = i === 0 ? [[f.x - hw, f.z - hd], [f.x + hw, f.z - hd], [f.x + hw, f.z + hd], [f.x - hw, f.z + hd]] : null; W.push(at(rt ? rt[0][0] : f.x + Math.sin(a) * hw * 0.42, rt ? rt[0][1] : f.z + Math.cos(a) * hd * 0.42, { y: f.y, yaw: a + Math.PI * (i % 3 ? 1 : 0), route: rt })); }); }
    else if (kind === 'cars') { const C = Traffic.cars.filter(c => { const d = Math.hypot(c.pos.x - P.x, c.pos.z - P.z); return c.spot && !c.driver && !c.wreck && !c.T.bike && d > 34 && d < 78 && (d > 55 || !this.seen(c.pos)) && !this.G.some(q => Math.hypot(q.x - c.pos.x, q.z - c.pos.z) < 55); }); if (!C.length) return null; const c = g.car = pick(C), w = c.T.w / 2 + 0.75, cs = Math.cos(c.yaw), sn = Math.sin(c.yaw), S = [[w, 0.6], [-w, 0.9], [w + 0.5, -1.4], [-w - 0.3, -1.2], [0.3, c.T.len / 2 + 1.0], [-0.4, -c.T.len / 2 - 1.1]]; g.x = c.pos.x; g.z = c.pos.z; g.y = c.y || 0; list.forEach((k, i) => { const [a, b] = S[i % 6], x = c.pos.x + a * cs + b * sn, z = c.pos.z - a * sn + b * cs; W.push(at(x, z, { yaw: Math.atan2(c.pos.x - x, c.pos.z - z), clip: i < 2 ? 'look' : null })); }); }
    else { const c = this.spot(48, 125); if (!c) return null; g.x = c[0]; g.z = c[1]; g.y = VPCity.at(c[0], c[1]); if (kind === 'crew') list.forEach((k, i) => { const a = i / n * TAU, r = 1.15 + n * 0.14; W.push(at(c[0] + Math.sin(a) * r, c[1] + Math.cos(a) * r, { yaw: a + Math.PI, clip: pick(['talkA', 'listen', 'pockets', 'phone', null]) })); });
      else { const A = VPCity.walks, i0 = A.indexOf(c), R = [c]; for (const s of [1, -1]) { let q = c; for (let j = 1; j <= 9; j++) { const m = A[i0 + s * j]; if (!m || Math.hypot(m[0] - q[0], m[1] - q[1]) > 13) break; q = m; if (j % 3 === 0) s > 0 ? R.push(m) : R.unshift(m); } } const Q = R.length > 2 ? [...R, ...R.slice(1, -1).reverse()] : R; list.forEach((k, i) => { const j = R.indexOf(c), n2 = R[j + 1] || R[j - 1] || [c[0] + 1, c[1]], l = Math.hypot(n2[0] - c[0], n2[1] - c[1]) || 1, ux = (n2[0] - c[0]) / l, uz = (n2[1] - c[1]) / l, a = (i % 2 ? 0.55 : -0.55), b = -Math.floor(i / 2) * 1.5, ox = -uz * a + ux * b, oz = ux * a + uz * b; W.push(at(c[0] + ox, c[1] + oz, { yaw: Math.atan2(ux, uz), route: Q.length > 1 ? Q.map(p => [p[0] + ox, p[1] + oz]) : null, ri: Q.length > 1 ? (j + 1) % Q.length : 0 })); }); } }
    g.left = W.map((w, i) => Object.assign(w, { k: list[i] })); g.n = n; this.G.push(g); this.last = kind; return g;
  },
  /* they arrive one at a time, so that no single frame has to build them all */
  feed(g) { const w = g.left.shift(), o = w.o, e = VPFoes.spawn(w.k, w.x, w.z, { y: o.y, top: 3, yaw: o.yaw, squad: g.id, route: o.route, seed: 0.05 + 0.137 * ((Math.random() * 7) | 0), hp: 0.85 + g.lv * 0.07 }); if (o.ri != null) e.ri = o.ri; if (o.clip) e.idleClip = o.clip; e.gang = g; g.foes.push(e); return e; },
  drop(g) { const i = this.G.indexOf(g); if (i >= 0) this.G.splice(i, 1); for (const e of g.foes) if (!e.dead) e.kill = true; g.left = []; },
  clear() { for (const g of this.G.slice()) this.drop(g); this.t = 5; },
  /* the last ones standing call for two more, once */
  help(g) { g.called = 1; const c = VPCity.walkNear(Player.pos, 20, 48); if (!c) return; const e0 = g.foes.find(e => !e.dead); if (e0 && typeof PHLines !== 'undefined') PHLines.foe(e0, 'help', 1); VPCity.say('They called for help', '', 3); const L = g.K.k === 'halo' ? ['guard', g.lv > 1 ? 'shield' : 'guard'] : g.K.k === 'bot' ? ['bot', 'bot'] : ['thug', g.lv > 1 ? 'heavy' : 'bat']; L.forEach((k, i) => OpenWorld.later(1.2 + i * 0.4, () => { if (!this.G.includes(g)) return; const e = VPFoes.spawn(k, c[0] + i * 1.3, c[1], { squad: g.id, aware: true, seed: 0.3 + i * 0.2 }); e.gang = g; e.last = Player.pos.clone(); g.foes.push(e); g.n++; })); },
  won(g) { const D = SLP.d; D.gang = (D.gang | 0) + 1; D.sparks += 1; this.drop(g); this.t = rand(7, 13); if (typeof PHUp !== 'undefined') PHUp.add(12 + g.n * 3, 'crew'); const m = D.gang % 5 === 0; if (m) D.sparks += 2; VPCity.say(`${g.K.n} beaten`, m ? `${D.gang} groups so far. +3 points` : g.car && !g.car.wreck ? '+1 point. The car is still in one piece' : '+1 point', 4); SLP.save(); if (typeof PHLines !== 'undefined') PHLines.wonT = 14; },
  tick(dt) {
    if (!this.can()) { if (this.G.length && (SoStory.mode !== 'free' || (PHAbove.side | 0) || SLJobs.cur || (typeof PHSide !== 'undefined' && PHSide.cur))) this.clear(); return; } const P = Player.pos;
    for (const g of this.G.slice()) {
      g.t += dt; if (g.left.length && (g.sT = (g.sT || 0) - dt) <= 0) { g.sT = 0.14; this.feed(g); } const A = g.foes.filter(e => !e.dead && !e.gone && !e.kill); if (A.length) { let x = 0, z = 0; for (const e of A) { x += e.pos.x; z += e.pos.z; } g.x = x / A.length; g.z = z / A.length; } const d = Math.hypot(g.x - P.x, g.z - P.z), hot = A.some(e => e.mood === 'fight');
      if (!A.length && !g.left.length) { this.won(g); continue; } if (g.car && !Traffic.cars.includes(g.car)) g.car = null; g.hot = hot ? g.hot + dt : 0; if (hot && !g.called && g.hot > 9 && A.length <= 2 && g.n >= 4 && d < 40 && g.lv > 0 && VPFoes.list().length < this.CAP) this.help(g);
      g.far = d > 165 ? g.far + dt : 0; if (g.far > 3 || d > 230 || (g.t > 200 && !hot && d > 90)) { this.drop(g); this.t = Math.min(this.t, 2); continue; } if (!g.told && d < 42 && !hot && Math.abs(P.y - g.y) < 30) { g.told = 1; if ((this.tell = (this.tell | 0) + 1) <= 3 || g.kind === 'cars') VPCity.say(g.K.n, g.kind === 'cars' ? 'They are at a car that is not theirs' : 'Fight them, or go round', 3); }
    }
    if ((this.t -= dt) <= 0) { this.t = rand(4, 8); const n = VPFoes.list().reduce((s, e) => s + (e.pos.distanceTo(P) < 160 ? 1 : 0), 0) + this.G.reduce((s, g) => s + g.left.length, 0); if (this.G.length < this.MAX && n + 3 <= this.CAP && Snap.sp < 45) { const nt = Realism.hour > 20 || Realism.hour < 6, B = nt ? ['crew', 'crew', 'cars', 'roof', 'patrol', 'bots', 'post'] : ['crew', 'patrol', 'patrol', 'bots', 'cars', 'roof', 'post']; this.make(pick(B.filter(k => k !== this.last && !this.G.some(g => g.kind === k)))); } }
  }
};
{
  const up = OpenWorld.update; OpenWorld.update = function (dt) { const r = up.apply(this, arguments); if (Game.mode === this && this.W && this.W.sora) try { PHGang.tick(dt); } catch (e) { if (!PHGang.w) { PHGang.w = 1; console.error(e); } } return r; };
  const su = VPCity.setup; VPCity.setup = function () { PHGang.G = []; PHGang.t = 5; return su.apply(this, arguments); };
  const mk = VPCity.marks; VPCity.marks = function () { const L = mk.apply(this, arguments), P = Player.pos; for (const g of PHGang.G) if (Math.hypot(g.x - P.x, g.z - P.z) < 170) L.push([g.x, (g.y || 0) + 2.8, g.z, '#e2705c', g.K.n]); return L; };
  /* more fights among the things that happen by themselves, and less waiting between them */
  VPCity.KIND = ['mug', 'mug', 'mug', 'break', 'break', 'halo', 'halo', 'snatch', 'snatch', 'lost', 'stall', 'faint', 'hang', 'hang']; const en = VPCity.end; VPCity.end = function () { const r = en.apply(this, arguments); this.evT = Math.min(this.evT, rand(28, 55)); return r; };
  const bg = VPCity.begin; VPCity.begin = function () { const E = bg.apply(this, arguments); if (E && E.n === 'Halo stop and search') E.n = 'Trellis stop and search'; return E; };
}
