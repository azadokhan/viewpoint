'use strict';
/* =========================================================
   oc_heat.js — OpenCity's ten stars. Past five:
   6 SWAT convoys · 7 a second chopper, both shooting ·
   8 the army · 9 Rhino tanks · 10 fighter jets.
   Throw the crew out of a tank and it's yours.
   ========================================================= */
Wanted.TH.push(400, 600, 850, 1150, 1500);
const OCHeat = {
  helis: [], jets: [], shells: [], jetT: 5, last: 0, cd: 0, _v: V3(), _w: V3(),
  TIERS: {
    6: ['SWAT CONVOYS', 'Armored trucks from every precinct'], 7: ['GUNSHIPS', 'Two choppers, and both are shooting'], 8: ['MILITARY RESPONSE', 'The army is moving in'],
    9: ['TANKS ON THE STREETS', 'Do not stand still'], 10: ['MAXIMUM HEAT', 'Fighter jets scrambled']
  },
  /* what rolls out next */
  unit(S, chase) {
    const has = t => chase.filter(c => c.type === t).length, r = Math.random();
    if (S >= 9 && has('tank') < (S >= 10 ? 2 : 1)) return 'tank'; if (S >= 8) return r < 0.6 ? 'patrol' : has('carrier') < 2 ? 'carrier' : 'patrol';
    if (S >= 6) return has('swat') < 3 && r < 0.62 ? 'swat' : r < 0.8 ? 'van' : 'cruiser'; return null;
  },
  foot(S) { return S >= 8 ? pick(['soldier', 'soldier', 'soldier', 'swatp']) : pick(['swatp', 'swatp', 'swatp', 'dea']); },
  /* where you are, and where you'll be */
  me(out = V3()) { const f = typeof Fly !== 'undefined' && Fly.cur; if (f) return out.set(f.x, f.y + 0.8, f.z); const c = OpenWorld.car; return c ? out.set(c.pos.x, c.y + 0.9, c.pos.z) : out.set(Player.pos.x, Player.pos.y + 1, Player.pos.z); },
  vel(out = V3()) { const f = typeof Fly !== 'undefined' && Fly.cur; if (f) return out.set(f.vx || 0, f.vy || 0, f.vz || 0); const c = OpenWorld.car; return c ? out.copy(c.vel) : out.copy(Player.vel).setY(0); },
  hidden() { return typeof Inside !== 'undefined' && !!Inside.cur; },
  flying() { return typeof Fly !== 'undefined' && Fly.cur && Fly.cur.S.craft !== 'boat' ? Fly.cur : null; },
  boom(p, r, dmg, byMe, src) { FX.explosion(p.clone(), r * 0.75); Sfx.boom(p); OpenWorld.blast(p, r, dmg, !!byMe, src || null); const f = typeof Fly !== 'undefined' && Fly.cur; if (f && !byMe && Math.hypot(f.x - p.x, f.y - p.y, f.z - p.z) < r) f.hit(dmg * 14 * (1 - Math.hypot(f.x - p.x, f.y - p.y, f.z - p.z) / (r * 1.2))); },
  /* ---------- shells and missiles ---------- */
  fire(from, to, speed, r, dmg, o = {}) {
    const g = new THREE.Group(), miss = o.kind === 'missile'; if (miss) { mesh(CarKit.geo('ocMis', () => { const q = new THREE.CylinderGeometry(0.09, 0.09, 1.3, 10); q.rotateX(Math.PI / 2); return q; }), CarKit.mat('ocMisM', () => MAT.std('#d8dcd2', 0.5, 0.3)), g); }
    const s = new THREE.Sprite(CarKit.mat('ocFl', () => new THREE.SpriteMaterial({ map: Tex.make(64, 64, c => { const q = c.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,240,200,1)'); q.addColorStop(0.35, 'rgba(255,170,70,.8)'); q.addColorStop(1, 'rgba(255,80,20,0)'); c.fillStyle = q; c.fillRect(0, 0, 64, 64); }, { repeat: false }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))); s.scale.setScalar(miss ? 1.5 : 1.1); s.position.z = miss ? -0.7 : 0; g.add(s);
    g.position.copy(from); g.lookAt(to); World.cur.scene.add(g); const d = to.clone().sub(from), L = d.length() || 1; this.shells.push({ g, p: from.clone(), v: d.multiplyScalar(speed / L), t: 0, life: (L / speed) * (o.over || 1), r, dmg, by: !!o.byMe, src: o.src || null, tr: 0, home: o.home || 0, sp: speed });
  },
  shellTick(dt) {
    for (let i = this.shells.length - 1; i >= 0; i--) {
      const s = this.shells[i]; let hit = false; s.t += dt;
      if (s.home > 0 && s.t > 0.35) { const m = this.me(this._w).sub(s.p), k = Math.min(1, s.home * dt), L = m.length() || 1; s.v.multiplyScalar(1 - k).addScaledVector(m, k * s.sp / L).setLength(s.sp); s.g.lookAt(s.p.x + s.v.x, s.p.y + s.v.y, s.p.z + s.v.z); if (L < 3.5) hit = true; }
      const n = Math.max(1, Math.ceil(s.sp * dt / 1.5)); for (let k = 0; k < n && !hit; k++) { s.p.addScaledVector(s.v, dt / n); if (s.p.y < 0.25 || (s.t > 0.05 && FlyEnv.solid(s.p.x, s.p.y, s.p.z))) hit = true; else if (s.by) { for (const c of Traffic.cars) if (c !== s.src && !c.disposed && s.p.y < c.y + c.T.h && c.contains(s.p, 0.1)) { hit = true; break; } for (const h of this.helis) if (!h.dead && h.p.distanceTo(s.p) < 3.4) { this.heliHurt(h, 1500); hit = true; break; } } }
      s.g.position.copy(s.p); if ((s.tr -= dt) <= 0) { s.tr = 0.035; FX.puff(s.p.clone(), '#8f8a80', 0.5, 0.7); }
      if (hit || s.t >= s.life) { s.p.y = Math.max(0.4, s.p.y); this.boom(s.p, s.r, s.dmg, s.by, s.src); s.g.parent && s.g.parent.remove(s.g); this.shells.splice(i, 1); }
    }
  },
  /* ---------- choppers ---------- */
  spawnHeli(mil) {
    const P = this.me(), a = Math.random() * TAU, m = OCArmy.heli(mil), slot = this.helis.length; m.group.traverse(o => { if (o.isMesh) o.castShadow = false; });
    const h = { m, p: V3(P.x + Math.cos(a) * 210, 48 + slot * 6, P.z + Math.sin(a) * 210), v: V3(), hp: mil ? 2000 : 1400, slot, mil, ang: a, yaw: a, dead: false, fireT: rand(3, 5), rkT: rand(7, 11), burst: 0, bT: 0 };
    World.cur.scene.add(m.group); this.helis.push(h); if (OpenWorld.rotorSound) OpenWorld.rotorSound(true); UI.toast(mil ? 'Army gunship inbound' : 'A second chopper is coming in', mil ? 'It carries rockets. Shoot it down or lose it.' : "It's armed. Shoot it down or lose it.", 3200); return h;
  },
  heliHurt(h, dmg) { if (h.dead) return; h.hp -= dmg; HUD.hitmark(h.hp <= 0); if (h.hp <= 0) { h.dead = true; h.vy = -1; FX.explosion(h.p.clone(), 6); Sfx.boom(h.p); UI.toast(h.mil ? 'Gunship down!' : 'Chopper down!', '', 2600); OpenWorld.crime('copkill', { copVictim: true }); } },
  heliTick(dt) {
    const S = Wanted.stars, me = this.me(), mv = this.vel(), fl = this.flying(), hid = this.hidden(), tgt = Wanted.searching || hid ? Wanted.lastKnown : me;
    for (let i = this.helis.length - 1; i >= 0; i--) {
      const h = this.helis[i], g = h.m.group; if (h.m.rotor) h.m.rotor.rotation.y += dt * 30; if (h.m.rotor2) h.m.rotor2.rotation.x += dt * 42; if (h.m.blur) h.m.blur.material.opacity = 0.16;
      if (h.dead) { h.vy -= 9.8 * dt; h.p.y += h.vy * dt; h.p.addScaledVector(h.v, dt * 0.6); h.yaw += dt * 4; g.position.copy(h.p); g.rotation.set(0.35, h.yaw, 0.45); if ((h.smT = (h.smT || 0) - dt) <= 0) { h.smT = 0.07; FX.puff(h.p.clone(), '#2a2725', 1.8, 1.6); } if (h.p.y < 1.4 || FlyEnv.solid(h.p.x, h.p.y, h.p.z)) { this.boom(V3(h.p.x, Math.max(1, h.p.y), h.p.z), 9, 260, true); g.parent && g.parent.remove(g); this.helis.splice(i, 1); } continue; }
      const leave = S < (h.mil ? 8 : 7); let tx, tz, ty;
      if (leave) { tx = h.p.x + (h.p.x - tgt.x); tz = h.p.z + (h.p.z - tgt.z); ty = 80; } else { h.ang += dt * 0.35; const R0 = (fl ? 42 : 30) + h.slot * 15; tx = tgt.x + mv.x * 1.2 + Math.cos(h.ang) * R0; tz = tgt.z + mv.z * 1.2 + Math.sin(h.ang) * R0; ty = fl ? Math.max(24, fl.y + 5 + h.slot * 4) : 27 + h.slot * 5; }
      const ax = tx - h.p.x, az = tz - h.p.z, ad = Math.hypot(ax, az) || 1, wv = Math.min(leave ? 40 : fl ? 56 : 36, ad * 0.9), k = Math.min(1, dt * 1.2); h.v.x += (ax / ad * wv - h.v.x) * k; h.v.z += (az / ad * wv - h.v.z) * k; h.p.x += h.v.x * dt; h.p.z += h.v.z * dt; h.p.y += (ty - h.p.y) * Math.min(1, dt * 0.7);
      const sp = Math.hypot(h.v.x, h.v.z), face = leave ? Math.atan2(h.v.x, h.v.z) : Math.atan2(tgt.x - h.p.x, tgt.z - h.p.z); h.yaw = dampAngle(h.yaw, face, 2.2, dt); g.position.copy(h.p); g.rotation.order = 'YXZ'; g.rotation.set(Math.min(0.32, sp * 0.011), h.yaw, clamp(-h.v.x * Math.cos(h.yaw) * 0.01 + h.v.z * Math.sin(h.yaw) * 0.01, -0.3, 0.3));
      if (leave) { if (Math.hypot(h.p.x - tgt.x, h.p.z - tgt.z) > 420) { g.parent && g.parent.remove(g); this.helis.splice(i, 1); } continue; }
      if ((h.seeT = (h.seeT || 0) - dt) <= 0) { h.seeT = 0.45; h.sees = !hid && h.p.distanceTo(me) < 130 && losClear(h.p.clone().add(V3(0, -1.6, 0)), me); if (h.sees && S) Wanted.spot(); }
      if (hid || OpenWorld.downing || !h.sees) { h.burst = 0; continue; }
      // a burst from the door gun, and now and then a rocket
      if (h.burst > 0) { if ((h.bT -= dt) <= 0) { h.bT = 0.09; h.burst--; const from = h.p.clone().add(V3(Math.sin(h.yaw) * 1.6, -0.6, Math.cos(h.yaw) * 1.6)), hit = Math.random() < (OpenWorld.car || fl ? 0.42 : 0.3), to = me.clone(); if (!hit) to.add(V3(rand(-2.2, 2.2), rand(-0.8, 0.4), rand(-2.2, 2.2))); FX.tracer(from, to, '#ffcf8a'); Sfx.shot('smg', from); if (!hit) FX.impact(to, V3(0, -1, 0)); else if (fl) fl.hit(70); else if (OpenWorld.car) { OpenWorld.car.hit(26, to, { bullet: true }); if (Math.random() < 0.3) Combat.hurtTarget({ pos: Player.pos, local: true }, rand(2, 4), from); } else Combat.hurtTarget({ pos: Player.pos, local: true }, rand(3.5, 6), from); } }
      else if ((h.fireT -= dt) <= 0) { h.fireT = rand(2.8, 5); h.burst = 7; h.bT = 0; }
      if (h.mil && (h.rkT -= dt) <= 0) { h.rkT = rand(8, 13); const t = me.clone().addScaledVector(mv, h.p.distanceTo(me) / 70).add(V3(rand(-3, 3), 0, rand(-3, 3))); if (!fl) t.y = 0.3; this.fire(h.p.clone().add(V3(Math.cos(h.yaw) * 1.3, -0.5, -Math.sin(h.yaw) * 1.3)), t, 62, 6, 130, { kind: 'missile', home: fl ? 1.1 : 0, over: fl ? 1.8 : 1.05 }); Sfx.noise({ type: 'bandpass', freq: 900, q: 0.7, gain: 0.5 * Sfx.distGain(h.p), dur: 0.5 }); }
    }
  },
  /* ---------- jets: one pass, two missiles, gone ---------- */
  launchJet() {
    const me = this.me(), mv = this.vel(), a = Math.random() * TAU, dx = Math.cos(a), dz = Math.sin(a), tx = me.x + mv.x * 2, tz = me.z + mv.z * 2, m = OCArmy.jet(), y = Math.max(70, me.y + 45); m.group.traverse(o => { if (o.isMesh) o.castShadow = false; }); if (m.nozzle) m.nozzle.material.opacity = 0.95;
    const j = { m, p: V3(tx - dx * 850, y, tz - dz * 850), dx, dz, v: 170, tx, tz, life: 11.5, fired: false, roar: false }; m.group.position.copy(j.p); m.group.rotation.order = 'YXZ'; m.group.rotation.y = Math.atan2(dx, dz); World.cur.scene.add(m.group); this.jets.push(j);
  },
  jetTick(dt) {
    if (Wanted.stars >= 10 && !this.hidden() && !OpenWorld.downing) { if ((this.jetT -= dt) <= 0) { this.jetT = rand(10, 16); this.launchJet(); } } else this.jetT = Math.min(this.jetT, 5);
    const me = this.me(), mv = this.vel(), fl = this.flying();
    for (let i = this.jets.length - 1; i >= 0; i--) {
      const j = this.jets[i], g = j.m.group; j.life -= dt; j.p.x += j.dx * j.v * dt; j.p.z += j.dz * j.v * dt; if (j.fired) j.p.y += dt * 14; g.position.copy(j.p); g.rotation.set(j.fired ? -0.1 : 0.04, Math.atan2(j.dx, j.dz), Math.sin(j.life * 2) * 0.16);
      const along = (me.x - j.p.x) * j.dx + (me.z - j.p.z) * j.dz;
      if (!j.fired && along < 330) { j.fired = true; if (!this.hidden() && Wanted.stars) for (const s of [-1, 1]) { const from = V3(j.p.x + s * 3 * j.dz, j.p.y - 1, j.p.z - s * 3 * j.dx), t = V3(me.x + mv.x * 1.6 + rand(-6, 6), fl ? me.y : 0.3, me.z + mv.z * 1.6 + rand(-6, 6)); this.fire(from, t, 150, 9, 170, { kind: 'missile', home: fl ? 1.4 : 0, over: fl ? 1.6 : 1.05 }); } }
      const d = Math.hypot(j.p.x - me.x, j.p.z - me.z); if (d < 260 && !j.roar) { j.roar = true; Sfx.noise({ type: 'lowpass', freq: 2600, sweep: 180, gain: 0.95, dur: 3.2 }); Sfx.noise({ type: 'bandpass', freq: 480, q: 0.5, gain: 0.6, dur: 3.6, delay: 0.25 }); OpenWorld.later(1.0, () => OpenWorld.shake(0.7)); }
      if (j.life <= 0) { g.parent && g.parent.remove(g); this.jets.splice(i, 1); }
    }
  },
  /* ---------- tanks ---------- */
  muzzle(c, out = V3()) { const t = c.root.userData.turret; t.g.updateWorldMatrix(true, true); return out.set(0, 0, 5.1).applyMatrix4(t.gun.matrixWorld); },
  shoot(c, to, o) { const t = c.root.userData.turret, m = this.muzzle(c); t.kick = 1; c._cd = o.cd; this.fire(m, to, 92, o.r, o.dmg, { byMe: o.byMe, src: c, over: 1.04 }); FX.explosion(m.clone(), 1.5); FX.puff(m.clone(), '#b9b2a4', 1.6, 1.1); Sfx.boom(m); Sfx.noise({ type: 'lowpass', freq: 240, gain: 0.8 * Sfx.distGain(m), dur: 0.4 }); if (o.byMe) OpenWorld.shake(0.5); const f = V3(to.x - m.x, 0, to.z - m.z).normalize(); c.vel.addScaledVector(f, -0.9); c.pitchV = (c.pitchV || 0) - 0.25; },
  aim(c, yaw, pitch, rate, dt) { const t = c.root.userData.turret, want = wrapPi(yaw - c.yaw), d = wrapPi(want - t.g.rotation.y); t.g.rotation.y = wrapPi(t.g.rotation.y + clamp(d, -rate * dt, rate * dt)); t.gun.rotation.x = damp(t.gun.rotation.x, clamp(-pitch, -0.6, 0.14), 6, dt); return Math.abs(d); },
  tankTick(dt) {
    const me = this.me(), mv = this.vel(), S = Wanted.stars;
    for (const c of Traffic.cars) {
      if (!c.T.tank || c.disposed) continue; const t = c.root.userData.turret; if (t.kick > 0) { t.kick = Math.max(0, t.kick - dt * 1.8); } t.gun.position.z = 1.35 - 0.55 * t.kick * t.kick; if (c._cd > 0) c._cd -= dt;
      if (c.wreck) { if (!t.burnt) { t.burnt = true; t.g.traverse(o => { if (o.isMesh) o.material = CarKit.burntM(); }); t.g.rotation.z = rand(-0.2, 0.2); t.g.position.y += 0.25; t.g.position.x += rand(-0.4, 0.4); } continue; }
      c.blown = 0; if (c.driver === 'player') { this.drive(c, dt); this.crush(c, dt); continue; }
      if (c.driver !== 'cop' || !(c.ai instanceof ChaseAI)) { if (c.driver === 'cop') this.aim(c, c.yaw, 0, 0.8, dt); continue; }
      const d = Math.hypot(me.x - c.pos.x, me.z - c.pos.z), T = d / 92, tx = me.x + mv.x * T, tz = me.z + mv.z * T, off = this.aim(c, Math.atan2(tx - c.pos.x, tz - c.pos.z), Math.atan2(me.y - 0.6 - (c.y + 1.8), d), 1.25, dt);
      if (c._cd == null) c._cd = 3; if (c._cd <= 0 && c.sees && off < 0.07 && d > 11 && d < 150 && S && !this.hidden() && !OpenWorld.downing && me.y < d * 0.4 + 4) this.shoot(c, V3(tx + rand(-2.6, 2.6), Math.max(0.3, me.y - 0.8), tz + rand(-2.6, 2.6)), { r: 6.5, dmg: 150, cd: rand(4.2, 6) });
      this.crush(c, dt);
    }
  },
  /* tracks go over things: cars caught under a moving tank get flattened */
  crush(c, dt) { if (c.speed < 1.2) return; for (const o of Traffic.cars) { if (o === c || o.disposed || o.T.tank || Math.hypot(o.pos.x - c.pos.x, o.pos.z - c.pos.z) > (c.T.len + o.T.len) * 0.5) continue; const l = c.local(o.pos), reach = o.T.len * 0.42; if (Math.abs(l.x) > c.T.w / 2 + reach || Math.abs(l.z) > c.T.len / 2 + reach) continue; o._sq = Math.max(0.42, (o._sq || 1) - dt * 0.9); o.baseG.scale.y = o._sq; o.baseG.position.y = -o.T.h / 2; if (!o.wreck) { o.shatter && !o.shattered && o.shatter(); o.hit(1500 * dt, null, { byPlayer: c.driver === 'player' }); } if (Math.random() < dt * 8) Sfx.noise({ type: 'bandpass', freq: 700, q: 0.8, gain: 0.35 * Sfx.distGain(c.pos), dur: 0.16 }); } },
  /* you at the gun: the turret follows the camera, left click fires */
  drive(c, dt) {
    // the camera tips up so the middle of the screen is where the shell goes
    if (Player.enabled) this.tp = clamp((this.tp || 0) - Input.mouse.dy * 0.0021 * (Save.data.settings.sens || 1), -0.2, 0.5); R.camera.rotateX(0.2 + (this.tp || 0)); R.camera.updateMatrixWorld();
    const d = R.camera.getWorldDirection(this._v), o = R.camera.position, start = o.clone().addScaledVector(d, c.T.cam + 1.5); let L = 160; const nb = c.box.noBullet; c.box.noBullet = true; const r = Combat.raycast(start, d, 160); c.box.noBullet = nb; L = r.t; if (d.y < -0.01) L = Math.min(L, (start.y - 0.2) / -d.y); const p = start.addScaledVector(d, L), m = this._w.set(c.pos.x, c.y + 1.9, c.pos.z); this.aimP = p;
    this.aim(c, Math.atan2(p.x - m.x, p.z - m.z), Math.atan2(p.y - m.y, Math.hypot(p.x - m.x, p.z - m.z)), 2.6, dt); this.reticle(true, c);
    if (Input.mouse.l && Player.enabled && !(c._cd > 0) && !UI.menuOpen) { const t = c.root.userData.turret; t.g.updateWorldMatrix(true, true); const mz = this.muzzle(c), f = V3(0, 0, 1).transformDirection(t.gun.matrixWorld), D = Math.max(8, mz.distanceTo(p)); this.shoot(c, mz.clone().addScaledVector(f, D), { r: 7, dmg: 420, cd: 1.5, byMe: true }); }
  },
  reticle(on, c) { if (!this.ret) { if (!on) return; this.ret = h('div', { style: 'position:fixed;left:50%;top:50%;width:54px;height:54px;margin:-27px 0 0 -27px;pointer-events:none;z-index:12' }); this.ret.innerHTML = '<svg viewBox="0 0 54 54" width="54" height="54" fill="none" stroke="#f4f1e6" stroke-width="2"><circle cx="27" cy="27" r="17" opacity=".5"/><circle class="k" cx="27" cy="27" r="17" stroke="#ffd36b" stroke-width="3" stroke-dasharray="107" transform="rotate(-90 27 27)"/><path d="M27 2v9M27 43v9M2 27h9M43 27h9"/><circle cx="27" cy="27" r="1.6" fill="#f4f1e6" stroke="none"/></svg>'; document.body.append(this.ret); } this.ret.hidden = !on; if (on) { const k = clamp(1 - (c._cd || 0) / 1.5, 0, 1); this.ret.querySelector('.k').style.strokeDashoffset = 107 * (1 - k); } },
  /* climbing on and dragging the crew out */
  evict(c) { c.ai = null; c.driver = null; c.setRider(null); c.siren = c.lightsOn = false; c.locked = false; c.parkBrake = true; c._cd = 0; OpenWorld.crime('ram', { copVictim: true }); for (const s of [-1, 1]) { const e = Enemies.add(new Cop('soldier', c.toWorld(s * (c.T.w / 2 + 0.9), -1.5, 0), { yaw: c.yaw, lethal: true, alert: true })); if (e.knockDown) e.knockDown(c.right().multiplyScalar(-s), 3.4, { dur: 2.6, from: c.pos }); } Sfx.noise({ type: 'lowpass', freq: 300, gain: 0.5, dur: 0.2 }); UI.toast('The tank is yours', 'Left click fires. The turret follows your view.', 3600); },
  tick(dt) {
    const S = Wanted.stars; if (S !== this.last) { if (S > this.last && this.TIERS[S]) UI.banner(...this.TIERS[S]); this.last = S; if (S >= 10) this.jetT = 3; }
    const c = OpenWorld.car; if (!(c && c.T.tank)) this.reticle(false);
    const want = S >= 9 ? 2 : S >= 7 ? 1 : 0; if (want && !this.hidden() && !OpenWorld.downing && this.helis.filter(h => !h.dead).length < want && (this.hT = (this.hT == null ? 2 : this.hT) - dt) <= 0) { this.hT = 14; this.spawnHeli(S >= 8); } if (!want) this.hT = 2;
    // stopped time stops all of this too: shells hang in the air
    if (typeof TS !== 'undefined' && TS.frozen) { if (c && c.T.tank && TS.mover()) this.drive(c, 0); return; }
    this.heliTick(dt); this.jetTick(dt); this.tankTick(dt); this.shellTick(dt);
  },
  clear() { for (const h of this.helis) h.m.group.parent && h.m.group.parent.remove(h.m.group); for (const j of this.jets) j.m.group.parent && j.m.group.parent.remove(j.m.group); for (const s of this.shells) s.g.parent && s.g.parent.remove(s.g); this.helis = []; this.jets = []; this.shells = []; this.last = 0; this.hT = 2; this.reticle(false); },
  /* aircraft a bullet can hit */
  ray(o, d) { let b = Infinity, w = null; for (const h of this.helis) if (!h.dead) { const t = raySphere(o, d, h.p.clone().add(V3(0, 1.4, 0)), 2.7); if (t < b) { b = t; w = h; } } return { t: b, h: w }; }
};
/* ---------- wire it in ---------- */
{
  const up = OpenWorld.update; OpenWorld.update = function (dt) { const r = up.apply(this, arguments); if (Game.mode === this && this.W) { try { if (OCHeat.W !== this.W) { OCHeat.clear(); OCHeat.W = this.W; } OCHeat.tick(dt); } catch (e) { if (!OCHeat._w) { OCHeat._w = true; console.error(e); } } } return r; };
  const xt = OpenWorld.exit; OpenWorld.exit = function () { OCHeat.clear(); OCHeat.W = null; return xt.apply(this, arguments); };
  const dn = OpenWorld.down; OpenWorld.down = async function () { const r = await dn.apply(this, arguments); OCHeat.clear(); return r; };
  const ps = OpenWorld.playerShot; OpenWorld.playerShot = function (o, d, dmg, muzzle, base) { if (OCHeat.helis.length) { const q = OCHeat.ray(o, d); if (q.h && q.t < Combat.raycast(o, d, 260).t) { const p = o.clone().addScaledVector(d, q.t); FX.tracer(muzzle, p); FX.impact(p, d); OCHeat.heliHurt(q.h, dmg); return; } } return ps.apply(this, arguments); };
  const bl = OpenWorld.blast; OpenWorld.blast = function (p, r, dmg, by) { const x = bl.apply(this, arguments); if (by) for (const h of OCHeat.helis) if (!h.dead && h.p.distanceTo(p) < r + 2.5) OCHeat.heliHurt(h, dmg * 2.5); return x; };
  const fo = OpenWorld.footOptions; OpenWorld.footOptions = function () {
    if (!OCHeat.hidden()) for (const c of Traffic.cars) if (c.T.tank && !c.wreck && !c.disposed && c.driver === 'cop' && c.speed < 4 && Math.hypot(c.pos.x - Player.pos.x, c.pos.z - Player.pos.z) < 7) { const l = c.local(Player.pos); if (Math.abs(l.x) < c.T.w / 2 + 1.3 && Math.abs(l.z) < c.T.len / 2 + 1.3) return { id: 'tk' + c.id, text: 'Throw the crew out of the tank', hold: 2.4, at: c.toWorld(0, 0, 1.9), fn: () => OCHeat.evict(c) }; }
    return fo.apply(this, arguments);
  };
  // armour: rounds bounce off, only heavy hits count, and you barely feel it inside
  const ch = Car.prototype.hit; Car.prototype.hit = function (dmg, p, o = {}) { if (this.T.tank) { if (o.bullet) { dmg *= 0.06; o = { byPlayer: o.byPlayer }; } else if (o.spikes) return; else if (!(dmg > 200)) dmg *= 0.25; if (o.byPlayer) { this.lastHitByPlayer = true; this.touched = true; } if (this.wreck) return; this.hp -= dmg; if (this.hp <= 0) this.explode(o.byPlayer); else if (this.hp < this.T.hp * 0.2 && !this.fireT && o.byPlayer !== undefined && this.driver !== 'player') this.ignite(); if (this.ai && this.ai.onHit) this.ai.onHit(o); return; } return ch.call(this, dmg, p, o); };
  for (const k of ['blowTire', 'shatter']) { const f = Car.prototype[k]; if (f) Car.prototype[k] = function () { return this.T.tank ? undefined : f.apply(this, arguments); }; }
  const da = Car.prototype.dentAt; if (da) Car.prototype.dentAt = function (x, y, z, dx, dz, k) { return this.T.tank ? undefined : da.apply(this, arguments); };
  const ht = Combat.hurtTarget; Combat.hurtTarget = function (T, d, from) { const c = Game.mode === OpenWorld && OpenWorld.car; return ht.call(this, T, T && T.local && c && c.T.tank ? d * 0.12 : d, from); };
  // ten stars on the HUD: the second five only show up once you've earned them
  const hi = OWHud.init; OWHud.init = function () { const fresh = !this.el; hi.apply(this, arguments); if (fresh && this.starsEl) { document.head.append(h('style', {}, '#owHud .stars.x10{gap:1px}#owHud .stars.x10 i{width:23px;height:23px}#owHud .stars.x10 i svg{width:23px;height:23px}#owHud .stars i.hot.on{color:#ff5a45;filter:drop-shadow(0 0 7px #ff4a2acc)}')); for (let i = 0; i < 5; i++) { const s = h('i', { class: 'hot', hidden: true }); s.innerHTML = Icon.svg('star', 30, 'currentColor', { style: 'display:block' }); this.starsEl.append(s); } } };
  const hu = OWHud.update; OWHud.update = function () { const r = hu.apply(this, arguments); if (this.starsEl && this.starsEl.children.length > 5) { const S = Wanted.stars, big = S > 5; this.starsEl.classList.toggle('x10', big); for (let i = 5; i < 10; i++) { const s = this.starsEl.children[i]; s.hidden = !big; s.style.display = big ? 'block' : 'none'; s.classList.toggle('on', i < S); } } return r; };
  const od = OWHud.driving; OWHud.driving = function (car) { const r = od.apply(this, arguments); if (this.speedEl) { const k = this.speedEl.querySelector('.keys'); if (car && car.T && car.T.tank && k) { this._k0 = this._k0 || k.textContent; k.textContent = 'W/S drive · A/D steer · Mouse aims the gun · Left click fires · E get out'; } else if (car && k && this._k0 && !car.isCraft) k.textContent = this._k0; } return r; };
}
