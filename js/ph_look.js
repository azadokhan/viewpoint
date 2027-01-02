'use strict';
/* ph_look.js: the character page. First you (face, skin, hair, eyes, something on your head), then your clothes and their colour, then the coats. Every click changes you at once, the camera
   comes close for the face and steps back for the clothes, and everybody on your server sees it too. What the choices do is in ph_coat.js. */
Object.assign(PHLook, {
  /* every cut of hair there is, once. The long list from before had the same cut under several names */
  HAIR: [['Bald', 0], ['Buzz cut', 1], ['Side part', 2], ['Fringe', 15], ['Spiky', 4], ['Mohawk', 6], ['Curly', 7], ['Bob', 3], ['Long', 5], ['Ponytail', 11], ['Bun', 8]],
  HAT: ['Nothing', 'Glasses', 'Cap', 'Beanie'], zoom: 0, z: 0, nr: 0,
  cut(i) { const k = SoPeople.HM[LOOK.hair[i]] || 'spiky'; const q = this.HAIR.find(h => h[1] === i) || this.HAIR.find(h => SoPeople.HM[LOOK.hair[h[1]]] === k); return q ? q[1] : 4; },
  /* something was changed: put it on and tell the others */
  on(close) { Save.write(); SLP.save(); Sfx.click(); this.zoom = close ? 1 : 0; Snap.setup(OpenWorld.W); if (PHNet.on) PHNet.hello(); SLMenu.draw(); },
  page(pg, D) {
    const ap = Save.data.ap = Object.assign({}, DEFAULT_AP, Save.data.ap), lock = PHTale.noSuit(), suit = !lock && (D.wear || 'suit') !== 'street';
    const seg = (n, L, cur, set, c) => { const w = h('div', { class: 'look' }); L.forEach(([t, v]) => w.append(h('button', { class: cur === v ? 'on' : '', onclick: () => { set(v); this.on(c); } }, t))); pg.append(h('h4', {}, n), w); };
    const sw = (n, L, cur, set, c, f) => { const w = h('div', { class: 'look sw' }); L.forEach((q, i) => { const b = h('button', { class: cur === i ? 'on' : '', title: f ? f(i) : '', 'aria-label': (f ? f(i) : n + ' ' + (i + 1)), onclick: () => { set(i); this.on(c); } }); b.style.background = q; w.append(b); }); pg.append(h('h4', {}, n), w); };
    pg.append(h('h2', {}, 'You'), h('p', { class: 'ld' }, 'Drag the picture to turn around.'));
    seg('Body', [['Broad', 0], ['Slim', 1]], ap.body | 0, v => ap.body = v, 0);
    seg('Face', [1, 2, 3, 4, 5].map(i => [String(i), i - 1]), ap.head == null || ap.head < 0 ? (suit && !(ap.body | 0) ? 0 : -1) : ap.head | 0, v => ap.head = v, 1);
    sw('Skin', LOOK.skin, ap.skin | 0, i => ap.skin = i, 1);
    seg('Hair', this.HAIR, this.cut(ap.hair | 0), v => ap.hair = v, 1);
    sw('Hair colour', LOOK.hairColor, ap.hairColor | 0, i => ap.hairColor = i, 1);
    sw('Eyes', LOOK.eyeColor, ap.eyeColor | 0, i => ap.eyeColor = i, 1);
    seg('On your head', this.HAT.map((t, i) => [t, i]), ap.hat | 0, v => ap.hat = v, 1);
    pg.append(h('h2', {}, 'Clothes'));
    if (lock) pg.append(h('p', { class: 'ld' }, 'You do not have a coat yet. Keep going.')); else seg('Wearing', [['The coat', 'suit'], ['Street clothes', 'street']], D.wear || 'suit', v => { D.wear = v; SoStory.wn = v; }, 0);
    if (suit) sw('Colour of the coat', this.DYE.map((d, i) => d ? `linear-gradient(115deg,${d[1]} 62%,${d[2]} 62%)` : (c => `linear-gradient(115deg,${c.out} 62%,${c.lin} 62%)`)(PHCoat.spec())), D.team | 0, i => D.team = i, 0, i => i ? this.DYE[i][0] : 'The way it was made');
    else sw('Colour', SLTEAM.map(t => `linear-gradient(115deg,${t[0]} 62%,${t[1]} 62%)`), (D.team | 0) % SLTEAM.length, i => D.team = i, 0);
    if (lock) return; const box = h('div', { class: 'tfs' }); pg.append(h('h2', {}, 'Coats')); TFIT.forEach((f, i) => { const ok = TECH.got(f), on = suit && TECH.fi() === i; box.append(h('button', { class: 'spt' + (on ? ' on' : ok ? '' : ' no'), onclick: () => { if (!ok && !(TECH.buy && TECH.buy(f))) { Sfx.deny(); return; } SLP.d.tfit = { web: i }; SLP.d.wear = 'suit'; SoStory.wn = 'suit'; this.on(0); } }, h('b', {}, f.n), f.d, h('u', {}, on ? 'Wearing' : ok ? '' : TECH.needT(f)))); }); pg.append(box);
  },
  /* see yourself while you choose. Whatever grows or stands in front of you is cut away */
  cam() {
    const M = SLMenu, c = R.camera, on = M.el && !M.el.hidden && M.tab === 'Suit' && Snap.body && !OpenWorld.car && !(typeof PHMenu !== 'undefined' && PHMenu.home && M.el.querySelector('.hm')); if (!on) { if (this.nr) { c.near = this.nr; this.nr = 0; c.updateProjectionMatrix(); } if (M.sx) { M.sx = 0; Snap.cam.init = false; this.zoom = this.z = 0; } return; }
    const now = performance.now(), dt = Math.min(0.1, (now - (this.t || now)) / 1000); this.t = now; M.sx = 1; this.z = damp(this.z, this.zoom, 5, dt); const b = Snap.body, k = this.z, t = now / 1000, a = (b.yaw || 0) + lerp(0.35, 0.22, k) + Math.sin(t * 0.35) * lerp(0.22, 0.10, k) + TECH.rot, P = Player.pos, d = lerp(3.5, 1.35, k), o = V3(P.x, P.y + lerp(1.15, 1.60, k), P.z), dr = V3(Math.sin(a), lerp(0.03, 0.05, k), Math.cos(a)).normalize(), hit = vpRay(o, dr, d + 0.3); let D = d; if (hit) D = Math.max(Math.min(1.2, d), hit.t - 0.3);
    const p = o.clone().addScaledVector(dr, D), rt = V3(Math.cos(a), 0, -Math.sin(a)), w = Math.min(0.95, innerWidth / innerHeight * 0.5) * D * 0.38; c.position.copy(p); c.lookAt(o.x - rt.x * w, o.y - lerp(0.12, 0.0, k), o.z - rt.z * w); if (!this.nr) this.nr = c.near; c.near = Math.max(this.nr, D - lerp(1.0, 0.42, k)); R.setFov(46); c.updateProjectionMatrix(); c.updateMatrixWorld(); b.show(true); SOU.uKeyP.value.set(p.x + rt.x * 1.2, p.y + 1.2, p.z + rt.z * 1.2, 8); SOU.uKeyC.value.setRGB(1, 0.92, 0.8).multiplyScalar(0.55);
  }
});
SLMenu.pSuit = function (pg, D) { PHLook.page(pg, D); };
