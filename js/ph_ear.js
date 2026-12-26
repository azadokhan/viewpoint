'use strict';
/* ph_ear.js: makes sure that there is something to hear. A tablet keeps a game quiet when it is in silent mode, when you come back from another app, and until the first real tap; some previews do
   not allow sound files at all. So: tell the system that this is a game with sound; keep a track of pure silence running next to it (that is what opens the loud channel on many tablets); wake the
   sound on every tap until it really runs; if it will not wake, build it again from nothing; and if the music may not play as a file, unpack it and play it as plain sound data. */
class PHTape { /* the same face as an audio element, made of plain sound data */
  constructor(g) { this.g = g; this.at = 0; this.t0 = 0; this.paused = true; this.s = null; this.n = null; this.volume = 1; }
  addEventListener(k, f) { f(); }
  set src(u) { this.pause(); this.at = 0; this.n = Object.keys(PHMusic.url).find(k => PHMusic.url[k] === u) || null; }
  get currentTime() { return this.s ? this.at + (Sfx.ctx.currentTime - this.t0) : this.at; }
  set currentTime(v) { const on = !!this.s; this.halt(); this.at = v; if (on) this.go(); }
  halt() { if (!this.s) return; this.at = this.currentTime; try { this.s.stop(); this.s.disconnect(); } catch (e) { } this.s = null; }
  go() { const A = Sfx.ctx, s = A.createBufferSource(); s.buffer = this.b; s.connect(this.g); s.start(0, Math.min(this.at, this.b.duration - 0.05)); this.t0 = A.currentTime; this.s = s; }
  pause() { this.paused = true; this.halt(); }
  play() { this.paused = false; const n = this.n; if (!n) return Promise.resolve(); return PHTape.unpack(n).then(b => { if (this.paused || this.n !== n || this.s) return; this.b = b; this.go(); }); }
  static unpack(n) {
    const M = this.M || (this.M = new Map()); if (M.has(n)) { const p = M.get(n); M.delete(n); M.set(n, p); return p; }
    const p = PHMusic.bl[n].arrayBuffer().then(a => new Promise((ok, no) => { let C; try { C = new OfflineAudioContext(1, 1, 24000); } catch (e) { C = Sfx.ctx; } const k = C.decodeAudioData(a, ok, no); if (k && k.catch) k.catch(() => { }); })); M.set(n, p); p.catch(() => M.delete(n)); while (M.size > 3) M.delete(M.keys().next().value); return p;
  }
}
const PHEar = {
  el: null, st: null, away: 0, last: -1, bad: 0, tries: 0, chip: null, mq: 0, mt: 0,
  type() { try { const s = navigator.audioSession; if (s && s.type !== 'playback') s.type = 'playback'; } catch (e) { } },
  /* a short sound as text: `quiet` seconds of nothing and then, if f is given, a note */
  wav(quiet, f = 0, len = 0) {
    const r = 22050, n = r * (quiet + len) | 0, a = new Uint8Array(44 + n * 2), d = new DataView(a.buffer), w = (o, s) => { for (let i = 0; i < s.length; i++) a[o + i] = s.charCodeAt(i); }; w(0, 'RIFF'); d.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, r, true); d.setUint32(28, r * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); w(36, 'data'); d.setUint32(40, n * 2, true);
    if (f) for (let i = quiet * r | 0; i < n; i++) { const t = i / r - quiet; d.setInt16(44 + i * 2, Math.sin(t * f * TAU) * Math.min(1, t * 60) * Math.exp(-t * 5) * 15000, true); } let b = ''; for (let i = 0; i < a.length; i += 8192) b += String.fromCharCode.apply(null, a.subarray(i, i + 8192)); return 'data:audio/wav;base64,' + btoa(b);
  },
  hold() {
    if (!SL_TOUCH) return; let e = this.el; if (!e) { e = this.el = document.createElement('audio'); e.loop = true; e.preload = 'auto'; e.title = 'VIEWPOINT'; e.setAttribute('playsinline', ''); e.setAttribute('x-webkit-airplay', 'deny'); try { e.disableRemotePlayback = true; } catch (x) { } e.addEventListener('error', () => this.live()); e.src = this.wav(2); }
    if (e.paused) { const k = e.play(); k && k.catch(x => { if (x && x.name === 'NotSupportedError') this.live(); }); }
  },
  /* sound files are not allowed here: the same silence as a live stream */
  live() { const A = Sfx.ctx, e = this.el; if (!A || !e || this.st === A || !A.createMediaStreamDestination) return; try { this.st = A; const d = A.createMediaStreamDestination(), o = A.createOscillator(), g = A.createGain(); g.gain.value = 0; o.connect(g); g.connect(d); o.start(); e.removeAttribute('src'); e.srcObject = d.stream; const k = e.play(); k && k.catch(() => { }); } catch (x) { } },
  wake() {
    if (document.hidden) return; this.type(); const had = Sfx.ctx; Sfx.init(); const A = Sfx.ctx; if (!A) return; this.hold();
    if (A !== had) { try { const s = A.createBufferSource(); s.buffer = A.createBuffer(1, 1, 22050); s.connect(A.destination); s.start(0); } catch (e) { } }
    if (A.state === 'running' && !this.away && this.bad < 3) return; if (this.bad >= 3 && performance.now() - (this.tT || 0) > 600) { this.tT = performance.now(); if (++this.tries > 2) { this.tries = 0; return this.again(); } }
    const up = () => { if (A.state === 'running' || A !== Sfx.ctx || document.hidden) return; try { const k = A.resume(); k && k.catch(() => { }); } catch (e) { } }, lie = A.state === 'running'; this.away = 0; if (lie) { try { const k = A.suspend(); k && k.then(up, up); } catch (e) { } } else up(); setTimeout(up, 320);
  },
  /* it will not wake up: a new one, and everything that hummed along with the old one starts again */
  again() {
    const old = Sfx.ctx; for (const p of PHMusic.P) try { p.el.pause(); } catch (e) { } for (const k of ['eng', 'sir', 'rot']) if (OpenWorld[k]) { try { OpenWorld[k].stop(); } catch (e) { } OpenWorld[k] = null; }
    PHMusic.P = []; PHMusic.cur = PHMusic.want = null; PHMusic.ready = false; PHSound.N = {}; PHSound.V = []; SLWind.g = null; TSfx.bus = null; Realism.rainSnd = null; Sfx.ctx = Sfx.master = null; this.bad = 0; this.last = -1; this.st = null; Sfx.init(); if (this.el && this.el.srcObject) this.live(); PHMusic.open(); try { const k = old && old.close(); k && k.catch(() => { }); } catch (e) { }
  },
  tick() {
    const A = Sfx.ctx; if (!A || document.hidden) return; const t = A.currentTime, ok = A.state === 'running' && t > this.last + 0.01; this.last = t; if (ok) this.bad = this.tries = 0; else this.bad++; this.show(this.bad >= 4 && Game.mode === OpenWorld && !!Game.fps);
    // the music says that it plays; is there anything in it?
    const M = PHMusic, c = M.cur; if (ok && !M.soft && !M.heard && c && c.n && c.an && !c.el.paused) try { const d = this.buf || (this.buf = new Float32Array(256)); c.an.getFloatTimeDomainData(d); let x = 0; for (const v of d) x = Math.max(x, Math.abs(v)); if (x > 1e-5) { M.heard = 1; for (const p of M.P) if (p.an) { p.an.disconnect(); p.an = null; } } else { const q = c.el.currentTime; if (q > 4 && q > this.mt) this.mq++; this.mt = q; if (this.mq > 6) M.softly(); } } catch (e) { M.heard = 1; }
  },
  show(on) { if (!on && !this.chip) return; let e = this.chip; if (!e) { e = this.chip = h('button', { id: 'phear', hidden: true }, 'Tap for sound'); document.body.append(e); } if (e.hidden === on) e.hidden = !on; },
  /* Settings: one note from the game, one from the page itself */
  test(out) { this.wake(); setTimeout(() => Sfx.tone({ freq: 392, type: 'triangle', gain: 0.8, dur: 0.6 }), 60); try { const e = this.bell || (this.bell = new Audio(this.wav(0.8, 784, 0.8))); e.currentTime = 0; const k = e.play(); k && k.catch(() => { }); } catch (e) { } const A = Sfx.ctx; setTimeout(() => { out.textContent = `Two notes: all good. Only the high one: turn off silent mode on your ${SL_TOUCH ? 'tablet' : 'computer'}. Nothing: turn the volume up. (${A ? A.state : 'no sound here'}${PHMusic.soft ? ', unpacked' : ''})`; }, 1700); }
};
{
  PHEar.type(); for (const e of ['touchend', 'pointerup', 'click', 'keydown', 'mousedown', 'touchstart']) addEventListener(e, () => PHEar.wake(), { capture: true, passive: true });
  const back = () => { if (document.hidden) { PHEar.away = 1; if (PHEar.el) PHEar.el.pause(); return; } PHEar.last = -1; const A = Sfx.ctx; if (A && A.state !== 'running') try { const k = A.resume(); k && k.catch(() => { }); } catch (e) { } }; document.addEventListener('visibilitychange', back); addEventListener('pageshow', back); addEventListener('focus', back);
  setInterval(() => PHEar.tick(), 400);
  // a file that is not allowed to play: from now on the music is unpacked
  PHMusic.softly = function () { if (this.soft) return; this.soft = 1; for (const p of this.P) { try { p.el.pause(); } catch (e) { } p.an = null; } this.P = []; this.cur = this.want = null; this.hold = 0; this.open(); };
  document.addEventListener('securitypolicyviolation', e => { if (/media/.test(e.effectiveDirective || e.violatedDirective || '')) { PHMusic.softly(); PHEar.live(); } });
  const s0 = SLMenu.pSettings; SLMenu.pSettings = function (pg) { const r = s0.apply(this, arguments), L = [...pg.querySelectorAll('.st1')], v = L.filter(e => /^(Volume|Music)/.test((e.querySelector('b') || {}).textContent || '')).pop(), out = h('span', {}, 'You should hear two notes, a low one and a high one.'), row = h('div', { class: 'st1' }, h('div', {}, h('b', {}, 'Test the sound'), out), h('div', { class: 'look' }, h('button', { onclick: () => PHEar.test(out) }, 'Play'))); if (v) v.after(row); else pg.append(row); return r; };
  document.head.append(h('style', {}, '#phear{position:fixed;left:50%;top:max(12px,env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:9500;border:0;border-radius:999px;padding:11px 20px;font:600 15px var(--ui,system-ui);color:#17181b;background:#ffd34d;box-shadow:0 4px 16px #0008}#phear[hidden]{display:none}'));
}
/* one of everything: what was made up before there were recordings goes quiet as soon as the recording is there, and the music makes room when somebody whistles */
{
  const w0 = SLWind.tick; SLWind.tick = function () { if (!PHSound.L.wind) return w0.apply(this, arguments); if (this.g && this.off !== this.g) { this.off = this.g; this.g.gain.cancelScheduledValues(0); this.g.gain.setTargetAtTime(0, Sfx.ctx.currentTime, 0.2); } };
  const a0 = OpenWorld.audio; OpenWorld.audio = function () { const c = this.car; if (!c || !PHSound.L.engine) return a0.apply(this, arguments); this.car = null; try { return a0.apply(this, arguments); } finally { this.car = c; } };
  const r0 = Realism.rainSound; Realism.rainSound = function () { if (PHSound.L.rain) return this.stopRainSnd(); return r0.apply(this, arguments); };
  const s0 = Destruct.screech; Destruct.screech = function () { if (!PHSound.L.tyre) return s0.apply(this, arguments); if (this.scr && !this.scr.off) { this.scr.off = 1; this.silence(); } };
  const am = Sfx.ambience; Sfx.ambience = function (k) { return am.call(this, k === 'outdoor' ? null : k); };
  const tn = PHDay.tune; PHDay.tune = function (p = 'sohb', d = 0, st = 0.3) { PHMusic.lowT = Math.max(PHMusic.lowT, d + String(p).length * st * 4.6 + 0.8); return tn.apply(this, arguments); };
  const wh = PHTale.whistle; PHTale.whistle = function () { PHMusic.lowT = Math.max(PHMusic.lowT, 2.4); return wh.apply(this, arguments); };
}
/* nothing runs behind the title until the button is pressed */
{ const f = Game.frame; Game.frame = function () { if (SLTitle.hold) return; return f.apply(this, arguments); }; const r = R.render; R.render = function () { if (SLTitle.hold) return; return r.apply(this, arguments); }; }
