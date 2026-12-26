'use strict';
/* ph_music.js: the recorded music. Eight pieces, one for each kind of moment: walking by day, walking by night, swinging, hiding, a fight, a chapter opening, a sad minute, the end.
   VPScore.mood still decides what is going on; this file plays the piece that belongs to it. One song at a time: the next one waits until the last one has gone. Each piece is streamed by an audio element, so a long song costs
   no memory, and loops on a bar line: the end and the start overlap for a moment, so there is no gap to hear. CREDITS_MUSIC.md says who wrote what. */
const PHMusic = {
  /* L: where the loop closes, x: how long end and start overlap, g: level, by: who to thank */
  T: {
    day: { L: 84.726, x: 3, g: 0.62, t: 'Clear Air', by: 'Kevin MacLeod' },
    night: { L: 79.468, x: 2.4, g: 0.66, t: 'Eclipse', by: 'Scott Buckley' },
    swing: { L: 71.744, x: 2, g: 0.8, t: 'Discovery', by: 'Scott Buckley' },
    fight: { L: 45.735, x: 1.6, g: 0.85, t: 'Movement Proposition', by: 'Kevin MacLeod' },
    hide: { L: 67.491, x: 3, g: 0.7, t: 'Intervention', by: 'Scott Buckley' },
    open: { L: 38.419, x: 3, g: 0.8, t: 'Sanctuary', by: 'Scott Buckley' },
    sad: { L: 84, x: 4, g: 0.8, t: 'Moonlight', by: 'Scott Buckley' },
    end: { L: 48.034, x: 3, g: 0.8, t: 'Felicity', by: 'Scott Buckley' }
  },
  /* fade in, fade out, in seconds: a fight cuts in, a walk drifts in. lat: how long a player needs to make its first sound, lowT: somebody is whistling, make room */
  IN: { fight: 0.3, swing: 1.4, open: 0.8, sad: 1.6 }, OUT: { fight: 1.2, swing: 1.5 }, lat: 0.06, lowT: 0,
  P: [], url: {}, bl: {}, at: {}, cur: null, want: null, hold: 0, cueT: 0, cueN: null, ready: false,
  blob(n) {
    if (this.url[n]) return this.url[n]; const s = typeof PHMUSIC_DATA !== 'undefined' && PHMUSIC_DATA[n]; if (!s) return null;
    const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); PHMUSIC_DATA[n] = null; return this.url[n] = URL.createObjectURL(this.bl[n] = new Blob([a], { type: 'audio/mpeg' }));
  },
  /* phones only let a player start after a touch, so the four players are opened by the first one, with a moment of silence */
  quiet() { const n = 800, a = new Uint8Array(44 + n).fill(128), d = new DataView(a.buffer), w = (o, s) => { for (let i = 0; i < s.length; i++) a[o + i] = s.charCodeAt(i); }; w(0, 'RIFF'); d.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 8000, true); d.setUint32(28, 8000, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true); w(36, 'data'); d.setUint32(40, n, true); return URL.createObjectURL(new Blob([a], { type: 'audio/wav' })); },
  open() {
    const A = Sfx.ctx; if (!A) return; if (this.soft) { if (!this.P.length) for (let i = 0; i < 4; i++) { const g = A.createGain(); g.gain.value = 0; g.connect(Sfx.master); this.P.push({ el: new PHTape(g), g, n: null, v: 0, to: 0, r: 1, ok: true }); } this.ready = true; return; } if (!this.P.length) { this.q = this.q || this.quiet(); for (let i = 0; i < 4; i++) { const el = new Audio(); el.preload = 'auto'; el.playsInline = true; this.P.push({ el, n: null, v: 0, to: 0, r: 1, ok: false }); } }
    for (const p of this.P) { if (!p.g) try { const s = A.createMediaElementSource(p.el); p.g = A.createGain(); p.g.gain.value = 0; s.connect(p.g); p.g.connect(Sfx.master || A.destination); if (!this.heard) { p.an = A.createAnalyser(); p.an.fftSize = 256; s.connect(p.an); } } catch (e) { p.g = null; } if (!p.ok && !p.n) { p.el.src = this.q; const k = p.el.play(); k && k.then(() => { p.ok = true; if (!p.n) p.el.pause(); }).catch(e => { if (e && e.name === 'NotSupportedError') this.softly(); }); } }
    this.ready = true;
  },
  /* put a piece on a free player; it picks up where it was left, unless it was long ago */
  start(n, from, fade, again) {
    const u = this.blob(n); if (!u) return null; let p = (again && this.P.find(p => p.pre === n && !p.n)) || this.P.find(p => !p.n) || this.P.slice().sort((a, b) => a.v - b.v)[0]; if (!p) return null; const set = !!again && p.pre === n && !p.n; p.pre = null; p.n = n; p.v = 0; p.to = 1; p.r = 1 / Math.max(0.05, fade); p.end = false; if (p.g) p.g.gain.value = 0;
    if (!set) p.el.src = u; p.w = performance.now(); p.t0 = again ? p.w : 0; const go = () => { if (p.n === n && from > 0.1) try { p.el.currentTime = from; } catch (e) { } }; if (from > 0.1) p.el.addEventListener('loadedmetadata', go, { once: true }); const k = p.el.play(); k && k.then(() => { p.ok = true; }).catch(e => { if (p.n !== n) return; p.n = null; if (this.cur === p) this.cur = null; this.hold = 1.2; if (!this.soft && !(e && e.name === 'AbortError') && ((e && e.name === 'NotSupportedError') || (this.fail = (this.fail || 0) + 1) > 3)) this.softly(); }); return p;
  },
  /* the second copy for the loop is put ready a few seconds before it is needed */
  ahead(n) { if (this.soft || this.P.some(p => p.pre === n)) return; const p = this.P.find(p => !p.n && p.ok); if (!p) return; p.pre = n; p.el.src = this.url[n]; try { p.el.load(); } catch (e) { } },
  stop(p, fade) { if (!p) return; p.to = 0; p.r = 1 / Math.max(0.05, fade); this.at[p.n] = { t: p.el.currentTime, w: performance.now() }; },
  play(n) {
    if (this.cur && this.cur.n === n && this.cur.to) return; const o = this.cur; if (o) { this.stop(o, n === 'fight' ? 0.4 : this.OUT[o.n] || 1.7); this.cur = null; } if (!n) return;
    if (this.P.some(p => p.n && p.n !== n && p.v > 0.04)) return; const back = this.P.find(p => p.n === n && !p.end);
    if (back) { back.w = performance.now(); back.to = 1; back.r = 1 / (this.IN[n] || 2.4); this.cur = back; return; } const T = this.T[n], a = this.at[n], from = a && n !== 'fight' && n !== 'open' && n !== 'end' && n !== 'sad' && performance.now() - a.w < 240000 && a.t < T.L - 6 ? a.t : 0; this.cur = this.start(n, from, this.IN[n] || 2.4);
  },
  /* the story asks for a piece by name: PHMusic.cue('sad', 40) */
  cue(n, sec = 30) { this.cueN = this.T[n] ? n : null; this.cueT = this.cueN ? sec : 0; },
  /* which piece belongs to this moment */
  pick(m) {
    if (this.cueT > 0) return m === 'fight' ? 'fight' : this.cueN; const c = SoStory.mode === 'story' && SoStory.cur; if (c && c.mus && this.T[c.mus]) return c.mus; if (m === 'rest') return null; if (m === 'fight') return 'fight'; if (m === 'fly') return 'swing'; if (m === 'hide' || m === 'dark') return 'hide';
    if (m === 'talk') { const k = this.cur ? this.cur.n : this.want; return k && k !== 'fight' && k !== 'swing' ? k : null; } const h = Realism.hour; return h >= 19 || h < 6 ? 'night' : 'day';
  },
  tick(dt) {
    const A = Sfx.ctx; if (!A || A.state !== 'running' || !this.ready) return; const S = VPScore, sp = Snap.sp || 0, up = Game.mode === OpenWorld && !Player.onGround && !Sea.swimming && sp > 9; S.air = up ? Math.min(6, S.air + dt) : Math.max(0, S.air - dt * 0.4);
    // walking about: it plays for a while, then leaves you alone with the city
    S.play -= dt; if (S.play < -70) S.play = rand(150, 220); if (this.cueT > 0) this.cueT -= dt;
    if ((this.mT = (this.mT || 0) - dt) <= 0) { this.mT = 0.2; const m = S.mood(); S.want = m; let n = this.pick(m); if (m === 'fly' || m === 'fight') S.play = Math.max(S.play, 20); if ((n === 'day' || n === 'night') && S.play < 0) n = null; const c = this.cur, st = SoStory.mode === 'story' && SoStory.cur; /* a small change of mood does not change the song at once */ if (n !== this.want && (this.cueT > 0 || (st && st.mus) || !n || n === 'fight' || !c || !c.to || c.n === 'fight' || performance.now() - c.w > 15000)) { this.want = n; this.hold = n === 'fight' || this.cueT > 0 ? 0 : this.cur && this.cur.n === 'fight' ? 3 : this.cur && this.cur.n === 'swing' ? 2.2 : 0.9; } }
    if (this.hold > 0) this.hold -= dt; else if ((this.cur ? this.cur.n : null) !== this.want) this.play(this.want);
    const menu = UI.menuOpen || (SLMenu.el && !SLMenu.el.hidden), dk = (this.lowT = Math.max(0, this.lowT - dt)) > 0 ? 0.12 : SoStory.lines ? 0.42 : VPCine.on ? 0.8 : menu ? 0.5 : 1; this.dk = (this.dk == null ? 1 : this.dk) + (dk - (this.dk == null ? 1 : this.dk)) * (1 - Math.exp(-dt / (dk < (this.dk || 1) ? 0.18 : 0.7))); this.mix(dt, clamp(Music.vol, 0, 1) * this.dk, A);
  },
  mix(dt, vol, A) {
    const c = this.cur; if (c && c.n && c.to && !c.end) { const T = this.T[c.n], t = c.el.currentTime; if (t > T.L - 6) this.ahead(c.n); if (t >= T.L - this.lat) { c.end = true; this.stop(c, Math.min(T.x, 0.9)); delete this.at[c.n]; this.cur = this.start(c.n, 0, 0.2, 1); } else if (c.el.paused && c.ok && c.v > 0.2) { const k = c.el.play(); k && k.catch(() => { }); } }
    for (const p of this.P) { if (!p.n) continue; if (p.t0 && p.el.currentTime > 0.02) { const l = (performance.now() - p.t0) / 1000 - p.el.currentTime; if (l >= 0 && l < 0.6) this.lat = clamp(this.lat * 0.4 + l * 0.6, 0.01, 0.4); p.t0 = 0; } p.v = clamp(p.v + (p.to ? 1 : -1) * p.r * dt, 0, 1); const T = this.T[p.n], g = Math.sin(p.v * Math.PI / 2) * T.g * vol; if (p.g) p.g.gain.setTargetAtTime(g, A.currentTime, 0.04); else try { p.el.volume = clamp(g * (Sfx.vol || 0), 0, 1); } catch (e) { } if (!p.to && p.v <= 0) { p.el.pause(); p.n = null; } }
  },
  hush() { for (const p of this.P) if (p.n) { p.el.pause(); } }
};
{
  VPScore.tick = dt => PHMusic.tick(dt); VPScore.sting = () => { };
  // the title song of the first game: it waits for a title screen that is never there, so it played on under everything
  Music.where = () => null; Music.init = async () => { };
  for (const e of ['touchend', 'pointerup', 'click', 'keydown']) addEventListener(e, () => { if (!PHMusic.P.length || PHMusic.P.some(p => !p.ok)) setTimeout(() => PHMusic.open(), 0); }, true);
  // a new chapter opens with its own piece; the last one closes with the hopeful one
  const ch = SoStory.chapter; SoStory.chapter = function (i, st = 0, boot) { const r = ch.apply(this, arguments); if (!st && (!boot || !i)) PHMusic.cue('open', 34); return r; };
  const fi = SoStory.finish; SoStory.finish = function () { const last = this.i + 1 >= this.chapters().length, r = fi.apply(this, arguments); PHMusic.cue('end', last ? 90 : 16); return r; };
  // switched to another app: the music stops with the game
  document.addEventListener('visibilitychange', () => { if (document.hidden) PHMusic.hush(); });
}
/* ---------- the people who made the sounds, named in Settings ---------- */
{
  const s0 = SLMenu.pSettings; SLMenu.pSettings = function (pg) { const r = s0.apply(this, arguments), p = (a, b) => h('p', { style: 'margin:0 0 8px;font-size:13px;line-height:1.45;opacity:.82' }, h('b', {}, a), h('br'), b); pg.append(h('h4', { style: 'margin-top:22px' }, 'Credits'), p('Music', '"Eclipse", "Discovery", "Intervention", "Sanctuary", "Moonlight" and "Felicity" by Scott Buckley, released under CC BY 4.0, www.scottbuckley.com.au. "Clear Air" and "Movement Proposition" by Kevin MacLeod (incompetech.com), licensed under Creative Commons: By Attribution 4.0, creativecommons.org/licenses/by/4.0. All cut into loops.'), p('Sounds', '"Oculus Audio Pack 01" by Oculus VR, LLC (developers.meta.com/vr/downloads/package/oculus-audio-pack-1), licensed under CC BY 4.0, cut and mixed. Kenney (kenney.nl), Landeplage, Ben Burnes (abstractionmusic.com) and felix.blume: CC0.'), p('Pictures and shapes', 'Poly Haven textures and skies, MakeHuman heads: CC0. CMU Motion Capture Database: mocap.cs.cmu.edu.')); return r; };
}
