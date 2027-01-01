'use strict';
/* ph_rich.js: bright, but not white. A camera bleaches whatever stands in the sun: pavements, pale walls and the street all end up as the same sheet of paper. Here they stop a good step before
   that, keep the colour they had before the film took it out, and grey stone in the sun turns to warm sand. Lamps, signs, flowers and the sun itself may still burn, and their glow has their
   own colour. PHRich.k is how much of it: 0 is the old picture. */
const PHRich = {
  k: 1, th: 0.42, U: { uRich: { value: 1 }, uGold: { value: 1 }, uTh: { value: 0.9 } },
  patch(f) {
    const E = (a, b) => { if (!f.includes(a)) console.error('ph_rich: not found: ' + a.slice(0, 50)); f = f.replace(a, () => b); };
    E('uniform float uDot, uPop, uFy;', 'uniform float uDot, uPop, uFy, uRich, uGold;');
    E('    c += b * uBlK; }', '    b = max(mix(vec3(dot(b, vec3(0.299, 0.587, 0.114))), b, 1.0 + 1.0 * uRich), 0.0); c += b * uBlK * (1.0 + 1.5 * uRich); }');
    E('  if (uPop > 0.01) { // colours that', `  if (uRich > 0.01) { const vec3 W = vec3(0.299, 0.587, 0.114); float l2 = max(dot(s, W), 1e-3), hd = max(dot(c, W), 1e-4), hi = smoothstep(0.45, 0.95, l2) * uRich * (1.0 - smoothstep(4.0, 14.0, hd * uExp));
    vec3 q = s / l2, r = pow(max(c, vec3(1e-4)) / hd, vec3(0.4545)); r /= max(dot(r, W), 0.01); q = mix(q, r, 0.50 * hi); q = max(mix(vec3(1.0), q, 1.0 + max(0.38 * hi, 0.32 * sky * uGold)), 0.0);
    float mx = max(q.r, max(q.g, q.b)), gy = 1.0 - smoothstep(0.06, 0.34, (mx - min(q.r, min(q.g, q.b))) / mx); q *= mix(vec3(1.0), vec3(1.045, 0.988, 0.915), hi * gy * (1.0 - sky) * uGold);
    s = clamp(q * l2 * (1.0 - (0.03 + 0.10 * gy) * hi) * (1.0 - 0.06 * sky * uGold), 0.0, 1.0); }
  if (uPop > 0.01) { // colours that`);
    return f;
  }
};
{
  /* the street is dark stone and the pavement warm stone: that is where most of the white came from */
  const m0 = SoCity.mats; SoCity.mats = function () { const had = !!this.M, M = m0.apply(this, arguments); if (!had) { M.road.color.setRGB(0.50, 0.52, 0.60); M.walk.color.setRGB(0.80, 0.70, 0.585); } return M; };
  const i0 = Post.init; Post.init = function () { const had = !!this.quad, r = i0.apply(this, arguments); if (!had && this.mComp) { Object.assign(this.mComp.uniforms, PHRich.U); this.mComp.fragmentShader = PHRich.patch(this.mComp.fragmentShader); /* by day sunlit colours glow a little as well, not only lamps */ const b = this.mBright; if (b.fragmentShader.includes('l - 0.9,')) { b.uniforms.uTh = PHRich.U.uTh; b.fragmentShader = b.fragmentShader.replace('uniform vec2 uE;', 'uniform vec2 uE; uniform float uTh;').replace('l - 0.9,', 'l - uTh,'); } else console.error('ph_rich: glow has moved'); } return r; };
  const r0 = Post.render; Post.render = function () { const d = SoSky.day == null ? 1 : SoSky.day, ins = !!(Inside && Inside.cur), st = SoSky.storm || 0; PHRich.U.uRich.value = PHRich.k * (ins ? 0.6 : lerp(0.45, 1, d)) * (1 - PHFrame.U.uFr.value); PHRich.U.uGold.value = ins ? 0.3 : d * (1 - st); PHRich.U.uTh.value = ins ? 0.9 : lerp(0.9, PHRich.th, d * (1 - st) * Math.min(1, PHRich.k)); return r0.apply(this, arguments); };
}
