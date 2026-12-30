'use strict';
/* ph_light.js: light that knows the city. The shape of every building is kept as one small picture seen from above (how tall, what colour). From it come
   - how much sky each spot can see, at four heights: streets are darker than roofs, corners darker than crossings;
   - where the sun reaches the air between the houses right now, softened: that is the light walls throw back at each other;
   - what a pane of glass, a wet road or a car door mirrors: the ray is walked over the picture until it meets a real house;
   - where street lamps and shop fronts pour light at night, and their long streaks on wet asphalt. */
const PHLight = {
  X0: -950, Z0: -760, SX: 1920, SZ: 1700, TOP: 280, walls: [], done: false, cpu: null, op: 1, sun: new THREE.Vector3(1e9, 0, 0), S: 640,
  U: { tCity: { value: null }, tSkyV: { value: null }, tSunV: { value: null }, tGlow: { value: null }, tSkyL: { value: null }, tCld: { value: null }, uCityR: { value: new THREE.Vector4(-950, -760, 1 / 1920, 1 / 1700) }, uSunR: { value: new THREE.Vector4(0, 0, 1, 1) }, uGI: { value: 0 }, uTr: { value: 1 }, uSunC: { value: new THREE.Color(1, 1, 1) }, uSunT: { value: PHSky.sun.dir }, uClo: { value: new THREE.Vector4() }, uClL: { value: new THREE.Color(1, 1, 1) }, uClS: { value: new THREE.Color(0.5, 0.55, 0.6) }, uClA: { value: 0 }, uLid: { value: 0 }, uHzC: { value: new THREE.Color(0.6, 0.7, 0.8) }, uWetG: { value: 0 }, uWetT: { value: 0 }, uRainG: { value: 0 }, uOc: { value: [...Array(14)].map(() => new THREE.Vector4(0, -999, 0, 0.01)) } },
  /* what the shaders share */
  gl: `
uniform sampler2D tCity, tSkyV, tSunV, tGlow, tSkyL, tCld; uniform vec4 uCityR, uSunR, uClo; uniform float uGI, uTr, uClA, uLid, uWetG, uWetT, uRainG; uniform vec3 uSunC, uSunT, uClL, uClS, uHzC; uniform vec4 uOc[14];
float soLay(vec4 v, float y){ return y < 14.0 ? mix(v.x, v.y, clamp((y - 1.5) / 12.5, 0.0, 1.0)) : y < 40.0 ? mix(v.y, v.z, (y - 14.0) / 26.0) : mix(v.z, mix(v.w, 1.0, smoothstep(90.0, 190.0, y)), clamp((y - 40.0) / 50.0, 0.0, 1.0)); }
// the sky in one direction, clouds and all
vec3 soSkyC(vec3 d){ float y = max(d.y, 0.0); vec2 hd = d.xz / max(length(d.xz), 1e-4), sd = uSunT.xz / max(length(uSunT.xz), 1e-4); vec3 c = texture2D(tSkyL, vec2((0.5 + 39.0 * acos(clamp(dot(hd, sd), -1.0, 1.0)) / 3.14159) / 40.0, (0.5 + 23.0 * sqrt(asin(min(y, 1.0)) / 1.5708)) / 24.0)).rgb;
  if (uLid < 0.95) { vec3 q3 = normalize(vec3(d.x, max(y, 0.02), d.z)); vec3 q = texture2D(tCld, vec2((atan(q3.z, q3.x) - uClA) / 6.28318 + 0.5947, 0.004 + 0.985 * asin(clamp(q3.y, 0.0, 1.0)) / 1.5708)).rgb; float e = smoothstep(0.62, 0.90, q.r / max(q.b, 0.03) + uClo.x), l = smoothstep(0.34, 0.76, q.g); c = mix(c, mix(uClS, uClL, l * l), e * smoothstep(0.01, 0.10, y) * 0.9); }
  return mix(c, uHzC * (0.8 + 0.5 * y), uLid); }
vec4 soCt(vec2 p){ return texture2D(tCity, (p - uCityR.xy) * uCityR.zw); } float soHt(float a){ return a * a * 280.0; }
// what stands where a mirrored line of sight ends: its wall, its windows, the sun on it, lamps behind it at night. a = 1 when there is something
vec4 soHit(vec3 p, vec3 r, vec3 am){ if (uGI < 0.5) return vec4(0.0); if (uTr < 0.5) return vec4(mix(uHzC, vec3(0.30, 0.28, 0.25) * am, 0.7), smoothstep(0.55, 0.15, r.y)); // a slow phone gets the short answer
  float t = 2.5, pt = 0.0; vec4 c = vec4(0.0); vec3 q = p; bool hit = false;
  for (int i = 0; i < SO_NT; i++) { q = p + r * t; if (q.y > 280.0 || q.y < 0.05) break; c = soCt(q.xz); if (q.y < soHt(c.a)) { hit = true; break; } pt = t; t = t * 1.48 + 1.0; }
  if (!hit) { if (q.y > 0.05) return vec4(0.0); return vec4(vec3(0.115, 0.112, 0.106) * am, 1.0); }
  for (int i = 0; i < 4; i++) { float m = 0.5 * (pt + t); q = p + r * m; vec4 e = soCt(q.xz); if (q.y < soHt(e.a)) { t = m; c = e; } else pt = m; } q = p + r * pt;
  vec2 sg = vec2(r.x > 0.0 ? 1.0 : -1.0, r.z > 0.0 ? 1.0 : -1.0); float hx = soHt(soCt(q.xz + vec2(sg.x * 2.4, 0.0)).a), hz = soHt(soCt(q.xz + vec2(0.0, sg.y * 2.4)).a); vec3 wn = hx > hz ? vec3(-sg.x, 0.0, 0.0) : vec3(0.0, 0.0, -sg.y); float al = hx > hz ? q.z : q.x, det = 1.0 - smoothstep(70.0, 190.0, t);
  bool sp = q.y < 4.85; vec2 g = sp ? vec2(al / 5.2, q.y / 4.85) : vec2(al / 3.0, (q.y - 4.85) / 3.5), id = floor(g), f = abs(fract(g) - 0.5); float gl = sp ? smoothstep(0.44, 0.41, f.x) * smoothstep(0.34, 0.31, abs(fract(g).y - 0.46)) : smoothstep(0.29, 0.24, f.x) * smoothstep(0.34, 0.29, f.y); gl = mix(0.42, gl, det); float n = soH(id + floor(c.a * 255.0) * 3.1), ny = 1.0 - uDay;
  vec3 L = am * (0.5 + 0.6 * smoothstep(0.0, 45.0, q.y)) + uSunC * max(dot(wn, uSunD), 0.0) * soFarS(q + wn * 1.3, 0.0022), w = c.rgb * c.rgb * L; w = mix(w, vec3(0.045, 0.055, 0.065) * (0.2 + 0.8 * uDay) + soSkyC(vec3(-r.x, 0.35, -r.z)) * 0.10, gl);
  w += (sp ? mix(vec3(1.10, 0.80, 0.50), vec3(0.88, 0.94, 0.98), step(0.66, fract(n * 5.0))) * 0.46 * step(0.22, n) * mix(0.25, 1.0, fract(n * 13.0)) * (0.35 + 0.9 * soN(vec2(al * 1.9, q.y * 2.6 + n * 40.0))) * (1.0 - 0.45 * step(q.y, 1.5)) : mix(vec3(1.15, 0.76, 0.42), vec3(0.85, 0.95, 1.0), step(0.75, fract(n * 7.0))) * 0.42 * step(0.56, n)) * gl * ny * uPow;
  return vec4(mix(w, uHzC, 1.0 - exp(-t * (0.0011 + 0.004 * uLid))), 1.0); }
`,
  /* the share of sky, the light thrown back, and the lamps */
  amb: `
float soOpen = 1.0, soSunB = exp(-max(vSoW.y, 0.0) * 0.022);
if (uGI > 0.5 && uIns < 0.5) { vec3 gw = inverseTransformDirection(normal, viewMatrix); float gy = max(vSoW.y, 0.0); vec2 g1 = (vSoW.xz + gw.xz * 2.8 - uCityR.xy) * uCityR.zw, g2 = (vSoW.xz + gw.xz * 9.0 - uSunR.xy) * uSunR.zw;
  if (abs(g1.x - 0.5) < 0.499 && abs(g1.y - 0.5) < 0.499) { soOpen = soLay(texture2D(tSkyV, g1), gy); soOpen = clamp(soOpen * 1.12, 0.0, 1.0); reflectedLight.indirectDiffuse *= mix(vec3(0.70, 0.66, 0.60), vec3(1.16, 1.15, 1.14), soOpen); reflectedLight.indirectSpecular *= mix(0.30, 1.0, soOpen);
    if (uDay < 0.75) { vec4 gg = texture2D(tGlow, (vSoW.xz + gw.xz * 0.8 - uCityR.xy) * uCityR.zw); float nk = (1.0 - uDay) * uPow, up = 0.45 + 0.55 * clamp(gw.y, 0.0, 1.0); reflectedLight.indirectDiffuse += diffuseColor.rgb * nk * (vec3(1.0, 0.80, 0.57) * 0.88 * gg.r * (gy < 7.0 ? 1.0 : exp((7.0 - gy) * 0.35)) * up * 0.40 + vec3(1.0, 0.87, 0.68) * gg.b * exp(-gy * 0.30) * (1.0 - 0.5 * clamp(gw.y, 0.0, 1.0)) * 0.16); } }
  float s1 = abs(g2.x - 0.5) < 0.49 && abs(g2.y - 0.5) < 0.49 ? soLay(texture2D(tSunV, g2), gy) : 0.35; soSunB = 0.16 + 2.1 * s1; }
`,
  /* feet, people and cars stand on the ground: the closer something is to it, the less sky gets in between */
  con: `
if (uGI > 0.5 && uIns < 0.5 && phB.z < -0.5) { float od = distance(vSoW, cameraPosition); if (od < 48.0) { float oc = 1.0; for (int i = 0; i < 14; i++) { vec3 q = uOc[i].xyz - vSoW; float d2 = max(dot(q, q), 1e-3), r2 = uOc[i].w * uOc[i].w; if (d2 < r2 * 40.0) oc *= 1.0 - min(max(q.y, 0.02) / sqrt(d2) * r2 / d2 * 1.05, 0.66) * smoothstep(40.0, 16.0, d2 / r2); } oc = mix(oc, 1.0, smoothstep(30.0, 48.0, od)); reflectedLight.indirectDiffuse *= oc; reflectedLight.indirectSpecular *= oc; } }
`,
  /* rain on the ground: dark, then shiny, then standing water with the city in it */
  wet: `
float wG = vSoW.y > 1.5 ? min(uWetG, uWetT) : uWetG; // only rain wets a roof; the streets are washed at night
if (wG > 0.01 && uIns < 0.5 && phB.z < -0.5) { vec3 wv = vSoW - cameraPosition; float wd = length(wv); wv /= wd; float pn = soN(vSoW.xz * 0.19 + 3.0) * 0.6 + soN(vSoW.xz * 0.77 + 9.0) * 0.4, pud = smoothstep(0.70 - 0.24 * wG, 0.745 - 0.24 * wG, pn), rg = 0.0; vec2 rp = vec2(0.0);
  if (uRainG > 0.05 && wd < 26.0) { for (int i = 0; i < 2; i++) { vec2 c = vSoW.xz * (i == 0 ? 1.7 : 2.9) + float(i) * 7.3, k = floor(c), o = c - k - 0.5; float h = soH(k + float(i) * 11.0), tt = fract(uSoT * (0.9 + 0.5 * h) + h * 9.0), d = length(o - (vec2(h, fract(h * 57.0)) - 0.5) * 0.5), w = sin((d - tt * 0.42) * 46.0) * exp(-abs(d - tt * 0.42) * 26.0) * (1.0 - tt) * step(h, uRainG); rp += o / max(d, 0.03) * w; } rp *= 0.55 * smoothstep(26.0, 10.0, wd); }
  vec3 g0 = inverseTransformDirection(normal, viewMatrix), wn = normalize(vec3(g0.xz * mix(0.30, 0.0, pud) + rp * mix(0.25, 0.16, pud) + (vec2(soN(vSoW.xz * 3.0 + uSoT * 0.7), soN(vSoW.xz * 3.0 - uSoT * 0.6 + 40.0)) - 0.5) * 0.022 * pud, 1.0).xzy), wr = reflect(wv, wn); wr.y = max(abs(wr.y), 0.015); wr = normalize(wr);
  float cn = clamp(-dot(wv, wn), 0.0, 1.0), fr = 0.025 + 0.975 * pow(1.0 - cn, 5.0); vec3 am = reflectedLight.indirectDiffuse / max(diffuseColor.rgb, vec3(2e-3)), rc = soSkyC(wr); vec4 rh = soHit(vSoW + vec3(0.0, 0.08, 0.0), wr, am); rc = mix(rc, rh.rgb, rh.a);
  if (uDay < 0.75) { float s = 0.0; for (int i = 0; i < 3; i++) { float hh = i == 0 ? 7.2 : i == 1 ? 5.0 : 10.0; s += texture2D(tGlow, (vSoW.xz + wr.xz * (hh / wr.y) - uCityR.xy) * uCityR.zw).g * (i == 0 ? 1.0 : 0.45); } rc += vec3(1.0, 0.70, 0.40) * s * 2.6 * (1.0 - uDay) * uPow; }
  reflectedLight.directDiffuse *= 1.0 - 0.42 * pud * wG; reflectedLight.indirectDiffuse *= 1.0 - 0.42 * pud * wG; reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, rc * fr * mix(0.62, 1.0, pud), wG); }
`,
  /* ---------- the picture from above ---------- */
  draw() {
    const W = this.SX / 2, H = this.SZ / 2, mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); return g; }, a = mk(), b = mk(), P = (g, Q) => { g.beginPath(); Q.forEach((p, i) => g[i ? 'lineTo' : 'moveTo']((p[0] - this.X0) / 2, (p[1] - this.Z0) / 2)); g.closePath(); }, C = new THREE.Color();
    const L = this.walls.slice().sort((p, q) => p[1] - q[1]); for (const [Q, y, mat, col] of L) { const v = Math.round(Math.sqrt(clamp(y / this.TOP, 0, 1)) * 255); a.fillStyle = `rgb(${v},${v},${v})`; P(a, Q); a.fill(); C.set(typeof col === 'string' ? col : '#a09888'); if (mat === 'curtain') C.set('#5d6f7b'); const e = x => Math.round(Math.sqrt(clamp(x * 0.82, 0, 1)) * 255); b.fillStyle = `rgb(${e(C.r)},${e(C.g)},${e(C.b)})`; P(b, Q); b.fill(); }
    const A = a.getImageData(0, 0, W, H).data, B = b.getImageData(0, 0, W, H).data; for (let i = 0; i < A.length; i += 4) B[i + 3] = A[i]; const t = new THREE.DataTexture(new Uint8Array(B.buffer), W, H, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; this.U.tCity.value = t; this.hA = A; this.hW = W; this.hH = H; return t;
  },
  /* pools under the lamps, the lamps themselves, and what spills out of shop fronts */
  glow(W) {
    const w = this.SX / 2, h = this.SZ / 2, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'lighter'; const X = x => (x - this.X0) / 2, Z = z => (z - this.Z0) / 2;
    for (const L of W.lampHeads || []) { const x = X(L.p.x), z = Z(L.p.z); let q = g.createRadialGradient(x, z, 0, x, z, 8); q.addColorStop(0, 'rgb(215,0,0)'); q.addColorStop(0.25, 'rgb(140,0,0)'); q.addColorStop(0.55, 'rgb(48,0,0)'); q.addColorStop(1, 'rgb(0,0,0)'); g.fillStyle = q; g.fillRect(x - 8, z - 8, 16, 16); q = g.createRadialGradient(x, z, 0, x, z, 1.5); q.addColorStop(0, 'rgb(0,255,0)'); q.addColorStop(0.5, 'rgb(0,120,0)'); q.addColorStop(1, 'rgb(0,0,0)'); g.fillStyle = q; g.fillRect(x - 2, z - 2, 4, 4); }
    g.lineJoin = 'round'; for (const [Q, , mat] of this.walls) if (mat === 'store') for (const [lw, k] of [[7, 26], [4.5, 40], [2.5, 60]]) { g.strokeStyle = `rgb(0,0,${k})`; g.lineWidth = lw; g.beginPath(); Q.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](X(p[0]), Z(p[1]))); g.closePath(); g.stroke(); }
    const t = new THREE.DataTexture(new Uint8Array(g.getImageData(0, 0, w, h).data.buffer), w, h, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; this.U.tGlow.value = t;
  },
  VS: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  rt(w, h) { const t = new THREE.WebGLRenderTarget(w, h, { type: THREE.UnsignedByteType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); t.texture.generateMipmaps = false; return t; },
  bake() {
    const r = R.renderer, o = r.getRenderTarget(), w = 480, h = 425, T = this.rt(w, h), m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tC: { value: this.U.tCity.value }, uSz: { value: new THREE.Vector2(this.SX, this.SZ) } }, vertexShader: this.VS, fragmentShader: `precision highp float; uniform sampler2D tC; uniform vec2 uSz; varying vec2 vUv; float H(vec2 p){ float a = texture2D(tC, p / uSz).a; return a * a * 280.0; }
void main(){ vec2 p = vUv * uSz; vec4 hs = vec4(1.5, 14.0, 40.0, 90.0), acc = vec4(0.0); float h0 = H(p); for (int i = 0; i < 16; i++) { float an = (float(i) + 0.5) * 0.392699; vec2 d = vec2(cos(an), sin(an)); vec4 tn = vec4(0.0), fr = step(vec4(h0), hs); float t = 2.0; for (int k = 0; k < 11; k++) { float h = H(p + d * t); fr = max(fr, step(vec4(h), hs)); tn = max(tn, (vec4(h) - hs) / t * fr); t = t * 1.45 + 1.0; } acc += (1.0 - tn / sqrt(1.0 + tn * tn)) * fr; } gl_FragColor = acc / 16.0; }` });
    Post.pass(m, T); const px = this.cpu = new Uint8Array(w * h * 4); r.readRenderTargetPixels(T, 0, 0, w, h, px); r.setRenderTarget(o); m.dispose(); this.U.tSkyV.value = T.texture; this.vW = w; this.vH = h;
    this.sv = this.rt(256, 256); this.U.tSunV.value = this.sv.texture; this.mS = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uFarS: SOU.uFarS, uFarM: SOU.uFarM, uO: { value: new THREE.Vector3() } }, vertexShader: this.VS, fragmentShader: `precision highp float; precision highp sampler2D; uniform sampler2D uFarS; uniform mat4 uFarM; uniform vec3 uO; varying vec2 vUv; float L(vec3 w){ vec3 p = (uFarM * vec4(w, 1.0)).xyz * 0.5 + 0.5; vec2 e = abs(p.xy - 0.5); return max(e.x, e.y) > 0.495 ? 0.4 : step(p.z - 0.0016, texture2D(uFarS, p.xy).r); }
void main(){ vec2 b = uO.xy + vUv * uO.z; vec4 a = vec4(0.0); for (int i = 0; i < 14; i++) { float r = sqrt((float(i) + 0.5) / 14.0) * 13.0, q = float(i) * 2.39996; vec2 o = b + vec2(cos(q), sin(q)) * r; float y = mod(float(i), 3.0) - 1.0; a += vec4(L(vec3(o.x, 3.0 + y * 1.5, o.y)), L(vec3(o.x, 14.0 + y * 5.0, o.y)), L(vec3(o.x, 40.0 + y * 9.0, o.y)), L(vec3(o.x, 90.0 + y * 14.0, o.y))); } gl_FragColor = a / 14.0; }` });
  },
  occ() {
    const O = this.U.uOc.value, c = R.camera.position, v = this._v || (this._v = V3()); let n = 0; const put = (x, y, z, r) => { if (n < 14) O[n++].set(x, y, z, r); }; const b = Snap.body, P = Player.pos;
    if (P && b && b.h.root.visible && !OpenWorld.car && !Inside.cur) { for (const k of ['footL', 'footR']) if (b.h.j[k]) { b.h.j[k].getWorldPosition(v); put(v.x, v.y + 0.07, v.z, 0.17); } put(P.x, P.y + 0.85, P.z, 0.29); }
    if ((this.oT = (this.oT || 0) - 1) <= 0) { this.oT = 12; const D = p => (p.x - c.x) ** 2 + (p.z - c.z) ** 2; this.nP = Enemies.list.filter(e => e.hum && e.pos && !e.gone && D(e.pos) < 900).sort((a, q) => D(a.pos) - D(q.pos)).slice(0, 2); this.nC = Traffic.cars.filter(k => k.pos && k.T && !k.isCraft && D(k.pos) < 1800).sort((a, q) => D(a.pos) - D(q.pos)).slice(0, 3); }
    for (const e of this.nP) put(e.pos.x, e.pos.y + 0.20, e.pos.z, 0.26); for (const k of this.nC) { const m = (k.root || k.body || {}).matrixWorld; if (!m) continue; const h = (k.T.len || 4.5) * 0.31, r = (k.T.w || 1.9) * 0.44; for (const t of [-1, 0, 1]) put(k.pos.x + m.elements[8] * t * h, k.pos.y + 0.40, k.pos.z + m.elements[10] * t * h, r); }
    for (; n < 14; n++) O[n].set(0, -999, 0, 0.01);
  },
  open(x, z, y) { const p = this.cpu; if (!p) return 1; const i = Math.floor((x - this.X0) / this.SX * this.vW), j = Math.floor((z - this.Z0) / this.SZ * this.vH); if (i < 0 || j < 0 || i >= this.vW || j >= this.vH) return 1; const o = (j * this.vW + i) * 4, v = k => p[o + k] / 255; return y < 14 ? lerp(v(0), v(1), clamp((y - 1.5) / 12.5, 0, 1)) : y < 40 ? lerp(v(1), v(2), (y - 14) / 26) : lerp(v(2), lerp(v(3), 1, smooth(clamp((y - 90) / 100, 0, 1))), clamp((y - 40) / 50, 0, 1)); },
  tick(W, dt) {
    const U = this.U; if (!W || !W.sora || !SoSky.mat || !PHSky.U) return; if (!this.done) { if (!SOU.uFarOn.value || !this.walls.length || !Post.quad) return; this.done = true; U.tSkyL.value = PHSky.tx; U.tCld.value = PH.tex('skyDay', false, { flat: 1, full: 1 }); this.draw(); this.glow(W); this.bake(); U.uGI.value = 1; if (typeof VPCity !== 'undefined' && VPCity.pl) VPCity.pl.count = 0; }
    const c = R.camera.position, s = SOU.uSunD.value, K = PHSky.U; if (this.fl !== SoFar.last.x + SoFar.last.z * 7.1 || s.distanceToSquared(this.sun) > 0.0004) { this.fl = SoFar.last.x + SoFar.last.z * 7.1; this.sun.copy(s); const x = Math.round((SoFar.last.x - this.S / 2) / 5) * 5, z = Math.round((SoFar.last.z - this.S / 2) / 5) * 5, o = R.renderer.getRenderTarget(); this.mS.uniforms.uO.value.set(x, z, this.S); Post.pass(this.mS, this.sv); R.renderer.setRenderTarget(o); U.uSunR.value.set(x, z, 1 / this.S, 1 / this.S); }
    if (W.sun) U.uSunC.value.copy(W.sun.color).multiplyScalar(W.sun.intensity); U.uClo.value.copy(K.uCl.value); U.uClL.value.copy(K.uCL.value); U.uClS.value.copy(K.uCS.value); U.uClA.value = K.uAz.value; U.uLid.value = Math.max(PHSky.lid || 0, K.uFogS.value); U.uHzC.value.copy(PHSky.haze); U.uWetG.value = clamp(Math.max(SoCity.wetU ? SoCity.wetU.uWetR.value : 0, (Realism.wet || 0) * 0.9), 0, 1); U.uRainG.value = Realism.raining || 0; U.uWetT.value = clamp(Math.max((Realism.wet || 0) * 0.9, Realism.raining || 0), 0, 1);
    this.occ();
    // the eye opens in a narrow street and closes on a roof
    const a = Inside.cur ? 0.75 : this.open(c.x, c.z, Math.max(1.5, c.y)); this.op = damp(this.op, lerp(1, lerp(1.52, 1.02, smooth(clamp((a - 0.12) / 0.75, 0, 1))), SoSky.day == null ? 1 : SoSky.day), 1.4, dt); { const e = SLFx.eye || 1; if (e !== this.eo) this.eb = e; SLFx.eye = this.eo = (this.eb || 1) * this.op; } U.uTr.value = Gfx.s.gfx === 'low' || (typeof VPPerf !== 'undefined' && VPPerf.shed > 0) ? 0 : 1;
  }
};
Object.assign(SOU, PHLight.U);
{
  const w0 = SoMesh.prototype.wall; SoMesh.prototype.wall = function (mat, P, y0, y1, col, o = {}) {
    // no two houses in a row wear quite the same brick or stone
    if (o.cell && y1 > 3.5 && this.cs < 1e4) { if (typeof col === 'string') { const m = so_mid(P), i = Math.round(m[0] / 7), j = Math.round(m[1] / 7), a = hash2(i + 5, j + 9), b = hash2(i * 1.7 + 31, j * 2.3), c = hash2(i * 3.1 + 2, j * 1.3 + 17), k = PHLight._c || (PHLight._c = new THREE.Color()), h = {}; k.set(col).getHSL(h); const g = mat === 'store' ? 0.45 : 1; k.setHSL((h.h + (b - 0.5) * 0.035 * g + 1) % 1, clamp(h.s * lerp(1, lerp(0.55, 1.30, c), g), 0, 1), clamp(h.l * lerp(1, lerp(0.70, 1.10, a), g), 0, 1)); col = '#' + k.getHexString(); }
      PHLight.walls.push([P, y1, mat, col]); } return w0.call(this, mat, P, y0, y1, col, o); };
  const s0 = soShade; soShade = function (sh, o = {}) { const ph = !!(o.pars && o.pars.includes('phSh')); s0(sh, Object.assign({}, o, { pars: `\n#define SO_NT ${SL_TOUCH ? 9 : 14}\n` + PHLight.gl + (o.pars || '') })); sh.fragmentShader = sh.fragmentShader.replace('exp(-max(vSoW.y, 0.0) * 0.022)', 'soSunB').replace('#include <aomap_fragment>', '#include <aomap_fragment>\n' + PHLight.amb + (ph ? PHLight.con + PHLight.wet : '')); };
  const t0 = SoFar.tick; SoFar.tick = function (W, dt) { const r = t0.apply(this, arguments); try { PHLight.tick(W, dt); } catch (e) { if (!PHLight._w) { PHLight._w = 1; PHLight.U.uGI.value = 0; console.error(e); } } return r; };
  /* glass gives back the real street: the houses that are there, the sky above them, lamps in the windows opposite */
  PHWin.glass = `if (soG > 0.02) { vec3 dc = max(diffuseColor.rgb, vec3(2e-3)), di = reflectedLight.directDiffuse / dc, am = reflectedLight.indirectDiffuse / dc, vw = normalize(vSoW - cameraPosition), nw = inverseTransformDirection(normal, viewMatrix), fn = normalize(vSoN), rr = reflect(vw, nw); float cn = clamp(-dot(vw, nw), 0.0, 1.0), cu = step(0.5, uKd) * step(uKd, 1.5), f0 = mix(0.07, 0.17, cu), fr = f0 + (1.0 - f0) * pow(1.0 - cn, 4.6); if (dot(rr, fn) < 0.02) rr = normalize(rr + fn * (0.03 - dot(rr, fn)));
  vec3 rf = soSkyC(rr); vec4 rh = length(vSoW - cameraPosition) < 170.0 ? soHit(vSoW + fn * 1.6, rr, am) : vec4(mix(uHzC, vec3(0.30, 0.28, 0.25) * am, 0.6), smoothstep(0.45, 0.15, rr.y) * uGI); rf = mix(rf, rh.rgb, rh.a); rf *= mix(vec3(1.0), uTintG * 1.5, 0.35 * cu); if (uGI > 0.5) reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, rf * fr * (1.0 - 0.5 * soDr), soG);
  totalEmissiveRadiance += (soE + soS * di + soA * am) * soG * (1.0 - fr); }`;
}
