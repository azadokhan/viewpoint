'use strict';
/* ph_mouse.js: while you play, the mouse belongs to the game. The browser hands it over (pointer lock). Where it will not, we read how far the pointer moves and the view keeps turning for a
   moment at the edge of the screen. An iPad never hands it over: there the trackpad of a keyboard case turns the view the same way, two fingers turn it as far as you like, and so do the arrow keys.
   Menus give the mouse back; Esc always gives it back.
   Mouse lock can be switched off (Control, or L, or the button in the corner): then the mouse is a pointer. Drag to look around, hold the right button to ride, and moves go where the pointer is. */
const PHMouse = {
  soft: false, used: false, no: 0, x: null, y: null, gone: 0, hold: 0, free: 0, ax: 0, ay: 0, tt: -9e9, ht: -9e9, G: SL_TOUCH ? 1.9 : 1,
  can() { return !!(Input.canvas && Input.canvas.requestPointerLock); },
  city() { return Game.mode === OpenWorld && Player.enabled && !UI.menuOpen && !(SLMenu.el && !SLMenu.el.hidden); },
  get loose() { return !!(SLP.d.mfree && (!SL_TOUCH || this.used)); },
  drop() { if (document.pointerLockElement) try { document.exitPointerLock(); } catch (e) { } },
  /* while a button is held the view turns with the mouse, however far it goes */
  hold2(b) { if (!this.loose || !Input.locked || !this.city()) return; this.grab = b; if (this.can() && !document.pointerLockElement) try { const p = Input.canvas.requestPointerLock(); if (p && p.catch) p.catch(() => { }); } catch (e) { } },
  let2(b) { if (b != null && this.grab !== b) return; this.grab = 0; if (this.loose) this.drop(); },
  flip(on) { const D = SLP.d; D.mfree = on == null ? (D.mfree ? 0 : 1) : on ? 0 : 1; SLP.save(); this.x = null; this.grab = 0; this.cl = null; Sfx.tone({ freq: D.mfree ? 520 : 700, to: D.mfree ? 700 : 520, type: 'sine', gain: 0.05, dur: 0.08 }); if (this.city() || Input.locked) { if (this.loose) { this.soft = false; this.free = 0; this.drop(); Input.locked = true; } else Input.lock(); } this.show(); this.pill(); },
  ask() { if (document.pointerLockElement) return; if (this.loose) { Input.locked = true; return; } if (!this.can()) return this.fall(); { const n = performance.now(); if (n - (this.aT || -9e9) < 250 || n - (this.rT || -9e9) < 200) { if (!Input.locked) { this.soft = true; Input.locked = true; this.x = null; this.show(); } return; } this.aT = n; if (this.bad > 2 && n - (this.gT || 0) < 9000) return this.fall(); } let p; try { p = Input.canvas.requestPointerLock(); } catch (e) { return this.fall(); } if (p && p.then) p.then(() => { this.no = 0; }, () => this.fall()); },
  /* the browser said no: do it by hand, and try the real thing again with the next click */
  fall() { if (document.pointerLockElement || this.free || this.loose) return; this.no++; this.soft = true; Input.locked = true; this.x = null; this.show(); if (!SL_TOUCH && this.no < 3) for (const t of [700, 1400, 2300]) setTimeout(() => this.re(), t); },
  /* right after Esc the browser says no for about a second. So every click and every key asks again until it says yes, and the arrow cannot walk out of the game */
  re() { const n = performance.now(); if (!this.soft || this.free || this.loose || SL_TOUCH || !Input.locked || document.pointerLockElement || !this.can() || !this.city() || n - (this.rT || -9e9) < (this.bad > 2 ? 9000 : 350) || n - (this.aT || -9e9) < 200) return; this.rT = n; this.qt = 1; try { const p = Input.canvas.requestPointerLock(); if (p && p.then) p.then(() => { this.no = 0; }, () => { }); } catch (e) { } },
  /* you can always get back in: a click on the game is enough, whatever closed it */
  back(e) {
    if (Game.mode !== OpenWorld || SLTitle.el || UI.menuOpen || Game.suppressPause || (SLMenu.el && !SLMenu.el.hidden) || !$('#pause').hidden || SoStory.pickOn || VPCine.on || /\b(phbon|lpon|vpphoto|slmenu)\b/.test(document.body.className)) return; const q = e.target && e.target.closest ? e.target.closest('#phml,#phed,#phcard,input,textarea,select,a') || !this.ns && e.target.closest('button') : null; if (q) return;
    if (Input.locked) { this.re(); return; } if (!Player.enabled && !(PHGames.hold > 0) && !OpenWorld.downing && !Player.downed) Player.enabled = true; if (Player.enabled) Input.lock();
  },
  /* the mouse is out and nothing is open: say how to get back in */
  note() { const on = !SL_TOUCH && !Input.locked && !this.loose && this.city() && !SLTitle.el && !VPCine.on && !SoStory.pickOn && !Game.suppressPause; this.nt = on ? (this.nt || 0) + 1 : 0; const s = this.nt > 12; if (s === !!this.ns) return; this.ns = s; if (!this.ne) { this.ne = h('div', { id: 'phmn' }, 'Click to keep playing'); document.body.append(this.ne); } this.ne.hidden = !s; },
  /* the arrow is hidden only while you really play: when there is something to pick on the screen it comes back */
  show() { const on = !!(this.soft && Input.locked && Game.mode === OpenWorld && !SLTitle.el && !SoStory.pickOn); if (on !== !!this.on) { this.on = on; document.body.classList.toggle('msoft', on); } },
  /* a trackpad or a mouse on a tablet: the big buttons on the glass go away. A finger brings them back */
  hand() { if (this.used) return; this.used = true; document.body.classList.add('pmouse'); if (this.city()) Input.lock(); },
  fingers() { if (!this.used) return; this.used = false; this.soft = false; document.body.classList.remove('pmouse'); try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { } Input.locked = true; this.show(); },
  rim(v, L, z) { return v < z ? v / z - 1 : v > L - z ? (v - L + z) / z : 0; },
  /* the pointer moved. A resting pointer is reported outside the screen: that is not a movement */
  move(e) {
    if (!document.pointerLockElement) { this.px = e.clientX; this.py = e.clientY; }
    if (this.loose && Input.locked && !this.grab) { const q = this.cl; if (q && (q.m += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0)) > 6) { this.cl = null; this.hold2(3); } Input.mouse.dx -= e.movementX || 0; Input.mouse.dy -= e.movementY || 0; return; }
    const X = e.clientX, Y = e.clientY, W = innerWidth, H = innerHeight; if (X < 0 || Y < 0 || X > W || Y > H) return this.leave(); this.ht = performance.now(); this.hold = 1.5;
    if (this.soft && Input.locked && this.x != null && !this.gone) { const dx = X - this.x, dy = Y - this.y, G = this.G, had = e.movementX || e.movementY; if (Math.abs(dx) < W * 0.45 && Math.abs(dy) < H * 0.6) { Input.mouse.dx += had ? e.movementX * (G - 1) : dx * G; Input.mouse.dy += had ? e.movementY * (G - 1) : dy * G; } }
    this.gone = 0; this.x = X; this.y = Y;
  },
  /* it left the screen: over the edge it keeps turning for a moment, anywhere else it is only resting */
  leave() { if (this.gone || this.x == null) return; const W = innerWidth, H = innerHeight, k = 0.07; this.gone = 1; if (this.x < W * k) this.x = 0; else if (this.x > W * (1 - k)) this.x = W; else if (this.y < H * k) this.y = 0; else if (this.y > H * (1 - k)) this.y = H; else this.x = null; },
  turn(dt) {
    if (!this.city()) { this.ax = this.ay = 0; return; } const m = Input.mouse;
    if (SL_TOUCH && this.used && !this.soft && !this.loose && !document.pointerLockElement) { this.soft = true; Input.locked = true; }
    if (!OpenWorld.car) { const k = c => (Input.raw[c] ? 1 : 0); this.ax = damp(this.ax, k('ArrowRight') - k('ArrowLeft'), 11, dt); this.ay = damp(this.ay, k('ArrowDown') - k('ArrowUp'), 11, dt); if (Math.abs(this.ax) > 0.01) m.dx += this.ax * 1300 * dt; if (Math.abs(this.ay) > 0.01) m.dy += this.ay * 520 * dt; }
    if (!this.soft || !Input.locked || this.x == null) return; const t = SL_TOUCH ? 0.08 : 0.04, kx = clamp(this.rim(this.x, innerWidth, innerWidth * t), -1, 1), ky = clamp(this.rim(this.y, innerHeight, innerHeight * t), -1, 1); if (!kx && !ky) return;
    this.hold -= dt; const k = clamp(this.hold / 0.5, 0, 1) * dt; m.dx += kx * 1150 * k; m.dy += ky * 380 * k;
  },
  /* a pointer does two things with one button: a click hits, a drag looks around. In the middle of a fight every press hits */
  click() { const m = Input.mouse, q = this.cl; if (!this.loose || !this.city()) { this.cl = null; return; } if (this.up1) { this.up1 = 0; m.l = false; } if (m.lDown && !q && !OpenWorld.car && !(VPFight.hot > 0) && !this.grab) { m.lDown = m.l = false; this.cl = { m: 0, t: performance.now(), up: 0 }; } else if (q && q.up) { this.cl = null; m.lDown = m.l = true; this.up1 = 1; } },
  LOCK: '<svg viewBox="0 0 24 24"><rect x="5" y="10.500" width="14" height="9.500" rx="2.200"/><path class="o" d="M8 10.500V7.500a4 4 0 0 1 8 0v3"/><path class="x" d="M8 10.500V7.500a4 4 0 0 1 7.700-1.500"/></svg>',
  pill() {
    if (!this.pb) { if (!$('#slStyle')) return; const b = this.pb = h('button', { id: 'phml', hidden: true }); b.innerHTML = this.LOCK + '<span></span><kbd>Ctrl</kbd>'; b.addEventListener('pointerdown', e => e.stopPropagation()); b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); b.blur(); this.flip(); }); document.body.append(b); }
    const l = !SLP.d.mfree; if (this.pl !== l) { this.pl = l; this.pb.classList.toggle('free', !l); this.pb.children[1].textContent = l ? 'Mouse locked' : 'Mouse free'; this.pb.title = l ? 'Press Control to let the mouse go' : 'Click here, or press Control, to lock the mouse in the middle'; }
    const on = (!SL_TOUCH || this.used) && this.city() && !VPCine.on && !SLTitle.el && !(typeof VPPhoto !== 'undefined' && VPPhoto.on); if (this.po !== on) { this.po = on; this.pb.hidden = !on; }
  }
};
{
  const M = PHMouse;
  Input.lock = function () { M.free = 0; if (M.loose) { M.soft = false; this.locked = true; M.show(); return; } if (SL_TOUCH && !M.used) { this.locked = true; return; } M.ask(); if (SL_TOUCH) this.locked = true; };
  Input.unlock = function () { M.free = 1; M.soft = false; try { if (document.pointerLockElement) document.exitPointerLock(); else this.locked = false; } catch (e) { this.locked = false; } M.show(); };
  document.addEventListener('pointerlockerror', () => { if (M.qt) { M.qt = 0; return; } M.fall(); });
  if (!SL_TOUCH) { addEventListener('pointerdown', e => { if (!M.loose) M.back(e); }, true); addEventListener('keydown', e => { if (e.code !== 'Escape' && !e.repeat) M.re(); }, true); }
  { const lc = Game.onLockChange; Game.onLockChange = function (on) { const n = performance.now(); if (on) { M.gT = n; M.had = 1; } else if (!M.free && !M.loose && !SL_TOUCH && (!M.had || n - M.gT < 700)) { /* the browser gave the mouse and took it straight back, or said no in its own way: play on without the lock, do not open the menu */ M.had = 0; M.bad = (M.bad | 0) + 1; M.soft = true; Input.locked = true; M.x = null; M.show(); return; } else { M.had = 0; if (n - (M.gT || 0) > 3000) M.bad = 0; } if (!on && M.loose && !M.free) { M.grab = 0; Input.locked = true; return; } return lc.apply(this, arguments); }; }
  addEventListener('mousedown', e => { if (e.target === Input.canvas && e.button) { if (e.button === 1) e.preventDefault(); M.hold2(e.button); } });
  addEventListener('mouseup', e => { if (e.button === 0) { if (M.cl) M.cl.up = 1; M.let2(3); } else M.let2(e.button); });
  addEventListener('blur', () => { M.grab = 0; M.cl = null; });
  /* moves go to the pointer when there is one */
  { const ry = Snap.ray; Snap.ray = function () { const r = ry.apply(this, arguments); if (M.loose && !M.grab && M.px != null && Input.locked && !document.pointerLockElement) { const c = R.camera, d = V3(M.px / innerWidth * 2 - 1, 1 - M.py / innerHeight * 2, 0.5).unproject(c).sub(c.getWorldPosition(V3())).normalize(), L = this.third && this.cam.init ? this.cam.d : 0; r.o = c.getWorldPosition(V3()).addScaledVector(d, L); r.d = d; } return r; }; }
  document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) { M.soft = false; M.no = 0; M.qt = 0; if (M.free) try { document.exitPointerLock(); } catch (e) { } } M.show(); });
  /* on a tablet a move with no finger near it is a trackpad, whatever the browser calls it */
  addEventListener('mousemove', e => { if (SL_TOUCH && !M.used && e.clientX >= 0 && e.clientY >= 0 && performance.now() - M.tt > 1200) M.hand(); M.move(e); });
  document.addEventListener('mouseleave', () => M.leave());
  if (SL_TOUCH) { const T = () => { M.tt = performance.now(); }; for (const k of ['touchstart', 'touchend', 'touchcancel']) addEventListener(k, T, { capture: true, passive: true }); }
  const seen = e => {
    if (e.pointerType === 'mouse') { if (SL_TOUCH && !M.used) { if (e.clientX >= 0 && e.clientY >= 0) M.hand(); } else if (e.type === 'pointerdown' && M.soft && Input.locked && M.city() && M.can() && M.no <= 5) M.ask(); }
    else if (e.type === 'pointerdown') { M.tt = performance.now(); if (M.used && M.x != null && M.tt - M.ht < 1500 && Math.hypot(e.clientX - M.x, e.clientY - M.y) < 14) return; M.fingers(); }
  };
  addEventListener('pointerdown', seen, true); if (SL_TOUCH) addEventListener('pointermove', seen, true);
  /* two fingers on the trackpad: the view goes with them, with no edge to run into */
  if (SL_TOUCH) addEventListener('wheel', e => { if (!M.city()) return; e.preventDefault(); if (e.ctrlKey) return; const k = e.deltaMode ? 18 : 1; Input.mouse.dx -= e.deltaX * k * 1.8; Input.mouse.dy -= e.deltaY * k * 1.2; }, { passive: false });
  /* Control on its own, pressed and let go: the mouse is locked, or free. Together with another key or a click it stays what it is for the browser */
  { let c = 0; addEventListener('keydown', e => { if (e.key === 'Control') { if (!e.repeat) c = e.altKey || e.metaKey || e.shiftKey ? 0 : performance.now(); } else c = 0; }, true); for (const k of ['mousedown', 'wheel', 'blur']) addEventListener(k, () => { c = 0; }, { capture: true, passive: true }); addEventListener('keyup', e => { if (e.key !== 'Control' || !c) return; const t = performance.now() - c; c = 0; if (t < 700 && !SLTitle.el && M.city() && (!SL_TOUCH || M.used) && !/INPUT|TEXTAREA/.test((e.target && e.target.tagName) || '')) M.flip(); }, true); }
  addEventListener('keydown', e => {
    if (SL_TOUCH && !window.phKeys && /^(Key|Digit|Arrow|Space|Shift|Tab)/.test(e.code || '') && !/INPUT|TEXTAREA/.test((e.target && e.target.tagName) || '')) { window.phKeys = 1; document.body.classList.add('pkeys'); }
    if (e.code === 'Escape' && (M.soft || M.loose) && Input.locked && M.city() && !document.pointerLockElement) { e.preventDefault(); e.stopImmediatePropagation(); Input.unlock(); Game.pause(); }
  }, true);
  if (!SL_TOUCH) addEventListener('blur', () => { if (M.soft && Input.locked && M.city()) { Input.unlock(); Game.pause(); } });
  const f0 = Game.frame; Game.frame = function (dt) { if (Input.rawPressed('KeyL') && !SLTitle.el && M.city() && (!SL_TOUCH || M.used)) M.flip(); M.click(); M.turn(Math.min(dt, 0.05)); M.show(); M.pill(); M.note(); return f0.apply(this, arguments); };
  const ps = SLMenu.pSettings; SLMenu.pSettings = function (pg) { const r = ps.apply(this, arguments), L = [...pg.querySelectorAll('.st1')], a = L.find(q => /^(Mouse speed|Look speed)/.test(q.textContent)); if (a && (!SL_TOUCH || M.used)) { const w = h('div', { class: 'look' }); for (const [t, v] of [['On', 1], ['Off', 0]]) w.append(h('button', { class: !SLP.d.mfree === !!v ? 'on' : '', onclick: () => { M.flip(v); Sfx.click(); this.draw(); } }, t)); a.after(h('div', { class: 'st1' }, h('div', {}, h('b', {}, 'Mouse lock'), h('span', {}, 'On: the mouse stays in the middle and turns the view. Off: it is a pointer, and you drag to look around. Control switches it while you play.')), w)); } return r; };
  $('#slStyle').textContent += '#phml{position:fixed;right:max(20px,env(safe-area-inset-right));bottom:max(18px,env(safe-area-inset-bottom));z-index:16;display:flex;align-items:center;gap:8px;height:36px;width:212px;padding:0 10px;border:0;border-radius:11px;background:#10151ab8;color:#fff;font:600 14px var(--ui);cursor:pointer;touch-action:manipulation}#phml[hidden]{display:none}#phml span{flex:1;text-align:left}#phml svg{width:18px;height:18px;fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}#phml .x,#phml.free .o{display:none}#phml.free .x{display:inline}#phml.free{background:#a9cf5cf0;color:#16200a}#phml.free svg{stroke:#16200a}#phml kbd{font:700 12px var(--ui);background:#ffffff2b;border-radius:5px;padding:2px 7px}#phml.free kbd{background:#16200a26}body.slcar #phml{bottom:118px}body.slmenu #phml,body.socine #phml{display:none}#phmn{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:40;padding:16px 28px;border-radius:16px;background:#10151ae6;color:#fff;font:600 20px var(--ui);pointer-events:none;box-shadow:0 8px 40px #0008}#phmn[hidden]{display:none}';
  $('#slStyle').textContent += 'body.msoft,body.msoft *{cursor:none!important}body.msoft:not(.slt) *{pointer-events:none!important}body.msoft:not(.slt) canvas{pointer-events:auto!important}body.pmouse #slk .z,body.pmouse #slk button:not(.menu):not(.use),body.pmouse.pkeys #slk .use{display:none!important}';
}
