'use strict';
/* ph_home.js: finding your base without reading a manual. Stand still on a roof and it asks whether you want to build there. The button in the menu picks a good roof for you and starts right away.
   If yours is small, the builder says so and shows you bigger ones. What you build is in ph_build.js, where it is kept in ph_base.js. */
const PHHome = {
  SMALL: 180, BIG: 380, mv: 0, seen: [], q: null, pT: 0, still: 0, lx: 0, lz: 0, lT: 0,
  /* how high the bare roof is at a point, null where a wall or a whole tower stands on it. What people built themselves does not count */
  bare(x, y, z) { let g = Phys.base(x, z); for (const s of World.cur.grid.near(x, z, 0.5)) { if (s.car || s.hedge || x < s.min.x || x > s.max.x || z < s.min.z || z > s.max.z) continue; if (s.max.y <= y + 0.45) { if (s.max.y > g) g = s.max.y; } else if (s.min.y < y + 1.8) return null; } return g; },
  /* square metres of flat, open roof round a point */
  room(x, y, z) { let a = 0; for (let r = 2.5; r < 16; r += 2.5) { let n = 0; for (let i = 0; i < 12; i++) { const t = i / 12 * TAU + r * 0.7, s = this.bare(x + Math.sin(t) * r, y, z + Math.cos(t) * r); if (s != null && Math.abs(s - y) < 0.35) n++; } a += n / 12 * Math.PI * 5 * r; } return a; },
  /* how much of what is round it is wall: a yard between two towers is flat as well, but nobody wants to live there */
  walls(x, y, z) { let n = 0; for (const r of [5, 9, 13, 18]) for (let i = 0; i < 12; i++) { const t = i / 12 * TAU + r, X = x + Math.sin(t) * r, Z = z + Math.cos(t) * r; if (this.bare(X, y, Z) == null) n++; } return n / 48; },
  size(a) { return a < this.SMALL ? 'small' : a < this.BIG ? 'good' : 'big'; },
  get mine() { const b = PHBase.d; if (!b) return 0; if (b.rm == null) b.rm = Math.round(this.room(b.x, b.y, b.z)); return b.rm; },
  /* the nearest good roofs, best first: big, not far, and not at the top of a tower */
  find(min, n = 1, far = 190) {
    const P = Player.pos, b = PHBase.d, L = [], K = Math.ceil(far / 8); for (let i = -K; i <= K; i++) for (let j = -K; j <= K; j++) { const x = P.x + i * 8, z = P.z + j * 8, d = Math.hypot(i, j) * 8; if (d > far || b && Math.hypot(x - b.x, z - b.z) < 34 || this.seen.some(q => Math.hypot(q.x - x, q.z - z) < 30)) continue; const s = FlyEnv.surf(x, z, 300); if (!s || s.water || s.y < 6 || s.y > 62 || /^(dock|house)$/.test(SOMAP.kind(x, z))) continue; const p = { x, y: s.y, z }; if (PHPerch.top(x, z, s.y + 0.3) != null || !PHBase.flat(p)) continue; L.push([d + Math.max(0, s.y - 26) * 2.5, p]); }
    L.sort((a, c) => a[0] - c[0]); const O = []; for (const [, p] of L) { if (O.some(o => Math.hypot(o.x - p.x, o.z - p.z) < 30)) continue; let m = this.room(p.x, p.y, p.z), c = p; if (m < min * 0.55) continue; /* and now to the middle of it */ for (const [dx, dz] of [[4, 0], [-4, 0], [0, 4], [0, -4], [8, 0], [-8, 0], [0, 8], [0, -8]]) { const e = { x: p.x + dx, y: p.y, z: p.z + dz }; if (Math.abs(FlyEnv.surf(e.x, e.z, e.y + 1).y - e.y) > 0.3 || !PHBase.flat(e)) continue; const k = this.room(e.x, e.y, e.z); if (k > m) { m = k; c = e; } } if (m >= min && this.walls(c.x, c.y, c.z) < 0.07) { c.m = m; O.push(c); if (O.length >= n) break; } } return O;
  },
  fly(p, then) { UI.fade(true, 260).then(() => { if (PHRide.on) PHRide.stop('hand'); if (OpenWorld.car) OpenWorld.exitCar(true); Player.reset(V3(p.x, p.y + 0.12, p.z), Player.yaw); Player.vel.set(0, 0, 0); UI.fade(false, 420); let n = 0; const go = () => { if (Player.onGround || ++n > 30) { PHWind.burst(Player.pos, 20, 4); then(); } else setTimeout(go, 60); }; setTimeout(go, 200); }); },
  busy() { if (PHGames.free()) return false; PHBase.say('Not right now', PHAbove.side ? 'Go back down to your city first' : 'Finish what you are doing first', 4); return true; },
  /* the button in the menu: if you have no base yet, this is all it takes */
  start() {
    if (this.busy()) return; if (PHBase.d) { PHBase.open(); return; } const P = Player.pos; if (!PHBase.why() && this.room(P.x, P.y, P.z) >= this.SMALL) { PHBase.claim(); return; } this.seen = []; const p = this.find(this.BIG)[0] || this.find(this.SMALL)[0] || this.find(this.SMALL, 1, 420)[0]; if (!p) { PHBase.say('Go up on a roof', 'Stand still up there and it asks you', 6); return; } this.fly(p, () => { if (PHBase.why()) PHBase.say('What about this roof?', this.how(), 7); else PHBase.claim(); });
  },
  how() { return phT() ? 'Stand still and tap the button' : 'Stand still and press E'; },
  /* show me another one. Every time you ask it is a different one */
  other() {
    if (this.busy()) return; if (PHBase.edit) PHBase.shut(); this.mv = 1; const P = Player.pos, m = this.mine; if (!this.seen.length) this.seen.push({ x: P.x, z: P.z }); let p = null; for (let k = 0; k < 2 && !p; k++) { for (const w of [Math.max(this.BIG, m * 1.15), this.BIG, Math.max(this.SMALL, m * 1.15), this.SMALL]) if (p = this.find(w)[0] || this.find(w, 1, 420)[0]) break; if (!p) this.seen = [{ x: P.x, z: P.z }]; }
    if (!p) { PHBase.say('No other roof near here', 'Ride to another part of the city and try again', 5); return; } this.seen.push(p); if (this.seen.length > 16) this.seen.shift();
    this.fly(p, () => PHBase.say(p.m > m * 1.25 ? 'This one is a lot bigger' : 'What about this one?', `${this.how()} to move here. Or open the menu and look at another one`, 8));
  },
  /* ---------- the question, when you stand still on a roof ---------- */
  opt() {
    const P = Player.pos, b = PHBase.d, now = performance.now(), dt = Math.min(0.1, (now - this.lT) / 1000); this.lT = now; if (PHBase.edit || SoStory.mode !== 'free' || !Player.onGround || P.y < 5 || VPM.mode || VPFight.hot > 0 || Crouch.on) { this.q = null; this.still = 0; return null; }
    if (Math.hypot(P.x - this.lx, P.z - this.lz) > 0.5) { this.lx = P.x; this.lz = P.z; this.still = 0; this.q = null; } this.still += dt; if (this.still < 0.45) return null;
    if (!this.q || now - this.pT > 1500) {
      this.pT = now; this.q = { o: null }; const near = b && Math.hypot(P.x - b.x, P.z - b.z) < PHBase.R + 2 && Math.abs(P.y - b.y) < 9; if (near) { if (PHGames.free()) this.q.o = { text: 'Build on your base', fn: () => PHBase.open() }; }
      else if (!PHBase.why()) {
        const m = this.room(P.x, P.y, P.z), s = this.size(m), at = () => { this.q = null; this.mv = 0; PHBase.claim(); };
        if (!b) { this.q.o = { text: s === 'small' ? 'Build your base here (small roof)' : s === 'big' ? 'Build your base here (big roof)' : 'Build your base here', fn: at }; if (!SLP.d.bhint) { SLP.d.bhint = 1; SLP.save(); PHBase.say('You can live up here', `${phT() ? 'Tap the button' : 'Press E'} and this roof is your base. You can build a whole house on it`, 7); } }
        else if (this.mv || this.mine < this.SMALL && m > this.mine * 1.4) this.q.o = { text: m > this.mine * 1.25 ? 'Move your base here (bigger)' : m < this.mine * 0.8 ? 'Move your base here (smaller)' : 'Move your base here', fn: at };
      }
    } const o = this.q.o; return o ? { id: 'base', text: o.text, at: V3(P.x, P.y + 1.3, P.z), fn: o.fn } : null;
  },
  /* a house on a round sign, for the maps */
  sign(g, x, y, r, c = '#4f9d2c') { g.save(); g.translate(x, y); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fillStyle = c; g.fill(); g.lineWidth = r * 0.20; g.strokeStyle = '#fff'; g.stroke(); g.beginPath(); g.moveTo(0, -r * 0.62); g.lineTo(r * 0.62, -r * 0.04); g.lineTo(r * 0.40, -r * 0.04); g.lineTo(r * 0.40, r * 0.52); g.lineTo(-r * 0.40, r * 0.52); g.lineTo(-r * 0.40, -r * 0.04); g.lineTo(-r * 0.62, -r * 0.04); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.restore(); },
  /* a line over the builder while the roof is small */
  tip() {
    const e = PHBuild.el; if (!e) return; if (!this.te) { const b = h('button', { tabindex: '-1' }, 'Show me a bigger one'); this.te = h('div', { class: 'bsm' }, h('b', {}, 'This roof is small'), b); PHBuild.hit(b, () => this.other()); e.append(this.te); } this.te.hidden = !(this.mine < this.SMALL);
  }
};
{
  const H = PHHome, B = PHBase, fo = OpenWorld.footOptions; OpenWorld.footOptions = function () { const o = fo.apply(this, arguments); return o || this.car || !Snap.live() ? o : H.opt(); };
  const op = PHBuild.open; PHBuild.open = function () { const r = op.apply(this, arguments); H.tip(); return r; };
  const cl = B.claim; B.claim = function () { const a = this.d, r = cl.apply(this, arguments); H.q = null; if (this.d && this.d !== a) { H.mv = 0; H.seen = []; } return r; };
  B.rows = function (row, go) {
    const b = this.d; if (b) { row('Build', 'Walls, stairs, furniture, a pool, a cannon, or a whole house in one go', 'Build', go(() => this.open())); row('Go to your base', `${b.L.length} things on it. The roof is ${H.size(H.mine)}`, 'Go', go(() => this.home(b))); row('Move to another roof', 'Shows you a bigger one. When you move, you get back all the seeds and coins that you spent', 'Show me', go(() => H.other())); }
    else row('Build your base', 'We find you a good roof and you can start right away. Or stand still on any roof you like, and it asks you', 'Start', go(() => H.start()));
    for (const [id, q] of this.B) if (id !== 'me') row(`${q.n || 'Friend'}'s base`, `${q.b.L.length} things on it`, 'Visit', go(() => this.home(q.b)));
  };
  $('#slStyle').textContent += '#phed .bsm{position:absolute;left:50%;bottom:calc(100% + 10px);transform:translateX(-50%);display:flex;align-items:center;gap:14px;padding:9px 10px 9px 18px;border-radius:14px;background:#12161af2;color:#fff;white-space:nowrap;box-shadow:0 6px 24px #0008}#phed .bsm[hidden]{display:none}#phed .bsm b{font:600 16px var(--ui)}#phed .bsm button{min-height:40px;padding:0 16px;border:0;border-radius:10px;background:#a8e06a;color:#14210c;font:600 15px var(--ui);cursor:pointer}#vpmp .q.bs{font-size:14px;padding:3px 11px 4px;border-radius:99px;background:#3f8a20;color:#fff;text-shadow:none}#vpmp .q.bs::before{display:none}';
}
