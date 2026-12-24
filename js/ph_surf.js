'use strict';
/* ph_surf.js: photographed surfaces. Each picture is decoded once at load and shared by every material that wears it. */
const PH = {
  T: {}, img: {}, w: {},
  tex(k, srgb, o = {}) {
    const id = k + (srgb ? 's' : ''); if (this.T[id]) return this.T[id]; const t = this.T[id] = new THREE.Texture(); t.wrapS = THREE.RepeatWrapping; t.wrapT = o.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; if (srgb) t.encoding = THREE.sRGBEncoding; t.anisotropy = SL_TOUCH ? 4 : 12; if (o.flat) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
    this.load(k, im => { t.image = im; t.needsUpdate = true; if (o.then) o.then(t); }, SL_TOUCH && !o.full && !(srgb && /A$/.test(k)) ? 0.5 : 1); return t;
  },
  load(k, f, s) { const id = k + s; if (this.img[id]) return f(this.img[id]); const w = this.w[id]; if (w) { w.push(f); return; } this.w[id] = [f]; const im = new Image(); im.onload = () => { let r = im; if (s < 1) { r = document.createElement('canvas'); r.width = im.width * s; r.height = im.height * s; const g = r.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, r.width, r.height); } this.img[id] = r; for (const q of this.w[id]) q(r); this.w[id] = []; }; im.src = PH_D[k]; },
  /* name: picture, metres across, how hard light catches the relief, how much the picture shows, how deep the joints go in metres, picture of the heights */
  K: { road: ['roadA', 'roadN', 3.6, 0.8, 1, 0], roof: ['roofA', 'roofN', 3.0, 0.7, 0.9, 0], walk: ['walkA', 'walkN', 3.4, 0.7, 1, 0.026, 'walkH'], brick: ['brickA', 'brickN', 2.93, 1.0, 1, 0.024, 'brickH'], conc: ['concA', 'concN', 3.2, 0.9, 0.85, 0.009, 'concH'], grass: ['grassA', 'grassN', 2.6, 0.9, 1, 0], none: ['concA', 'concN', 3.2, 0, 0, 0] },
  /* how far off the depth is still worked out, in metres; 0 turns it off */
  far: { value: SL_TOUCH ? 12 : 25 },
  uni(k) { const q = this.K[k]; return { tPa: { value: this.tex(q[0], true) }, tPn: { value: this.tex(q[1], false) }, uPh: { value: new THREE.Vector4(q[2], q[3], q[4], q[5]) }, uPhF: this.far }; },
  /* the heights ride in the blue of the bump picture, so looking them up costs nothing extra far away */
  rise() { const s = SL_TOUCH ? 0.5 : 1; for (const k in this.K) { const q = this.K[k]; if (!q[6]) continue; const t = this.tex(q[1], false); this.load(q[1], n => this.load(q[6], h => { const mk = (im, c) => { const v = document.createElement('canvas'); v.width = n.width; v.height = n.height; const g = v.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, v.width, v.height); g.globalCompositeOperation = 'multiply'; g.fillStyle = c; g.fillRect(0, 0, v.width, v.height); return [v, g]; }, [v, g] = mk(n, '#ffff00'), [b] = mk(h, '#0000ff'); g.globalCompositeOperation = 'lighter'; g.drawImage(b, 0, 0); t.image = v; t.needsUpdate = true; }, 1), s); } },
  pars: `uniform sampler2D tPa, tPn; uniform vec4 uPh; uniform float uPhF; vec2 phUv, phDx = vec2(0.0), phDy = vec2(0.0); vec3 phT, phB; float phSh = 1.0, phAo = 1.0;
#define PH_H(q) texture2DGradEXT(tPn, q, phDx, phDy).b
// real depth near you: the line of sight is walked down into the wall until it meets a brick, then the way to the sun is checked for a neighbour in front of it
void phDeep(){ phDx = dFdx(phUv); phDy = dFdy(phUv); vec3 V = vSoW - cameraPosition; float D = length(V), k = uPh.w * step(0.5, uPh.y) * (1.0 - smoothstep(uPhF * 0.5, uPhF, D)); if (k < 0.0006) return;
  V /= D; vec3 N = cross(phT, phB); float vz = -dot(V, N); k *= smoothstep(0.03, 0.26, vz); if (k < 0.0006) return;
  float n = floor(mix(${SL_TOUCH ? '8.0, 4.0' : '20.0, 9.0'}, clamp(vz * 1.15, 0.0, 1.0)) + 0.5), dh = 1.0 / n, h = 1.0, b = 0.0; vec2 q = phUv, st = vec2(dot(V, phT), dot(V, phB)) / max(vz, 0.16) * k / uPh.x; float a = PH_H(q);
  for (int i = 0; i < ${SL_TOUCH ? 8 : 20}; i++) { if (a >= h || float(i) >= n) break; b = h - a; h -= dh; q += st * dh; a = PH_H(q); }
  if (h < 1.0) { float t = clamp((a - h) / max(a - h + b, 0.0001), 0.0, 1.0); q -= st * dh * t; h += dh * t; } phUv = q;
  vec3 L = vec3(dot(uSunD, phT), dot(uSunD, phB), dot(uSunD, N)); if (L.z > 0.02 && h < 0.97) { vec2 ls = L.xy / max(L.z, 0.16) * k / uPh.x * (1.0 - h); float s = 0.0; for (int i = 1; i <= ${SL_TOUCH ? 2 : 5}; i++) { float f = (float(i) - 0.35) / ${SL_TOUCH ? '2.0' : '5.0'}; f *= f; s = max(s, (PH_H(q + ls * f) - h - (1.0 - h) * f) * (1.25 - f)); } phSh = 1.0 - 0.92 * smoothstep(0.02, 0.2, s) * smoothstep(0.0, 0.3, k / uPh.w); } }
vec3 phCol(){ phDeep(); vec3 a = texture2DGradEXT(tPa, phUv, phDx, phDy).rgb * 2.78; ${SL_TOUCH ? '' : 'a *= mix(1.0, dot(texture2D(tPa, phUv.yx * 0.173 + 0.37).rgb, vec3(0.92)), 0.24);'} return mix(vec3(1.0), a, uPh.z); }
void phAim(vec3 p){ vec3 g = normalize(cross(dFdx(p), dFdy(p))); vec3 a = abs(g); if (a.y > 0.7) { phT = vec3(1.0, 0.0, 0.0); phB = vec3(0.0, 0.0, -1.0); phUv = vec2(p.x, -p.z) / uPh.x; } else if (a.x > a.z) { float s = g.x > 0.0 ? 1.0 : -1.0; phT = vec3(0.0, 0.0, -s); phB = vec3(0.0, 1.0, 0.0); phUv = vec2(-p.z * s, p.y) / uPh.x; } else { float s = g.z > 0.0 ? 1.0 : -1.0; phT = vec3(s, 0.0, 0.0); phB = vec3(0.0, 1.0, 0.0); phUv = vec2(p.x * s, p.y) / uPh.x; } }
`,
  norm: k => `#include <normal_fragment_maps>
{ vec3 nh = texture2DGradEXT(tPn, phUv, phDx, phDy).xyz, nt = nh * 2.0 - 1.0, wn = inverseTransformDirection(normal, viewMatrix); wn = normalize(wn + (phT * nt.x + phB * nt.y) * uPh.y * ${k}); normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz); phAo = 1.0 - 0.62 * (1.0 - smoothstep(0.05, 0.6, nh.b)) * step(0.5, uPh.y) * step(0.0001, uPh.w) * ${k}; }`
};
/* sunk joints lie in their own shade: less sky everywhere, no sun where a neighbour blocks it */
{ const s0 = soShade; soShade = function (sh, o = {}) { s0(sh, o); if (o.pars && o.pars.includes('phSh')) sh.fragmentShader = sh.fragmentShader.replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.directDiffuse *= phSh * (0.5 + 0.5 * phAo); reflectedLight.directSpecular *= phSh * phAo; reflectedLight.indirectDiffuse *= phAo; reflectedLight.indirectSpecular *= phAo;'); }; }
for (const k of ['road', 'walk', 'brick', 'conc', 'grass']) PH.uni(k);
