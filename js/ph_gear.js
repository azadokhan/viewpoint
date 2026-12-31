'use strict';
/* ph_gear.js: what the twelve pieces of gear do (the list itself is SLPARTS in sl_move.js). Three for the vine you ride, three for the plants you call, three pairs of boots, three things
   to press X for. Each one changes something you can feel right away. */
const PHGear = {
  t: 0,
  /* X: bark round his chest and arms for a blink */
  bark() { const p = Snap.chest(), f = V3(-Math.sin(Player.yaw), 0, -Math.cos(Player.yaw)); PHRide.make(World.cur); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, d = V3(Math.cos(a), rand(-0.1, 0.5), Math.sin(a)); const l = PHCrown.add(p.clone().addScaledVector(d, 0.42).addScaledVector(f, 0.1), V3(-d.z, 0.4, d.x), d, 0.55, -0.1); if (l) l.die = 0.34; } PHWind.burst(p, 8, 2); PHRustle(0.10, 6, 500, 1600); },
  /* X: a root under his feet that lets go all at once */
  root(d) { const P = Player.pos, y = FlyEnv.surf(P.x, P.z, P.y + 0.5).y; if (P.y - y < 3) PHRoots.field(V3(P.x, y, P.z), SL_TOUCH ? 6 : 10, 1.6, 2.2, 1.5); PHWind.burst(P.clone().setY(P.y + 0.4), 22, 5, d.clone().multiplyScalar(6)); PHRustle(0.14, 12, 700, 3200); },
  /* X: a flower opens at his chest */
  bloom() {
    const P = Player; if (P.hp >= P.maxHp - 0.5) { Sfx.deny(); if (!(this.nt > 0)) { this.nt = 3; VPCity.say('You are not hurt', 'The flower waits until you are', 2.4); } return; }
    Snap.coreCd = 30; P.hp = Math.min(P.maxHp, P.hp + P.maxHp / 3); const c = Snap.chest(), K = ['#f7a8c4', '#ffd76a', '#ffffff']; PHRide.make(World.cur); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, d = V3(Math.cos(a), 0.55, Math.sin(a)), l = PHCrown.add(V3(c.x, c.y - 0.75, c.z).addScaledVector(d, 0.3), d, V3(-d.x, 0.9, -d.z), 0.9, -i * 0.02); if (l) l.die = 1.1; }
    for (let i = 0; i < 3; i++) FX.particles(c, SL_TOUCH ? 6 : 12, FX.geo.spark, FX.mat(K[i], true), 3.4, 0.8, 1.5); FX.ring(P.pos.clone().setY(P.pos.y + 0.15), '#f7a8c4', 3, 0.5); Sfx.tone({ freq: 392, to: 523, type: 'sine', gain: 0.10, dur: 0.35 }); Sfx.tone({ freq: 659, to: 784, type: 'sine', gain: 0.07, dur: 0.5, delay: 0.12 }); PHRustle(0.08, 10, 1400, 4600); Snap.score('In bloom', 40);
  },
  /* thorns: everybody who is held by something green */
  thorns(dt) { if ((this.t -= dt) > 0) return; this.t = 0.6; for (const e of Enemies.list) if (e.isFoe && e.wr > 0 && !e.dead && !e.gone && e.pos.distanceTo(Player.pos) < 40) { const c = e.chestPos(); PHWind.burst(c, 3, 1.6); FX.particles(c, 4, FX.geo.spark, FX.mat('#d8463c', true), 2.2, 0.3, 5); e.take(4, 'light', V3(e.pos.x - Player.pos.x, 0, e.pos.z - Player.pos.z).normalize()); } },
  tick(dt) { this.nt = Math.max(0, (this.nt || 0) - dt); if (Snap.has('thorn')) this.thorns(dt); }
};
{
  const S = Snap, oops = e => { if (!PHGear._e) { PHGear._e = 1; console.error(e); } }, wr = (o, k, f) => { const g = o[k]; o[k] = function () { return f.call(this, g, arguments); }; };
  /* the vine */
  wr(PHStam, 'max', function (g, a) { return g.apply(this, a) * (S.has('deep') ? 1.5 : 1); });
  wr(PHStam, 'V', function (g, a) { const v = g.apply(this, a); if (S.has('quick')) for (const k of ['b', 'f', 'm', 'h', 'rb', 'rf', 'rm']) v[k] *= 1.25; if (S.has('ivy')) v.w = Math.max(v.w, v.w * 1.9); return v; });
  wr(PHStam, 'ride', function (g, a) { this.ivy = S.has('ivy') && PHRide.wl && PHRide.d.y > 0.5 && !PHRide.rail; try { return g.apply(this, a); } finally { this.ivy = false; } });
  wr(PHStam, 'use', function (g, a) { return g.call(this, this.ivy ? a[0] * 0.5 : a[0]); });
  wr(PHStam, 'tick', function (g, a) { const v0 = this.v, r = g.apply(this, a); if (PHUp.has('shoots') && !PHRide.on && this.v > v0 && VPM.mode !== 'climb') this.v = Math.min(this.max(), this.v + (this.v - v0)); return r; });
  /* the plants */
  wr(PHWrap, 'tick', function (g, a) { const s0 = this.sap, r = g.apply(this, a); if (S.has('soil') && this.sap > s0) this.sap = Math.min(this.max, this.sap + (this.sap - s0)); try { PHGear.tick(a[0]); } catch (e) { oops(e); } return r; });
  wr(PHWrap, 'tap', function (g, a) { const n = a[0] && !(a[0].wr > 0), r = g.apply(this, a); if (r && n) SLP.d.wrap = (SLP.d.wrap | 0) + 1; return r; });
  wr(PHRoots, 'hold', function (g, a) { const n = a[0] && !(a[0].wr > 0), r = g.apply(this, a); if (r && n && !(a[0].K && a[0].K.boss)) SLP.d.wrap = (SLP.d.wrap | 0) + 1; return r; });
  wr(PHSeed, 'burst', function (g, a) { const r = g.apply(this, a), p = a[0]; if (!this.sub && S.has('wild')) { const q = V3(p.x, p.y, p.z), f = Math.random() * TAU; [0, 1].forEach(i => OpenWorld.later(0.16 + i * 0.14, () => { const b = f + i * Math.PI + rand(-0.5, 0.5); this.sub = 1; try { this.burst(V3(q.x + Math.cos(b) * 3.4, q.y + 0.3, q.z + Math.sin(b) * 3.4)); } finally { this.sub = 0; } })); } return r; });
  /* the boots: a bigger leaf to jump off (dash and soft soles are in sl_move.js and vp_move.js) */
  wr(PHAir, 'zip', function (g, a) { const r = g.apply(this, a); if (r && S.has('spring')) { Player.vel.y *= 1.38; PHWind.burst(Player.pos, 12, 5); } return r; });
}
