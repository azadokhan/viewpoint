'use strict';
/* ph_surf.js: photographed surfaces. Each picture is decoded once at load and shared by every material that wears it. */
const PH = {
  T: {}, img: {}, w: {},
  tex(k, srgb, o = {}) {
    const id = k + (srgb ? 's' : ''); if (this.T[id]) return this.T[id]; const t = this.T[id] = new THREE.Texture(); t.wrapS = THREE.RepeatWrapping; t.wrapT = o.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; if (srgb) t.encoding = THREE.sRGBEncoding; t.anisotropy = SL_TOUCH ? 4 : 12; if (o.flat) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
    this.load(k, im => { t.image = im; t.needsUpdate = true; if (o.then) o.then(t); }, SL_TOUCH && !o.full ? 0.5 : 1); return t;
  },
  load(k, f, s) { const id = k + s; if (this.img[id]) return f(this.img[id]); const w = this.w[id]; if (w) { w.push(f); return; } this.w[id] = [f]; const im = new Image(); im.onload = () => { let r = im; if (s < 1) { r = document.createElement('canvas'); r.width = im.width * s; r.height = im.height * s; const g = r.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, r.width, r.height); } this.img[id] = r; for (const q of this.w[id]) q(r); this.w[id] = []; }; im.src = PH_D[k]; },
  /* name: picture, metres across, how deep the relief reads, how much the picture shows */
  K: { road: ['roadA', 'roadN', 5.2, 0.8, 1], walk: ['walkA', 'walkN', 3.4, 0.7, 1], brick: ['brickA', 'brickN', 2.5, 1.0, 1], conc: ['concA', 'concN', 3.2, 0.9, 0.85], grass: ['grassA', 'grassN', 2.6, 0.9, 1], none: ['concA', 'concN', 3.2, 0, 0] },
  uni(k) { const q = this.K[k]; return { tPa: { value: this.tex(q[0], true) }, tPn: { value: this.tex(q[1], false) }, uPh: { value: new THREE.Vector4(q[2], q[3], q[4], 0) } }; },
  pars: `uniform sampler2D tPa, tPn; uniform vec4 uPh; vec2 phUv; vec3 phT, phB;
vec3 phCol(){ vec3 a = texture2D(tPa, phUv).rgb * 2.78; ${SL_TOUCH ? '' : 'a *= mix(1.0, dot(texture2D(tPa, phUv.yx * 0.173 + 0.37).rgb, vec3(0.92)), 0.24);'} return mix(vec3(1.0), a, uPh.z); }
void phAim(vec3 p){ vec3 g = normalize(cross(dFdx(p), dFdy(p))); vec3 a = abs(g); if (a.y > 0.7) { phT = vec3(1.0, 0.0, 0.0); phB = vec3(0.0, 0.0, -1.0); phUv = vec2(p.x, -p.z) / uPh.x; } else if (a.x > a.z) { float s = g.x > 0.0 ? 1.0 : -1.0; phT = vec3(0.0, 0.0, -s); phB = vec3(0.0, 1.0, 0.0); phUv = vec2(-p.z * s, p.y) / uPh.x; } else { float s = g.z > 0.0 ? 1.0 : -1.0; phT = vec3(s, 0.0, 0.0); phB = vec3(0.0, 1.0, 0.0); phUv = vec2(p.x * s, p.y) / uPh.x; } }
`,
  norm: k => `#include <normal_fragment_maps>
{ vec3 nt = texture2D(tPn, phUv).xyz * 2.0 - 1.0, wn = inverseTransformDirection(normal, viewMatrix); wn = normalize(wn + (phT * nt.x + phB * nt.y) * uPh.y * ${k}); normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz); }`
};
for (const k of ['road', 'walk', 'brick', 'conc', 'grass']) PH.uni(k);
