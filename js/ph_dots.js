'use strict';
/* ph_dots.js: a little bit of comic book on a real city. Fine printed dots where light turns into shade, on bright walls and low in the sky, and colours that pop.
   The dots sit on the walls and the street, not on the glass, so they stay where they are when you move. Nothing else is touched. */
const PHDots = {
  U: { uDot: { value: 0 }, uPop: { value: 0 }, uFy: { value: 1.5 } }, K: [[0, 0], [0.78, 0.70], [1.15, 1.1]],
  get how() { const s = Save.data.settings; return s.comic == null ? 1 : s.comic; },
  patch(f) {
    const E = (a, b) => { if (!f.includes(a)) console.error('ph_dots: not found: ' + a.slice(0, 50)); f = f.replace(a, () => b); };
    E('uniform float uRn, uWarm, uDof, uFocD', `uniform float uDot, uPop, uFy;
float dot1(vec2 p, float s, float r){ vec2 g = fract(mat2(0.866, 0.5, -0.5, 0.866) * p / s) - 0.5; return 1.0 - smoothstep(r - 0.13, r + 0.13, length(g)); }
// two sizes trade places with distance, so the dots are always as fine on the screen
float dotsAt(vec2 p, float s, float r){ float l = log2(s), a = floor(l), f = smoothstep(0.25, 0.75, l - a); return mix(dot1(p, exp2(a), r), dot1(p, exp2(a + 1.0), r), f); }
uniform float uRn, uWarm, uDof, uFocD`);
    E('  // a lens is a little darker at the edges;', `  if (uPop > 0.01) { // colours that were already there get fuller; grey stays grey and skin stays skin
    float hi = max(s.r, max(s.g, s.b)), st = hi - min(s.r, min(s.g, s.b)), l1 = dot(s, vec3(0.299, 0.587, 0.114)), rd = smoothstep(0.35, 0.60, (s.r - s.g) / max(st, 0.01)) * step(s.g, s.r) * step(s.b, s.r), sk = rd * max(smoothstep(0.62, 0.40, st / max(hi, 0.01)), smoothstep(0.34, 0.18, l1)); s = mix(vec3(l1), s, 1.0 + 0.52 * uPop * smoothstep(0.03, 0.20, st) * (1.0 - smoothstep(0.50, 0.90, st)) * (1.0 - 0.85 * sk)); s *= 1.0 + 0.13 * uPop * smoothstep(0.12, 0.45, l1) * (1.0 - smoothstep(0.75, 1.0, l1)); s = clamp(s, 0.0, 1.0); }
  if (uDot > 0.01) { float l2 = dot(s, vec3(0.299, 0.587, 0.114)), px = uRes.y / 720.0, sk2 = max(sky, smoothstep(520.0, 700.0, z)), kd = uDot * (1.0 - uSense);
    if (sk2 < 0.99) { vec3 nr = normalize(cross(dFdx(w.xyz), dFdy(w.xyz))), a = abs(nr); vec2 p = a.y > 0.6 ? w.xz : a.x > a.z ? w.zy : w.xy; float per = L0 * 2.0 / uFy / uRes.y * (a.y > 0.6 ? 10.0 : 7.0) * px, on = (1.0 - sk2) * smoothstep(0.10, 0.34, abs(dot(nr, vd))) * (1.0 - smoothstep(160.0, 380.0, z)) * (1.0 - smoothstep(0.02, 0.08, fwidth(z) / z)) * (1.0 - 0.75 * smoothstep(0.03, 0.12, s.g - max(s.r, s.b))) * (z < uFoc + 1.0 ? 0.35 : 1.0);
      float sh = smoothstep(0.50, 0.34, l2) * smoothstep(0.035, 0.09, l2), br = smoothstep(0.58, 0.80, l2); s = mix(s, s * vec3(0.46, 0.47, 0.56), dotsAt(p, per, mix(0.40, 0.14, smoothstep(0.10, 0.44, l2))) * sh * on * kd * (a.y > 0.6 ? 0.85 : 0.62)); s = mix(s, min(s * 1.12 + vec3(0.040, 0.034, 0.016), vec3(1.0)), dotsAt(p + 0.37, per, 0.38 * br) * br * on * kd * (a.y > 0.6 ? 0.70 : 0.50)); }
    if (sk2 > 0.01) { vec2 q3 = vUv * uRes / (12.0 * px); float r2 = 0.44 * smoothstep(0.36, 0.02, max(vd.y, 0.0)) * smoothstep(0.30, 0.66, vn(q3 * 0.045 + 3.0)); s = mix(s, min(s * 1.14 + 0.03, vec3(1.0)), dot1(q3, 1.0, r2) * smoothstep(0.05, 0.14, r2) * sk2 * kd * 0.85); } }
  // a lens is a little darker at the edges;`); return f;
  }
};
{
  const D = PHDots, i0 = Post.init; Post.init = function () { const had = !!this.quad, r = i0.apply(this, arguments); if (!had && this.mComp) { Object.assign(this.mComp.uniforms, D.U); this.mComp.fragmentShader = D.patch(this.mComp.fragmentShader); } return r; };
  const r0 = Post.render; Post.render = function () { const k = D.K[D.how] || D.K[1], F = 1 - PHFrame.U.uFr.value; D.U.uDot.value = k[0] * F; D.U.uPop.value = k[1] * F; D.U.uFy.value = R.camera.projectionMatrix.elements[5]; return r0.apply(this, arguments); };
  /* a switch in Settings, Picture */
  const ps = SLMenu.pSettings; if (ps) SLMenu.pSettings = function (pg) { const r = ps.apply(this, arguments), w = h('div', { class: 'look' }), N = ['Off', 'A little', 'More']; N.forEach((t, v) => w.append(h('button', { class: D.how === v ? 'on' : '', onclick: () => { Save.data.settings.comic = v; Save.write(); Sfx.click(); for (const b of w.children) b.className = b.textContent === t ? 'on' : ''; } }, t))); const row = h('div', { class: 'st1' }, h('div', {}, h('b', {}, 'Comic dots'), h('span', {}, 'Fine printed dots and brighter colours')), w), H = [...pg.children].find(c => c.tagName === 'H4' && c.textContent.trim() === 'Picture'); if (H) H.after(row); else pg.append(h('h4', {}, 'Picture'), row); return r; };
}
