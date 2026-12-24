'use strict';
/* ph_missions.js: new things to do in the story. People talk to you over the radio while you play and notice what you do; you choose what to say and it is
   remembered; you run people down, hide from a searchlight, walk somebody home, catch somebody who falls, watch a street through the lens, and see one moment twice.
   Nothing here can lock the story: every step ends itself, and leaving, dying or reloading simply starts that step again.
   Extra fields a step may have (all optional): guard.waves (how many times you are stopped, default 1 or 2) | hunted.guards:0 (nobody is called when it finds you)
   stakeout.right / stakeout.wrong: [[who, text], ...] said after you point somebody out, stakeout.key (where the pick is saved, default 'stakeout')
   stakeout person.who (someone from SoCast), .role (a VPROLE), .does / .doing (a VCLIP name: what you see, what the lens sees) | replay.t ('Pier 4, 02:14', shown on the screen)
   fall.say (what they shout) | any step: SoStory.how(kind) is how it went last time: chase 'caught' | 'cornered', hunted 'hidden' | 'outlasted' | 'smashed', guard 'safe' | 'hurt',
   fall 'caught' | 'snagged', stakeout 'right' | 'wrong'. Try one alone: SoStory.tryStep({ k: 'chase', who: 'cutter', pts: () => [...] }) */
const PHChat = { // the radio in your ear: one voice at a time, never in your way
  q: [], cur: null, t: 0, bt: 0,
  ui() { if (this.el) return; this.el = h('div', { id: 'phch' }, h('b'), h('span')); document.body.append(this.el); },
  push(w, t) { if (SoCast[w] && t) this.q.push([w, t]); }, clear() { this.q.length = 0; this.cur = null; if (this.el) this.el.classList.remove('on'); },
  load(c) { c.ch = Array.isArray(c.chat) ? c.chat.map(l => ({ w: l[0], t: l[1], on: l[2] == null ? 1 : l[2], x: 0 })) : []; c.cs = { fall: 0, slow: 0, n: 0 }; },
  fire(c, ev) { for (const l of c.ch || []) if (!l.x && l.on === ev) { l.x = 1; this.push(l.w, l.t); } },
  /* what you are doing right now, for the people listening in */
  watch(S, c, dt) {
    if (!c.ch || !c.ch.length) return; const P = Player, C = c.cs; for (const l of c.ch) if (!l.x && typeof l.on === 'number' && c.t0 >= l.on) { l.x = 1; this.push(l.w, l.t); }
    if (Snap.st === 2) this.fire(c, 'swing'); C.fall = !P.onGround && P.vel.y < -17 && Snap.st !== 2 ? C.fall + dt : 0; if (C.fall > 0.45) this.fire(c, 'fall'); C.slow = Snap.sp < 1.6 && !(VPFight.hot > 0) ? C.slow + dt : 0; if (C.slow > 8) this.fire(c, 'slow');
    if ((C.n -= dt) > 0) return; C.n = 0.3; if (Enemies.list.some(e => e.isFoe && !e.dead && e.mood === 'fight' && e.pos.distanceTo(P.pos) < 45)) this.fire(c, 'seen'); const g = c.t0 > 1.5 && S.goal(); if (g && Math.hypot(g.x - P.pos.x, g.z - P.pos.z) < 32) this.fire(c, 'near');
  },
  tick(dt) {
    this.ui(); const S = SoStory, busy = S.lines || VPCine.on || S.cdT != null || S.pickOn || UI.menuOpen || Game.mode !== OpenWorld; this.el.style.visibility = busy ? 'hidden' : ''; if (busy) return; if (!this.cur) { this.gap = (this.gap || 0) - dt; if (this.gap > 0 || !this.q.length) return; const c = this.cur = this.q.shift(); this.t = 1.7 + c[1].length * 0.058; this.bt = 0; this.n = 0; this.el.firstChild.textContent = SoCast[c[0]].name; this.el.lastChild.textContent = c[1]; this.el.classList.add('on'); Sfx.noise({ type: 'bandpass', freq: 2100, q: 1.4, gain: 0.03, dur: 0.05 }); return; }
    this.t -= dt; if ((this.bt -= dt) <= 0 && this.n < this.cur[1].length / 3) { this.bt = 0.066; this.n++; Sfx.tone({ freq: SoCast[this.cur[0]].pitch * (0.92 + Math.random() * 0.2), type: 'triangle', gain: 0.02, dur: 0.05 }); } if (this.t <= 0) { this.cur = null; this.gap = 0.45; this.el.classList.remove('on'); }
  }
};
const PHMis = {
  K: {}, res: {}, // kinds of step, and how each went last time
  free() { Player.enabled = Input.locked || SL_TOUCH || !!window.__slTest; },
  put(c, o) { (c.junk || (c.junk = [])).push(o); World.cur.scene.add(o); return o; },
  /* everything a step brought with it goes when the step does */
  clean(c) { if (!c || c.wiped) return; c.wiped = 1; const K = this.K[c.k]; try { if (K && K.end) K.end(c); } catch (e) { console.error(e); } for (const a of c.act || []) a.kill(); for (const o of c.junk || []) { if (o.parent) o.parent.remove(o); o.traverse(q => { if (q.isMesh && q.userData.own) { q.geometry.dispose(); q.material.dispose(); } }); } if (c.car && Traffic.cars.includes(c.car)) Traffic.remove(c.car); },
  done(c, how) { if (c.over) return; c.over = 1; if (how) this.res[c.k] = how; SoStory.next(); }
};
/* ---------- you decide ---------- */
PHMis.K.choice = {
  begin(c) { c.wt = 0; },
  open(c) { const S = SoStory, o = (c.opts || []).slice(0, 4); if (!o.length) return PHMis.done(c); S.pickOn = 1; Player.enabled = false; Input.mouse.l = Input.mouse.r = false; Snap.st = 0; const e = this.el = h('div', { id: 'phcc' }, h('p', {}, c.ask || '')); o.forEach((q, i) => { const b = h('button', {}, SL_TOUCH ? '' : h('i', {}, String(i + 1)), h('span', {}, q.t)); const go = ev => { ev.preventDefault(); ev.stopPropagation(); this.take(c, i); }; b.addEventListener('pointerdown', go); e.append(b); }); document.body.append(e); c.on = 1; Sfx.tone({ freq: 440, to: 520, type: 'sine', gain: 0.05, dur: 0.16 }); },
  take(c, i) { if (c.over || c.got || !c.on || c.wt < 0.35) return; const o = c.opts[i]; if (!o) return; c.got = 1; if (o.set) { const d = SoStory.d; (d.pick || (d.pick = {}))[o.set[0]] = o.set[1]; SLP.save(); } Sfx.click(); this.end(c); if (o.say && o.say.length) SoStory.talk(o.say, null); else PHMis.done(c); },
  tick(c, dt) { c.wt += dt; if (!c.on) { if ((Player.onGround && Player.vel.length() < 9) || VPM.mode || c.wt > 2.5) { c.wt = 0; this.open(c); } return; } if (c.got) return; Player.enabled = false; for (let i = 0; i < 4; i++) if (Input.rawPressed && Input.rawPressed('Digit' + (i + 1))) return this.take(c, i); },
  end() { if (this.el) { this.el.remove(); this.el = null; } if (SoStory.pickOn) { SoStory.pickOn = 0; PHMis.free(); } }
};
SoStory.pick = function (k) { const p = SLP.d.story && SLP.d.story.pick; return p ? p[k] : undefined; };
SoStory.how = k => PHMis.res[k];
$('#slStyle').textContent += `#phch{position:fixed;left:50%;bottom:max(16px,env(safe-area-inset-bottom,0px));transform:translate(-50%,8px);z-index:14;width:max-content;max-width:min(560px,46vw);text-align:center;pointer-events:none;color:#fff;font:500 16px/1.42 var(--ui);text-shadow:0 1px 3px #000d,0 0 12px #000a;opacity:0;transition:opacity .22s,transform .22s}#phch.on{opacity:1;transform:translate(-50%,0)}#phch b{display:block;font:600 12.5px var(--ui);color:#ead9ae;margin-bottom:1px}body.slt #phch{font-size:14px;max-width:44vw;bottom:14px}
#phcc{position:fixed;left:50%;top:50%;transform:translate(-50%,-46%);z-index:45;width:min(560px,64vw);display:flex;flex-direction:column;gap:9px;font-family:var(--ui);color:#fff}#phcc p{margin:0 0 5px;text-align:center;font:600 20px/1.35 var(--disp);text-shadow:0 1px 3px #000d,0 0 18px #000b}#phcc button{touch-action:manipulation;cursor:pointer;display:flex;align-items:center;gap:12px;min-height:54px;padding:11px 18px;border-radius:12px;border:1px solid #ffffff2b;background:#101316e6;color:#fff;font:600 17px/1.3 var(--ui);text-align:left}#phcc button:active{background:#2a3038}#phcc button i{font:700 12px var(--ui);color:#9fb2c8;font-style:normal}body.slt #phcc button{min-height:52px;font-size:16px;justify-content:center;text-align:center}body.slt #phcc p{font-size:17px}@media (max-height:430px){#phcc{gap:7px}#phcc p{font-size:16px;margin:0}body.slt #phcc button{min-height:48px;padding:7px 16px;font-size:15px}}`;
/* ---------- wiring: these steps live beside the old ones ---------- */
{
  const S = SoStory, M = PHMis, oops = (c, e) => { console.error(e); if (c && !c.over) { c.over = 1; OpenWorld.later(0.4, () => { if (S.cur === c) S.next(); }); } };
  const bg = S.begin; S.begin = function (c) { PHChat.load(c); const K = M.K[c.k]; if (!K) return bg.apply(this, arguments); try { K.begin(c); } catch (e) { oops(c, e); } };
  const cs = S.clearStep; S.clearStep = function () { const c = this.cur; if (c && M.K[c.k]) M.clean(c); return cs.apply(this, arguments); };
  const cl = S.clear; S.clear = function () { this.trying = null; PHChat.clear(); return cl.apply(this, arguments); };
  const gl = S.goal; S.goal = function () { const c = this.cur, K = c && M.K[c.k]; if (!K) return gl.apply(this, arguments); return K.goal ? K.goal(c) : null; };
  const nx = S.next; S.next = function () { const c = this.cur; if (c) { c.over = 1; PHChat.fire(c, 'done'); } if (this.trying) { this.trying = null; this.clearStep(); this.mode = 'free'; this.drawObj(); return; } return nx.apply(this, arguments); };
  const st = S.step; S.step = function () { if (this.trying) { const s = this.trying; this.clearStep(); this.cur = Object.assign({ t0: 0, c: 0 }, s); this.back = Player.pos.clone(); this.begin(this.cur); this.drawObj(true); return; } return st.apply(this, arguments); };
  /* one step on its own, from the console; it touches no save */
  S.tryStep = function (s) { this.clear(); this.mode = 'story'; this.wait = 0; this.dead = false; this.trying = s; this.step(0); return s.k; };
  const tk = S.tick; S.tick = function (dt) {
    const r = tk.apply(this, arguments); if (!this.ready || World.cur !== this.W) return r; PHChat.tick(dt); const c = this.cur; if (this.mode !== 'story' || !c || this.lines || VPCine.on || c.over || this.wait > 0 || this.fT > 0) return r;
    try { PHChat.watch(this, c, dt); } catch (e) { if (!PHChat._w) { PHChat._w = 1; console.error(e); } } const K = M.K[c.k]; if (K && K.tick) try { K.tick(c, dt); if (!c.over && K.say) { const s = K.say(c); if (s !== c.sayW) { c.sayW = s; this.drawObj(); } } } catch (e) { oops(c, e); } return r;
  };
  const dr = S.drawObj; S.drawObj = function () { const r = dr.apply(this, arguments), c = this.cur, e = this.el; if (!e || e.hidden || !c || !M.K[c.k]) return r; for (const q of e.querySelectorAll('.x3')) q.remove(); if (c.sayW) { const em = e.querySelector('em'); e.insertBefore(h('span', { class: 'x3' }, c.sayW), em || null); } return r; };
  const fo = OpenWorld.footOptions; OpenWorld.footOptions = function () { const c = S.cur, K = c && M.K[c.k]; if (K && K.opt && S.mode === 'story' && !this.car && !S.lines && !VPCine.on && !c.over) { const o = K.opt(c); if (o) return o; } return fo.apply(this, arguments); };
}
