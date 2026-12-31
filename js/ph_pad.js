'use strict';
/* ph_pad.js: play with a controller. Plug one in or pair it, press any button and it works: sticks that know half from full, rumble when something hits, menus you walk through with
   the d-pad, and every key drawn on the screen turns into the button you are holding. Touch the mouse or a key and the keys come back. */
const PHPad = {
  on: false, i: -1, b: [], ax: [0, 0, 0, 0], held: {}, run: false, thr: 0, st: 0, foc: null, rep: 0, tw: 0, sony: false,
  // the names on the buttons: Xbox and most others, PlayStation
  N: [['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'LS', 'RS', '↑', '↓', '←', '→'], ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3', '↑', '↓', '←', '→']],
  // what a key on the screen is called on a controller
  K: { 'RIGHT CLICK': 7, 'LEFT CLICK': 2, 'M1': 2, 'M2': 7, 'LMB': 2, 'RMB': 7, 'R': 7, 'E': 3, 'F': 3, 'SPACE': 0, 'C': 1, 'Q': 6, 'X': 5, 'Z': 15, 'G': 13, 'V': 11, 'SHIFT': 10, 'L SHIFT': 10, 'TAB': 9, 'P': 12, 'ENTER': 0, '↵': 0, '⌫': 1, 'ESC': 1, 'UP': 12 },
  name(i) { return this.N[this.sony ? 1 : 0][i]; },
  /* exactly what a key does, without a keyboard */
  key(c, on) { const I = Input; if (!!this.held[c] === !!on) return; this.held[c] = !!on; if (/^Mouse/.test(c)) { I.set(c, !!on); return; } if (on) { I.rawDown[c] = true; I.raw[c] = true; I.set(c, true); } else { I.raw[c] = false; I.set(c, false); } },
  tap(c) { Input.rawDown[c] = true; Input.set(c, true); this.off = this.off || []; this.off.push(c); },
  drop() { for (const c in this.held) if (this.held[c]) this.key(c, false); if (this.own) { Snap.stick = null; Snap.autoRun = false; this.own = false; } this.thr = this.st = 0; this.run = false; },
  /* the motors: how hard, how long */
  rumble(k, ms = 120, weak = k * 0.7) { if (!this.on || Save.data.settings.rumble === false) return; const g = this.gp(), v = g && g.vibrationActuator; if (!v || !v.playEffect) return; const t = performance.now(); if (t < this.tw && k <= (this.lk || 0)) return; this.tw = t + ms * 0.7; this.lk = k; try { const p = v.playEffect('dual-rumble', { duration: ms, strongMagnitude: clamp(k, 0, 1), weakMagnitude: clamp(weak, 0, 1) }); if (p && p.catch) p.catch(() => { }); } catch (e) { } },
  gp() { let L; try { L = navigator.getGamepads ? navigator.getGamepads() : []; } catch (e) { return null; } if (this.i >= 0 && L[this.i] && L[this.i].connected) return L[this.i]; for (const g of L) if (g && g.connected && g.buttons.length >= 12 && g.axes.length >= 2) { this.i = g.index; return g; } this.i = -1; return null; },
  wake(g) { if (this.on) return; this.on = true; this.sony = /054c|playstation|dualshock|dualsense|wireless controller/i.test(g.id || '') && !/xbox|045e/i.test(g.id || ''); document.body.classList.add('ppad'); this.kbd(1); },
  sleep() { if (!this.on) return; this.on = false; this.drop(); document.body.classList.remove('ppad'); this.mark(null); this.kbd(1); },
  /* a stick: nothing in the middle, gentle at first, all of it at the rim */
  stick(x, y, dead = 0.16) { const L = Math.hypot(x, y); if (L < dead) return [0, 0, 0]; const k = Math.min(1, (L - dead) / (0.94 - dead)); return [x / L * k, y / L * k, k]; },
  playing() { return Game.mode === OpenWorld && Player.enabled && !UI.menuOpen && !(SLMenu.el && !SLMenu.el.hidden) && !VPPhoto.on && !SoStory.pickOn && !SLTitle.el; },

  tick(dt) {
    const g = this.gp(); if (this.off) { for (const c of this.off) Input.set(c, false); this.off = null; } if (!g) { if (this.on) this.sleep(); return; }
    const B = g.buttons.map(b => b.pressed || b.value > 0.45), dn = i => B[i] && !this.b[i], A = g.axes, any = B.some((v, i) => v && !this.b[i]) || Math.hypot(A[0] || 0, A[1] || 0) > 0.5 || Math.hypot(A[2] || 0, A[3] || 0) > 0.5; if (any) this.wake(g); if (!this.on) { this.b = B; return; }
    const L = this.stick(A[0] || 0, A[1] || 0), Q = this.stick(A[2] || 0, A[3] || 0, 0.12), pl = this.playing();
    if (pl !== this.pl) { this.pl = pl; this.drop(); this.mark(null); this.wait = 1; } if (this.wait) { if (B.some(Boolean)) { this.b = B; if (pl) this.look(Q, dt); return; } this.wait = 0; }
    if (pl) this.play(g, B, dn, L, Q, dt); else this.menu(B, dn, L, Q, dt);
    this.b = B; if ((this.kt = (this.kt || 0) - dt) < 0) { this.kt = 0.3; this.kbd(); }
  },
  /* the right stick turns the view: slower while somebody stands in the middle of it */
  look(Q, dt) { if (!Q[2]) return; const s = (Save.data.settings.pad || 1), k = Q[2] * Q[2] * 0.75 + Q[2] * 0.25; let f = 1; if (VPFight.hot > 0) { const c = R.camera, d = this._d || (this._d = V3()), o = this._o || (this._o = V3()); c.getWorldDirection(d); for (const e of Enemies.list) if (e.isFoe && !e.dead && !e.gone && e.pos) { o.set(e.pos.x - c.position.x, e.pos.y + 1.1 - c.position.y, e.pos.z - c.position.z); const l = o.length(); if (l < 26 && o.dot(d) / l > 0.994) { f = 0.55; break; } } } const n = k / Q[2] * f * s / Math.max(0.2, Save.data.settings.sens || 1); Input.mouse.dx += Q[0] * n * 1750 * dt; Input.mouse.dy += Q[1] * n * 950 * dt * (Save.data.settings.padInv ? -1 : 1); },
  /* one of the moves in the list is marked: RB does it (hold it where holding means something), LB marks the next one. Left and right on the d-pad do the same */
  sel: 0,
  moves(B, dn) {
    const X = PHEl, n = X.cur.M.length; if (this.el0 !== X.cur) { this.el0 = X.cur; this.sel = 0; this.kt = 0; } if (this.sel >= n) this.sel = 0; if (PHBase.edit) { for (const [i, c] of [[14, 'ArrowLeft'], [15, 'ArrowRight'], [12, 'ArrowUp'], [13, 'ArrowDown'], [2, 'Enter'], [1, 'Backspace'], [4, 'PageUp'], [5, 'PageDown'], [3, 'KeyV'], [6, 'KeyG']]) if (dn(i)) this.tap(c); return; }
    if (dn(5)) { X.press(this.sel); if (X.hd) X.hd.p = 1; } if (X.hd && !B[5]) X.hd.p = 0; { const s = (dn(4) || dn(15) ? 1 : 0) - (dn(14) ? 1 : 0); if (s && n) { this.sel = (this.sel + s + n) % n; X.lit(this.sel); this.kt = 0; Sfx.tone({ freq: 520 + this.sel * 60, type: 'triangle', gain: 0.05, dur: 0.05 }); } }
  },
  play(g, B, dn, L, Q, dt) {
    const car = !!OpenWorld.car, hot = VPFight.hot > 0, v = i => (g.buttons[i] ? g.buttons[i].value : 0); this.look(Q, dt);
    if (car) { if (this.own) { Snap.stick = null; Snap.autoRun = false; this.own = false; } this.thr = v(7) - v(6); this.st = -L[0] * Math.abs(L[0]) * 0.35 - L[0] * 0.65; this.key('Space', B[0] || B[5]); this.key('KeyE', B[3]); if (dn(1)) this.tap('Honk'); for (const c of ['Mouse0', 'Mouse2', 'KeyC', 'KeyQ', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'KeyX', 'KeyZ']) this.key(c, false); }
    else {
      this.thr = this.st = 0; if (L[2] || this.own) { Snap.stick = [L[0], -L[1]]; this.own = true; } this.key('KeyW', L[1] < -0.45); this.key('KeyS', L[1] > 0.45); this.key('KeyA', L[0] < -0.45); this.key('KeyD', L[0] > 0.45);
      if (dn(10)) this.run = !this.run; if (L[2] < 0.35) this.run = false; Snap.autoRun = this.run; this.key('ShiftLeft', this.run);
      this.key('Space', B[0]); this.key('KeyC', B[1] && !hot && !PHBase.edit); this.key('KeyQ', (B[6] || B[1] && hot) && !PHBase.edit); this.key('Mouse0', B[2] && !PHBase.edit); this.key('KeyE', B[3] && !PHBase.edit); { const ed = !!PHBase.edit; this.key('Mouse2', B[7] && !ed); if (ed && dn(7)) this.tap('KeyR'); } this.moves(B, dn); if (dn(11) && !PHBase.edit) this.tap('KeyV');
      if (dn(3) && !PHBase.edit && !($('#interact') && !$('#interact').hidden)) this.tap('KeyF');
    }
    if (dn(9)) { this.drop(); SLMenu.open(); } else if (dn(8)) { this.drop(); SLMenu.open('Map'); } else if (PHBase.edit) { /* the cross belongs to the builder */ } else if (dn(12) && !car) { this.drop(); VPPhoto.enter(); } else if (dn(13)) this.tap('KeyJ');
  },
  /* ---------- anything with buttons on it: the d-pad walks from one to the next ---------- */
  list() {
    const o = []; for (const e of document.querySelectorAll('button, input, a[href], canvas[style*="crosshair"]')) { if (e.disabled || e.hidden || e.closest('[hidden]') || e.closest('#slk') || e.closest('#phpw')) continue; const r = e.getBoundingClientRect(); if (r.width < 6 || r.height < 6) continue; const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.pointerEvents === 'none' || +s.opacity < 0.05) continue; const x = r.left + r.width / 2, y = r.top + r.height / 2; if (x > 0 && y > 0 && x < innerWidth && y < innerHeight) { const t = document.elementFromPoint(x, y); if (t && t !== e && !e.contains(t) && !t.contains(e)) continue; } o.push([e, x, y, r]); } return o;
  },
  mark(e) { if (this.foc === e) return; if (this.foc) this.foc.classList.remove('padf'); this.foc = e; if (e) { const w = e.parentNode; if (w && w.className === 'hm' && PHMenu.set) PHMenu.set([...w.children].indexOf(e)); e.classList.add('padf'); try { e.scrollIntoView({ block: 'nearest' }); } catch (x) { } } },
  move(dx, dy) {
    const L = this.list(); if (!L.length) return this.mark(null); let c = L.find(a => a[0] === this.foc); if (!c) { c = L.find(a => /\b(go|on|btn)\b/.test(a[0].className)) || L[0]; this.mark(c[0]); return; }
    let b = null, bs = 1e9; for (const a of L) { if (a === c) continue; const gx = dx ? (dx > 0 ? a[3].left - c[3].right : c[3].left - a[3].right) : 0, gy = dy ? (dy > 0 ? a[3].top - c[3].bottom : c[3].top - a[3].bottom) : 0, f = (a[1] - c[1]) * dx + (a[2] - c[2]) * dy; if (f < 4 || (dx ? gx : gy) < -6) continue; const side = dx ? Math.max(0, a[3].top - c[3].bottom, c[3].top - a[3].bottom) + Math.abs(a[2] - c[2]) * 0.1 : Math.max(0, a[3].left - c[3].right, c[3].left - a[3].right) + Math.abs(a[1] - c[1]) * 0.1, s = f + side * 3; if (s < bs) { bs = s; b = a; } } if (b) { this.mark(b[0]); Sfx.tone({ freq: 520, to: 560, type: 'sine', gain: 0.025, dur: 0.04 }); }
  },
  menu(B, dn, L, Q, dt) {
    if (VPPhoto.on) { // the camera is in your hands
      const P = VPPhoto; P.yaw -= Q[0] * 2.0 * dt; P.pit = clamp(P.pit + Q[1] * 1.5 * dt, -1.2, 1.45); if (L[2]) P.shift(L[0] * 1.6 * dt, -L[1] * 1.6 * dt); P.d = clamp(P.d * (1 + ((B[6] ? 1 : 0) - (B[7] ? 1 : 0)) * 1.4 * dt), 0.7, 40); if (dn(0)) { P.snap(); this.rumble(0.2, 60); } if (dn(1) || dn(9)) P.exit(); if (dn(2)) P.b_pose.click(); if (dn(3)) P.b_wi.click(); if (B[4] !== B[5]) { P.fov = clamp(P.fov + (B[4] ? 1 : -1) * 30 * dt, 14, 90); P.i_fov.value = P.fov; P.o_fov.textContent = Math.round(P.fov) + '°'; } if (B[14] !== B[15]) { Realism.hour = (Realism.hour + (B[15] ? 1 : -1) * 3 * dt + 24) % 24; P.i_hour.value = Realism.hour; P.o_hour.textContent = P.i_hour._u(Realism.hour); } return;
    }
    if (dn(9) && SLMenu.el && !SLMenu.el.hidden) return SLMenu.close();
    let dx = (B[15] ? 1 : 0) - (B[14] ? 1 : 0), dy = (B[13] ? 1 : 0) - (B[12] ? 1 : 0); if (!dx && !dy && L[2] > 0.55) { if (Math.abs(L[0]) > Math.abs(L[1])) dx = Math.sign(L[0]); else dy = Math.sign(L[1]); }
    if (Q[2]) { const e = document.querySelector('#slm:not([hidden]) .pg') || this.foc && this.foc.closest('.pg'); if (e) e.scrollTop += Q[1] * 900 * dt; }
    if (dx || dy) { if ((this.rep -= dt) <= 0) { this.rep = this.rp ? 0.11 : 0.34; this.rp = 1; const f = this.foc; if (f && f.isConnected && f.type === 'range' && dx) { f.value = +f.value + dx * (+f.step || 1); f.dispatchEvent(new Event('input')); f.dispatchEvent(new Event('change')); } else this.move(dx, dy); const k = dx > 0 ? 'ArrowRight' : dx < 0 ? 'ArrowLeft' : dy > 0 ? 'ArrowDown' : 'ArrowUp'; if (!this.foc) Input.rawDown[k] = true; } } else { this.rep = 0; this.rp = 0; }
    const M = SLMenu.el && !SLMenu.el.hidden; if (M && !PHMenu.home && (dn(4) || dn(5))) { const T = PHMenu.tabs ? [...PHMenu.tabs.children] : [], i = T.findIndex(b => b.classList.contains('on')); if (T.length > 1) { T[(i + (dn(5) ? 1 : -1) + T.length) % T.length].click(); this.mark(null); this.move(0, 1); } return; }
    if (dn(0)) { let f = this.foc; if (f && (!f.isConnected || !this.list().some(a => a[0] === f))) f = null; if (f) { const i = [...document.querySelectorAll('button')].filter(b => b.offsetParent).indexOf(f); if (f.tagName === 'CANVAS') { const r = f.getBoundingClientRect(); f.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 })); } else { f.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'mouse' })); f.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'mouse' })); f.click(); } this.rumble(0.1, 40); if (!f.isConnected) { const n = [...document.querySelectorAll('button')].filter(b => b.offsetParent)[i]; this.foc = null; this.mark(n || null); } } else { for (const c of ['Enter', 'Space', 'KeyE']) this.tap(c); if (SLTitle.el || M) this.move(0, 1); } }
    if (dn(3)) this.tap('KeyE'); if (dn(2)) this.tap('KeyX');
    if (dn(1)) { if (M) { if (PHMenu.home) SLMenu.close(); else { PHMenu.back(); this.mark(null); } } else if (!SLTitle.el) for (const c of ['Escape', 'Backspace']) this.tap(c); }
  },
  /* the keys drawn on the screen */
  kbd(all) { for (const e of document.querySelectorAll('kbd')) { if (!all && !e.offsetParent) continue; if (e._k == null || e._p !== e.textContent) e._k = e.textContent; const q = e._k.trim(), n = this.on ? this.K[q.toUpperCase()] : null, t = this.on && /^[1-9]$/.test(q) && e.closest('#phmv') ? (+q - 1 === this.sel ? this.name(5) : '\u00b7') : n == null ? e._k : this.name(n); if (e.textContent !== t) e.textContent = t; e._p = t; } }
};
{
  const f0 = Game.frame; Game.frame = function (dt) { try { PHPad.tick(Math.min(dt, 0.05)); } catch (e) { if (!PHPad._w) { PHPad._w = 1; console.error(e); } } return f0.apply(this, arguments); };
  /* a hand on the mouse or the keys: they take over again */
  addEventListener('keydown', e => { if (e.isTrusted) PHPad.sleep(); }, true); addEventListener('mousemove', e => { if (e.isTrusted && Math.abs(e.movementX) + Math.abs(e.movementY) > 6) PHPad.sleep(); }, true); addEventListener('pointerdown', e => { if (e.isTrusted) PHPad.sleep(); }, true);
  addEventListener('gamepaddisconnected', e => { if (e.gamepad.index === PHPad.i) { const was = PHPad.on && PHPad.playing(); PHPad.sleep(); PHPad.i = -1; if (was) Game.pause(); } });
  /* what you feel */
  const sh = OpenWorld.shake; OpenWorld.shake = function (k) { PHPad.rumble(clamp((+k || 0) * 0.9, 0.06, 1), 90 + clamp(+k || 0, 0, 1) * 220); return sh.apply(this, arguments); };
  const dm = Player.damage; if (typeof dm === 'function') Player.damage = function () { const h0 = this.hp, r = dm.apply(this, arguments); if (this.hp < h0) PHPad.rumble(clamp(0.35 + (h0 - this.hp) / 40, 0, 1), 200); return r; };
  /* the settings page learns about it */
  const ps = SLMenu.pSettings; SLMenu.pSettings = function (pg) {
    const r = ps.apply(this, arguments); if (!PHPad.gp()) return r; const s = Save.data.settings, n = i => PHPad.name(i), yn = (t, d, get, set) => { const w = h('div', { class: 'look' }); for (const [q, v] of [['On', true], ['Off', false]]) w.append(h('button', { class: get() === v ? 'on' : '', onclick: () => { set(v); Save.write(); Sfx.click(); this.draw(); } }, q)); return h('div', { class: 'st1' }, h('div', {}, h('b', {}, t), h('span', {}, d)), w); };
    const o = h('em', {}, String(s.pad || 1)), i = h('input', { type: 'range', min: 0.3, max: 2.5, step: 0.1, value: s.pad || 1 }); i.oninput = () => { s.pad = +i.value; o.textContent = i.value; }; i.onchange = () => Save.write();
    const t = h('table'); for (const [a, b] of [['Left stick', 'Walk, or run when you push it all the way. Press it to sprint'], ['Right stick', 'Look around. Press it for Viewpoint'], [n(7), PHV.big], [n(0), 'Jump. In the air: ' + (PHV.swing ? 'zip forward' : 'a leaf throws you up')], [n(2), 'Point at somebody and roots hit him. Hold it to throw him up'], [n(6), 'Dodge. When the warning pops up, press it to hit back'], [n(1), 'Crouch. In the air: dive. In a fight: dodge'], [n(3), 'Everything else: talk, open, take down, throw, get in and out'], [n(5), 'Do the marked move in the list'], [n(4), 'Mark the next move'], ['Arrows', 'Up: photo mode. Left and right: mark a move. Down: journal'], ['When you build', `${n(2)} put down, ${n(1)} take away, ← → choose, ${n(4)} and ${n(5)} turn the page, ${n(7)} turn, ${n(3)} change its look, ↑ ↓ floor, ${n(6)} grid`], [n(9), 'This menu. ' + n(4) + ' and ' + n(5) + ' turn the pages'], ['In a car', `${n(7)} go, ${n(6)} brake, ${n(0)} handbrake, ${n(1)} horn`]]) t.append(h('tr', {}, h('td', {}, a), h('td', {}, b)));
    pg.append(h('h4', { class: 'gp' }, 'Controller'), h('div', { class: 'st1' }, h('div', {}, h('b', {}, 'Stick speed'), h('span', {}, 'How fast the right stick turns the view.')), h('div', { class: 'sl1' }, i, o)), yn('Rumble', 'Feel hits and landings.', () => s.rumble !== false, v => s.rumble = v), yn('Flip up and down', 'Push the stick up to look down.', () => !!s.padInv, v => s.padInv = v), t); return r;
  };
  $('#slStyle').textContent += '.padf{outline:2.5px solid #d8f0a0!important;outline-offset:3px!important}body.ppad,body.ppad *{cursor:none!important}';
}
