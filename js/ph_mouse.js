'use strict';
/* ph_mouse.js: while you play, the mouse belongs to the game. The browser hands it over (pointer lock). Where it will not, in a preview window or on a tablet with a trackpad, the arrow
   is hidden, we read how far it moves, and the view keeps turning while it leans against the edge of the screen. Menus give it back; Esc always gives it back. */
const PHMouse = {
  soft: false, used: false, no: 0, x: null, y: null, out: 0,
  can() { return !!(Input.canvas && Input.canvas.requestPointerLock); },
  city() { return Game.mode === OpenWorld && Player.enabled && !UI.menuOpen && !(SLMenu.el && !SLMenu.el.hidden); },
  ask() { if (document.pointerLockElement) return; if (!this.can() || this.no > 5) return this.fall(); let p; try { p = Input.canvas.requestPointerLock(); } catch (e) { return this.fall(); } if (p && p.then) p.then(() => { this.no = 0; }, () => this.fall()); },
  /* the browser said no: do it by hand, and try the real thing again with the next click */
  fall() { if (document.pointerLockElement || this.free) return; this.no++; this.soft = true; Input.locked = true; this.x = null; this.show(); },
  /* hidden arrow only while you really play: when there is something to pick on the screen it comes back */
  show() { const on = !!(this.soft && Input.locked && Game.mode === OpenWorld && !SLTitle.el && !SoStory.pickOn); if (on !== !!this.on) { this.on = on; document.body.classList.toggle('msoft', on); } },
  /* a real mouse on a tablet: the buttons on the glass go away. A finger brings them back */
  hand() { if (this.used) return; this.used = true; document.body.classList.add('pmouse'); if (this.city()) Input.lock(); },
  fingers() { if (!this.used) return; this.used = false; this.soft = false; document.body.classList.remove('pmouse'); try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { } Input.locked = true; this.show(); },
  /* leaning on the edge */
  lean(dt) { if (!this.soft || !Input.locked || this.x == null || !Player.enabled) return; if (this.out > 0 && (this.out -= dt) <= 0) this.x = null; if (this.x == null) return; const W = innerWidth, H = innerHeight, a = Math.max(26, W * 0.04), b = Math.max(18, H * 0.04), f = (v, L, z) => (v < z ? v / z - 1 : v > L - z ? (v - L + z) / z : 0); Input.mouse.dx += clamp(f(this.x, W, a), -1, 1) * 1150 * dt; Input.mouse.dy += clamp(f(this.y, H, b), -1, 1) * 380 * dt; }
};
{
  const M = PHMouse;
  Input.lock = function () { M.free = 0; if (SL_TOUCH && !M.used) { this.locked = true; return; } M.ask(); if (SL_TOUCH) this.locked = true; };
  Input.unlock = function () { M.free = 1; M.soft = false; try { if (document.pointerLockElement) document.exitPointerLock(); else this.locked = false; } catch (e) { this.locked = false; } M.show(); };
  document.addEventListener('pointerlockerror', () => M.fall());
  document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) { M.soft = false; M.no = 0; if (M.free) try { document.exitPointerLock(); } catch (e) { } } M.show(); });
  addEventListener('mousemove', e => { if (M.soft && Input.locked && M.x != null && !e.movementX && !e.movementY && !M.out) { Input.mouse.dx += e.clientX - M.x; Input.mouse.dy += e.clientY - M.y; } M.x = e.clientX; M.y = e.clientY; M.out = 0; });
  document.addEventListener('mouseleave', () => { if (M.x == null) return; M.out = 2.2; const W = innerWidth, H = innerHeight, d = [M.x, W - M.x, M.y, H - M.y], i = d.indexOf(Math.min(...d)); if (i === 0) M.x = 0; else if (i === 1) M.x = W; else if (i === 2) M.y = 0; else M.y = H; });
  const seen = e => { if (e.pointerType === 'mouse') { if (SL_TOUCH && !M.used) M.hand(); else if (e.type === 'pointerdown' && M.soft && Input.locked && M.city() && M.can() && M.no <= 5) M.ask(); } else if (e.type === 'pointerdown') M.fingers(); };
  addEventListener('pointerdown', seen, true); if (SL_TOUCH) addEventListener('pointermove', seen, true);
  addEventListener('keydown', e => { if (e.code === 'Escape' && M.soft && Input.locked && M.city()) { e.preventDefault(); e.stopImmediatePropagation(); Input.unlock(); Game.pause(); } }, true);
  addEventListener('blur', () => { if (M.soft && Input.locked && M.city()) { Input.unlock(); Game.pause(); } });
  const f0 = Game.frame; Game.frame = function (dt) { M.show(); M.lean(Math.min(dt, 0.05)); return f0.apply(this, arguments); };
  $('#slStyle').textContent += 'body.msoft,body.msoft *{cursor:none!important}body.msoft *{pointer-events:none!important}body.msoft canvas{pointer-events:auto!important}body.pmouse #slk{display:none!important}';
}
