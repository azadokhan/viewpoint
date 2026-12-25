'use strict';
/* ph_people2.js: people as a camera would see them. Cloth hangs in folds that deepen where an arm or knee is bent, with seams, stitching,
   pockets, buttons and a real weave; light sinks into skin and comes out warm; eyes are wet; hair shines along its strands and lets the sun through.
   Everything is worked out per pixel from where the point sits on the body, so it costs no extra pieces to draw. */
const PPeople = {
  TOP: { tee: 0, hoodie: 1, hoodieS: 1, coat: 2, suit: 3, apron: 4, cop: 5, vest: 6 }, LEG: { jeans: 0, slim: 1, jogger: 2 }, HEM: { coat: 0.52, hoodie: 0.915, hoodieS: 0.915, suit: 0.83 },
  /* cloth kinds: 0 cotton 1 ribbed knit 2 wool 3 check 4 stripes 5 quilted 6 cord 7 waxed 8 denim 9 pinstripe */
  FAB: { tee: [0, 4, 3, 0, 1, 0], hoodie: [0, 5, 0, 8, 1, 0], hoodieS: [0, 5, 0, 8, 1, 0], coat: [2, 7, 2, 3, 2, 6], suit: [2, 9, 2, 6, 2], apron: [0, 4, 3], cop: [0], vest: [5, 0] },
  MIX: ['#c9bfa8', '#2d3238', '#7a4a3a', '#4c5a4c', '#8d8f8c', '#a98f5e', '#3c4a5c', '#6b5147'],
  hash(s) { let h = 2166136261; for (const c of (s.pal || []).join('') + s.top + s.hair + s.g + (s.ex || []).join('')) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; },
  kit(hum, s) {
    const m = hum.sk && hum.sk.material, u = m && m.userData.u; if (!u || !u.uKit) return; const R = SoPeople.bind(s.g), J = R.J, r = mulberry32(this.hash(s)), up = J.hips[1] - 0.915, dx = J.elL[0] - J.shL[0], dy = J.elL[1] - J.shL[1], l = Math.hypot(dx, dy), L = this.FAB[s.top] || [0], f = s.fab != null ? s.fab : s.suit ? 0 : L[Math.floor(r() * L.length)], b = new THREE.Color(s.pal[1]), c = new THREE.Color(this.MIX[Math.floor(r() * this.MIX.length)]);
    u.uKit.value.set(up, this.TOP[s.top] != null ? this.TOP[s.top] : 0, this.LEG[s.legs] || 0, r()); u.uArmS.value.set(J.shL[0], J.shL[1], dx / l, dy / l); u.uArmL.value.set(l, l + Math.hypot(J.handL[0] - J.elL[0], J.handL[1] - J.elL[1]), J.hipL[0] * 0.98, J.kneeL[1] - up); u.uFab.value.set(f, this.HEM[s.top] || 0.88, 0.35 + r() * 0.65, r()); u.uFabC.value.copy(c).lerp(b, 0.25).multiplyScalar(0.72);
    const w = s.build != null ? s.build : s.suit ? 0 : r() * r() * 1.35 - 0.28, fc = s.suit ? 0 : r() * 1.3 - 0.5; u.uBuild.value.set(w, fc, J.head[1] - 1.5, 0); hum.build = w;
  },
  PARS: `
uniform float uSuit; uniform vec4 uKit, uFab, uArmS, uArmL; uniform vec3 uFabC; varying float vBend; float ppH, ppF, ppSk, ppFz, ppSp, ppHr, ppN;
float ppR(float n){ n = 1.0 - abs(n * 2.0 - 1.0); return n * n * (3.0 - 2.0 * n); }
float ppL(float d, float w){ return (1.0 - smoothstep(w, w + max(0.0011, ppF * 1.1), abs(d))) * min(1.0, w * 3.2 / max(ppF, 1e-5)); }
float ppB(float x, float a, float b){ float f = max(0.0012, ppF); return smoothstep(a - f, a + f, x) * (1.0 - smoothstep(b - f, b + f, x)); }
/* a piece of clothing at this point: colour in, colour out; the height of the cloth goes to ppH in metres */
vec3 ppCloth(int pi, vec3 c, float far){
  vec3 p = vBp; float ax = abs(p.x), y = p.y - uKit.x, sd = (p.x > 0.0 ? 1.7 : 9.3) + uKit.w * 37.0, top = pi == 3 ? 0.0 : 1.0, bend = clamp(vBend * 1.5, 0.0, 1.0); int kt = int(uKit.y + 0.5), kl = int(uKit.z + 0.5), fb = pi == 3 ? (kl == 0 ? 8 : kl == 1 ? 2 : 0) : pi == 2 ? 0 : int(uFab.x + 0.5);
  vec2 aq = vec2(ax, p.y) - uArmS.xy; float al = dot(aq, uArmS.zw), ac = dot(aq, vec2(-uArmS.w, uArmS.z)); bool sl = top > 0.5 && al > 0.018 && ax > 0.15; vec2 g; float f1, f2, A, B, front = step(0.0, p.z), ln = 0.0, st = 0.0;
  if (sl) { g = vec2(atan(p.z, ac) * 0.05, al); float e = (al - uArmL.x) / 0.095, w = exp(-e * e), k = smoothstep(uArmL.y - 0.17, uArmL.y - 0.03, al), s = 1.0 - smoothstep(0.02, 0.13, al); f1 = soN(vec2(g.x * 13.0 + sd, al * 25.0 + g.x * 22.0 + sd)); f2 = soN(vec2(g.x * 24.0 + sd, al * 7.0 - g.x * 9.0)); A = 0.0012 + 0.0044 * w * (0.3 + bend) + 0.0030 * k + 0.0026 * s * bend; B = 0.0016 * (1.0 - 0.6 * w);
    ln = max(ppL(al - 0.02, 0.0013), ac < 0.0 ? ppL(p.z, 0.0010) : 0.0); st = ppL(al - uArmL.y + 0.040, 0.0009); }
  else if (top > 0.5) { g = vec2(atan(p.x, p.z) * 0.15, y); vec2 q = vec2(abs(g.x), y); float e = (y - 1.02) / 0.10, w = exp(-e * e), pit = exp(-(pow((ax - 0.13) / 0.09, 2.0) + pow((y - 1.27) / 0.12, 2.0))), lo = 1.0 - smoothstep(0.70, 0.96, y); float s0 = uKit.w * 37.0; f1 = soN(vec2(p.x * 9.0 + p.z * 13.0 + s0, y * 25.0 + (p.x - p.z) * 8.0 + s0)); f2 = pit > lo ? soN(vec2(dot(q, vec2(0.82, 0.57)) * 27.0 + sd, dot(q, vec2(-0.57, 0.82)) * 7.0)) : soN(vec2(g.x * 24.0 + sd, y * 3.4)); A = 0.0008 + 0.0030 * w; B = 0.0011 * smoothstep(0.96, 1.05, y) + 0.0034 * pit * (0.55 + bend) + 0.0040 * lo;
    ln = ppL(p.z + 0.004, 0.0011) * step(0.1, ax); st = ppL(y - uFab.y - 0.022, 0.0009); }
  else { g = vec2(atan(p.z, ax - uArmL.z) * 0.075, y); float e = (y - uArmL.w) / 0.10, w = exp(-e * e), k = 1.0 - smoothstep(0.10, 0.24, y), cr = exp(-pow((y - 0.86) / 0.075, 2.0)); f1 = soN(vec2(g.x * 9.0 + sd, y * 27.0 + g.x * (13.0 + 13.0 * cr) + sd)); f2 = soN(vec2(g.x * 21.0 + y * 4.0 + sd, y * 4.4)); A = 0.0009 + 0.0036 * w * (0.35 + bend) + 0.0044 * k + 0.0024 * cr * front; B = 0.0019 * (1.0 - 0.5 * w);
    ln = ppL(p.z + 0.003, 0.0012); }
  if (fb == 7) { A *= 1.25; B *= 0.8; } if (fb == 5) { A *= 0.45; B *= 0.5; } if (kt == 3 && top > 0.5) { A *= 0.7; B *= 0.6; }
  f1 = ppR(f1); f2 = ppR(f2); float fn = soN(g * 95.0 + sd); ppH = (A * f1 + B * f2 + 0.00035 * fn) * far; float cv = (A * (1.0 - f1) + B * (1.0 - f2)) * far;
  float s1 = 1.0 - smoothstep(0.30, 0.62, ppF * 170.0), s2 = 1.0 - smoothstep(0.30, 0.62, ppF * 700.0); ppFz = 0.30; ppSp = 0.45; soRgh = 0.90;
  // what the cloth is made of
  if (fb == 1) { float r = abs(sin(g.x * 520.0)); ppH += 0.0011 * r * s1; c *= mix(0.90, 0.72 + 0.34 * r, s1); ppFz = 0.55; }
  else if (fb == 2) { float a = abs(fract(g.x * 26.0) * 2.0 - 1.0), hb = abs(fract(g.y * 95.0 + a * 1.6) * 2.0 - 1.0); c *= mix(1.0, 0.86 + 0.26 * hb, s1 * step(0.35, uFab.w) * 0.8); c = mix(c, uFabC, 0.30 * smoothstep(0.62, 0.86, soN(g * 420.0 + 3.0)) * s1); c *= 0.94 + 0.12 * soN(g * 210.0); ppH += 0.0004 * soN(g * 500.0) * s1; ppFz = 0.75; }
  else if (fb == 3) { vec2 q = fract(g / 0.074); float a = ppB(q.x * 0.074, 0.010, 0.034), b = ppB(q.y * 0.074, 0.010, 0.034), t = max(ppB(q.x * 0.074, 0.050, 0.0535), ppB(q.y * 0.074, 0.050, 0.0535)); c = mix(c, uFabC, 0.42 * a + 0.42 * b); c = mix(c, vec3(0.42, 0.37, 0.29), 0.40 * t); ppFz = 0.55; }
  else if (fb == 4 && !(pi == 2)) { float q = fract(g.y / 0.042) * 0.042; c = mix(c, uFabC, 0.85 * ppB(q, 0.012, 0.025)); }
  else if (fb == 5) { float q = fract((sl ? al : y) / 0.078), r = sqrt(max(0.0, sin(q * 3.14159))); ppH += (0.0125 * r + 0.0024 * (1.0 - r) * soN(vec2(g.x * 85.0, sd))) * far; c *= 0.66 + 0.40 * smoothstep(0.0, 0.5, r); soRgh = 0.50; ppSp = 0.9; ppFz = 0.12; }
  else if (fb == 6) { float r = abs(sin(g.x * 640.0)); ppH += 0.0009 * r * s1; c *= mix(0.86, 0.64 + 0.42 * r, s1); ppFz = 0.8; }
  else if (fb == 7) { float w = soN(g * 60.0 + sd) * soN(g * 23.0); c *= 0.80 + 0.5 * w; soRgh = 0.46 + 0.22 * w; ppSp = 0.9; ppFz = 0.08; }
  else if (fb == 8) { float tw = sin((g.x * 1.0 + g.y * 1.6) * 1500.0); c *= mix(1.0, 0.86 + 0.20 * tw, s2) * (0.88 + 0.22 * soN(g * vec2(190.0, 34.0))); float rub = pi == 3 ? exp(-pow((y - uArmL.w - 0.02) / 0.10, 2.0)) * front + 0.75 * exp(-pow((y - 0.70) / 0.12, 2.0)) * front : 0.35; c = mix(c, c * 1.55 + 0.018, (rub * (0.35 + 0.5 * f1) + 0.22 * f1 * f2) * uFab.z); }
  else if (fb == 9) { c = mix(c, c * 1.9 + 0.02, 0.6 * ppL(fract(g.x / 0.019) * 0.019 - 0.0095, 0.0006)); ppFz = 0.5; }
  else { c *= 0.96 + 0.08 * soN(g * vec2(260.0, 90.0)); ppFz = 0.42; }
  // how it was sewn: openings, pockets, buttons
  float bt = 0.0; vec2 bp = vec2(9.0); if (pi == 1 && !sl && front > 0.5) {
    if (kt == 2) { ln = max(ln, ppL(p.x - 0.030 * smoothstep(1.16, 1.06, y), 0.0014) * step(y, 1.13)); bp = vec2(p.x + 0.006, mod(y - 0.66, 0.118) - 0.059); bt = step(y, 1.12) * step(0.66, y); ln = max(ln, max(ppL(y - 0.90 - (ax - 0.12) * 0.7, 0.0016) * ppB(ax, 0.085, 0.16), 0.0)); }
    else if (kt == 3) { ln = max(ln, ppL(p.x - 0.012 - max(0.0, 0.98 - y) * 0.32, 0.0014) * step(y, 1.13)); bp = vec2(p.x + 0.004, mod(y - 0.955, 0.10) - 0.05); bt = step(y, 1.13) * step(0.96, y); ln = max(ln, ppL(y - 0.935, 0.0015) * ppB(ax, 0.065, 0.145)); ln = max(ln, ppL(y - 1.285, 0.0014) * ppB(p.x, 0.060, 0.125)); }
    else if (kt == 1 && (fb == 5 || fb == 8 || uKit.w > 0.55)) { float z = 1.0 - smoothstep(0.0032, 0.0032 + max(0.001, ppF), ax); float th = step(0.5, fract(y * 190.0)); c = mix(c, mix(vec3(0.17), vec3(0.36, 0.35, 0.33) * (0.6 + 0.6 * th), 1.0 - smoothstep(0.3, 0.9, ppF * 190.0)), z); ln = max(ln, ppL(ax - 0.0085, 0.0010)); soRgh = mix(soRgh, 0.42, z); }
    else if (kt == 0 && (fb == 3 || (fb == 0 && uKit.w > 0.72))) { ln = max(ln, ppL(p.x - 0.014, 0.0010)); st = max(st, ppL(p.x + 0.014, 0.0008)); bp = vec2(p.x, mod(y - 0.90, 0.088) - 0.044); bt = 1.0; vec2 q = abs(vec2(p.x - 0.078, y - 1.255)) - vec2(0.040, 0.046); ln = max(ln, ppL(max(q.x, q.y), 0.0010)); }
    else if (kt == 0 && uKit.w > 0.5) { vec2 q = abs(vec2(p.x - 0.076, y - 1.262)) - vec2(0.036, 0.042); st = max(st, ppL(max(q.x, q.y), 0.0010)); } }
  if (kt == 0 && pi == 1) { float r = length(vec2(p.x, p.z + 0.004)); float cb = (1.0 - smoothstep(0.074, 0.077, r)) * step(1.40, y); c *= 1.0 - 0.14 * cb; ln = max(ln, ppL(r - 0.0765, 0.0010) * step(1.40, y)); }
  if (pi == 3) { if (front > 0.5) { float pk = length(vec2(ax - 0.158, (y - 0.955) * 0.8)) - 0.072; ln = max(ln, ppL(pk, 0.0013) * step(y, 0.96) * step(ax, 0.15)); if (kl == 0) st = max(st, ppL(pk - 0.006, 0.0009) * step(y, 0.96) * step(ax, 0.15)); ln = max(ln, ppL(p.x, 0.0011) * step(0.80, y)); if (kl == 0) st = max(st, ppL(length(vec2(max(0.0, p.x), max(0.0, 0.87 - y))) - 0.030, 0.0009) * step(0.0, p.x) * step(0.835, y)); if (kl == 1) { float cr = ppL(ax - uArmL.z, 0.0016) * step(y, 0.84); ppH += 0.0022 * cr * far; c *= 1.0 + 0.16 * cr; } }
    else { vec2 q = abs(vec2(ax - 0.078, y - 0.875 - abs(ax - 0.078) * 0.12)) - vec2(0.056, 0.062); float bx = max(q.x, q.y); ln = max(ln, ppL(bx, 0.0012)); if (kl == 0) st = max(st, ppL(bx + 0.006, 0.0009)); c *= 1.0 + 0.06 * step(bx, 0.0); }
    if (kl == 0) st = max(st, ppL(p.z - 0.009, 0.0008) * step(uArmL.z, ax)); st = max(st, ppL(y - 0.088, 0.0009)); c *= mix(vec3(0.76, 0.72, 0.66), vec3(1.0), smoothstep(0.03, 0.20, y + 0.05 * fn)); }
  ln *= far; st *= far; float dash = smoothstep(0.15, 0.4, abs(fract((g.x + g.y) * 260.0) - 0.5)); vec3 sc = fb == 8 ? vec3(0.42, 0.24, 0.09) : c * (dot(c, vec3(0.33)) < 0.06 ? 1.9 : 0.62); c = mix(c, sc, st * mix(0.75, dash, s1) * 0.72); ppH -= 0.0016 * ln + 0.0007 * st;
  if (bt > 0.5) { float d = length(bp), k = 1.0 - smoothstep(0.0088, 0.0088 + max(0.0009, ppF), d), hl = smoothstep(0.0022, 0.0012, length(abs(bp) - 0.0021)); vec3 bc = dot(c, vec3(0.33)) > 0.10 ? vec3(0.045, 0.036, 0.030) : vec3(0.16, 0.13, 0.10); c = mix(c * (1.0 - 0.45 * (1.0 - smoothstep(0.0088, 0.0135, d))), bc * (0.8 + 0.5 * smoothstep(0.0060, 0.0084, d)) * (1.0 - 0.7 * hl), k); ppH += 0.0018 * k; soRgh = mix(soRgh, 0.34, k); }
  c *= 1.0 - 0.52 * ln; c *= clamp(1.06 - cv * 74.0, 0.58, 1.06); c *= 0.95 + 0.10 * soN(p.xy * 13.0 + p.z * 9.0 + sd); return c; }`,
  /* after the lamps and the sun have been added up */
  LIT: `#include <aomap_fragment>
#if NUM_DIR_LIGHTS > 0
{ vec3 pL = directLight.direction, pV = normalize(vViewPosition), pC = directLight.color * RECIPROCAL_PI; float nl = dot(normal, pL), nv = clamp(dot(normal, pV), 0.0, 1.0);
  if (ppSk > 0.5) { // red light travels furthest under skin: the edge of shade is soft and warm
    vec3 w = vec3(0.26, 0.14, 0.09), sc = clamp((nl + w) / (1.0 + w), 0.0, 1.0); sc = pow(sc, 1.0 + w * 1.4); reflectedLight.directDiffuse += (sc - max(nl, 0.0)) * pC * diffuseColor.rgb;
    float sh = clamp(directLight.color.r / max(directionalLights[NUM_DIR_LIGHTS - 1].color.r, 1e-3), 0.0, 1.0); reflectedLight.directDiffuse += (sqrt(sh) - sh) * max(nl, 0.0) * directionalLights[NUM_DIR_LIGHTS - 1].color * RECIPROCAL_PI * diffuseColor.rgb * vec3(0.20, 0.07, 0.035); reflectedLight.indirectDiffuse *= vec3(1.05, 0.985, 0.955); }
  if (ppHr > 0.5) { // hair: two bands of shine across the strands, and the sun glowing through the thin parts
    vec3 dA = dFdx(vViewPosition), dB = dFdy(vViewPosition); vec3 T = dB * dFdx(vUv.x) - dA * dFdy(vUv.x); float tl = length(T); T = tl > 1e-12 ? T / tl : vec3(0.0, 1.0, 0.0); T = normalize(T + normal * (ppN - 0.5) * 0.35); vec3 H = normalize(pL + pV); float th = dot(T, H), s1 = sqrt(max(0.0, 1.0 - th * th)), t2 = th + 0.16, s2 = sqrt(max(0.0, 1.0 - t2 * t2)); float vis = smoothstep(-0.25, 0.45, nl);
    reflectedLight.directSpecular += pC * vis * (vec3(0.055) * pow(s1, 90.0) + (diffuseColor.rgb * 0.9 + 0.012) * pow(s2, 22.0) * 0.55) * (0.4 + 0.9 * ppN); reflectedLight.directDiffuse += pC * (diffuseColor.rgb * vec3(1.5, 1.15, 0.85) + vec3(0.010, 0.005, 0.002)) * pow(clamp(dot(-pV, pL), 0.0, 1.0), 3.0) * 0.9 * (1.0 - nv * 0.6); }
  if (ppFz > 0.0) reflectedLight.directDiffuse += pC * diffuseColor.rgb * ppFz * pow(1.0 - nv, 2.5) * clamp(nl * 0.6 + 0.4, 0.0, 1.0); }
#endif
if (ppFz > 0.0) { float nv = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0); reflectedLight.indirectDiffuse *= 1.0 + ppFz * 0.45 * pow(1.0 - nv, 3.0); }`
};
{
  const P = SoPeople, m0 = P.mat, d0 = P.dress;
  P.mat = function (pal, eye) {
    const m = m0.apply(this, arguments), u = m.userData.u; u.uKit = { value: new THREE.Vector4(0, 0, 0, 0.3) }; u.uFab = { value: new THREE.Vector4(0, 0.88, 0.5, 0.5) }; u.uArmS = { value: new THREE.Vector4(0.172, 1.385, 0.813, -0.582) }; u.uArmL = { value: new THREE.Vector4(0.28, 0.53, 0.09, 0.5) }; u.uFabC = { value: new THREE.Color(0.2, 0.19, 0.17) }; u.uBuild = { value: new THREE.Vector4(0, 0, 0, 0) }; const c0 = m.onBeforeCompile;
    m.onBeforeCompile = function (sh) {
      c0.apply(m, arguments); Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader.replace('attribute float aP, aT;', 'uniform vec4 uBuild, uKit; varying float vBend;\nattribute float aP, aT;').replace('vPart = aP;', `vBend = 0.0;
#ifdef USE_SKINNING
vBend = (1.0 - dot(normalize(boneMatX[1].xyz), normalize(boneMatY[1].xyz))) * min(1.0, 4.0 * skinWeight.x * skinWeight.y);
#endif
{ // some people are thin, some are broad, some carry it in front
  float by = position.y - uKit.x, bx = abs(position.x), w = uBuild.x; vec3 od = normalize(vec3(position.x, 0.0, position.z + 1e-4)); float tr = 1.0 - smoothstep(0.19, 0.27, bx), be = exp(-pow((by - 1.04) / 0.15, 2.0)), up2 = smoothstep(0.80, 0.93, by) * (1.0 - smoothstep(1.24, 1.43, by)); if (aP < 11.5) { transformed += od * tr * up2 * w * (0.016 + be * (position.z > 0.0 ? 0.030 : 0.014)); if (aP > 0.5 && aP < 3.5) { transformed += normal * smoothstep(0.20, 0.30, bx) * w * 0.007 * step(1.0, by); vec3 ld = normalize(vec3(position.x - sign(position.x) * 0.09, 0.0, position.z + 1e-4)); transformed += ld * w * 0.014 * smoothstep(0.35, 0.70, by) * (1.0 - smoothstep(0.80, 0.93, by)); } }
  else if (aP < 12.5) { float fy = position.y - uBuild.z; transformed += normal * uBuild.y * 0.0042 * exp(-pow((fy - 1.575) / 0.030, 2.0)) * smoothstep(0.022, 0.045, bx) * smoothstep(-0.03, 0.02, position.z); } }
vPart = aP;`);
      sh.fragmentShader = sh.fragmentShader.replace('vec3 soEm;', 'vec3 soEm;' + PPeople.PARS)
        .replace('diffuseColor.rgb = pc;', `ppH = 0.0; ppFz = 0.0; ppSp = 1.0; ppHr = 0.0; ppN = 0.5; ppF = length(fwidth(vBp)); ppSk = pi == 12 || pi == 0 ? 1.0 : 0.0; { float D = distance(vSoW, cameraPosition), far = 1.0 - smoothstep(9.0, 24.0, D);
if (pi >= 1 && pi <= 3) { if (uSuit < 0.5) pc = ppCloth(pi, uPal[pi], far) * vColor; else { vec3 kp = pc; float r = soRgh; ppCloth(pi, pc, far); ppH *= 0.45; soRgh = r; ppFz = 0.0; ppSp = 0.8; pc = kp; } }
else if (pi == 4) { ppH = 0.0007 * soN(vBp.xy * 60.0 + vBp.z * 47.0) * far; pc *= 0.86 + 0.24 * soN(vBp.xz * 38.0 + vBp.y * 30.0); soRgh = 0.58; ppSp = 0.8; }
else if (ppSk > 0.5) { float hy = vBp.y - uMth.x + 1.5637, ax = abs(vBp.x), bl = soN(vBp.xy * 62.0 + vBp.z * 45.0); pc *= mix(vec3(1.0), vec3(1.05, 0.93, 0.91), bl * 0.75); float tz = exp(-pow(ax / 0.020, 2.0)) * smoothstep(1.565, 1.60, hy) * step(0.04, vBp.z), ear = smoothstep(0.070, 0.078, ax) * step(1.55, hy) * step(ax, 0.12); pc *= mix(vec3(1.0), vec3(1.07, 0.88, 0.85), ear * 0.8);
  if (pi == 12) { float L = dot(texture2D(tSkin, vUv).rgb, vec3(0.33)); ppH = 0.0011 * L * (1.0 - smoothstep(0.0012, 0.004, ppF)); float lp = (1.0 - smoothstep(0.018, 0.026, ax)) * (1.0 - smoothstep(0.006, 0.012, abs(hy - 1.5637))) * step(0.07, vBp.z); soRgh = clamp(0.64 - 0.13 * tz - 0.15 * lp + 0.10 * (bl - 0.5), 0.4, 0.8); }
  else { soRgh = 0.62; vec2 aq = vec2(ax, vBp.y) - uArmS.xy; float al = dot(aq, uArmS.zw) - uArmL.y; if (al > -0.02 && ax > 0.3) { float kn = exp(-pow((al - 0.085) / 0.012, 2.0)), tp = smoothstep(0.125, 0.150, al); pc *= mix(vec3(1.0), vec3(1.06, 0.82, 0.78), max(kn * 0.7, tp * 0.8)); pc *= 0.90 + 0.16 * soN(vec2(al * 240.0, vBp.z * 130.0)); ppH = 0.0005 * soN(vec2(al * 330.0, vBp.z * 120.0)) * (1.0 - smoothstep(0.001, 0.003, ppF)); } }
  ppH += 0.00012 * soN(vBp.xy * 1500.0 + vBp.z * 1100.0) * (1.0 - smoothstep(0.0003, 0.0008, ppF)); ppSp = 0.72; }
else if (pi == 14) { ppHr = 1.0; ppN = soN(vec2(vUv.x * 520.0, vUv.y * 9.0)); pc *= 0.74 + 0.52 * ppN; soRgh = 0.82; ppSp = 0.35; }
else if (pi == 13) { vec3 V = normalize(cameraPosition - vSoW), N = inverseTransformDirection(normalize(vNormal), viewMatrix), r = reflect(-V, N); vec3 sk = normalize(vec3(uSunD.x, 0.50, uSunD.z)); pc += uDay * (vec3(0.85, 0.80, 0.72) * smoothstep(0.955, 0.985, dot(r, sk)) + vec3(0.10, 0.13, 0.17) * smoothstep(0.35, 0.8, r.y)); pc = mix(pc, pc * vec3(1.06, 0.86, 0.82), smoothstep(0.45, 0.9, length(vUv)) * soN(vec2(atan(vUv.y, vUv.x) * 9.0, length(vUv) * 4.0))); } }
diffuseColor.rgb = pc;`)
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor *= ppSp;')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec3 dX = dFdx(-vViewPosition), dY = dFdy(-vViewPosition); vec2 dh = vec2(dFdx(ppH), dFdy(ppH)); vec3 r1 = cross(dY, normal), r2 = cross(normal, dX); float dt = dot(dX, r1) * faceDirection; vec3 sg = sign(dt) * (dh.x * r1 + dh.y * r2) / max(abs(dt), 1e-10); float sl = length(sg); sg *= min(1.0, 0.85 / max(sl, 1e-4)); if (ppHr < 0.5) normal = normalize(normal - sg); }`)
        .replace('#include <aomap_fragment>', PPeople.LIT);
    }; m.customProgramCacheKey = () => 'ppBody'; return m;
  };
  P.dress = function (hum, s) { const r = d0.apply(this, arguments); try { PPeople.kit(hum, hum.spec || s); } catch (e) { console.error(e); } return r; };
}
