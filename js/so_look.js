'use strict';
/* so_look.js: how Sora City is lit and filmed. Soft sun shadows near you, a second shadow map for the whole skyline, blue sky in the shade,
   warm light off the sunny side of the street, air you can see the sun in, glass with rooms behind it; then one film for all of it:
   a gentle curve, real blacks, cool shade against warm light, motion blur, a trace of grain. */
const SL_TOUCH = matchMedia('(pointer: coarse)').matches && !matchMedia('(pointer: fine)').matches || /[?&]touch=1/.test(location.search);
const SOU = { uFarS: { value: null }, uFarM: { value: new THREE.Matrix4() }, uFarOn: { value: 0 }, uFarPx: { value: 1 / 2048 }, uDay: { value: 1 }, uEnvK: { value: 1 }, uSoT: { value: 0 }, uRimC: { value: new THREE.Color('#cfe0ff') }, uIns: { value: 0 }, uSunD: { value: new THREE.Vector3(0.5, 0.7, 0.4) }, uPow: { value: 1 }, uKeyP: { value: new THREE.Vector4(0, -999, 0, 1) }, uKeyC: { value: new THREE.Color(0, 0, 0) }, uBnc: { value: new THREE.Color(0, 0, 0) }, uBncD: { value: new THREE.Vector3(0, 1, 0) } };
/* ---------- shadows: a soft filter near you, the city-wide map beyond it ---------- */
{
  const C = THREE.ShaderChunk, k = 'shadowmap_pars_fragment', s = C[k], a = s.indexOf('float getShadow('), b = s.indexOf('vec2 cubeToUV(');
  C[k] = s.slice(0, a) + `
#ifndef SO_W
  float soFar(){ return 1.0; }
#endif
float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
  shadowCoord.xyz /= shadowCoord.w; shadowCoord.z += shadowBias; vec2 e = abs(shadowCoord.xy - 0.5) * 2.0; float m = max(e.x, e.y);
  if (m >= 1.0 || shadowCoord.z > 1.0) return soFar();
  vec2 t = 1.0 / shadowMapSize; float an = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832, s = texture2DCompare(shadowMap, shadowCoord.xy, shadowCoord.z);
  for (int i = 0; i < SO_PCF; i++) { float r = sqrt((float(i) + 0.6) / float(SO_PCF)) * shadowRadius * mix(1.0, 3.6, m * m), q = an + float(i) * 2.39996; s += texture2DCompare(shadowMap, shadowCoord.xy + vec2(cos(q), sin(q)) * r * t, shadowCoord.z); }
  s /= float(SO_PCF) + 1.0; float f = smoothstep(0.86, 1.0, m); return f > 0.0 ? mix(s, soFar(), f) : s;
}
#endif
#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
` + s.slice(b);
  /* the point-light half of the chunk sits inside an #if of its own already; close the guard we opened */
  C[k] = '#ifndef SO_PCF\n#define SO_PCF 6\n#endif\n' + C[k].replace(/#endif\s*$/, '#endif\n');
}
const SO_FARGL = `
varying vec3 vSoW; uniform sampler2D uFarS; uniform mat4 uFarM; uniform float uFarOn, uFarPx, uDay, uEnvK, uSoT, uIns, uPow; uniform vec3 uRimC, uSunD, uKeyC, uBnc, uBncD; uniform vec4 uKeyP;
#define SO_W
float soFarS(vec3 wp, float bias){ if (uFarOn < 0.5) return 1.0; vec4 q = uFarM * vec4(wp, 1.0); vec3 p = q.xyz * 0.5 + 0.5; vec2 e = abs(p.xy - 0.5) * 2.0; if (max(e.x, e.y) > 0.995 || p.z > 1.0) return 1.0; vec2 g = p.xy / uFarPx - 0.5, f = fract(g); g = (floor(g) + 0.5) * uFarPx; float z = p.z - bias;
  float a = step(z, texture2D(uFarS, g).r), b = step(z, texture2D(uFarS, g + vec2(uFarPx, 0.0)).r), c = step(z, texture2D(uFarS, g + vec2(0.0, uFarPx)).r), d = step(z, texture2D(uFarS, g + vec2(uFarPx)).r); return mix(mix(mix(a, b, f.x), mix(c, d, f.x), f.y), 1.0, smoothstep(0.9, 0.995, max(e.x, e.y))); }
float soFar(){ return soFarS(vSoW, 0.0016); }
float soH(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float soN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(soH(i), soH(i + vec2(1.0, 0.0)), f.x), mix(soH(i + vec2(0.0, 1.0)), soH(i + vec2(1.0)), f.x), f.y); }`;
/* every lit material in the game goes through here */
function soShade(sh, o = {}) {
  Object.assign(sh.uniforms, SOU);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSoW;').replace('#include <project_vertex>', `#include <project_vertex>\n{ vec4 soP = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n soP = instanceMatrix * soP;\n#endif\n vSoW = (modelMatrix * soP).xyz; }`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + SO_FARGL + (o.pars || '')).replace('#include <envmap_physical_pars_fragment>', THREE.ShaderChunk.envmap_physical_pars_fragment.replace(/\* envMapIntensity/g, '* envMapIntensity * uEnvK'));
  sh.fragmentShader = sh.fragmentShader.replace('#include <aomap_fragment>', `#include <aomap_fragment>
#if NUM_DIR_LIGHTS > 0 && !( defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0 )
  reflectedLight.directDiffuse *= mix(1.0, soFar(), step(0.5, uFarOn)); reflectedLight.directSpecular *= soFar();
#endif
  { vec3 kd = uKeyP.xyz - vSoW; float kl = length(kd); if (kl < uKeyP.w) { float ka = 1.0 - kl / uKeyP.w; reflectedLight.directDiffuse += diffuseColor.rgb * uKeyC * ka * ka * (0.25 + 0.75 * clamp(dot(inverseTransformDirection(normal, viewMatrix), kd / kl), 0.0, 1.0)); } }
  // sunlight comes back off the bright side of the street and the ground: warm, low, and strongest where the sun itself does not reach
  { float bn = 0.5 - 0.5 * dot(inverseTransformDirection(normal, viewMatrix), uBncD); reflectedLight.indirectDiffuse += diffuseColor.rgb * uBnc * (bn * bn * exp(-max(vSoW.y, 0.0) * 0.022)); }
` + (o.soft ? `{ // skin, hair and cloth: light bleeds a little past the edge of shade, and the sky catches the outline
  vec3 V = normalize(vViewPosition); float fr = pow(1.0 - clamp(dot(V, normal), 0.0, 1.0), 3.2); vec3 wn = inverseTransformDirection(normal, viewMatrix);
  reflectedLight.indirectDiffuse += diffuseColor.rgb * uRimC * fr * (0.55 + 0.45 * wn.y) * uSoSoft; reflectedLight.directDiffuse += diffuseColor.rgb * vec3(0.10, 0.035, 0.02) * uSoSoft * uDay * smoothstep(-0.35, 0.1, dot(wn, uSunD)) * (1.0 - smoothstep(0.1, 0.45, dot(wn, uSunD)));
}` : ''));
}
{
  const pr = THREE.MeshStandardMaterial.prototype, o0 = pr.onBeforeCompile;
  pr.onBeforeCompile = function (sh, r) { o0.call(this, sh, r); sh.uniforms.uDtAmt.value *= 0.55; sh.uniforms.uSoSoft = { value: (this.userData && this.userData.slSoft) || 0 }; soShade(sh, { soft: true, pars: 'uniform float uSoSoft;' }); };
}
/* ---------- glass with rooms behind it ---------- */
function soFacade(tex, cell, o = {}) {
  const m = new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: o.rough || 0.86, metalness: 0, envMapIntensity: 1 }); m.userData.seed = true; m.userData.dt = 0;
  const U = { uGrid: { value: new THREE.Vector2(4, o.shop ? 1 : 4) }, uCell: { value: new THREE.Vector2(cell[0], cell[1]) }, uLit: { value: o.lit == null ? 0.42 : o.lit }, uShop: { value: o.shop ? 1 : 0 }, uTintG: { value: new THREE.Color(o.glass || '#6f8796') }, ...PH.uni(o.ph || 'none') };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U); soShade(sh, { pars: `varying float vSeed; varying vec3 vSoN; uniform vec2 uCell, uGrid; uniform float uLit, uShop; uniform vec3 uTintG; float soG, soWl; vec3 soE; ${PH.pars}
vec3 soRoom(vec2 cu, vec3 N, vec3 V, float dist){
  vec2 id = floor(cu), f = fract(cu); vec3 T = vec3(N.z, 0.0, -N.x); vec3 rd = vec3(dot(V, T), V.y, max(0.05, -dot(V, N))); float sq = floor(vSeed * 499.0 + 0.5); vec2 rs = floor(vec2(id.x + sq * 0.377 * 8.0, id.y * 3.0 + sq * 1.0) + 0.5); float h = soH(rs), h2 = soH(rs + 7.1), h3 = soH(rs + 3.3);
  float dp = mix(4.2, 6.5, uShop); vec3 p = vec3(f * uCell, 0.0), t = vec3((rd.x > 0.0 ? uCell.x - p.x : -p.x) / (abs(rd.x) < 1e-3 ? 1e-3 : rd.x), (rd.y > 0.0 ? uCell.y - p.y : -p.y) / (abs(rd.y) < 1e-3 ? 1e-3 : rd.y), dp / rd.z); float k = min(t.x, min(t.y, t.z)); vec3 q = p + rd * k;
  vec3 wall = mix(vec3(0.56, 0.50, 0.42), mix(vec3(0.42, 0.46, 0.50), vec3(0.60, 0.42, 0.33), h2), h3 * 0.7), c;
  if (k == t.z) { c = wall; vec2 w = q.xy / uCell; float a = step(abs(w.x - 0.25 - 0.5 * h), 0.13) * step(abs(w.y - 0.56), 0.13); c = mix(c, vec3(h3, 0.35 + 0.4 * h, 0.5 * h2) * 0.6, a); c *= mix(1.0, 0.34, step(w.y, 0.30 + 0.22 * h3) * step(abs(w.x - h2), 0.32)); if (uShop > 0.5) { // shelves with things on them
    float sy = w.y * 6.5, row = floor(sy), fy = fract(sy), col = w.x * uCell.x * 7.0 + soH(vec2(row, rs.x)) * 3.0, id2 = floor(col), fx = fract(col); float ht = 0.38 + 0.45 * soH(vec2(floor(id2 / 3.0), row) + rs), a1 = soH(vec2(floor(id2 / 3.0) + 5.0, row * 3.0) + rs), a2 = soH(vec2(id2, row * 7.0) + rs); vec3 g = mix(mix(vec3(0.62, 0.52, 0.40), vec3(0.50, 0.16, 0.12), step(0.55, a1)), mix(vec3(0.16, 0.26, 0.30), vec3(0.70, 0.66, 0.56), step(0.8, a1)), step(0.68, a1)) * (0.6 + 0.5 * a2); g *= 0.55 + 0.45 * smoothstep(0.0, 0.18, min(fx, 1.0 - fx)); float itm = step(0.10, fy) * step(fy, 0.10 + ht) * step(0.06, a2); vec3 sh = mix(vec3(0.10, 0.085, 0.07), g, itm); sh = mix(sh, vec3(0.30, 0.22, 0.15), step(fy, 0.09)); sh *= 0.72 + 0.4 * fy; c = mix(c, sh, step(0.14, w.y) * step(w.y, 0.80)); } }
  else if (k == t.y) c = rd.y > 0.0 ? vec3(0.72) + step(abs(fract(q.z * 0.45) - 0.5), 0.1) * 0.5 * uShop : vec3(0.23, 0.17, 0.12); else c = wall * 0.72;
  float deep = clamp(q.z / dp, 0.0, 1.0), lit = step(1.0 - uLit, h) * (1.0 - uDay); lit = max(lit, uShop * 0.85) * mix(uPow, 1.0, uDay); vec3 lamp = h2 > 0.7 ? vec3(0.85, 0.95, 1.1) : vec3(1.35, 0.95, 0.58);
  vec3 r = c * (mix(0.85, 0.16, sqrt(deep)) * uDay * 0.75 + lamp * lit * mix(1.25, 0.8, deep) * mix(1.0, 0.45, uDay)) + c * 0.012;
  float bl = fract(h * 7.3) < 0.55 && uShop < 0.5 ? fract(h2 * 5.7) * 0.75 : 0.0; if (f.y > 1.0 - bl) { vec3 b = mix(vec3(0.78, 0.74, 0.66), vec3(0.45, 0.47, 0.5), h3) * (0.82 + 0.18 * step(0.3, fract(f.y * uCell.y * 9.0))); r = b * (0.42 * uDay + lamp * lit * 0.5 + 0.01); }
  return mix(r, wall * (0.22 * uDay + lamp * lit * 0.8), smoothstep(90.0, 260.0, dist));
}` });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aS; varying float vSeed; varying vec3 vSoN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSeed = aS; vSoN = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `vec4 soTx = texture2D(map, vUv); soG = clamp(1.0 - soTx.a / 0.88, 0.0, 1.0); soWl = clamp((1.0 - soTx.a) * 10.0, 0.0, 1.0) * (1.0 - soG); { vec3 V = vSoW - cameraPosition; float D = length(V); V /= D; vec3 N = normalize(vSoN); phT = vec3(N.z, 0.0, -N.x); phB = vec3(0.0, 1.0, 0.0); vec2 mt = vUv * uGrid * uCell; phUv = mt / uPh.x; soE = vec3(0.0);
  // glass sits back in the wall: looking along the wall you see the side of the opening first
  if (soG > 0.5 && D < 90.0) { vec2 sh = vec2(dot(V, phT), V.y) / max(0.12, -dot(V, N)) * 0.16; vec4 t2 = texture2D(map, vUv + sh / (uGrid * uCell)); float rv = smoothstep(0.55, 0.8, t2.a) * (1.0 - smoothstep(55.0, 90.0, D)); soTx.rgb = mix(soTx.rgb, t2.rgb * 0.42, rv); soG *= 1.0 - rv; }
  if (soG > 0.02) soE = soRoom(vUv * uGrid, N, V, D) * uTintG * 1.7;
  // brick, stone and plaster from photographs, then what weather does to them
  if (soG < 0.98) { soTx.rgb *= mix(vec3(1.0), phCol(), soWl); float sd = vSeed * 91.0, st = soN(vec2(mt.x * 2.1 + sd, mt.y * 0.07 + sd)) * 0.6 + soN(vec2(mt.x * 6.3 - sd, mt.y * 0.16)) * 0.4, bg = soN(mt * 0.11 + sd), lo = exp(-max(vSoW.y, 0.0) * 0.8); soTx.rgb *= 1.0 - (0.34 * smoothstep(0.52, 0.86, st) + 0.16 * smoothstep(0.4, 0.8, bg)) * vec3(0.86, 0.95, 1.0); soTx.rgb *= 1.0 - 0.42 * lo * (0.5 + 0.8 * soN(mt * vec2(1.7, 3.0) + sd)); } } diffuseColor.rgb = soTx.rgb;`).replace('#include <color_fragment>', 'diffuseColor.rgb = diffuseColor.rgb * vColor + vec3(0.012, 0.016, 0.02) * soG;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, 0.06, soG);').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor = mix(material.specularColor, vec3(0.11, 0.12, 0.13), soG);').replace('#include <normal_fragment_maps>', PH.norm('soWl')).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += soE * soG;');
  }; m.customProgramCacheKey = () => 'soFacade'; return m;
}
/* ---------- plain city surfaces ---------- */
function soMat(o = {}, ex = {}) {
  const ph = ex.ph || 'conc', base = new THREE.Color(ex.base || '#ffffff'), m = new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: 0.9 }, o)); m.userData.dt = 0; Object.assign(m.userData, ex.ud || {}); const U = PH.uni(ph); U.uPhB = { value: base }; if (o.map || ex.key === 'lp' || ex.key === 'ne') U.uPh.value.set(3, 0, 0, 0); else if (ex.key === 'm') { U.uPh.value.y *= 0.25; U.uPh.value.z = 0.45; }
  m.onBeforeCompile = sh => { soShade(sh, { pars: PH.pars + 'uniform vec3 uPhB;' + (ex.pars || '') }); Object.assign(sh.uniforms, U); if (ex.uni) Object.assign(sh.uniforms, ex.uni);
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nphAim(vSoW); vec3 phC = phCol(); diffuseColor.rgb *= uPhB * phC;\n{ float g = soN(vSoW.xz * 0.9 + vSoW.y * 0.7) * 0.5 + soN(vSoW.xz * 0.13) * 0.5; diffuseColor.rgb *= 0.86 + 0.26 * g; }' + (ex.color || '')).replace('#include <normal_fragment_maps>', PH.norm('1.0')); if (ex.post) ex.post(sh); };
  m.customProgramCacheKey = () => 'soMat' + (ex.key || ''); return m; }

/* ---------- the quality ladder ---------- */
Object.assign(GFX_PRESETS.low, { pr: 0.8, post: true, bloom: false, shadows: false, shadowRes: 0, far: 1024, rays: 0, blur: 4, desc: 'City shadows and the film look only. For phones and old laptops.' });
Object.assign(GFX_PRESETS.medium, { pr: 1, post: true, bloom: true, shadows: true, shadowRes: 1024, far: 1024, rays: 7, blur: 5, desc: 'Soft shadows, sunbeams, glow and motion blur.' });
Object.assign(GFX_PRESETS.high, { post: true, bloom: true, shadowRes: 2048, far: 2048, rays: 12, blur: 8, desc: 'Sharper shadows, smoother edges, contact shading, fuller sunbeams.' });
Object.assign(GFX_PRESETS.ultra, { post: true, bloom: true, shadowRes: 4096, far: 2048, rays: 18, blur: 10 });
if (SL_TOUCH) SETTING_DEFAULTS.gfx = 'medium'; SETTING_DEFAULTS.blur = true;
const SLFx = { speed: 0, hit: 0, pop: 0, prev: new THREE.Matrix4(), vp: new THREE.Matrix4(), has: false, focus: 4 };

/* ---------- the sky ---------- */
const SoSky = {
  make(S) {
    const n = 256, d = new Uint8Array(n * n * 4), P = (x, y, p, s) => { const xi = Math.floor(x), yi = Math.floor(y), f = (a, b) => hash2(((a % p) + p) % p + s, ((b % p) + p) % p + s * 3), u = x - xi, v = y - yi, su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v); return lerp(lerp(f(xi, yi), f(xi + 1, yi), su), lerp(f(xi, yi + 1), f(xi + 1, yi + 1), su), sv); };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let a = 0, b = 0, w = 0.5, p = 4; for (let o = 0; o < 6; o++) { a += w * P(i / n * p, j / n * p, p, 11 + o); b += w * P(i / n * p, j / n * p, p, 71 + o); w *= 0.5; p *= 2; } const k = (j * n + i) * 4; d[k] = a * 255; d[k + 1] = b * 255; d[k + 2] = P(i / 4, j / 4, 64, 5) * 255; d[k + 3] = 255; }
    const t = this.noise = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
    const m = this.mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: { tN: { value: t }, tDay: { value: PH.tex('skyDay', false, { flat: 1, full: 1 }) }, tDusk: { value: PH.tex('skyDusk', false, { flat: 1, full: 1 }) }, tStorm: { value: PH.tex('skyStorm', false, { flat: 1, full: 1 }) }, uSun: SOU.uSunD, uT: { value: 0 }, uDayS: { value: 1 }, uDusk: { value: 0 }, uStorm: { value: 0 }, uHaze: { value: new THREE.Color('#c4d8e4') }, uFlash: { value: 0 }, uStars: { value: 0 } }, vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
      fragmentShader: `uniform sampler2D tN, tDay, tDusk, tStorm; uniform vec3 uSun, uHaze; uniform float uT, uDayS, uDusk, uStorm, uFlash, uStars; varying vec3 vD; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){ vec3 d = normalize(vD); float y = max(d.y, 0.0), s = max(dot(d, uSun), 0.0);
  vec3 top = mix(vec3(0.010, 0.018, 0.055), vec3(0.050, 0.155, 0.40), uDayS), mid = mix(vec3(0.022, 0.034, 0.070), vec3(0.24, 0.45, 0.72), uDayS), hor = uHaze; top = mix(top, vec3(0.10, 0.10, 0.28), uDusk * 0.75); mid = mix(mid, vec3(0.62, 0.30, 0.30), uDusk * 0.8);
  vec3 c = mix(hor, mid, smoothstep(0.0, 0.22, y)); c = mix(c, top, smoothstep(0.12, 0.75, y));
  vec3 sc = mix(vec3(1.0, 0.86, 0.62), vec3(1.0, 0.46, 0.18), uDusk); 
  if (uStars > 0.01 && y > 0.02) { vec2 q = d.xz / (0.4 + y) * 90.0, i = floor(q); float r = h(i); c += vec3(0.9, 0.95, 1.1) * step(0.985, r) * smoothstep(0.32, 0.0, length(fract(q) - 0.5)) * uStars * (0.4 + 0.6 * sin(uT * 2.0 + r * 90.0)); }
  { float az = (atan(d.z, d.x) - atan(uSun.z, uSun.x)) / 6.28318, el = 0.004 + 0.99 * asin(clamp(d.y, 0.0, 1.0)) / 1.5708; vec3 pd = texture2D(tDay, vec2(az + 0.5947 + uT * 0.00002, el)).rgb, pk = texture2D(tDusk, vec2(az + 0.5337, el)).rgb, ps = texture2D(tStorm, vec2(az, el)).rgb; pd *= pd * 6.0; pk *= pk * 6.0; ps *= ps * 6.0;
    pk = mix(pk, pk * vec3(1.35, 0.80, 0.58), smoothstep(0.55, 0.0, y) * uDusk); vec3 ph = mix(pd * 0.40, pk * 0.46, smoothstep(0.05, 0.75, uDusk)); ph = mix(ph, ps * 0.42, uStorm); float lm = dot(mix(pd, ps, uStorm), vec3(0.33)); vec3 nt = mix(c, vec3(0.030, 0.034, 0.048), smoothstep(0.9, 2.6, lm) * 0.8); c = mix(nt, ph, uDayS); c = mix(c, uHaze, smoothstep(0.16, 0.0, d.y) * 0.72);
    c += sc * (pow(s, 6.0) * 0.06 + pow(s, 60.0) * 0.30 + pow(s, 900.0) * 1.6) * uDayS * (1.0 - uStorm); c += sc * smoothstep(0.99985, 0.99993, dot(d, uSun)) * 40.0 * uDayS * (1.0 - uStorm); }
  c = mix(c, vec3(0.8, 0.9, 1.0), uFlash * 0.5); gl_FragColor = vec4(c, 1.0); }` });
    m.color = new THREE.Color(1, 1, 1); const s = new THREE.Mesh(new THREE.SphereGeometry(3000, 40, 24), m); s.renderOrder = -10; s.frustumCulled = false; S.add(s); return s;
  },
  /* what glass and paint reflect: this sky, a dark street, and the shape of a skyline */
  env() { if (!this.pm) { this.pm = this.env0(); PH.load('env', im => { const t = new THREE.Texture(im); t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; const S = new THREE.Scene(), g = new THREE.SphereGeometry(50, 48, 32), m = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { t: { value: t } }, vertexShader: 'varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform sampler2D t; varying vec3 v; void main(){ vec3 d = normalize(v); vec3 c = texture2D(t, vec2(atan(d.z, d.x) / 6.28318 + 0.5, asin(clamp(d.y, -1.0, 1.0)) / 3.14159 + 0.5)).rgb; c *= c * 6.0; if (d.y < -0.02) c *= 0.55; gl_FragColor = vec4(c, 1.0); }' }); S.add(new THREE.Mesh(g, m)); const p = new THREE.PMREMGenerator(R.renderer), o = this.pm; this.pm = p.fromScene(S, 0, 0.1, 100).texture; g.dispose(); m.dispose(); t.dispose(); for (const W of [SoCity.W, World.cur]) if (W && W.scene && W.scene.environment === o) W.scene.environment = this.pm; }, 1); } return this.pm; },
  env0() {
    if (this.pm) return this.pm; const S = new THREE.Scene(), g = new THREE.SphereGeometry(50, 24, 16), m = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: {}, vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec3 v; float h(float x){ return fract(sin(x * 91.7) * 4371.1); } void main(){ vec3 d = normalize(v); float a = atan(d.z, d.x) / 6.2832 + 0.5, y = d.y; vec3 c = mix(vec3(0.72, 0.80, 0.86), vec3(0.16, 0.33, 0.62), smoothstep(0.0, 0.7, y)); c += vec3(1.0, 0.8, 0.55) * pow(max(dot(d, normalize(vec3(0.5, 0.6, 0.42))), 0.0), 24.0) * 2.2; float k = 0.0; for (int i = 0; i < 3; i++) { float n = 26.0 + float(i) * 17.0, id = floor(a * n) + float(i) * 40.0; k = max(k, step(y, 0.04 + 0.26 * h(id) * h(id + 3.0)) * step(0.35, h(id + 9.0))); } c = mix(c, mix(vec3(0.24, 0.25, 0.27), vec3(0.36, 0.38, 0.42), h(floor(a * 60.0))), k * 0.8); c = mix(c, vec3(0.13, 0.125, 0.12), smoothstep(0.01, -0.05, y)); gl_FragColor = vec4(c, 1.0); }` });
    S.add(new THREE.Mesh(g, m)); const p = new THREE.PMREMGenerator(R.renderer); this.pm = p.fromScene(S, 0, 0.1, 100).texture; g.dispose(); m.dispose(); return this.pm;
  },
  tick(W) {
    const U = this.mat && this.mat.uniforms; if (!U || !W.sun) return; const Q = Realism, hr = Q.s.dayNight ? Q.hour : 13, el = Math.sin((hr - 6) / 12 * Math.PI), day = smooth(clamp((el + 0.1) / 0.36, 0, 1)), dusk = clamp(1 - Math.abs(el) / 0.34, 0, 1), st = Q.raining || 0;
    SOU.uDay.value = Inside && Inside.cur ? 1 : day; SOU.uIns.value = Inside && Inside.cur ? 1 : 0; SOU.uSoT.value = W.t; SOU.uSunD.value.copy(W.sunOff).normalize(); SOU.uEnvK.value = (Inside && Inside.cur ? 0.35 : lerp(0.2, 1.0, day)) * (1 - st * 0.35); U.uT.value = W.t; U.uDayS.value = day; U.uDusk.value = dusk * day; U.uStorm.value = st; U.uFlash.value = Q.flashK || 0; U.uStars.value = (1 - day) * (1 - st); this.day = day; this.dusk = dusk * day; this.storm = st;
    if (W.scene.fog) { const f = W.scene.fog; f.near = 1e6; f.far = 2e6; U.uHaze.value.set('#b9cfdd').lerp(SoSky._a.set('#e0a070'), dusk * 0.75 * day).lerp(SoSky._a.set('#0d1428'), (1 - day) * 0.95).lerp(SoSky._a.set('#7d868e'), st * 0.8 * (0.35 + 0.65 * day)); if (W.scene.background && W.scene.background.isColor) W.scene.background.copy(U.uHaze.value); }
    /* one light for the whole day: a clean morning, a near-white noon, a long warm evening; the shade is always lit by blue sky and by sun bounced off the other side of the street */
    SOU.uBnc.value.setRGB(0, 0, 0); if (!(Inside && Inside.cur)) { const k = Math.pow(clamp(el / 0.72, 0, 1), 0.55), am = hr < 12 ? 0.05 * (1 - k) : 0, gold = this.gold = smooth(clamp((0.62 - el) / 0.46, 0, 1)) * day * (1 - st * 0.8), c = SoSky._a; W.sun.intensity *= day < 0.5 ? 1.7 : 1.06 + gold * 0.16; W.sun.color.lerp(c.setRGB(1, lerp(0.50, 0.955, k) + am, lerp(0.22, 0.885, k) + am * 2), day * (1 - st * 0.7));
      if (W.hemi) { W.hemi.intensity *= lerp(4.9, 1.24, day); W.hemi.color.lerp(c.setRGB(0.70, 0.83, 1.02), 0.8 * day * (1 - st)).lerp(c.setRGB(0.74, 0.74, 0.96), gold * 0.4); W.hemi.groundColor.lerp(c.set('#4a4c5c'), 0.75 * (1 - day)).lerp(c.setRGB(0.47, 0.41, 0.33), 0.8 * day); } SOU.uBnc.value.copy(W.sun.color).multiplyScalar(W.sun.intensity * 0.11 * day * (1 - st)); const D = SOU.uSunD.value, n = Math.hypot(D.x, D.z) || 1; SOU.uBncD.value.set(D.x / n * 0.9, 0.44, D.z / n * 0.9); } SOU.uRimC.value.set('#a9c4e8').lerp(SoSky._a.set('#ff9d6b'), dusk * day * 0.6).multiplyScalar(0.5); if (W.sunDisc) W.sunDisc.visible = false;
  }, _a: new THREE.Color()
};

/* ---------- the skyline's own shadow map, redrawn only when the sun or you have moved ---------- */
const SoFar = {
  R: 460, last: new THREE.Vector3(1e9, 0, 0), sun: new THREE.Vector3(), t: 0,
  init() { const n = Gfx.preset().far || 1024; if (this.rt && this.n === n) return; if (this.rt) { this.rt.depthTexture.dispose(); this.rt.dispose(); } this.n = n; this.rt = new THREE.WebGLRenderTarget(n, n, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.rt.texture.generateMipmaps = false; const d = this.rt.depthTexture = new THREE.DepthTexture(n, n); d.type = THREE.UnsignedIntType; d.minFilter = d.magFilter = THREE.NearestFilter; this.cam = new THREE.OrthographicCamera(-this.R, this.R, this.R, -this.R, 1, 1500); this.cam.layers.set(5); this.mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false }); this.last.set(1e9, 0, 0); SOU.uFarS.value = d; SOU.uFarPx.value = 1 / n; },
  tick(W, dt) {
    if (!W.soFar || !W.sun || Inside.cur) return; this.init(); this.t -= dt; const c = R.camera.position, s = SOU.uSunD.value, moved = Math.hypot(c.x - this.last.x, c.z - this.last.z) > 90, turned = s.distanceToSquared(this.sun) > 0.00003; if (!(moved || (turned && this.t <= 0))) return;
    this.t = SL_TOUCH ? 3 : 1.6; this.last.set(c.x, 0, c.z); this.sun.copy(s); const C = this.cam, k = 2 * this.R / this.n; const X = V3(c.x, 0, c.z).add(R.camera.getWorldDirection(V3()).setY(0).multiplyScalar(140)); C.up.set(0, 1, 0); C.position.set(0, 0, 0).addScaledVector(s, 700); C.lookAt(0, 0, 0); C.updateMatrixWorld(); const v = X.clone().applyMatrix4(C.matrixWorldInverse.copy(C.matrixWorld).invert()); v.x = Math.round(v.x / k) * k; v.y = Math.round(v.y / k) * k; const o = V3(v.x, v.y, 0).applyMatrix4(C.matrixWorld); C.position.copy(o); C.updateMatrixWorld(); C.matrixWorldInverse.copy(C.matrixWorld).invert();
    const r = R.renderer, S = W.scene, au = r.shadowMap.autoUpdate, bg = S.background, ov = S.overrideMaterial, rt = r.getRenderTarget(), vis = []; for (const m of W.soFar) if (!m.visible) { vis.push(m); m.visible = true; } r.shadowMap.autoUpdate = false; S.background = null; S.overrideMaterial = this.mat; r.setRenderTarget(this.rt); r.clear(); r.render(S, C); r.setRenderTarget(rt); S.overrideMaterial = ov; S.background = bg; r.shadowMap.autoUpdate = au; for (const m of vis) m.visible = false;
    SOU.uFarM.value.multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse); SOU.uFarOn.value = 1;
  }
};

/* ---------- post ---------- */
{
  const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', H = `precision highp float; precision highp sampler2D; varying vec2 vUv; float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float ign(vec2 p){ return fract(52.9829189 * fract(dot(floor(p), vec2(0.06711056, 0.00583715)))); }`;
  const init0 = Post.init; Post.init = function () {
    if (this.quad) return; init0.call(this); const u = v => ({ value: v });
    /* contact shade under and between things, and sunbeams in the air: worked out together from the depth picture, small, then softened together */
    this.mAir = new THREE.ShaderMaterial({ defines: { N: 8, NA: 10 }, uniforms: { tDepth: u(null), uInv: u(new THREE.Matrix4()), uCam: u(new THREE.Vector3()), uFarS: SOU.uFarS, uFarM: SOU.uFarM, uSun: SOU.uSunD, uRes: u(new THREE.Vector2()), uT: u(0), uFy: u(1), uOn: u(1) }, vertexShader: VS, depthTest: false, depthWrite: false, fragmentShader: H + `uniform sampler2D tDepth, uFarS; uniform mat4 uInv, uFarM; uniform vec3 uCam, uSun; uniform float uT, uFy, uOn; uniform vec2 uRes;
vec3 P(vec2 q){ vec4 w = uInv * vec4(q * 2.0 - 1.0, texture2D(tDepth, q).r * 2.0 - 1.0, 1.0); return w.xyz / w.w; }
void main(){ vec3 p = P(vUv), v = p - uCam; float L0 = length(v), ray = 0.0, ao = 1.0; v /= L0; float L = min(L0, 260.0);
  if (uOn > 0.5) { float j = ign(vUv * uRes + 5.588 * mod(uT, 8.0)), a = 0.0; for (int i = 0; i < N; i++) { float t = (float(i) + j) / float(N); t = t * t * L; vec3 q3 = uCam + v * t; vec4 q = uFarM * vec4(q3, 1.0); vec3 s = q.xyz * 0.5 + 0.5; float in1 = step(max(abs(s.x - 0.5), abs(s.y - 0.5)), 0.498); float lit = mix(1.0, step(s.z - 0.0012, texture2D(uFarS, s.xy).r), in1); a += lit * exp(-max(q3.y, 0.0) * 0.012) * 2.0 * ((float(i) + j) / float(N)) / float(N); }
    float g = max(dot(v, uSun), 0.0); ray = a * (0.12 + 0.55 * pow(g, 4.0) + 1.1 * pow(g, 20.0)) * (1.0 - exp(-L * 0.0105)); }
  if (L0 < 160.0) { vec2 e = 1.0 / uRes; vec3 r = P(vUv + vec2(e.x, 0.0)) - p, l = p - P(vUv - vec2(e.x, 0.0)), t = P(vUv + vec2(0.0, e.y)) - p, b = p - P(vUv - vec2(0.0, e.y)); vec3 dx = dot(r, r) < dot(l, l) ? r : l, dy = dot(t, t) < dot(b, b) ? t : b, n = normalize(cross(dx, dy)); if (dot(n, v) > 0.0) n = -n;
    float o = 0.0, a0 = ign(gl_FragCoord.xy) * 6.2832; for (int i = 0; i < NA; i++) { float fi = float(i), R = mod(fi, 2.0) < 0.5 ? 0.42 : 2.4, q = a0 + fi * 2.39996, s = sqrt((fi + 0.6) / float(NA)) * R * uFy / L0; s = clamp(s, 1.5 * e.y, 0.22); vec3 w = P(vUv + vec2(cos(q) * e.x / e.y, sin(q)) * s) - p; float d = length(w) + 1e-4; o += max(0.0, dot(w, n) / d - 0.10 - 0.0012 * L0) * (1.0 - smoothstep(R * 0.6, R * 1.5, d)); } ao = clamp(1.0 - o / float(NA) * 1.7, 0.0, 1.0); }
  gl_FragColor = vec4(ao, min(L0, 9000.0), ray, 1.0); }` });
    this.mAB = new THREE.ShaderMaterial({ uniforms: { tSrc: u(null), uDir: u(new THREE.Vector2()) }, vertexShader: VS, depthTest: false, depthWrite: false, fragmentShader: H + `uniform sampler2D tSrc; uniform vec2 uDir; void main(){ vec3 c = texture2D(tSrc, vUv).rgb; float a = c.r, w = 1.0, y = c.b, wy = 1.0; for (int i = -3; i <= 3; i++) { if (i == 0) continue; vec3 s = texture2D(tSrc, vUv + uDir * float(i)).rgb; float k = exp(-abs(s.g - c.g) * 14.0 / (0.6 + c.g * 0.25)), g = exp(-float(i * i) * 0.16); a += s.r * k; w += k; y += s.b * g; wy += g; } gl_FragColor = vec4(a / w, c.g, y / wy, 1.0); }` });
    /* bright points for the soft veil a lens gives them: four taps, so small lamps do not flicker */
    this.mBright = new THREE.ShaderMaterial({ uniforms: { tSrc: u(null), uE: u(new THREE.Vector2()) }, vertexShader: VS, depthTest: false, depthWrite: false, fragmentShader: H + `uniform sampler2D tSrc; uniform vec2 uE; vec3 B(vec2 o){ vec3 c = min(texture2D(tSrc, vUv + o * uE).rgb, vec3(24.0)); float l = max(c.r, max(c.g, c.b)), s = clamp(l - 0.9, 0.0, 1.6); s = s * s / 3.2; return c * max(s, l - 1.7) / max(l, 1e-4) / (1.0 + l * 0.12); } void main(){ gl_FragColor = vec4((B(vec2(-1.0, -1.0)) + B(vec2(1.0, -1.0)) + B(vec2(-1.0, 1.0)) + B(vec2(1.0, 1.0))) * 0.25, 1.0); }` });
    this.mComp = new THREE.ShaderMaterial({ defines: { TAPS: 8, DOFN: SL_TOUCH ? 16 : 34, B0: SL_TOUCH ? 0 : 1 },
      uniforms: { tSrc: u(null), tDepth: u(null), tB0: u(null), tB1: u(null), tB2: u(null), tAir: u(null), uRayC: u(new THREE.Color()), uDof: u(0), uFocD: u(3), uOnB: u(1), uOnR: u(0), uTime: u(0), uRes: u(new THREE.Vector2(1, 1)), uSense: u(0), uHurt: u(0), uHi: u(1), uBlur: u(1), uExp: u(1), uTint: u(new THREE.Color(1, 1, 1)), uHaze: u(new THREE.Color()), uSunC: u(new THREE.Color()), uSun: SOU.uSunD, uCam: u(new THREE.Vector3()), uInv: u(new THREE.Matrix4()), uPrev: u(new THREE.Matrix4()), uFar: u(9000), uNear: u(0.1), uFoc: u(4), uDens: u(0.00055), uIns: SOU.uIns, uWet: u(0), uRn: u(0), uVP: u(new THREE.Matrix4()), uWarm: u(0) },
      vertexShader: VS, depthTest: false, depthWrite: false, fragmentShader: H + `
uniform sampler2D tSrc, tDepth, tB0, tB1, tB2, tAir; uniform vec3 uRayC; uniform float uOnB, uOnR, uTime, uSense, uHurt, uHi, uBlur, uExp, uFar, uNear, uFoc, uDens, uIns, uWet; uniform vec2 uRes; uniform vec3 uTint, uHaze, uSunC, uSun, uCam; uniform mat4 uInv, uPrev, uVP; uniform float uRn, uWarm, uDof, uFocD;
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0)), f.x), f.y); }
float D(vec2 u){ return texture2D(tDepth, u).r; } float lin(float d){ return uNear * uFar / (uFar - d * (uFar - uNear)); }
// the film: bright things roll off slowly and lose colour the way they do on a negative (AgX by Troy Sobotka, curve fit by Benjamin Wrensch, MIT)
vec3 film(vec3 c){ const mat3 A = mat3(0.842479062, 0.042328242, 0.042375655, 0.0784336, 0.878468636, 0.0784336, 0.079223745, 0.079166127, 0.879142974), B = mat3(1.196879005, -0.052896852, -0.052971636, -0.098020881, 1.151903130, -0.098043450, -0.099029744, -0.098961177, 1.151073673);
  c = clamp((log2(max(A * c, vec3(1e-6))) + 12.47393) / 16.5, 0.0, 1.0); vec3 x = c * c, y = x * x; c = 15.5 * y * x - 40.14 * y * c + 31.96 * y - 6.868 * x * c + 0.4298 * x + 0.1191 * c - 0.00232; c = pow(max(c, 0.0), vec3(1.38)); float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); return clamp((B * mix(vec3(l), c, 1.20) - 0.018) / 0.982, 0.0, 1.0); }
void main(){
  float d = D(vUv), z = lin(d), sky = step(0.99999, d); vec2 q = vUv - 0.5; q.x *= uRes.x / uRes.y; float rr = length(q);
  vec4 w = uInv * vec4(vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); w.xyz /= w.w; vec3 vd = w.xyz - uCam; float L0 = length(vd); vd /= L0;
  // motion blur: how far this point travelled across the screen since the last frame; you, close to the lens, stay crisp
  vec4 p = uPrev * vec4(w.xyz, 1.0); vec2 v = p.w > 0.0 ? (vUv - (p.xy / p.w * 0.5 + 0.5)) : vec2(0.0); float ml = length(v); v *= min(1.0, 0.055 / max(ml, 1e-5)) * uBlur * smoothstep(uFoc + 1.0, uFoc + 5.0, z);
  float j = ign(gl_FragCoord.xy + 3.7 * mod(uTime * 60.0, 16.0)) - 0.5; vec3 c = vec3(0.0);
  if (length(v) < 0.0007) c = texture2D(tSrc, vUv).rgb; else { float wt = 0.0; for (int i = 0; i < TAPS; i++) { float t = (float(i) + 0.5 + j) / float(TAPS) - 0.5; vec2 u = vUv - v * t * 1.35; float k = i == TAPS / 2 ? 1.0 : smoothstep(uFoc + 0.5, uFoc + 3.0, lin(D(u))); if (k < 0.01) continue; c += texture2D(tSrc, u).rgb * k; wt += k; } c /= max(wt, 1e-3); }
  float dofFog = 1.0, dofF = -1.0;
  if (uDof > 0.01) { // a real lens: only one distance is sharp, bright points swell into discs
    float A = uDof * 0.030, ce = clamp((1.0 - uFocD / z) * A, -0.013, 0.017), mr = max(abs(ce), 0.0); vec3 acc = c; float fs0 = (1.0 - exp(-L0 * uDens * 0.75)) * (1.0 - sky), fa = fs0, ws = 1.0, rot = ign(gl_FragCoord.xy) * 6.2832; float R0 = 0.016 * min(1.0, uDof * 1.4);
    for (int i = 0; i < DOFN; i++) { float fi = float(i) + 0.5, r = sqrt(fi / float(DOFN)) * R0, a = rot + fi * 2.39996; vec2 s = vUv + vec2(cos(a) * uRes.y / uRes.x, sin(a)) * r; float sz = lin(D(s)), cs = clamp((1.0 - uFocD / sz) * A, -0.013, 0.017); float reach = sz > z + 0.15 ? min(abs(cs), mr) : abs(cs); float k = smoothstep(r - 0.0012, r + 0.0012, reach); vec3 q = min(texture2D(tSrc, s).rgb, vec3(9.0)); k *= 1.0 + 1.6 * smoothstep(1.0, 4.0, max(q.r, q.g)); acc += q * k; fa += k * (1.0 - exp(-sz * uDens * 0.75)) * step(D(s), 0.99998); ws += k; } c = acc / ws; dofFog = fa / ws / max(fs0, 1e-4); dofF = fa / ws; }
  vec4 air = uHi > 0.5 ? texture2D(tAir, vUv) : vec4(1.0, 0.0, 0.0, 1.0);
  if (sky < 0.5) { float ao = mix(air.r, 1.0, 0.35 * smoothstep(0.35, 1.4, dot(c, vec3(0.3, 0.6, 0.1)))); c *= mix(vec3(ao), vec3(1.0), (1.0 - ao) * vec3(0.10, 0.06, 0.04)); }
  // wet streets give the city back: puddles are mirrors, the rest is a smear of light
  if (uWet > 0.03 && sky < 0.5 && uIns < 0.5 && w.y < 0.75 && w.y > -0.4 && L0 < 150.0 && vd.y < -0.004) {
    vec3 gn = normalize(cross(dFdx(w.xyz), dFdy(w.xyz))); float up = smoothstep(0.93, 0.995, abs(gn.y)); up *= 1.0 - smoothstep(0.03, 0.14, (c.g - max(c.r, c.b)) / max(c.g, 1e-3)); if (up > 0.02) {
      float n = vn(w.xz * 0.23) * 0.62 + vn(w.xz * 0.95) * 0.38, pud = smoothstep(0.50, 0.60, n), fr = pow(1.0 - abs(vd.y), 3.0); vec2 rp = (vec2(vn(w.xz * 5.0 + uTime * 1.7), vn(w.xz * 5.0 + 31.0 - uTime * 1.4)) - 0.5) * (0.012 + 0.034 * uRn); float jt = ign(gl_FragCoord.xy + 5.3 * mod(uTime * 60.0, 8.0));
      vec3 rd = normalize(vec3(vd.x + rp.x, -vd.y * (1.0 + (jt - 0.5) * mix(0.55, 0.05, pud)) + 0.002, vd.z + rp.y)), hit = uHaze * 0.5; float t = 0.35 + 0.5 * jt * mix(1.0, 0.4, pud); vec2 hu = vec2(-1.0); float hz2 = 0.0;
      for (int i = 0; i < 18; i++) { vec4 q4 = uVP * vec4(w.xyz + rd * t, 1.0); if (q4.w < 0.1) break; vec2 uu = q4.xy / q4.w * 0.5 + 0.5; if (uu.x < 0.0 || uu.x > 1.0 || uu.y > 1.0) { hu = clamp(uu, 0.002, 0.998); hz2 = 0.35; break; } float sz = lin(D(uu)); if (q4.w > sz + 0.04 && q4.w - sz < 0.6 + t * 0.35) { hu = uu; hz2 = 1.0; break; } t *= 1.36; }
      if (hu.x > -0.5) hit = mix(hit, texture2D(tSrc, hu).rgb, hz2); else hit = uHaze * 0.62; float k = up * uWet * mix(0.10 + 0.42 * fr, 0.30 + 0.62 * fr, pud) * (1.0 - smoothstep(90.0, 150.0, L0)); c = mix(c * (1.0 - 0.22 * up * uWet), min(hit, vec3(6.0)), k); } }
  // air: distance takes the colour of the sky, and warms toward the sun
  if (uIns < 0.5) { float hh = exp(-max(min(uCam.y, w.y), 0.0) * 0.0045), f = (1.0 - exp(-L0 * uDens * mix(0.55, 1.0, hh))) * (1.0 - sky) * 0.93; if (dofF >= 0.0) f = dofF * 0.93; vec3 hz = uHaze + uSunC * pow(max(dot(vd, uSun), 0.0), 4.0) * 0.75; c = mix(c, hz, f); if (uOnR > 0.5) c += uRayC * air.b; }
  if (uOnB > 0.5) { vec3 b = texture2D(tB1, vUv).rgb * 0.9 + texture2D(tB2, vUv).rgb * vec3(1.35, 1.05, 0.85);
#if B0
    b += texture2D(tB0, vUv).rgb * 0.4;
#endif
    c += b * 0.17; }
  vec3 s = film(c * uTint * uExp); float L = dot(s, vec3(0.299, 0.587, 0.114)); s = mix(s, s * vec3(1.035, 0.995, 0.93) + vec3(0.006, 0.0, -0.003), uWarm);
  // shade leans to blue, light leans to amber, black is black
  s += vec3(-0.010, 0.001, 0.014) * smoothstep(0.0, 0.10, L) * (1.0 - smoothstep(0.10, 0.45, L)) + vec3(0.018, 0.006, -0.014) * smoothstep(0.45, 1.0, L); s = mix(vec3(0.006, 0.007, 0.010), vec3(0.992, 0.985, 0.970), clamp(s, 0.0, 1.0));
  // a lens is a little darker at the edges; when you are badly hurt the colour drains out from there
  s *= 1.0 - 0.17 * smoothstep(0.45, 1.2, rr); s = mix(s, L * vec3(0.74, 0.62, 0.58), uHurt * smoothstep(0.25, 1.0, rr) * 0.8); s = mix(s, vec3(0.86, 0.94, 1.04) * L * (1.0 - 0.30 * smoothstep(0.3, 1.1, rr)), uSense * 0.65);
  s += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) * mix(0.024, 0.008, L); gl_FragColor = vec4(s, 1.0);
}` });
    this.quad.material = this.mComp;
  };
  const rs0 = Post.resize; Post.resize = function () { const P = Gfx.preset(), before = this.rt; rs0.call(this); if (this.rt && this.rt !== before) { this.rt.isXRRenderTarget = false; const t = new THREE.DepthTexture(this.w, this.h); t.type = THREE.UnsignedIntType; t.minFilter = t.magFilter = THREE.NearestFilter; this.rt.depthTexture = t; SLFx.has = false; }
    if (this.rt && P.rays) { const k = P.rays > 8 ? 2 : 3, w = Math.ceil(this.w / k), h = Math.ceil(this.h / k); if (!this.ra || this.ra.width !== w || this.ra.height !== h) { if (this.ra) { this.ra.dispose(); this.rb.dispose(); } this.ra = this.mk(w, h); this.rb = this.mk(w, h); } if (this.mAir && this.mAir.defines.N !== P.rays) { this.mAir.defines.N = P.rays; this.mAir.defines.NA = P.rays > 8 ? 14 : 6; this.mAir.needsUpdate = true; } } if (this.mComp && this.mComp.defines && P.blur && this.mComp.defines.TAPS !== P.blur) { this.mComp.defines.TAPS = P.blur; this.mComp.needsUpdate = true; } };
  Post.render = function (dt) {
    const r = R.renderer, U = this.mComp.uniforms, cam = R.camera, P = Gfx.preset(), W = World.cur; dt = dt || 0.016; this.t += dt; if (W && W.soFar) { try { SoFar.tick(W, dt); } catch (e) { if (!SoFar._w) { SoFar._w = 1; console.error(e); } } } r.setRenderTarget(this.rt); r.clear(); r.render(R.scene, cam); const dtx = this.rt.depthTexture;
    SLFx.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); U.uInv.value.copy(SLFx.vp).invert(); U.uCam.value.setFromMatrixPosition(cam.matrixWorld);
    if (this.bloomOn) { const f = SL_TOUCH ? 1 : 0, L0 = this.lv; this.mBright.uniforms.uE.value.set(1 / this.w, 1 / this.h); this.mBright.uniforms.tSrc.value = this.rt.texture; this.pass(this.mBright, L0[f].a); for (let i = f; i < L0.length; i++) { const L = L0[i], u = this.mBlur.uniforms; if (i > f) { this.mCopy.uniforms.tSrc.value = L0[i - 1].a.texture; this.pass(this.mCopy, L.a); } u.tSrc.value = L.a.texture; u.uDir.value.set(1 / L.w, 0); this.pass(this.mBlur, L.b); u.tSrc.value = L.b.texture; u.uDir.value.set(0, 1 / L.h); this.pass(this.mBlur, L.a); } U.tB0.value = L0[0].a.texture; U.tB1.value = L0[1].a.texture; U.tB2.value = L0[2].a.texture; }
    const day = SoSky.day == null ? 1 : SoSky.day, dusk = SoSky.dusk || 0, st = SoSky.storm || 0, rays = !!(P.rays && this.ra && SOU.uFarOn.value && W && W.soFar && !Inside.cur), air = !!(P.rays && this.ra); if (air) { const V = this.mAir.uniforms, u = this.mAB.uniforms; V.tDepth.value = dtx; V.uInv.value.copy(U.uInv.value); V.uCam.value.copy(U.uCam.value); V.uRes.value.set(this.ra.width, this.ra.height); V.uT.value = Math.floor(this.t * 60); V.uFy.value = cam.projectionMatrix.elements[5] * 0.5; V.uOn.value = rays ? 1 : 0; this.pass(this.mAir, this.ra); u.tSrc.value = this.ra.texture; u.uDir.value.set(1.15 / this.ra.width, 0); this.pass(this.mAB, this.rb); u.tSrc.value = this.rb.texture; u.uDir.value.set(0, 1.15 / this.ra.height); this.pass(this.mAB, this.ra); U.tAir.value = this.ra.texture; U.uRayC.value.setRGB(1, 0.86, 0.66).lerp(SoSky._a.setRGB(1.25, 0.55, 0.25), dusk).lerp(SoSky._a.setRGB(0.1, 0.14, 0.26), 1 - day).multiplyScalar((0.8 + dusk * 0.7) * (1 - st * 0.85)); }
    U.uOnR.value = rays ? 1 : 0; const blurOn = Gfx.s.blur !== false && dt < 0.12 ? clamp(0.0167 / dt, 0.35, 1.2) * 0.85 : 0; U.uPrev.value.copy(SLFx.has ? SLFx.prev : SLFx.vp); SLFx.prev.copy(SLFx.vp); SLFx.has = true;
    U.uOnB.value = this.bloomOn ? 1 : 0; U.uHi.value = air ? 1 : 0; U.uFar.value = cam.far; U.uNear.value = cam.near; U.uTime.value = this.t % 1000; U.uRes.value.set(this.w, this.h); U.tSrc.value = this.rt.texture; U.tDepth.value = dtx; U.uFoc.value = SLFx.focus; U.uBlur.value = blurOn; const W2 = W && W.kind === 'oahu'; U.uExp.value = W2 ? (Inside.cur ? 1.25 : lerp(2.4, 1.38, day) * (1 + st * 0.25)) * (1 - 0.13 * (SLFx.cine || 0) * day) * 1.1 * (SLFx.eye || 1) : 1; if (SoSky.mat) U.uHaze.value.copy(SoSky.mat.uniforms.uHaze.value).multiplyScalar(lerp(0.9, 1.0, day)); U.uSunC.value.setRGB(1, 0.8, 0.55).lerp(SoSky._a.setRGB(1.2, 0.5, 0.2), dusk).multiplyScalar(day * (1 - st)); U.uDens.value = lerp(0.00058, 0.0022, st) * (1 + dusk * 0.4) + (SLFx.fog || 0) * 0.0125;
    SLFx.hit = Math.max(0, SLFx.hit - dt * 6); SLFx.pop = 0; U.uSense.value = SLFx.sense || 0; U.uWet.value = !SL_TOUCH && P !== GFX_PRESETS.low && SoCity.wetU ? SoCity.wetU.uWetR.value : 0; U.uRn.value = Realism.raining || 0; U.uVP.value.copy(SLFx.vp); U.uWarm.value = Inside.cur ? 0 : (SoSky.gold || 0); const hurt = Game.fps ? clamp(1 - Player.hp / Math.max(1, Player.maxHp), 0, 1) : 0; U.uHurt.value = damp(U.uHurt.value, hurt > 0.6 ? (hurt - 0.6) * 2.2 : 0, 4, dt); this.pass(this.mComp, null);
  };
  /* resolution follows the frame rate; if even that is not enough the preset steps down */
  const DR = { acc: 0, n: 0, k: 1, warm: 0, bad: 0 }; SLFx.DR = DR; const ap0 = Gfx.apply; Gfx.apply = function () { const p = this.preset(), pr = p.pr; p.pr = pr * DR.k; try { ap0.call(this); } finally { p.pr = pr; } };
  const rr0 = R.render; let last = performance.now(); R.render = function () { const n = performance.now(), dt = (n - last) / 1000; last = n; if (Game.fps && Player.enabled && dt < 0.5 && !SLFx.noDR) { DR.warm += dt; if (DR.warm > 5) { DR.acc += dt; DR.n++; if (DR.acc > 2.5) { const f = DR.n / DR.acc, k = f < 40 ? DR.k * 0.86 : f > 57 ? DR.k * 1.06 : DR.k; DR.acc = DR.n = 0; const q = clamp(k, 0.55, 1); if (Math.abs(q - DR.k) > 0.03) { DR.k = q; Gfx.apply(); } if (f < 27 && DR.k < 0.6 && ++DR.bad > 2) { DR.bad = 0; const o = ['ultra', 'high', 'medium', 'low'], i = o.indexOf(Gfx.s.gfx); if (i >= 0 && i < 3) { DR.k = 0.85; Gfx.set('gfx', o[i + 1]); } } } } } return rr0.apply(this, arguments); };
}
