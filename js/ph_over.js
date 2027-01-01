'use strict';
/* ph_over.js: going up. The higher you are, the less you weigh. Above the tall roofs the sky starts to pull, and halfway between the two cities up becomes down: you go through a sheet of mist
   and light, everything turns over, and you fall into the other one. The easy way are the columns between three great vines that stand in a dozen places in both cities. Stand in one and it asks whether you want to go; nobody is taken along who has not said yes.
   The same goes for the air: somebody who jumps or glides off a very tall tower only gets lighter, and is asked. Without a yes there is a ceiling, and then he comes down again. */
const PHOver = {
  on: false, armed: true, f: null, roll: 0, D: [], lo: 84, hi: 132, low: 0, lock: -1, inT: 0, pick: null, yes: 0, n: 0, W: null, no: 0,
  g(y) { return y < this.hi ? 1 - smooth(clamp((y - this.lo) / (this.hi - this.lo), 0, 1)) : -0.85 * smooth(clamp((y - this.hi) / 22, 0, 1)); },
  can() { return this.on && PHAbove.k > 0.5 && Game.mode === OpenWorld && !VPCine.on && !SoStory.lines && !(typeof Inside !== 'undefined' && Inside.cur) && !OpenWorld.car && !Player.downed && !this.no; },
  /* open ground near a place, with nothing within reach */
  fit(X, Z, y0) { const W = World.cur, s = FlyEnv.surf(X, Z, y0 == null ? 3 : y0 + 2.2); if (!s || s.water || (y0 == null ? s.y > 1.6 || SoShore.at(X, Z) < 4 : Math.abs(s.y - y0) > 0.3)) return null; for (let k = 0; k < 8; k++) { const q = FlyEnv.surf(X + Math.cos(k * 0.785) * 2.6, Z + Math.sin(k * 0.785) * 2.6, 400); if (!q || Math.abs(q.y - s.y) > 0.6) return null; } for (const b of W.grid.near(X, Z, 3)) if (!b.car && b.max.y > s.y + 0.5 && b.min.y < s.y + 40 && X > b.min.x - 2.2 && X < b.max.x + 2.2 && Z > b.min.z - 2.2 && Z < b.max.z + 2.2) return null; return V3(X, s.y, Z); },
  open(x, z, y0) { for (let i = 0; i < 160; i++) { const a = i * 2.4, r = 0.9 * Math.sqrt(i) * 1.6, p = this.fit(x + Math.cos(a) * r, z + Math.sin(a) * r, y0); if (p) return p; } return null; },
  /* the one on the roof at home: a few steps away from the sofa, so that nobody leaves by accident */
  home() { const l = SoStory.loft(0, 0); let b = null, bs = -1e9; for (let i = -18; i <= 18; i += 1.5) for (let j = -18; j <= 18; j += 1.5) { const p = this.fit(l.x + i, l.z + j, l.y); if (!p) continue; const d = Math.hypot(i - 4, j - 4), s = -Math.abs(d - 9.5) + 0.12 * i; if (d > 6.5 && s > bs) { bs = s; b = p; } } return b; },
  /* where they stand and what they look like is in ph_lift.js */
  make(W) { this.W = W; this.D = this.spots(); PHLift.make(W, this.D); },
  /* the question: only with both feet on the ground, in the middle of the leaves */
  opt() { const P = Player; if (this.high()) return { id: 'sky' + PHAbove.side, text: PHAbove.side ? 'Go back down to your city' : 'Go up to the sky city', fn: () => { if (PHRide.on) PHRide.stop('cut'); this.yes = 1; this.armed = true; P.vel.y = Math.max(P.vel.y, 14); Snap.air = true; PHAir.fly = true; Sfx.whoosh(); } }; if (!this.can() || this.f || this.pick || !this.armed || !P.onGround || VPM.mode || VPFight.hot > 0 || typeof PHGames !== 'undefined' && PHGames.cur) return null; const q = this.near(P.pos, 3.6); return q && Math.abs(P.pos.y - q.y) < 2 ? { id: 'draft' + this.D.indexOf(q), text: PHAbove.side ? 'Go back down to your city' : 'Go up to the sky city', at: V3(q.x, q.y + 1.7, q.z), fn: () => { this.inT = 0; this.pick = q; } } : null; },
  /* high up in the air, and nobody has asked him yet */
  high() { return !this.yes && !Player.onGround && Player.pos.y > 112 && SoStory.mode !== 'story' && !this.f && !this.pick && this.armed && this.can() && !(typeof PHGames !== 'undefined' && PHGames.cur); },
  near(p, r = 1e9) { let b = null, d = r; for (const q of this.D) { const k = phFlat(p, q); if (k < d) { d = k; b = q; } } return b; },
  veil(k) { let e = this.v; if (!e) { if (k <= 0) return; e = this.v = h('div', { id: 'phov' }); document.body.append(e); } e.style.opacity = k; e.style.display = k > 0.004 ? '' : 'none'; },
  /* over the top. `then` runs in the light, when nobody can see */
  go(then, stay) { if (this.f) return; this.f = { t: 0, then, stay }; this.n++; Sfx.noise({ type: 'bandpass', freq: 300, sweep: 2600, q: 0.8, gain: 0.42, dur: 1.1, attack: 0.5 }); [[196, 0], [294, 0.12], [392, 0.26], [587, 0.42]].forEach(([f, d]) => Sfx.tone({ freq: f, to: f * 1.5, type: 'sine', gain: 0.07, dur: 1.5, delay: d, attack: 0.3 })); },
  flip(dt) {
    const F = this.f; if (!F) { this.roll = 0; return; } const T = 0.62, E = 1.75, a = F.t; F.t += dt; const t = F.t; if (a < T && t >= T) { this.cross(); if (F.then) F.then(); } this.roll = t < T ? 1.75 * smooth(t / T) * smooth(t / T) : -1.75 * (1 - smooth(clamp((t - T) / (E - T), 0, 1))); this.veil(t < T ? smooth(clamp((t - 0.12) / (T - 0.16), 0, 1)) : 1 - smooth(clamp((t - T - 0.10) / 0.75, 0, 1))); if (t < T && !F.stay && Player.vel.y < 15) Player.vel.y = 15; if (t >= E) { this.f = null; this.roll = 0; this.veil(0); }
  },
  cross(side) {
    const P = Player, s = side == null ? 1 - PHAbove.side : side; PHAbove.side = s; this.sync(); PHAsleep.set(s); this.yes = 0; if (this.f && this.f.stay) { if (this.ev) this.ev(s); return; } this.pick = null; this.armed = false; this.low = 0; const q = this.near(P.pos, 9); this.lock = q ? this.D.indexOf(q) : -1; P.pos.y = PHAbove.M - 5; P.vel.set(P.vel.x * 0.5, -Math.max(15, Math.abs(P.vel.y) * 0.5), P.vel.z * 0.5); P.pitch = -0.62; P.onGround = false; Snap.airT = 1; PHAir.fly = true; if (Snap.v0) Snap.v0.copy(P.vel); PHSound.quiet = 0; if (this.ev) this.ev(s);
  },
  /* are they still asleep up there? the story says so, step by step */
  sync() { const S = SoStory, C = S.mode === 'story' && !PHSide.cur ? S.chapters()[S.i] : null, w = C ? (typeof C.woke === 'function' ? !!C.woke(S.s) : !!C.woke) : false, g = C ? !!C.gone : ((S.d && S.d.done) | 0) >= 9; if (w !== PHAsleep.woke || g !== PHAsleep.gone) { PHAsleep.woke = w; PHAsleep.gone = g; if (PHAsleep.on) PHAsleep.set(1); } },
  /* put somebody on the other side without the ride */
  put(s) { this.sync(); if (PHAbove.side !== s) { PHAbove.side = s; PHAsleep.set(s); } this.pick = null; this.yes = 0; this.armed = true; this.lock = -1; },
  tick(dt) {
    const W = World.cur; if (!W || !W.sora) return; if (this.on && this.W !== W && SoCells.occ && W.staticCount && SoSky.noise) this.make(W);
    { const S = SoStory, st = S.mode === 'story' && !PHSide.cur, C = st ? S.chapters()[S.i] : null, v = f => (typeof f === 'function' ? f(S.s) : !!f), dn = (S.d && S.d.done) | 0; this.on = C ? v(C.over) : dn >= 3; const see = C ? v(C.sky) || PHAbove.side > 0 : dn >= 2; if (see !== PHAbove.to > 0) PHAbove.show(see, !(C && C.slow)); this.sync(); }
    PHAbove.fade(dt); PHLift.tick(dt); this.flip(dt); if (!this.can() || this.f) return; const P = Player, v = P.vel, y = P.pos.y; if (this.lock >= 0 && phFlat(P.pos, this.D[this.lock]) > 6.5) this.lock = -1;
    if (P.onGround || VPM.mode || y < 40) { if ((this.low += dt) > 0.3) this.armed = true; } else this.low = 0; if (P.onGround || y < 60) this.yes = 0; const ok = this.yes || this.pick || SoStory.mode === 'story', top = PHAbove.M - 34; if (!ok && y > top - 24) { const u = (top - y) * 0.9; if (PHRide.on) { const D = PHRide.d, m = clamp(u / 14, -0.5, 1); if (D.y > m) { D.y = m; D.normalize(); } } else if (v.y > u) v.y = damp(v.y, u, 6, dt); } if (!this.armed) return; const sw = Snap.swim && Snap.swim();
    let d = this.pick; if (d && (sw || VPM.mode || phFlat(P.pos, d) > 7 || P.onGround && this.inT > 0.8)) d = this.pick = null; // somebody who has said yes; riding off on a vine is a no
    if (d) { this.inT += dt; if (P.onGround) { P.onGround = false; P.pos.y += 0.25; v.y = 9; Snap.air = true; Snap.airT = 0.8; PHAir.fly = true; Sfx.whoosh(); Sfx.noise({ type: 'bandpass', freq: 500, sweep: 1600, q: 0.7, gain: 0.3, dur: 1.6, attack: 0.3 }); if (this.inn) this.inn(d); } else { v.y = damp(v.y, 56, 1.3, dt); v.x = damp(v.x, (d.x - P.pos.x) * 1.1, 2.2, dt); v.z = damp(v.z, (d.z - P.pos.z) * 1.1, 2.2, dt); } } else { this.inT = 0; if (!P.onGround && !VPM.mode && !sw) { const k = ok ? 1 - this.g(y) : Math.min(0.42, 1 - this.g(y)); if (this.yes) v.y = damp(v.y, 50, 1.2, dt); else if (k > 0.001) v.y = Math.min(v.y + k * PHAir.G * dt, 38); } }
    if (ok && y > PHAbove.M - 9 && v.y > 0 && !P.onGround) this.go();
  }, _c: new THREE.Color()
};
{
  const up = OpenWorld.update; OpenWorld.update = function (dt) { const r = up.apply(this, arguments); if (Game.mode === this && this.active) try { PHOver.tick(Math.min(dt, 0.05)); PHAsleep.tick(Math.min(dt, 0.05)); } catch (e) { if (!PHOver._w) { PHOver._w = 1; console.error(e); } } return r; };
  const fo = OpenWorld.footOptions; OpenWorld.footOptions = function () { const o = !this.car && Snap.live() && PHOver.opt(); return o || fo.apply(this, arguments); };
  const r0 = R.render; R.render = function () { const k = PHOver.roll; if (!k || !R.camera) return r0.apply(this, arguments); const C = R.camera, q = C.quaternion.clone(); C.rotateZ(k); C.updateMatrixWorld(true); try { return r0.apply(this, arguments); } finally { C.quaternion.copy(q); C.updateMatrixWorld(true); } };
  document.head.append(h('style', {}, '#phov{position:fixed;inset:0;pointer-events:none;z-index:3;background:radial-gradient(circle at 50% 50%,#fffdf4 0,#fff3cf 38%,#ffe3ad 72%,#f6cf9a 100%)}'));
}
