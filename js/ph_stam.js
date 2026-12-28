'use strict';
/* ph_stam.js: a vine only grows so far. Riding uses it up, climbing uses it up fast, going downhill or along an old vine hardly at all. Standing on anything, or hanging on a wall,
   grows it back. Races, chases and other parts with a clock keep the long, fast vine they were made for. The green ring beside him is what is left. */
const PHStam = {
  MAX: 9, v: 9, tired: false, wait: 0, op: 0, shake: 0, x: 0, y: 0, full: 9,
  max() { return this.MAX * (typeof PHUp !== 'undefined' && PHUp.has('spool') ? 1.35 : 1); },
  /* the parts of the game that were built around the endless vine */
  ez() { return SoStory.mode === 'story' && SoStory.cur && /^(rings|race|drops|chase|follow|convoy|plunge|fall|lift|dive|event)$/.test(SoStory.cur.k) || typeof SLJobs !== 'undefined' && !!SLJobs.cur; },
  /* speeds and heights ph_ride.js asks for */
  V() { const k = clamp(this.v / 1.1, 0, 1); return this.ez() ? { b: 17.5, f: 22, w: 15.5, m: 34, h: 34, rb: 22, rf: 27, rm: 36, k: 1 } : { b: 14.5, f: 18.5, w: 9.5, m: 28, h: 20, rb: 18, rf: 22.5, rm: 30, k: 0.62 + 0.38 * k }; },
  can(air) { if (this.ez()) return true; if (!this.tired && this.v >= (air ? 1.3 : 0.5)) return true; if (!(this.shake > 0)) { this.shake = 0.5; Sfx.tone({ freq: 150, to: 92, type: 'triangle', gain: 0.07, dur: 0.16 }); } this.full = 0; return false; },
  /* half way up a wall: he grabs it and hangs on */
  hold(f) { const v = Player.vel; v.set(f.x * 3, 1, f.z * 3); const h = VPM.wall(f, 3.2); if (h) VPM.enter(h, v.clone(), f); },
  use(n) { this.v = Math.max(0, this.v - n); this.wait = 0.2; this.full = 0; },
  /* while he rides: true when there is nothing left */
  ride(dt) {
    const R = PHRide, y = R.d.y, ez = this.ez(), sp = Player.sprint || Input.held('ShiftLeft'); let c = R.rail ? 0.3 : R.wl && y > 0.5 ? 1.8 : (y > 0 ? 1 + y * 1.3 : 1 + y * 0.75) * (sp ? 1.25 : 1); if (ez) c *= 0.22; this.use(c * dt); if (ez) this.v = Math.max(this.v, 0.6);
    if (this.v < 1.6 && (this.lT = (this.lT || 0) - dt) <= 0) { this.lT = 0.16; PHWind.burst(R.p, 2, 2.4); PHRustle(0.05, 3, 700, 2400); } // it drops its leaves before it gives up
    if (this.v > 0) return false; this.tired = this.held = true; if (navigator.vibrate && SL_TOUCH) try { navigator.vibrate(22); } catch (e) { }
    const D = SLP.d; if ((D.stam | 0) < 2) { D.stam = (D.stam | 0) + 1; SLP.save(); VPCity.say('Your vine is worn out', 'Stand on anything and it grows back. Going up uses it faster', 5); } return true;
  },
  tick(dt) {
    const S = Snap, M = this.max(), ride = !!PHRide.on; if (!ride) { this.wait -= dt; const hang = VPM.mode === 'climb', rest = Player.onGround || S.swim() || hang || !S.live(); if (rest && this.wait <= 0) this.v = Math.min(M, this.v + M / (hang ? 4.5 : 2.4) * dt); }
    if (this.v > M) this.v = M; if (!Input.mouse.r) this.held = false; if (this.tired && this.v > M * (this.held ? 0.8 : 0.35)) this.tired = false; // still holding on: it waits until there is enough for a proper ride
    this.full = this.v >= M - 0.01 ? this.full + dt : 0; this.shake = Math.max(0, this.shake - dt); this.draw(dt, M);
  },
  draw(dt, M) {
    if (!this.el) { const p = $('#sl'); if (!p) return; const e = this.el = document.createElement('div'); e.id = 'phst'; e.innerHTML = '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="14"/><circle cx="20" cy="20" r="14" pathLength="100"/></svg>'; p.append(e); this.c = e.querySelectorAll('circle')[1]; }
    const show = this.full < 0.7 && Snap.live() && !(typeof VPCine !== 'undefined' && VPCine.on) && !(Inside && Inside.cur) && !PHTale.noSuit(); this.op = damp(this.op, show ? 1 : 0, show ? 14 : 7, dt); const o = this.op < 0.02 ? 0 : this.op; if (o !== this.o0) { this.o0 = o; this.el.style.opacity = o.toFixed(2); } if (!o) return;
    const c = R.camera, P = Player.pos, q = this._q || (this._q = V3()), d = Math.max(1.5, c.position.distanceTo(P)); q.set(P.x, P.y + 1.35, P.z).project(c); if (q.z > 1) return; const px = innerHeight / (2 * Math.tan(c.fov * Math.PI / 360)) / d, X = clamp((q.x * 0.5 + 0.5) * innerWidth + clamp(px * 0.85, 34, 96), 40, innerWidth - 40), Y = clamp((0.5 - q.y * 0.5) * innerHeight, 60, innerHeight - 60);
    if (this.op < 0.1 || Math.hypot(X - this.x, Y - this.y) > 260) { this.x = X; this.y = Y; } this.x = damp(this.x, X, 16, dt); this.y = damp(this.y, Y, 16, dt); this.el.style.transform = `translate3d(${(this.x + Math.sin(this.shake * 60) * this.shake * 9).toFixed(1)}px,${this.y.toFixed(1)}px,0)`;
    const f = (100 * this.v / M).toFixed(1); if (f !== this.f0) { this.f0 = f; this.c.style.strokeDasharray = f + ' 200'; } const low = this.tired || this.v < 1.6; if (low !== this.l0) { this.l0 = low; this.el.classList.toggle('low', low); }
  }
};
{
  const T = PHStam, R0 = PHRide, oops = e => { if (!T.w) { T.w = 1; console.error(e); } };
  const st = R0.start; R0.start = function () { if (this.can()) { const air = !Player.onGround && !Snap.swim(); if (!T.can(air)) { Snap.cd = Math.max(Snap.cd, 0.12); return; } const r = st.apply(this, arguments); if (this.on && !T.ez()) T.use(this.rail ? 0.2 : air ? 1.0 : 0.4); return r; } return st.apply(this, arguments); };
  const sp = R0.step; R0.step = function (dt) { if (T.ride(dt)) { const w = this.wl && this.d.y > 0.4 ? this.wn.clone().negate().setY(0).normalize() : null, r = this.stop('tired'); if (w) T.hold(w); return r; } return sp.apply(this, arguments); };
  const tk = R0.tick; R0.tick = function (dt) { try { T.tick(dt); } catch (e) { oops(e); } return tk.apply(this, arguments); };
  /* being hit up there costs you some of it */
  const hz = Combat.hurtTarget; Combat.hurtTarget = function (t) { if (t && t.local && R0.on && !T.ez()) T.use(1.1); return hz.apply(this, arguments); };
  if (typeof PHUp !== 'undefined') PHUp.L.spool = ['Line', 'Deep roots', 'Your vine carries you a third longer before it wears out, and reaches 14 metres further.'];
  $('#slStyle').textContent += '#phst{position:absolute;left:0;top:0;width:44px;height:44px;margin:-22px 0 0 -22px;opacity:0;pointer-events:none;will-change:transform}#phst svg{width:100%;height:100%;transform:rotate(-90deg)}#phst circle{fill:none;stroke:#0009;stroke-width:6.500}#phst circle+circle{stroke:#a9cf5c;stroke-width:4.200;stroke-dasharray:100 200}#phst.low circle+circle{stroke:#e8743c}';
}
