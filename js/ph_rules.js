'use strict';
/* ph_rules.js: the rules of the party. In there everybody is the same: you run, you jump once, and that is it. No flying at somebody from twenty metres away, no second jump, no dash, no climbing,
   no rolling, no plants. You can only punch in the rounds that are about it (punch: 1 in PHPG), one punch at a time: then your arm needs a moment, and whoever was hit cannot be hit again right away.
   The same goes for the players the computer plays, and what comes in from friends is checked against it too. */
const PHRule = {
  CD: 1.15, IMM: 0.95, REACH: 2.15, cd: 0, act: null, pT: 0, mv: 0, lp: null, N: 0, nT: 0, im: new Map(), at: new Map(),
  get on() { return !!PHParty.on; },
  /* is this a round with fists, and is it running? */
  ok() { const G = PHParty.G; return !!(PHParty.on && PHParty.st === 'play' && G && G.punch); },
  /* how fast you can be at most. The others run at five to six and a half */
  cap() {
    const G = PHParty.G, me = PHGames.me(), P = PHPG; if (!G) return 6; if (G === P.hot) return G.it === me ? 6.9 : 6.2; if (G === P.crown) return G.o === me ? 5.9 - Math.min(1.5, (G.hT || 0) * 0.07) : 6.4; if (G === P.glass) return Player.onGround ? 4.9 : 3.3; if (G === P.paint || G === P.crumble) return 5.9; if (G === P.run) return 6.8; return 6.3;
  },
  power() { return PHParty.G === PHPG.sumo ? 6.2 * (1 + clamp((PHParty.t - 22) / 30, 0, 1) * 1.5) : 5.2; },
  safe(id) { return (this.im.get(id) || 0) > performance.now(); }, mark(id) { this.im.set(id, performance.now() + this.IMM * 1000); },
  who() { const L = [], me = PHGames.me(); for (const id of PHGames.who) { if (id === me || PHParty.isOut(id)) continue; const b = PHBots.get(id), f = b || PHNet.F.get(id); if (!f || f.gone2 || !b && (f.hid || !f.vis)) continue; L.push([id, f.p]); } return L; },

  /* ---------- your punch ---------- */
  punch() {
    const P = Player; if (!P.enabled || P.downed || PHParty.isOut(PHGames.me()) || PHParty.st !== 'play') return; if (!this.ok()) { if (this.nT <= 0) { this.nT = 2.5; this.shake = 0.4; } return; } if (this.cd > 0 || this.act || this.pT > 0.15) { this.shake = 0.25; return; }
    this.cd = this.CD; const w = VPM.wantV(), a0 = w ? Math.atan2(w.x, w.z) : Math.atan2(-Math.sin(P.yaw), -Math.cos(P.yaw)); let T = null, bs = 1e9; for (const [id, p] of this.who()) { const dx = p.x - P.pos.x, dz = p.z - P.pos.z, d = Math.hypot(dx, dz), a = Math.abs(angDiff(a0, Math.atan2(dx, dz))); if (d > 2.7 || Math.abs(p.y - P.pos.y) > 1.6 || a > (d < 1.5 ? 1.7 : 1.0)) continue; const s = d + a; if (s < bs) { bs = s; T = { id, d, a: Math.atan2(dx, dz) }; } }
    const an = T ? T.a : a0, n = ['cross', 'hook', 'jab'][this.N++ % 3], hit = 0.17; this.act = { t: 0, hit, an, done: 0 }; VPFight.clip = { n, t: 0, k: 36 }; VPFight.clipD = VCLIP[n].d; VPFight.face = an; this.rt = (VCLIP[n].hit || 0.2) / hit; if (P.onGround) VPM.drive = { v: V3(Math.sin(an), 0, Math.cos(an)).multiplyScalar(T ? clamp((T.d - 1.05) / hit, 0, 5) : 2.2), t: 0, d: hit }; Sfx.noise({ type: 'bandpass', freq: 640 + Math.random() * 240, sweep: 240, q: 0.9, gain: 0.16, dur: 0.13 });
  },
  blow(a) {
    const P = Player.pos; let T = null, m = 1e9; for (const [id, p] of this.who()) { const dx = p.x - P.x, dz = p.z - P.z, d = Math.hypot(dx, dz); if (d > this.REACH || Math.abs(p.y - P.y) > 1.5 || Math.abs(angDiff(a.an, Math.atan2(dx, dz))) > (d < 0.9 ? 1.5 : 0.85)) continue; if (d < m) { m = d; T = [id, p, dx / (d || 1), dz / (d || 1)]; } } if (!T) return;
    const [id, p, x, z] = T, free = !this.safe(id), at = V3(p.x - x * 0.25, p.y + 1.35, p.z - z * 0.25); VPFight.spark(at, 'light', free); if (!free) return; const b = PHBots.get(id), D = V3(x, 0, z); OpenWorld.shake(0.25); this.cd = Math.max(this.cd, this.CD - a.t); if (b) PHVs.bot(b, 5, 0, D, null); else { this.mark(id); PHNet.ev('g', 'vh', id, 5, 0, Math.round(x * 100) / 100, Math.round(z * 100) / 100); } if (navigator.vibrate && SL_TOUCH) try { navigator.vibrate(18); } catch (e) { }
  },
  /* ---------- you are hit: by somebody, or by something (then id is empty) ---------- */
  struck(id, from, dir, big) {
    const P = Player; if (P.downed || PHParty.st !== 'play' || PHParty.isOut(PHGames.me())) return; if (id) { if (!this.ok() || this.safe('me') || VPFight.iT > 0) return; const n = performance.now(); if (!PHBots.get(id)) { if (n - (this.at.get(id) || -9e9) < (this.CD - 0.3) * 1000 || from.distanceTo(P.pos) > 4.5) return; } this.at.set(id, n); this.mark('me'); }
    const p = id ? this.power() : big ? 11 : 7.5; VPFight.iT = 0.35; this.act = null; VPFight.act = null; VPFight.clip = { n: 'hitG', t: 0, k: 30 }; VPFight.clipD = 0.42; VPFight.face = null; if (VPM.mode) VPM.leave(); P.vel.set(dir.x * p, id ? 2.6 : big ? 4.6 : 3.2, dir.z * p); P.onGround = false; Snap.air = true; Snap.airT = 0.2; VPM.drive = { v: V3(dir.x * p, 0, dir.z * p), t: 0, d: 0.3 }; this.pT = 0.55; Sfx.punch(P.pos); OpenWorld.shake(0.4); const G = PHParty.G; if (id && G && G.robbed) G.robbed(PHGames.me());
  },
  /* ---------- every frame ---------- */
  tick(dt) {
    const P = Player; this.cd = Math.max(0, this.cd - dt); this.pT = Math.max(0, this.pT - dt); this.nT -= dt; this.shake = Math.max(0, (this.shake || 0) - dt); { const q = this.lp || (this.lp = P.pos.clone()), d = Math.hypot(P.pos.x - q.x, P.pos.z - q.z); this.mv = d > 3 ? 0 : d / Math.max(dt, 0.008); q.copy(P.pos); }
    const a = this.act; if (a) { a.t += dt; if (VPFight.clip) VPFight.clip.t += dt * ((this.rt || 1) - 1) * (a.done ? 0 : 1); if (!a.done && a.t >= a.hit) { a.done = 1; if (this.ok()) this.blow(a); } if (a.t > 0.42) { this.act = null; VPFight.face = null; } } this.hud();
  },
  start() { this.cd = 0; this.act = null; this.pT = 0; this.mv = 0; this.lp = null; this.im.clear(); this.at.clear(); this.nT = 0; },
  /* ---------- the little sign that says whether your fists count ---------- */
  hud() {
    if (!this.el) { const e = this.el = h('div', { id: 'phpun', hidden: true }); e.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6 11V8.200a1.600 1.600 0 0 1 3.200 0V7a1.600 1.600 0 0 1 3.200 0v.300a1.600 1.600 0 0 1 3.200 0v1a1.500 1.500 0 0 1 3 0V14a6 6 0 0 1-6 6h-1.800a5 5 0 0 1-4-2L4.300 14.300a1.500 1.500 0 0 1 2.300-1.900z"/><path class="x" d="M4 4 20 20"/></svg><b></b><kbd></kbd><i></i>'; document.body.append(e); }
    const G = PHParty.G, e = this.el, on = !!(this.on && G && (PHParty.st === 'play' || PHParty.st === 'card') && !PHParty.isOut(PHGames.me()) && !(SLMenu.el && !SLMenu.el.hidden)), p = on && !!G.punch; if (this.h0 !== on) { this.h0 = on; e.hidden = !on; } if (this.h1 !== (on ? p : null)) { this.h1 = on ? p : null; document.body.classList.toggle('phnopunch', this.on && !p); e.classList.toggle('no', !p); e.children[1].textContent = p ? 'Punch' : 'No punching'; e.children[2].textContent = p && !phT() ? 'Click' : ''; } if (!on) return;
    const k = p ? Math.round((1 - this.cd / this.CD) * 40) / 40 : 1; if (this.h2 !== k) { this.h2 = k; e.lastChild.style.transform = `scaleX(${k})`; e.classList.toggle('wt', k < 1); document.body.classList.toggle('phpwait', p && k < 1); } const s = this.shake > 0; if (this.h3 !== s) { this.h3 = s; e.classList.toggle('sh', s); }
  }
};
{
  const Q = PHRule, oops = e => { if ((Q._e = (Q._e | 0) + 1) < 8) console.error(e); }, no = (o, k, v) => { const g = o && o[k]; if (g) o[k] = function () { return Q.on ? v : g.apply(this, arguments); }; };
  /* feet only */
  no(PHRide, 'can', false); no(PHAir, 'zip', false); no(PHLeaf, 'can', false); no(Snap, 'core'); no(VPM, 'enter'); no(VPM, 'mantle', false); no(VPFight, 'can', false); no(VPFight, 'dodge'); no(VPFight, 'sling', false); no(PHBridge, 'ok', false); if (typeof PHGlide !== 'undefined') no(PHGlide, 'can', false);
  { const g = VPM.go; VPM.go = function (t) { if (Q.on && /vault|mantle|zip/.test(t)) return; return g.apply(this, arguments); }; }
  { const f = Input.pressed; Input.pressed = function (c) { return Q.on && (c === 'KeyC' || c === 'KeyX' || c === 'ShiftLeft') ? false : f.apply(this, arguments); }; }
  const mv = Snap.move; Snap.move = function (P, dt) {
    if (!Q.on || P !== Player) return mv.apply(this, arguments); VPM.jumps = 0; Snap.dashN = 0; VPM.cp = false; const v = P.vel, l = Math.hypot(v.x, v.z), m = Q.cap(); if (l > m && !(Q.pT > 0) && !(PHPG.walls === PHParty.G && v.z > m - 0.5)) { v.x *= m / l; v.z *= m / l; } return mv.apply(this, arguments);
  };
  const pu = Player.update; Player.update = function () { if (Q.on) { Input.down.KeyC = false; VPM.cp = false; if (Crouch.on) Crouch.set(false, true); } return pu.apply(this, arguments); };
  const st = Snap.step; Snap.step = function (dt, fx, fz, control) {
    if (!Q.on) return st.apply(this, arguments); const I = Input.mouse, a = this.autoRun; if (control) { if (I.lDown || Input.pressed('KeyF')) Q.punch(); } I.lDown = I.l = false; this.autoRun = true; try { return st.apply(this, arguments); } finally { this.autoRun = a; }
  };
  /* nobody to fly at, nobody to lock on to */
  const wn = PHVs.want; PHVs.want = function () { return this.mode === 'party' ? [] : wn.apply(this, arguments); };
  const bo = PHVs.bot; PHVs.bot = function (b, d, big, dir, by) { if (this.mode !== 'party') return bo.apply(this, arguments); if (b.gone2 || !Q.ok() || Q.safe(b.id)) return; Q.mark(b.id); b.shove(dir, Q.power(), 3.2); Sfx.punch(b.p); const G = PHParty.G; if (G && G.robbed) G.robbed(b.id); void by; };
  const hu = PHVs.hurt; PHVs.hurt = function (id, from, d, big, dir) { if (this.mode !== 'party') return hu.apply(this, arguments); Q.struck(id, from, dir, big); };
  /* the others punch by the same rules: one at a time, a moment in between, and whoever has the crown or the leaf first */
  PHParty.brawlBot = function (b, k) { if (!Q.ok() || b.act || b.cd > 0 || b.stag > 0) return; let T = null, m = 1e9; for (const id of PHGames.who) { if (id === b.id || this.isOut(id)) continue; const p = this.at(id); if (!p) continue; const dx = p.x - b.p.x, dz = p.z - b.p.z, d = Math.hypot(dx, dz); if (d > 1.75 || Math.abs(p.y - b.p.y) > 1.2) continue; const s = d - (id === this.G.o || id === this.G.kg ? 1.5 : 0) + (Q.safe(id === PHGames.me() ? 'me' : id) ? 3 : 0); if (s < m) { m = s; T = [id, dx, dz]; } } if (!T) return; if (m > 2) return; b.cd = Q.CD + rand(0.15, 0.9) / (b.iq * (0.5 + k * 0.5)); b.strike(pick(['cross', 'hook', 'jab'])); if (!b.act) return; b.act.hit = 0.28; b.act.T = T[0]; b.look = Math.atan2(T[1], T[2]); };
  const nx = PHParty.next; PHParty.next = function () { Q.start(); const r = nx.apply(this, arguments), G = this.G; if (this.st === 'card' && G) PHGames.big(G.n, G.how); return r; };
  const tk = PHParty.tick; PHParty.tick = function (dt) { try { Q.tick(Math.min(dt, 0.1)); } catch (e) { oops(e); } return tk.apply(this, arguments); };
  const en = PHParty.end; PHParty.end = function () { const r = en.apply(this, arguments); Q.start(); Q.h1 = null; if (Q.el) { Q.el.hidden = true; Q.h0 = false; } document.body.classList.remove('phnopunch', 'phpwait'); return r; };
  $('#slStyle').textContent += '#phpun{position:fixed;left:50%;bottom:max(26px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:17;display:flex;align-items:center;gap:9px;height:44px;padding:0 16px 0 12px;border-radius:13px;background:#10151ac9;color:#fff;font:700 16px var(--ui);overflow:hidden;pointer-events:none}#phpun[hidden]{display:none}#phpun svg{width:24px;height:24px;fill:none;stroke:#fff;stroke-width:1.800;stroke-linejoin:round;stroke-linecap:round}#phpun .x{display:none;stroke:#ff7a66;stroke-width:2.600}#phpun.no .x{display:inline}#phpun.no{color:#c9ced4;font-weight:600;font-size:15px}#phpun.no svg{stroke:#c9ced4}#phpun kbd{font:700 12px var(--ui);background:#ffffff2b;border-radius:5px;padding:3px 8px}#phpun kbd:empty{display:none}#phpun i{position:absolute;left:0;bottom:0;width:100%;height:4px;background:#a8e06a;transform-origin:0 50%}#phpun.no i{display:none}#phpun.wt{color:#ffffff96}#phpun.wt i{background:#ffcf5a}#phpun.sh{animation:phpsh .22s}@keyframes phpsh{25%{margin-left:-7px}75%{margin-left:7px}}body.phparty #slk .dash,body.phparty #slk .line,body.phparty #slk .core,body.phparty #slk .gun,body.phnopunch #slk .hit{display:none!important}body.phpwait #slk .hit{opacity:.38}';
}
