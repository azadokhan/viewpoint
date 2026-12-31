'use strict';
/* ph_play.js: how it feels in your hands. The air between two rides: which way is open, how much you can bend your fall, and the leaf you jump off. One attack button that knows
   what to do, one dodge button that answers an attack. */
if (!SLP.d.ph2) { SLP.d.ph2 = 1; SLP.d.fp = 0; } // the controls changed: show the hints again
const PHAir = {
  eager: false, zips: 2, fly: false, G: 12.5, bank: 0,
  /* leaves you can jump off before you have to touch something again */
  leaves() { return 2 + (typeof PHUp !== 'undefined' && PHUp.has('second') ? 1 : 0); },
  low(x, z, y) { return FlyEnv.surf(x, z, y).y; },
  /* which way you mean to go */
  head() { const v = Player.vel, hs = Math.hypot(v.x, v.z), w = Snap.want, on = w && Math.hypot(w[0], w[1]) > 0.25, cam = Math.atan2(-Math.sin(Player.yaw), -Math.cos(Player.yaw)); if (hs > 7) { const a = Math.atan2(v.x, v.z); return on ? a + clamp(angDiff(a, Math.atan2(w[0], w[1])), -0.95, 0.95) : a; } return on ? Math.atan2(w[0], w[1]) : cam; },
  /* the ring you are meant to go through, if there is one */
  goalP() { return SoStory.mode === 'story' && SoStory.cur && /rings|race/.test(SoStory.cur.k) && !SoStory.lines ? SoStory.goal() : null; },
  /* the open way nearest to that: down the street, not into the wall */
  open(C, a0, reach, wide) { let b = a0, bs = -9; const D = V3(), lo = V3(C.x, Math.max(C.y - 5, this.low(C.x, C.z, C.y) + 2), C.z); for (const o of wide ? [0, 0.42, -0.42, 0.9, -0.9, 1.4, -1.4, 1.9, -1.9, 2.5, -2.5, 3.1] : [0, 0.16, -0.16, 0.34, -0.34, 0.56, -0.56, 0.82, -0.82, 1.1, -1.1]) { D.set(Math.sin(a0 + o), 0, Math.cos(a0 + o)); const h = vpRay(C, D, reach), l = vpRay(lo, D, reach), t = Math.min(h ? h.t : reach, l ? l.t : reach); const s = t / reach - Math.abs(o) * 0.42; if (s > bs) { bs = s; b = a0 + o; this.room = t; } } return b; },
  snd() { Sfx.noise({ type: 'bandpass', freq: 1500, sweep: 4600, q: 1.1, gain: 0.24, dur: 0.15 }); Sfx.tone({ freq: 420, to: 980, type: 'triangle', gain: 0.04, dur: 0.09 }); },
  /* somebody you could hit from here */
  prey(rg) { const C = Snap.chest(), f = Snap.ray().d; let b = null, bs = 1e9; for (const e of Enemies.list) { if (e.dead || e.gone || !(e.isFoe || e.ow === 'rival') || (e.isFoe && !e.hittable())) continue; const q = e.chestPos().sub(C), d = q.length(); if (d > rg) continue; const a = Math.acos(clamp(q.dot(f) / (d || 1), -1, 1)); if (a > 1.05 && d > 5) continue; const s = d + a * 9; if (Math.hypot(q.x, q.z) < 26 && s < bs) { bs = s; b = e; } } return b; },
  /* in the air between two rides */
  flight(dt, control) {
    const S = Snap, v = Player.vel, v0 = S.v0, goal = this.goalP(), hs0 = Math.hypot(v0.x, v0.z), g0 = v0.y - v.y, burst = S.dashT > 0; if (!this.fly && S.airT > 0.7) this.fly = true;
    if (this.fly) { if (g0 > 0) v.y = v0.y - Math.min(g0, (this.G + (VPM.dive ? 7 : 0)) * dt); const hs = Math.hypot(v.x, v.z); if (hs > hs0 + 6 * dt && hs > 0.1 && !burst) { const k = (hs0 + 6 * dt) / hs; v.x *= k; v.z *= k; } const sp = v.length(); v.multiplyScalar(1 - 0.0026 * sp * dt); }
    const hs = Math.hypot(v.x, v.z); if (hs < 5) return; const hd = Math.atan2(v.x, v.z); let t = 0; if (goal) { const C = S.chest(), q = angDiff(hd, Math.atan2(goal.x - C.x, goal.z - C.z)); if (Math.abs(q) < 1.6) t = clamp(q * 2, -1.3, 1.3); } else if (control && Input.mouse.r) { if ((this.scanT = (this.scanT || 0) - dt) <= 0) { this.scanT = 0.1; this.best = this.open(S.chest(), this.head(), 34); } t = clamp(angDiff(hd, this.best) * 1.5, -0.8, 0.8); }
    this.bank = damp(this.bank, t, 5, dt); const a = this.bank * dt, c = Math.cos(a), s = Math.sin(a), x = v.x, z = v.z; v.x = x * c + z * s; v.z = -x * s + z * c;
  }
};
{
  Snap.fire = function () { return PHAir.fire(); };
  const st0 = Snap.step; Snap.step = function (dt, fx, fz, control) {
    const S = PHAir, P = Player, I = Input, k = this.stick; if (k && control) { fx = k[0]; fz = k[1]; } if (this.swim() || Inside.cur && !P.onGround) return st0.call(this, dt, fx, fz, control);
    if (P.onGround) S.zips = S.leaves();
    const air = !P.onGround && !VPM.mode && !VPM.kin; if (air && control && I.pressed('Space') && this.airT > 0.12) { if (S.zip()) { VPM.jumps = 0; P.vel.y += 0.001; } }
    // holding: the next vine starts when you begin to fall, or right away if you have only just asked, or the ground is near
    const r = I.mouse.r, d = I.mouse.rDown; let ask = d || S.eager; if (air && r && !ask) { const g = P.pos.y - S.low(P.pos.x, P.pos.z, P.pos.y + 0.5); const lk = P.pitch, G = S.goalP(), T = G ? G.y + 4 : lk > 0.18 ? P.pos.y + 14 : lk < -0.35 ? 9 : 17, vT = clamp(-7 - (P.pos.y - T) * 0.35, -15, -2.5); ask = P.vel.y < vT || (P.vel.y < 1 && g < 7) || g < 3; } if (air) { I.mouse.rDown = !!(r && ask); I.mouse.r = !!(r && ask); } try { st0.call(this, dt, fx, fz, control); } finally { I.mouse.r = r; I.mouse.rDown = d; }
    if (P.onGround || VPM.mode || VPM.kin) S.fly = false; else S.flight(dt, control);
  };
  const wallGo = (n, control) => { const S = Snap, H = PHAir; if (typeof PHStam !== 'undefined' && !PHStam.ez() && (PHStam.tired || PHStam.v < 3)) return false; if (!control || !Input.mouse.r || VPM.t < (VPM.mode === 'wallrun' ? 0.55 : 0.22)) return false; const C = S.chest().addScaledVector(n, 1.2); let a = H.open(C, H.head(), 46, true); const v = Player.vel; VPM.leave(); VPM.cool = 0.5; v.set(Math.sin(a) * 9 + n.x * 4, 8.8, Math.cos(a) * 9 + n.z * 4); H.fly = true; S.air = true; S.airT = 0.05; S.cd = 0.2; H.eager = true; S.cam.kick = 0.5; Sfx.noise({ type: 'lowpass', freq: 520, gain: 0.18, dur: 0.09 }); return true; };
  for (const k of ['climb', 'wallup', 'wallrun']) { const f = VPM[k]; VPM[k] = function (dt, a, b, c) { const control = k === 'climb' ? c : a; if (wallGo(this.n, control)) return; const r = Input.mouse.r, d = Input.mouse.rDown; Input.mouse.r = Input.mouse.rDown = false; try { return f.apply(this, arguments); } finally { Input.mouse.r = r; Input.mouse.rDown = d; } }; }
}

/* ---------- fighting: go from one to the next without stopping ---------- */
{
  const F = VPFight, fAng = e => Math.atan2(e.pos.x - Player.pos.x, e.pos.z - Player.pos.z), last = { t: 0 };
  /* who you mean: the stick decides; without it, whoever is about to hit you, then whoever is closest */
  F.flow = function (rg = 9.5, air) { const P = Player.pos, w = VPM.wantV(), a0 = w ? Math.atan2(w.x, w.z) : null; let b = null, bs = 1e9; for (const e of this.foes(rg)) { const dx = e.pos.x - P.x, dz = e.pos.z - P.z, d = Math.hypot(dx, dz), dy = e.pos.y - P.y; if (dy > (air ? 5 : 2.6) || dy < (air ? -30 : -2.6)) continue; let s = d; if (a0 != null) { const a = Math.abs(angDiff(a0, Math.atan2(dx, dz))); if (a > 1.15 && d > 1.6) continue; s = d * 0.55 + a * 5; } else s -= e.atk ? 1.5 : 0; if (e.down) s += 5; if (e === this.tgt && e.st > 0) s -= 1.1; const h = vpRay(V3(P.x, P.y + 1.1, P.z), V3(dx / (d || 1), (dy) / (d || 1), dz / (d || 1)).normalize(), d); if (h && h.t < d - 0.8) continue; if (s < bs) { bs = s; b = e; } } return b; };
  /* a blow that covers whatever distance is left, in the time the blow takes */
  const go = (clip, e, o) => { const P = Player, C = VCLIP[clip], d = e.pos.distanceTo(P.pos), quick = 1 + Math.min(0.32, F.combo * 0.02), base = (C.hit || 0.2) / quick, hit = Math.max(base, d / 34); F.begin(clip, e, Object.assign({ reach: 24, hit }, o)); const a = F.act; a.home = o.gap || 1.0; a.rt = (C.hit || 0.2) / hit; a.d = hit + (C.d - (C.hit || 0.2)) / quick * 0.82; if (Math.abs(e.pos.y - P.pos.y) > 0.6 || !P.onGround) { VPM.drive.v.y = clamp((e.pos.y + 0.25 - P.pos.y) / hit, -42, 14); VPM.drive.y = true; } if (d > 4) { Sfx.whoosh(); Snap.cam.kick = Math.max(Snap.cam.kick || 0, 0.35); if (Snap.body) { Snap.gh = [0, 0.05]; Snap.ghC = '#cfe0f4'; } } };
  const SEQ = [['jab', 'cross', 'hook', 'spinkick'], ['cross', 'hook', 'kickF', 'spinkick'], ['hook', 'jab', 'cross', 'kickF', 'spinkick']], l0 = F.light;
  F.light = function () {
    const P = Player, q = this.stealthTarget(); if (q) { this.takedown(q); return; } if (this.perfect > 0) { const e = this.flow(9); if (e) { this.perfect = 0; this.slow = Math.min(this.slow, 0.1); go('counter', e, { kind: 'counter' }); return; } }
    if (!P.onGround) { const e = this.flow(Snap.sp > 9 ? 33 : 11, true); if (!e) { if (Snap.sp > 9) return false; return l0.apply(this, arguments); } const far = Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z) > 5 || Snap.sp > 12; go(far ? 'airkick' : this.n++ % 2 ? 'airspin' : 'airkick', e, { kind: far ? 'kick' : 'air', gap: 0.95, pow: far ? 14 + Snap.sp * 1.1 : 0 }); return; }
    const e = this.flow(); if (!e) return l0.apply(this, arguments); const left = this.foes(18, 1).filter(x => x.isFoe && x.mood === 'fight').length, dz = e.isFoe && !(e.K.boss) && e.kind !== 'heavy';
    if (e.isFoe && !e.K.boss && this.focus >= 1 && (e.hp < e.maxHp * 0.75 || left < 2)) return this.finisher(e); if (dz && e.stunT > 0.6 || dz && left < 2 && e.hp < e.maxHp * 0.3 && this.combo > 3) return this.finisher(e);
    if (e.isFoe && e.K.guard && !(e.broken > 0) && e.st <= 0 && !e.down) return go('heavy', e, { kind: 'heavy' }); if (this.chain <= 0 || e !== this.fl) { if (this.chain <= 0) this.n = 0; this.sq = SEQ[Math.floor(Math.random() * 3)]; } this.fl = e; const S = this.sq || SEQ[0], arm = e.isFoe && e.K.armor && !(e.stunT > 0), c = arm && this.n % 3 === 2 ? 'heavy' : S[this.n % S.length]; this.n++;
    go(c, e, { kind: c === 'spinkick' ? 'end' : c === 'heavy' ? 'heavy' : 'light' }); this.chain = VCLIP[c].d + 0.75;
  };
  F.free = function () { const a = this.act; return !a || a.t > a.hit + (a.kind === 'light' || a.kind === 'end' || a.kind === 'air' ? Math.max(0.12, 0.24 - this.combo * 0.006) : 0.2); };
  /* the dodge button answers: a punch gets countered, a gun gets pulled away, a charge gets stepped around */
  const d0 = F.dodge; F.dodge = function () {
    const P = Player; if (P.onGround && this.dodgeCd <= 0.2) { let b = null, bt = 0.95; for (const e of this.foes(5.2, 1)) { if (!e.isFoe || !e.atk || e.atk.chg || e.atk.done) continue; const q = e.threat(); if (q < bt) { bt = q; b = e; } }
      if (b) { b.atk = null; b.st = Math.max(b.st, 0.35); b.vel.set(0, 0, 0); VPFoes.free(b); this.iT = 0.85; this.dodgeCd = 0.25; this.slow = 0.42; this.slowK = 0.3; this.addFocus(0.16); go('counter', b, { kind: 'counter' }); Snap.score('Counter', 80); Sfx.tone({ freq: 1180, to: 1560, type: 'sine', gain: 0.09, dur: 0.3 }); SLFx.hit = Math.max(SLFx.hit, 0.35); return; }
      let g = null, gd = 34; for (const e of this.foes(34, 1)) if (e.isFoe && e.arm && e.aim > 0 && e.sees) { const d = e.pos.distanceTo(P.pos); if (d < gd) { gd = d; g = e; } } if (g && !this.foes(3, 1).some(e => e.isFoe && e.atk)) { this.iT = 0.6; this.dodgeCd = 0.3; this.slow = 0.25; this.slowK = 0.4; Snap.hook({ e: g, p: g.chestPos() }); this.addFocus(0.12); return; } }
    return d0.apply(this, arguments);
  };
  /* hold the attack button to send somebody up */
  const t0 = F.tick; F.tick = function (dt) {
    const I = Input; this.clk = (this.clk || 0) + dt * 1000; if (I.mouse.lDown) this.hm = 0.0001; if (this.hm > 0) { if (!I.mouse.l) this.hm = 0; else if ((this.hm += dt) > 0.36) { this.hm = 0; if (this.hot > 0 && Player.onGround) this.buf = ['U', 0.5]; } } { // stay on them until it lands, even if they move
      const a = this.act, P = Player, D = VPM.drive; if (a && a.home && !a.done && a.tg && !a.tg.dead && D) { const q = a.tg.pos, rem = Math.max(0.02, a.hit - a.t), dx = q.x - P.pos.x, dz = q.z - P.pos.z, d = Math.hypot(dx, dz) || 1, k = clamp((d - a.home) / rem, -6, 52) / d; D.v.x = dx * k; D.v.z = dz * k; D.d = Math.max(D.d, a.hit + 0.02); if (D.y) D.v.y = clamp((q.y + 0.2 - P.pos.y) / rem, -52, 16); } }
    const n0 = this.kos; t0.apply(this, arguments);
    // the last one down gets a moment
    if (this.kos !== n0) { const L = this.foes(30, 1).filter(e => e.isFoe && e.mood === 'fight'); if (!L.length && this.hot > 0 && !(this.act && this.act.silent) && !PHFrame.go('last', 58) && this.cine <= 0) { this.slow = 0.62; this.slowK = 0.2; this.cine = 0.9; SLFx.hit = 0.6; Sfx.tone({ freq: 84, to: 40, type: 'sine', gain: 0.4, dur: 0.6 }); } }
  };
  // they come one after another, not all at once
  const tk = VPFoes.token; VPFoes.token = function (e) { if (this.T.has(e)) return tk.call(this, e); const n = VPFight.clk || 0; if (n - last.t < (SL_TOUCH ? 1250 : 1000)) return false; if (this.count() < 3 && this.T.size >= 1) { this.clean(this.T); if (this.T.size >= 1) return false; } const r = tk.call(this, e); if (r) last.t = n; return r; };
}
/* ---------- phones: a real stick, four big buttons ---------- */
if (SL_TOUCH) {
  const i0 = SLTouch.init; SLTouch.init = function () { const had = !!this.el; i0.apply(this, arguments); if (had || !this.el) return; const zl = this.el.querySelector('.l'); let id = null, ox = 0, oy = 0; zl.addEventListener('pointerdown', ev => { if (id != null) return; id = ev.pointerId; ox = Math.max(70, ev.clientX); oy = Math.min(innerHeight - 66, ev.clientY); }); zl.addEventListener('pointermove', ev => { if (ev.pointerId !== id) return; const x = (ev.clientX - ox) / 52, y = (ev.clientY - oy) / 52, L = Math.hypot(x, y); if (L < 0.14) { Snap.stick = [0, 0]; return; } const k = Math.min(1, (L - 0.14) / 0.72) / L; Snap.stick = [x * k, -y * k]; Snap.autoRun = L > 0.82; }); const e = ev => { if (ev.pointerId === id) { id = null; Snap.stick = null; } }; zl.addEventListener('pointerup', e); zl.addEventListener('pointercancel', e); };
  const tk = SLTouch.tick; SLTouch.tick = function () { tk.apply(this, arguments); if (!this.el || this.el.hidden || !this.dodge) return; if (this.heavy && !this.heavy._x) { this.heavy.remove(); this.heavy = { _x: 1, remove() { }, set hidden(v) { } }; } const al = !!VPMarks.al; if (this.alr !== al) { this.alr = al; this.dodge.classList.toggle('al', al); } const f = VPFight.focus >= 1; if (this.fr !== f) { this.fr = f; this.hit.classList.toggle('fu', f); } };
  $('#slStyle').textContent += `#slk .line{right:18px!important;bottom:18px!important;width:112px!important;height:112px!important}#slk .hit{right:142px!important;bottom:20px!important;width:80px!important;height:80px!important}#slk .jump{right:32px!important;bottom:142px!important;width:78px!important;height:78px!important}#slk .dodge{right:128px!important;bottom:116px!important;width:72px!important;height:72px!important}#slk .low{right:244px!important;bottom:20px!important;width:50px!important;height:50px!important}#slk .sense{right:244px!important;bottom:82px!important;width:50px!important;height:50px!important}#slk .core{right:122px!important;bottom:200px!important;width:50px!important;height:50px!important}#slk .dodge.al{background:#d8402fdd!important;box-shadow:0 0 0 3px #fff;animation:ctp .25s infinite alternate}#slk .hit.fu{box-shadow:0 0 0 3px #ffd98a,0 0 18px #ffd98a88}`;
}

/* ---------- poses that belong to the air end when the air does ---------- */
{
  const af = Snap.after; Snap.after = function (dt) {
    const P = Player, M = VPM; if (M.kin) { if (M.kin.type !== 'zip') this.dashT = 0; else this.dashT = Math.max(0.05, M.kin.d - M.kin.t); this.strike = 0; } else if (P.onGround || M.mode || this.swim()) { this.dashT = 0; this.strike = 0; if (M.flipT > 0) M.flipT = 0; M.dive = false; } else { this.dashT = Math.min(this.dashT, 0.3); }
    if (P.onGround && VPFight.act && VPFight.act.home && !VPFight.act.done && VPFight.act.t > 1.4) { VPFight.act = VPFight.clip = VPFight.face = null; VPFight.lock = 0; }
    return af.apply(this, arguments);
  };
}

/* pulling yourself up: the hands stay on the edge until the hips are over it */
{
  const p0 = SLBody.prototype.pose; SLBody.prototype.pose = function (dt, pos, s) {
    const r = p0.apply(this, arguments), K = VPM.kin; if (this !== Snap.body || !K || K.type !== 'mantle') return r; const u = Math.min(1, K.t / K.d), w = smooth(clamp(u / 0.06, 0, 1)) * (1 - smooth(clamp((u - (K.path ? 0.62 : 0.60)) / 0.22, 0, 1))); if (w < 0.02) return r; const n = VPM.n, T = V3(n.z, 0, -n.x), e = K.grip || K.p1.clone().addScaledVector(n, 0.56).setY(K.p1.y + 0.03), el = V3(n.x * 0.5, 0.35, n.z * 0.5); VIK.reach(this.h, 'arm', 'L', e.clone().addScaledVector(T, -0.27), el.clone().addScaledVector(T, -0.9), w); VIK.reach(this.h, 'arm', 'R', e.clone().addScaledVector(T, 0.27), el.clone().addScaledVector(T, 0.9), w); this.h.root.updateMatrixWorld(true); return r; };
}
