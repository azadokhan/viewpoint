'use strict';
/* ph_carlook.js: what cars are made of. Lacquer over pigment with road dirt low down and behind the wheels, pressed creases and door gaps, dark glass
   that mirrors the street and lets you see the seats up close, lamps with a lens and a bulb that come on at dusk and brighten under braking, worn tyres and dusty rims. */
const PHCarLook = (() => {
  const HEAD = `varying vec3 vL, vLn, vZv; varying vec2 vT; uniform vec4 uC0, uC1, uC2, uC3, uDoor; uniform float uSt; uniform sampler2D tLb; float clD, clK, clA, clB;
// what stands round a car in a street: road below, walls with windows either side, sky above them
vec3 clStreet(vec3 sky, vec3 p, vec3 r, float k){ vec2 a = abs(r.xz) + 1e-3; float ax = step(a.x, a.y), t = 13.0 / max(a.x, a.y), h = p.y + r.y * t, u = mix(p.z + r.z * t, p.x + r.x * t, ax), sd = mix(step(0.0, r.x), 2.0 + step(0.0, r.z), ax), id = floor(u / 12.0) + sd * 37.0, H = 5.0 + 21.0 * soH(vec2(id, sd)), q = soH(vec2(id, 4.0));
  vec2 w = vec2(fract(u / 2.7), fract(h / 3.3)); float win = smoothstep(0.2, 0.27, w.x) * smoothstep(0.2, 0.27, 1.0 - w.x) * step(0.28, w.y) * step(w.y, 0.84), lit = step(0.72, soH(floor(vec2(u / 2.7, h / 3.3)) + sd)) * (1.0 - uDay);
  vec3 b = mix(vec3(0.34, 0.27, 0.21), vec3(0.33, 0.34, 0.35), q) * (0.05 + 0.75 * uDay); b = mix(b, b * 0.32 + vec3(0.9, 0.62, 0.32) * lit * 0.5, win * k); vec3 c = mix(sky, b, smoothstep(H + 0.7, H - 0.7, h) * 0.88); return mix(c, vec3(0.115, 0.112, 0.108) * (0.05 + 0.95 * uDay), smoothstep(0.5, -0.5, h)); }
`, IN = `#include <normal_fragment_maps>
  if (uDoor.x > 0.5 && uC3.w > 0.5) { bool dn = vL.x * uDoor.y > uC0.z * 0.52 && vL.z < uC1.x && vL.z > uC1.y && vL.y > uC1.w && vL.y < uDoor.z && abs(vLn.x) > 0.22; if (uDoor.x < 1.5 ? dn : !dn) discard; } if (uDoor.w > 0.5) { if (!gl_FrontFacing) { diffuseColor.rgb = vec3(0.030, 0.029, 0.028) * (0.7 + 0.6 * step(0.5, fract(vL.y * 6.0))); normal = -normal; } }
  vec3 P = vL, N0 = normalize(vLn), upV = viewMatrix[1].xyz, C = diffuseColor.rgb; clD = length(vSoW - cameraPosition); clK = 1.0 - smoothstep(9.0, 24.0, clD); float nv = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
`;
  const FS = {
    /* ---- paint ---- */
    paint: IN + `{ float wy = uC0.y, sd = smoothstep(0.35, 0.75, abs(N0.x)), n1 = soN(vec2(P.z * 2.6, P.y * 4.0 + P.x * 3.0)), n2 = soN(vec2(P.z * 11.0 + P.x * 9.0, P.y * 19.0)), g = 0.0;
  if (uC3.w > 0.5) { float a = (P.y - uC2.x + 0.16) / 0.035, b = (P.y - 0.47) / 0.05; normal = normalize(normal + upV * sd * (a * exp(-a * a) * 0.34 - b * exp(-b * b) * 0.18)); }
  float mx = max(C.r, max(C.g, C.b)), met = smoothstep(0.75, 0.3, mx) * 0.85; C *= mix(1.0, mix(0.6, 1.24, nv * nv), met);
  if (clK > 0.0 && uC3.w > 0.5) { // gaps between doors, bonnet, boot and body
    float fw = max(length(vec2(fwidth(P.z), fwidth(P.y))) + fwidth(P.x) * 0.5, 1e-4), w = 0.0034, R = wy + 0.14, th = min(1.0, 2.4 * w / fw);
#define LN(d) (clamp((w + fw * 0.5 - abs(d)) / fw, 0.0, 1.0) * th)
    vec2 qf = vec2(P.z - uC0.x, P.y - wy - 0.02), qr = vec2(P.z + uC0.x, qf.y); float dr = min(min(uC1.x - P.z, P.z - uC1.z), min(P.y - uC1.w, min(length(qf), length(qr)) - R));
    g = max(LN(dr), step(0.0, dr) * LN(P.z - uC1.y)) * sd * step(P.y, uC2.x + 0.02); g = max(g, LN(length(vec2(P.z + uC0.x + 0.05, P.y - wy * 2.0 - 0.27)) - 0.07) * sd * step(P.x, 0.0) * 0.8);
    float ho = min(uC3.z - abs(P.x), min(P.z - uC2.y, uC2.z - P.z)), tr = min(uC3.z - abs(P.x), uC2.w - P.z); g = max(g, smoothstep(0.3, 0.6, N0.y) * max(LN(ho), LN(tr))); g = max(g, smoothstep(0.5, 0.8, -N0.z) * LN(min(uC3.z - abs(P.x), P.y - uC3.y))); g *= clK; }
  float f1 = uC0.x - wy * 0.9 - P.z, f2 = -uC0.x - wy * 0.9 - P.z, low = smoothstep(wy * 2.3, wy * 0.6, P.y), sp = (step(0.0, f1) * exp(-f1 * 2.4) + step(0.0, f2) * exp(-f2 * 2.0)) * smoothstep(wy * 2.9, wy * 0.6, P.y + n1 * 0.16), tl = smoothstep(0.4, 0.9, -N0.z) * smoothstep(1.3, 0.3, P.y);
  clA = clamp((low * 0.42 + sp * 0.8 * sd + tl * 0.4) * (0.42 + 0.58 * n1) * uC0.w * 0.46, 0.0, 0.55); clB = smoothstep(0.35, 0.95, N0.y) * (0.015 + 0.075 * n1 * n1 + 0.03 * n2) * uC0.w;
  C *= 1.0 - 0.92 * g; C = mix(C, mix(vec3(0.105, 0.092, 0.076), C * 0.5, 0.35), clA); C = mix(C, vec3(0.36, 0.33, 0.28), clB); C *= mix(1.0, 0.35, smoothstep(-0.2, -0.9, N0.y)); diffuseColor.rgb = C; roughnessFactor = clamp(0.075 + clA * 0.75 + clB * 1.2 + g * 0.6, 0.06, 0.9);
  // sheet metal is never quite flat, and the lacquer has the texture of orange peel
  normal = normalize(normal + (vZv * sin(P.y * 9.0 + P.z * 3.1) + upV * sin(P.z * 5.3 + P.x * 4.0)) * 0.007); if (clD < 9.0) { vec2 q = abs(N0.y) > 0.6 ? P.xz : P.zy; normal = normalize(normal + (vZv * (soN(q * 90.0) - 0.5) + upV * (soN(q * 90.0 + 7.3) - 0.5)) * 0.014 * (1.0 - clD / 9.0)); } }`,
    /* ---- the same car from far off: one shape, one material ---- */
    far: IN + `{ float mx = max(C.r, max(C.g, C.b)), gl = step(mx, 0.03) * step(0.75, P.y); clA = smoothstep(0.8, 0.25, P.y) * 0.18 * (1.0 - gl); clB = 0.08 * smoothstep(0.4, 0.9, N0.y); C = mix(C, vec3(0.105, 0.092, 0.076), clA); C = mix(C, vec3(0.36, 0.33, 0.28), clB); diffuseColor.rgb = C; roughnessFactor = mix(0.12 + clA + clB, 0.06, gl); }`,
    /* ---- glass: dark, a little dusty outside the sweep of the wipers, seats behind it up close ---- */
    glass: IN + `{ float n1 = soN(vec2(P.z * 3.0 + P.x * 2.0, P.y * 5.0)), film = 0.03 + 0.08 * n1, a = mix(0.82, 0.97, smoothstep(9.0, 26.0, clD)), e = 0.0; if (uC3.w > 0.5) { e = smoothstep(0.05, 0.03, P.y - uC2.x); if (N0.z > 0.3) { vec3 c0 = vec3(0.0, uC2.x, uC2.y); float sw = min(length(P - c0 - vec3(0.42, 0.0, 0.0)), length(P - c0 + vec3(0.2, 0.0, 0.0))); film += 0.26 * smoothstep(0.60, 0.64, sw) * (0.35 + n1); } film += 0.10 * smoothstep(0.2, 0.0, P.y - uC2.x); }
  a = mix(a, 1.0, pow(1.0 - nv, 4.0)); a = max(max(a, e), film); clA = film * 0.6; clB = 0.0; diffuseColor = vec4(mix(vec3(0.010, 0.014, 0.014), vec3(0.30, 0.28, 0.24), clA * (1.0 - e)), a); roughnessFactor = 0.055 + film * 0.35; }`,
    /* ---- plastic, rubber, bright trim, plates and lettering ---- */
    trim: IN + `{ float mx = max(C.r, max(C.g, C.b)), mn = min(C.r, min(C.g, C.b)), ch = step(0.42, mx) * step(mx, 0.72) * step(mx - mn, 0.12), n1 = soN(vec2(P.z * 4.0 + P.x * 3.0, P.y * 7.0)); if (vT.x > 0.001) { vec4 t = texture2D(tLb, vT); if (t.a < 0.45) discard; C = t.rgb; ch = 0.0; }
  clA = smoothstep(0.75, 0.2, P.y) * (0.12 + 0.34 * n1); clB = 0.0; C = mix(C * mix(1.0, 0.86, ch), vec3(0.20, 0.17, 0.135), clA * step(0.004, mx)); diffuseColor.rgb = C; metalnessFactor = ch; roughnessFactor = mix(0.62 + 0.2 * n1, 0.13 + clA * 0.6, ch); if (vT.x > 0.001) roughnessFactor = 0.42; }`,
    /* ---- wheels: grooves in the tread, a ribbed side wall, dust from the brakes on the rim ---- */
    wheel: IN + `{ float mx = max(C.r, max(C.g, C.b)), ty = step(mx, 0.0085), r = length(P.yz), an = atan(P.y, P.z), n1 = soN(vec2(an * 5.0, r * 30.0 + P.x * 8.0)), tr = step(abs(N0.x), 0.5); if (ty > 0.5) { float gr = tr * max(step(0.86, cos(P.x * 105.0)), step(0.80, fract(an * 11.0 + abs(P.x) * 9.0)) * step(0.045, abs(P.x))) * clK, rb = (1.0 - tr) * (0.5 + 0.5 * sin(r * 520.0)) * clK; C = vec3(0.016) * (1.0 - 0.75 * gr) * (1.0 + 0.5 * rb) + vec3(0.085, 0.074, 0.06) * (0.16 + 0.5 * n1) * mix(0.55, 1.0, tr) * (1.0 - gr); clA = 1.0; }
  else { clA = step(mx, 0.05); C = mix(C, vec3(0.05, 0.042, 0.035), 0.22 + 0.3 * n1); metalnessFactor = 0.85 * (1.0 - clA); } clB = 0.0; diffuseColor.rgb = C; roughnessFactor = ty > 0.5 ? 0.93 : 0.36 + 0.25 * n1; }`,
    /* ---- lamps: a lens over a bright bowl by day, lit from dusk, brighter under braking; and the light they throw on the road ---- */
    lamp: IN + `{ if (C.r < 0.01) { float on = smoothstep(0.85, 0.35, uDay) * step(0.5, uSt); vec3 L; if (C.g > 0.5) { float d = P.z - uC3.x, w = 0.42 + 0.17 * d, a = abs(P.x) - 0.5; L = vec3(1.0, 0.84, 0.60) * 0.16 * exp(-a * a / (w * w)) * smoothstep(0.1, 1.5, d) * exp(-d * 0.24) * smoothstep(11.0, 8.0, d) * (0.85 + 0.3 * soN(P.xz * 1.3)); } else { float d = -P.z - uC3.x; L = vec3(1.0, 0.05, 0.025) * (uSt > 1.5 ? 0.13 : 0.03) * exp(-P.x * P.x * 0.9) * smoothstep(-0.1, 0.5, d) * exp(-d * 1.1); } gl_FragColor = vec4(L * on, 0.0); return; }
  float rd = step(0.3, C.r) * step(C.g, 0.1), hd = step(0.35, C.b), am = (1.0 - rd) * (1.0 - hd) * step(C.b, 0.03), sg = (1.0 - rd) * (1.0 - hd) * (1.0 - am), dk = smoothstep(0.85, 0.35, uDay) * step(0.5, uSt), core = pow(clamp(dot(N0, vec3(0.0, 0.0, sign(P.z))), 0.0, 1.0), 6.0), rib = 0.5 + 0.5 * sin(P.x * 420.0) * clK;
  vec3 E = vec3(0.0); if (hd > 0.5) { E = vec3(1.0, 0.90, 0.74) * dk * (1.1 + 5.0 * core) + vec3(0.9, 0.95, 1.0) * 0.10 * step(0.5, uSt); C = mix(vec3(0.42, 0.43, 0.44), vec3(0.10), core * 0.8) * (0.75 + 0.35 * rib); } else if (rd > 0.5) { float cell = 0.72 + 0.28 * step(0.35, fract(P.x * 38.0)) * step(0.35, fract(P.y * 38.0)); E = vec3(1.0, 0.035, 0.02) * (dk * 0.75 + (uSt > 1.5 ? 2.6 : 0.0)) * (0.6 + 0.6 * core) * cell; C = vec3(0.30, 0.010, 0.008) * cell; } else if (am > 0.5) { C = vec3(0.50, 0.15, 0.012) * (0.7 + 0.3 * rib); E = C * dk * 0.5; } else { E = C * mix(0.10, 1.5, max(smoothstep(0.85, 0.35, uDay), step(C.b, 0.1))); C *= 0.75; }
  clA = 0.0; clB = 0.0; diffuseColor.rgb = C; totalEmissiveRadiance += E; roughnessFactor = 0.07; }`
  };
  const tick = {};
  const make = (kind, u = {}) => {
    const m = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.3, metalness: 0 }); m.userData.dt = 0; m.userData.cl = kind;
    const U = { uDoor: { value: new THREE.Vector4() }, uC0: { value: new THREE.Vector4(1.5, 0.35, 0.94, 0.75) }, uC1: { value: new THREE.Vector4() }, uC2: { value: new THREE.Vector4() }, uC3: { value: new THREE.Vector4(2.3, 0, 0, 0) }, uSt: { value: 1 }, tLb: { value: kind === 'trim' ? labels() : null } }; for (const k in u) U[k].value = u[k]; m.userData.U = U;
    if (kind === 'glass') m.transparent = true;
    if (kind === 'lamp') { m.transparent = true; m.depthWrite = false; m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; }
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U); soShade(sh, { pars: HEAD });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aT; varying vec3 vL, vLn, vZv; varying vec2 vT; uniform float uDay, uSt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = position; vLn = normal; vT = aT; vZv = normalize(normalMatrix * vec3(0.0, 0.0, 1.0));');
      if (kind === 'lamp') sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
  if (color.r < 0.01) { vec4 q = modelMatrix * vec4(position, 1.0); q.y = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).y + 0.05; vec4 e = viewMatrix * q; gl_Position = uDay > 0.84 || uSt < 0.5 || e.z < -75.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * e; }`);
      let f = sh.fragmentShader.replace('if (uGI > 0.5 && uIns < 0.5 && phB.z < -0.5) { float od', 'if (false) { float od') /* a car does not stand in its own shade */.replace('#include <normal_fragment_maps>', FS[kind]).replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>\n${kind === 'trim' || kind === 'wheel' ? '' : 'material.specularColor = vec3(0.052) * (1.0 - clA * 0.75);'}`);
      if (kind !== 'wheel') f = f.replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n{ vec3 cr = inverseTransformDirection(reflect(-geometry.viewDir, normal), viewMatrix), st = clStreet(radiance, vSoW, cr, clK); if (uGI > 0.5 && uIns < 0.5 && clD < 45.0) { vec3 am = (irradiance + iblIrradiance) * RECIPROCAL_PI; vec4 h = soHit(vSoW + vec3(0.0, 0.25, 0.0) + cr * 0.6, cr, am); vec3 q = mix(soSkyC(cr), h.rgb, h.a); st = mix(q, st, smoothstep(30.0, 45.0, clD)); } radiance = (st.x >= 0.0 && st.y >= 0.0 && st.z >= 0.0) ? min(st, vec3(40.0)) : vec3(0.08) * uDay; }');
      if (kind === 'glass') f = f.replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectSpecular /= diffuseColor.a; reflectedLight.directSpecular /= diffuseColor.a;');
      if (kind === 'paint' || kind === 'trim' || kind === 'far') f = f.replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= 0.70 + 0.30 * smoothstep(0.1, 0.85, vL.y);\nif (uIns < 0.5) reflectedLight.indirectDiffuse = max(reflectedLight.indirectDiffuse, max(diffuseColor.rgb, vColor.rgb * 0.30) * vec3(0.150, 0.172, 0.200) * (0.03 + 0.97 * uDay) * (0.55 + 0.45 * smoothstep(0.1, 0.9, vL.y)));');
      sh.fragmentShader = f;
    };
    m.customProgramCacheKey = () => 'clCar_' + kind; return typeof PHSee === 'undefined' ? m : PHSee.patch(m); // it opens up in front of the one who drives it
  };
  /* number plates with made-up numbers, and plain lettering for vans and cabs, on one sheet */
  const PL = 16; let tL = null;
  const labels = () => tL || (tL = (() => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'), rr = mulberry32(4711), A = 'ABCDEFGHJKLMNPRSTVWXYZ', L = () => A[(rr() * A.length) | 0], N = n => String((rr() * 10 ** n) | 0).padStart(n, '0'); g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < PL; i++) { const x = (i % 4) * 256, y = (i >> 2) * 64; g.fillStyle = '#dcdad0'; g.fillRect(x, y, 256, 64); g.strokeStyle = '#4a4d55'; g.lineWidth = 3; g.strokeRect(x + 4, y + 4, 248, 56); g.fillStyle = '#3d5570'; g.font = "700 11px Arial, sans-serif"; g.fillText('SORA  HARBOUR STATE', x + 128, y + 13); g.fillStyle = '#1d232c'; g.font = "700 42px 'Arial Narrow', Arial, sans-serif"; g.fillText(N(1) + L() + L() + L() + ' ' + N(3), x + 128, y + 39, 220); }
    const T = [['CITY CAB  4K27', '#191a1c'], ['555 0142', '#191a1c'], ['NORTH QUAY PARCELS', '#ded9cc'], ['HALE & SONS PLUMBING', '#23384c'], ['AMBULANCE', '#8f2a22'], ['FIRE  ENGINE 9', '#e6e0d0'], ['BREAKWATER BAKERY', '#5a2f1d'], ['POLICE', '#1f3357']];
    T.forEach(([s, col], i) => { const x = (i % 2) * 512, y = 256 + (i >> 1) * 64; g.fillStyle = col; g.font = "700 40px Arial, sans-serif"; g.fillText(s, x + 256, y + 34, 490); });
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = SL_TOUCH ? 4 : 8; return t;
  })());
  /* one set of materials per kind of car (same shader, its own measurements) and four states of cleanliness */
  const sets = new Map(), set = (type, tp, v) => {
    const id = type + v; let s = sets.get(id); if (s) return s; const T = CAR_TYPES[type], S = T.oc && OCCars.SHAPES[T.oc], u = { uC0: new THREE.Vector4(S ? S.wx : Math.abs(tp.zf || 1.4), T.wr, T.w / 2, [0.45, 0.8, 1.05, 1.35][v]) }, L = T.len / 2; u.uC3 = new THREE.Vector4(L, 0, 0, 0);
    if (S && !S.bike && !S.flatCab) { const c = S.cab, ra = S.wr + 0.085, rf = Math.max(c[1][0], c[2][0]), rr = Math.min(c[1][0], c[2][0]), four = T.oc === 'sedan' || T.oc === 'suv' || T.oc === 'hatch', bp = S.bp != null ? S.bp : (rf + rr) / 2 + (T.oc === 'van' ? 0 : 0.05), front = Math.max(...S.body.map(p => p[0])), belt = c[0][1], bl = Math.min(...S.body.map(p => p[1])); u.uC1 = new THREE.Vector4(Math.min(c[0][0] - 0.1, S.wx - ra - 0.05), T.oc === 'van' ? 0.62 : bp, S.rd != null ? S.rd : four ? -S.wx + 0.34 : T.oc === 'van' ? -S.wx + ra + 0.1 : bp - 0.12, bl + 0.13); u.uC2 = new THREE.Vector4(belt, c[0][0] + 0.03, front - 0.2, T.oc === 'suv' || T.oc === 'hatch' || T.oc === 'van' ? -99 : c[3][0] - 0.06); u.uC3 = new THREE.Vector4(front, bl + (T.oc === 'suv' || T.oc === 'hatch' ? 0.36 : T.oc === 'van' ? 0.2 : 0.42), T.w * 0.4, 1); }
    s = { paint: make('paint', u), glass: make('glass', u), off: make('lamp', Object.assign({ uSt: 0 }, u)), run: make('lamp', Object.assign({ uSt: 1 }, u)), brk: make('lamp', Object.assign({ uSt: 2 }, u)) }; sets.set(id, s); return s;
  };
  return { make, set, labels, PL, tick, sets };
})();
/* every car wears them */
{
  const K = CarKit; for (const k of ['paint', 'trim', 'glass', 'lamp', 'wheel']) { delete K.m[k]; K[k + 'M'] = function () { return this.mat(k, () => PHCarLook.make(k)); }; }
  const bc = buildCar; buildCar = function (type) {
    const r = bc.apply(this, arguments), T = CAR_TYPES[type], M = r.meshes; if (T.oca || T.tank) return r;
    try { const s = r.cl = PHCarLook.set(type, r.tp, (Math.random() * 4) | 0); if (M.paint) M.paint.material = s.paint; if (M.glass) { M.glass.material = s.glass; M.glass.castShadow = false; } if (M.lamps) { M.lamps.material = s.off; M.lamps.castShadow = M.lamps.receiveShadow = false; M.lamps.userData.cl = s; } } catch (e) { console.error(e); } return r;
  };
  /* parked: dark. Driven: on from dusk. Slowing down or waiting at a light: brake lights */
  const tk = Car.prototype.tick; Car.prototype.tick = function (dt) { const r = tk.apply(this, arguments), L = this.meshes && this.meshes.lamps, s = L && L.userData.cl; if (s && !this.wreck) { const b = this.driver && (this._ax < -1.6 && this.vf > 0.3 || this.thr < -0.05 && this.vf > 0.3 || Math.abs(this.vf) < 0.35); this._bk = b ? 0.25 : Math.max(0, (this._bk || 0) - dt); const m = !this.driver ? s.off : this._bk > 0 ? s.brk : s.run; if (L.material !== m) L.material = m; } return r; };
  VPPerf.cm = PHCarLook.make('far');
}
