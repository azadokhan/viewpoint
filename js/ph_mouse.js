'use strict';
/* ph_mouse.js: while you play, the mouse belongs to the game. The browser hands it over (pointer lock). Where it will not, we read how far the pointer moves and the view keeps turning for a
   moment at the edge of the screen. An iPad never hands it over: there the trackpad of a keyboard case turns the view the same way, two fingers turn it as far as you like, and so do the arrow keys.
   Menus give the mouse back; Esc always gives it back. */
const PHMouse = {
  soft: false, used: false, no: 0, x: null, y: null, gone: 0, hold: 0, free: 0, ax: 0, ay: 0, tt: -9e9, ht: -9e9, G: SL_TOUCH ? 1.9 : 1,
  can() { return !!(Input.canvas && Input.canvas.requestPointerLock); },
  city() { return Game.mode === OpenWorld && Player.enabled && !UI.menuOpen && !(SLMenu.el && !SLMenu.el.hidden); },
  ask() { if (document.pointerLockElement) return; if (!this.can() || this.no > 5) return this.fall(); let p; try { p = Input.canvas.requestPointerLock(); } catch (e) { return this.fall(); } if (p && p.then) p.then(() => { this.no = 0; }, () => this.fall()); },
  /* the browser said no: do it by hand, and try the real thing again with the next click */
  fall() { if (document.pointerLockElement || this.free) return; this.no++; this.soft = true; Input.locked = true; this.x = null; this.show(); },
  /* the arrow is hidden only while you really play: when there is something to pick on the screen it comes back */
  show() { const on = !!(this.soft && Input.locked && Game.mode === OpenWorld && !SLTitle.el && !SoStory.pickOn); if (on !== !!this.on) { this.on = on; document.body.classList.toggle('msoft', on); } },
  /* a trackpad or a mouse on a tablet: the big buttons on the glass go away. A finger brings them back */
  hand() { if (this.used) return; this.used = true; document.body.classList.add('pmouse'); if (this.city()) Input.lock(); },
  fingers() { if (!this.used) return; this.used = false; this.soft = false; document.body.classList.remove('pmouse'); try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { } Input.locked = true; this.show(); },
  rim(v, L, z) { return v < z ? v / z - 1 : v > L - z ? (v - L + z) / z : 0; },
  /* the pointer moved. A resting pointer is reported outside the screen: that is not a movement */
  move(e) {
    const X = e.clientX, Y = e.clientY, W = innerWidth, H = innerHeight; if (X < 0 || Y < 0 || X > W || Y > H) return this.leave(); this.ht = performance.now(); this.hold = 1.5;
    if (this.soft && Input.locked && this.x != null && !this.gone) { const dx = X - this.x, dy = Y - this.y, G = this.G, had = e.movementX || e.movementY; if (Math.abs(dx) < W * 0.45 && Math.abs(dy) < H * 0.6) { Input.mouse.dx += had ? e.movementX * (G - 1) : dx * G; Input.mouse.dy += had ? e.movementY * (G - 1) : dy * G; } }
    this.gone = 0; this.x = X; this.y = Y;
  },
  /* it left the screen: over the edge it keeps turning for a moment, anywhere else it is only resting */
  leave() { if (this.gone || this.x == null) return; const W = innerWidth, H = innerHeight, k = 0.07; this.gone = 1; if (this.x < W * k) this.x = 0; else if (this.x > W * (1 - k)) this.x = W; else if (this.y < H * k) this.y = 0; else if (this.y > H * (1 - k)) this.y = H; else this.x = null; },
  turn(dt) {
    if (!this.city()) { this.ax = this.ay = 0; return; } const m = Input.mouse;
    if (SL_TOUCH && this.used && !this.soft && !document.pointerLockElement) { this.soft = true; Input.locked = true; }
    if (!OpenWorld.car) { const k = c => (Input.raw[c] ? 1 : 0); this.ax = damp(this.ax, k('ArrowRight') - k('ArrowLeft'), 11, dt); this.ay = damp(this.ay, k('ArrowDown') - k('ArrowUp'), 11, dt); if (Math.abs(this.ax) > 0.01) m.dx += this.ax * 1300 * dt; if (Math.abs(this.ay) > 0.01) m.dy += this.ay * 520 * dt; }
    if (!this.soft || !Input.locked || this.x == null) return; const t = SL_TOUCH ? 0.08 : 0.04, kx = clamp(this.rim(this.x, innerWidth, innerWidth * t), -1, 1), ky = clamp(this.rim(this.y, innerHeight, innerHeight * t), -1, 1); if (!kx && !ky) return;
    this.hold -= dt; const k = clamp(this.hold / 0.5, 0, 1) * dt; m.dx += kx * 1150 * k; m.dy += ky * 380 * k;
  }
};
{
  const M = PHMouse;
  Input.lock = function () { M.free = 0; if (SL_TOUCH && !M.used) { this.locked = true; return; } M.ask(); if (SL_TOUCH) this.locked = true; };
  Input.unlock = function () { M.free = 1; M.soft = false; try { if (document.pointerLockElement) document.exitPointerLock(); else this.locked = false; } catch (e) { this.locked = false; } M.show(); };
  document.addEventListener('pointerlockerror', () => M.fall());
  document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) { M.soft = false; M.no = 0; if (M.free) try { document.exitPointerLock(); } catch (e) { } } M.show(); });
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
  addEventListener('keydown', e => {
    if (SL_TOUCH && !window.phKeys && /^(Key|Digit|Arrow|Space|Shift|Tab)/.test(e.code || '') && !/INPUT|TEXTAREA/.test((e.target && e.target.tagName) || '')) { window.phKeys = 1; document.body.classList.add('pkeys'); }
    if (e.code === 'Escape' && M.soft && Input.locked && M.city()) { e.preventDefault(); e.stopImmediatePropagation(); Input.unlock(); Game.pause(); }
  }, true);
  if (!SL_TOUCH) addEventListener('blur', () => { if (M.soft && Input.locked && M.city()) { Input.unlock(); Game.pause(); } });
  const f0 = Game.frame; Game.frame = function (dt) { M.turn(Math.min(dt, 0.05)); M.show(); return f0.apply(this, arguments); };
  $('#slStyle').textContent += 'body.msoft,body.msoft *{cursor:none!important}body.msoft:not(.slt) *{pointer-events:none!important}body.msoft canvas{pointer-events:auto!important}body.pmouse #slk .z,body.pmouse #slk button:not(.menu):not(.use),body.pmouse.pkeys #slk .use{display:none!important}';
}
