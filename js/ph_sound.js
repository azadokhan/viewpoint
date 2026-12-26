'use strict';
/* ph_sound.js: real recordings in place of the made-up noises: feet on what you stand on, hands, cloth, the line, wind that rises with speed, blows, cars, and the city around you.
   The recordings are in ph_sounddata.js (who made them: CREDITS_AUDIO.md). They are unpacked one at a time after the first touch; until one is ready the old made-up sound plays. */
const PHSound = {
  B: {}, L: {}, V: [], N: {}, last: {}, want: {}, q: null, busy: false, quiet: 0, amb: 0, T: 0, wait: 0, max: SL_TOUCH ? 16 : 26, n: 0,
  warn(e) { if (!this._w) { this._w = 1; console.error(e); } },
  /* unpacking: what you hear first comes first, never more than one at a time */
  feed(dt) {
    const A = Sfx.ctx; if (!A || typeof PHSoundData === 'undefined') return; if (!this.q) { const S = PHSoundData.shots, o = ['conc', 'shoot', 'let', 'landL', 'swish', 'click', 'taut', 'landH', 'grass', 'gravel', 'cloth', 'punch', 'hand']; this.q = []; for (const k of o.concat(Object.keys(S).filter(k => !o.includes(k)))) (S[k] || []).forEach((b, i) => this.q.push([k, i])); const l = ['wind', 'city', 'flap', 'day', 'engine', 'crowd', 'sea', 'night', 'rain', 'tyre'].filter(k => PHSoundData.loops[k]).map(k => [k, -1]); this.q.splice(14, 0, l[0], l[1]); this.q.push(...l.slice(2)); }
    if (this.busy || !this.q.length || (this.wait -= dt) > 0) return; this.busy = true; const [k, i] = this.q.shift(), src = i < 0 ? PHSoundData.loops[k][1] : PHSoundData.shots[k][i], bin = atob(src), u = new Uint8Array(bin.length); for (let j = 0; j < bin.length; j++) u[j] = bin.charCodeAt(j);
    const done = b => { this.busy = false; this.wait = 0.04; if (!b) return; this.n++; if (i < 0) { this.L[k] = { b, len: PHSoundData.loops[k][0] }; PHSoundData.loops[k][1] = ''; return; } const d = b.getChannelData(0); let j = 0; while (j < d.length && Math.abs(d[j]) < 0.02) j++; (this.B[k] = this.B[k] || []).push({ b, o: Math.max(0, j / b.sampleRate - 0.002) }); PHSoundData.shots[k][i] = ''; };
    try { const p = A.decodeAudioData(u.buffer, done, () => done(null)); if (p && p.catch) p.catch(() => { }); } catch (e) { done(null); this.warn(e); }
  },
  has(k) { return !!(this.B[k] && this.B[k].length); },
  /* one sound. g = how loud, pos = where in the world (none: at your ears), rate = pitch */
  play(k, g = 1, pos, rate = 1, delay = 0) {
    const A = Sfx.ctx, S = this.B[k]; if (!A || !S || !S.length || A.state !== 'running') return false; let pan = 0, far = 0;
    if (pos) { const c = R.camera, m = c.matrixWorld.elements, x = pos.x - c.position.x, y = pos.y - c.position.y, z = pos.z - c.position.z; far = Math.hypot(x, y, z); if (far > 85) return true; g *= 4.5 / (4.5 + Math.max(0, far - 4.5)) * clamp((85 - far) / 25, 0, 1); pan = clamp((x * m[0] + y * m[1] + z * m[2]) / Math.max(3, far), -1, 1) * 0.75; }
    if (g < 0.004) return true; const t = A.currentTime + delay; this.V = this.V.filter(v => v.end > t - delay); if (this.V.length >= this.max) { let q = this.V[0]; for (const v of this.V) if (v.g < q.g) q = v; if (q.g >= g) return true; try { q.s.stop(); } catch (e) { } this.V.splice(this.V.indexOf(q), 1); }
    let i = Math.random() * S.length | 0; if (S.length > 1 && i === this.last[k]) i = (i + 1) % S.length; this.last[k] = i; const T = S[i], s = A.createBufferSource(), a = A.createGain(); s.buffer = T.b; s.playbackRate.value = rate * rand(0.95, 1.05); a.gain.value = g * rand(0.88, 1.06); let o = s;
    if (far > 14) { const f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.max(900, 13000 * Math.exp(-far / 28)); o.connect(f); o = f; } o.connect(a); o = a; if (Math.abs(pan) > 0.05 && A.createStereoPanner) { const p = A.createStereoPanner(); p.pan.value = pan; o.connect(p); o = p; } o.connect(Sfx.master); s.start(t, T.o); this.V.push({ s, g, end: t + T.b.duration / rate }); return true;
  },
  /* a loop that never ends: it is stitched inside the repeated part, so there is no gap on any phone */
  loop(k) { const A = Sfx.ctx; if (this.N[k]) return this.N[k]; const D = this.L[k]; if (!A || !D) return null; const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = D.b; s.loop = true; s.loopStart = PHSoundData.pad; s.loopEnd = PHSoundData.pad + D.len; f.type = 'lowpass'; f.frequency.value = 16000; g.gain.value = 0; s.connect(f); f.connect(g); let p = null; if (A.createStereoPanner) { p = A.createStereoPanner(); g.connect(p); p.connect(Sfx.master); } else g.connect(Sfx.master); s.start(0, PHSoundData.pad + Math.random() * D.len * 0.9); return this.N[k] = { s, f, g, p, v: 0 }; },
  set(k, v, o = {}) { const n = v > 0.0005 || this.N[k] ? this.loop(k) : null; if (!n) return; const t = Sfx.ctx.currentTime, c = o.k || 0.35; if (Math.abs(n.v - v) > 0.0008) { n.g.gain.setTargetAtTime(v, t, c); n.v = v; } if (o.f) n.f.frequency.setTargetAtTime(o.f, t, c); if (o.r) n.s.playbackRate.setTargetAtTime(o.r, t, c); if (o.p != null && n.p) n.p.pan.setTargetAtTime(o.p, t, c); },
  /* what is under your feet */
  under() {
    const P = Player.pos; if (Inside && Inside.cur) return 'wood'; if (P.y < 1.5) { const k = SOMAP.kind(P.x, P.z); if (k === 'park') return 'grass'; if (k === 'beach' || k === 'sand') return 'gravel'; const s = FlyEnv.surf(P.x, P.z, P.y + 0.5); if (s && s.water) return 'wood'; return 'conc'; }
    const h = vpRay(V3(P.x, P.y + 0.4, P.z), V3(0, -1, 0), 1.2), b = h && h.b; if (b) { const w = b.max.x - b.min.x, d = b.max.z - b.min.z, t = b.max.y - b.min.y; if (b.car || (t < 0.35 && Math.min(w, d) < 2.2)) return 'metal'; if (Math.min(w, d) > 7 && P.y > 4) return 'gravel'; } return 'conc';
  },
  foot(run) { const c = Crouch.on ? 0.3 : 1, k = this.under(), g = (0.13 + 0.2 * run) * c; this.play(k === 'conc' && run < 0.5 ? 'walk' : k, g, null, run < 0.5 ? 0.96 : 1); if (run > 0.7 && Math.random() < 0.35) this.play('cloth', 0.09 * c); if (typeof Realism !== 'undefined' && Realism.wet > 0.35 && k === 'conc') this.play('water', 0.12 * Realism.wet * c); },
  land(f) { const g = this.under(), soft = g === 'grass'; if (f < 2.5) return; if (f < 11) this.play(soft ? 'landG' : 'landL', clamp(f / 17, 0.18, 0.6)); else { this.play('landH', clamp(f / 32, 0.42, 0.95), null, soft ? 0.88 : 1); if (soft) this.play('landG', 0.4); if (g === 'metal') this.play('metalHit', 0.22, null, 0.8); } if (f > 6) this.play('gear', clamp(f / 60, 0.1, 0.32), null, 1, 0.05); },
  /* old noises the game makes in the middle of something else, told apart by their shape, and the recording each one becomes */
  MAP: {
    'lowpass:500:0.04': o => PHSound.touchWall(0.3), 'lowpass:420:0.09': () => { PHSound.play('hand', 0.42); PHSound.play('cloth', 0.24); }, 'lowpass:520:0.07': () => { PHSound.play('hand', 0.5); PHSound.play('cloth', 0.3); }, 'lowpass:900:0.4': () => { PHSound.play('gravel', 0.3, null, 0.8); PHSound.play('cloth', 0.35, null, 0.85); },
    'lowpass:380:0.1': () => PHSound.land(9), 'lowpass:520:0.1': () => { PHSound.play('conc', 0.4); PHSound.play('cloth', 0.3); }, 'bandpass:900:0.18': () => { PHSound.play('cloth', 0.4); PHSound.play('swish', 0.2, null, 1.15); }, 'bandpass:900:0.2': o => PHSound.play('water', 0.35), 'lowpass:260:0.12': o => PHSound.play('fall', o.gain * 2.2), 'bandpass:700:0.1': o => PHSound.play('swish', o.gain * 2.6, null, 1.1), 'bandpass:1400:0.12': () => PHSound.play('swish', 0.28, null, 1.25), 'lowpass:300:0.08': () => PHSound.play('block', 0.4), 'lowpass:900:0.18': () => PHSound.play('crash', 0.3, null, 1.3)
  },
  touchWall(g) { const P = Player.pos, n = VPM.n; let gl = false; if (n && VPM.mode) { const h = vpRay(V3(P.x, P.y + 1.5, P.z), V3(-n.x, 0, -n.z), 1.4); gl = !!(h && h.b && h.b.glass); } this.play(gl ? 'glassHand' : 'hand', g); },
  /* run the old code with its made-up noise switched off, then play the recording */
  over(o, name, need, fn) { const f0 = o && o[name]; if (!f0) return; const S = this; o[name] = function () { if (!S.has(need)) return f0.apply(this, arguments); const st = fn.length > 2 ? { t: Snap.t, g: Player.onGround, y: Player.vel.y } : null; S.quiet++; let r; try { r = f0.apply(this, arguments); } finally { S.quiet--; } try { fn.call(this, arguments, r, st); } catch (e) { S.warn(e); } return r; }; },
  sfx(name, need, fn) { const f0 = Sfx[name]; if (!f0) return; const S = this; Sfx[name] = function () { if (S.quiet) return; if (!S.has(need)) return f0.apply(this, arguments); return fn.apply(this, arguments); }; },
  /* the air: city, people, sea, rain, night, and wind that grows with how fast you move */
  tick(dt) {
    this.feed(dt); if (!Sfx.ctx || (this.T -= dt) > 0) return; this.T = 0.1; const W = this.want, on = Game.mode === OpenWorld && Game.fps && !document.hidden && Snap.live(), ins = Inside && Inside.cur, out = on && !ins ? 1 : 0; let sp = 0; if (on && !ins && !Player.onGround) sp = (VPM.kin ? VPM.cv : Player.vel).length();
    const u = smooth(clamp((sp - 5) / 32, 0, 1)), w0 = clamp((W.wind || 0) / 0.18, 0, 1); this.sp = damp(this.sp || 0, u, u > (this.sp || 0) ? 3.2 : 2, 0.1); const s = this.sp;
    this.set('wind', out * (0.05 + 0.24 * w0 + 0.95 * s), { f: 900 + 1400 * w0 + 9000 * s, r: 0.92 + 0.42 * s, k: 0.14 }); this.set('flap', out * 0.5 * clamp((s - 0.3) / 0.7, 0, 1), { r: 0.85 + 0.5 * s, k: 0.12 });
    const c = clamp((W.rumble || 0) / 0.24, 0, 1), r = clamp((W.road || 0) / 0.05, 0, 1), up = clamp((Player.pos.y - 2) / 70, 0, 1), rain = out * clamp(Realism.rainAmt != null ? Realism.rainAmt : Realism.raining || 0, 0, 1); this.set('city', ins ? 0.07 : 0.42 * c, { f: ins ? 500 : lerp(9000, 1500, up), k: 0.6 }); this.set('day', out * 0.3 * r, { f: lerp(9000, 2500, up), k: 0.6 }); this.set('crowd', out * clamp((W.crowd || 0) / 0.075, 0, 1) * 0.42, { k: 0.5 }); this.set('sea', out * clamp((W.sea || 0) / 0.2, 0, 1) * 0.6, { k: 0.6 }); this.set('rain', rain * 0.6, { k: 0.8 });
    const dark = 1 - SOU.uDay.value, kd = out ? SOMAP.kind(Player.pos.x, Player.pos.z) : ''; this.set('night', out * clamp((dark - 0.6) / 0.4, 0, 1) * (kd === 'park' || kd === 'house' ? 0.24 : 0.04) * (1 - up) * (1 - rain), { k: 1 }); this.cars(out);
  },
  /* the nearest moving car has an engine, and tyres when it brakes hard */
  cars(out) { let b = null, bd = 34, c = R.camera; if (out && !this.mine()) for (const k of Traffic.cars) { if (k.disposed || k.wreck || !k.group || !k.group.visible) continue; const d = k.pos.distanceTo(c.position); if (d < bd) { bd = d; b = k; } } const me = this.mine(), q = me || b; if (!q) { this.set('engine', 0, { k: 0.3 }); this.set('tyre', 0, { k: 0.15 }); return; } const v = Math.abs(q.speed || q.vf || 0), m = c.matrixWorld.elements, x = q.pos.x - c.position.x, z = q.pos.z - c.position.z, d = me ? 0 : bd, dv = (this.v1 || 0) - v, same = this.v0 === q; this.v0 = q; this.v1 = v; this.set('engine', (me ? 0.42 : 0.34) * (v < 0.3 ? 0.45 : 1) * 5 / (5 + d) * clamp((34 - d) / 10, 0, 1), { r: clamp(0.62 + v * 0.032, 0.6, 1.7), f: me ? 5200 : Math.max(900, 5200 * Math.exp(-d / 26)), p: me ? 0 : clamp((x * m[0] + z * m[2]) / Math.max(4, d), -1, 1) * 0.7, k: 0.16 }); this.set('tyre', same && dv > 1.1 && v > 2 ? 0.3 * 5 / (5 + d) : 0, { k: 0.08 }); },
  mine() { return OpenWorld.car && !OpenWorld.car.wreck ? OpenWorld.car : null; }
};
{
  const S = PHSound, n0 = Sfx.noise, t0 = Sfx.tone;
  Sfx.noise = function (o) { if (S.quiet || !o) return; if (Game.mode === OpenWorld && S.n > 12) { const f = S.MAP[(o.type || 'lowpass') + ':' + o.freq + ':' + o.dur]; if (f && f(o) !== null) return; } return n0.apply(this, arguments); };
  Sfx.tone = function (o) { if (S.quiet) return; if (S.amb && o) { if (o.gain === 0.014 && S.has('bird')) { if (S.amb < 2) { S.amb = 2; S.play('bird', 0.16 * rand(0.5, 1), null, rand(0.94, 1.08)); } return; } if (o.gain === 0.006 && S.L.night) return; } return t0.apply(this, arguments); };
  S.sfx('punch', 'punch', p => S.play('punch', 0.8, p)); S.sfx('flesh', 'punch', p => S.play('punch', 0.45, p)); S.sfx('hurt', 'punchH', () => { S.play('punchH', 0.6); S.play('cloth', 0.3); }); S.sfx('whoosh', 'swish', () => S.play('swish', 0.42)); S.sfx('glass', 'glass', p => S.play('glass', 0.9, p)); S.sfx('click', 'click', () => S.play('click', 0.5)); S.sfx('hover', 'click', () => S.play('click', 0.16, null, 1.2)); S.sfx('land', 'landL', () => S.play('landL', 0.4)); S.sfx('boom', 'landH', p => { S.play('landH', 1, p, 0.74); S.play('crash', 0.5, p, 0.7); });
  S.over(VPM, 'foot', 'conc', a => { if (Player.onGround) S.foot(clamp(a[0] || 0, 0, 1)); });
  S.over(Snap, 'touch', 'landL', a => S.land(-a[0].y));
  S.over(PHSwing, 'snd', 'shoot', () => { S.play('shoot', 0.20); });
  S.over(PHSwing, 'latch', 'taut', () => { S.play('taut', 0.34); S.play('cloth', 0.22, null, 1.1, 0.04); });
  S.over(PHSwing, 'letGo', 'let', (a, r, st) => { if (st.t < 0.12) return; S.play('let', 0.5); S.play('swish', 0.3, null, 0.92, 0.03); });
  S.over(PHSwing, 'launch', 'swish', (a, r, st) => { if (Player.onGround) return; S.play('swish', 0.5); S.play('conc', 0.45); S.play('cloth', 0.35); });
  S.over(VPFight, 'spark', 'punch', a => { const p = a[0], k = a[1], ok = a[2], act = VPFight.act, big = k !== 'light' && k !== 'air'; if (!ok) S.play('block', 0.85, p); else S.play(act && /kick|knee|spin/.test(act.n) ? 'kick' : big ? 'punchH' : 'punch', big ? 1 : 0.85, p); });
  S.over(VPFight, 'slamLand', 'landH', () => { S.play('landH', 1, null, 0.86); S.play('gear', 0.35, null, 1, 0.05); });
  const set = VPAmb.set; VPAmb.set = function (k, v, f) { S.want[k] = v; const L = S.L, real = L.city && L.wind && ({ rumble: L.city, road: L.day, wind: L.wind, sea: L.sea, crowd: L.crowd, crowd2: L.crowd }[k]); return set.call(this, k, real ? 0 : v, f); };
  const at = VPAmb.tick; VPAmb.tick = function () { S.amb = 1; try { return at.apply(this, arguments); } finally { S.amb = 0; } };
  const fr = Game.frame; Game.frame = function (dt) { const r = fr.apply(this, arguments); try { S.tick(dt || 0.016); } catch (e) { S.warn(e); } return r; };
}
