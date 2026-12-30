'use strict';
/* ph_taa.js: a picture that holds still. Every frame looks at the city from a slightly different spot inside the pixel, and the last dozen frames are laid on top of each other where they belong,
   so thin things (railings, leaves, wires, far windows) stop crawling and the noise in shadows, puddles and sunbeams melts away. Whatever moved by itself (you, people, cars) is followed on its own.
   It also adds the small dark line where a thing touches the sunny ground, which a shadow map is too coarse to draw. */
const PHTaa = {
  on: false, i: 0, h: null, hi: 0, has: false, N: 14, j: new THREE.Vector2(), last: null, fr: 0, A: [], SEQ: (() => { const H = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; }, L = []; for (let i = 1; i <= 16; i++) L.push([H(i, 2) - 0.5, H(i, 3) - 0.5]); return L; })(),
  want() { const g = Gfx.s.gfx; return Gfx.s.taa !== false && !!Post.cA && !!(Post.rt && Post.rt.depthTexture) && !(typeof TS !== 'undefined' && TS.needPost && TS.needPost()) && (SL_TOUCH ? g === 'high' || g === 'ultra' : g !== 'low'); },
  /* before the city is drawn: a step to the side, smaller than a pixel */
  jit(cam) { this.on = this.want(); this.j.set(0, 0); if (!this.on) { this.has = false; SOU.uTaF.value = 0; return; } const s = this.SEQ[this.i = (this.i + 1) % 16]; SOU.uTaF.value = this.i; const e = cam.projectionMatrix.elements; this.j.set(s[0], s[1]); this.e8 = e[8]; this.e9 = e[9]; e[8] += 2 * s[0] / Post.w; e[9] += 2 * s[1] / Post.h; },
  unjit(cam) { if (!this.on) return; const e = cam.projectionMatrix.elements; e[8] = this.e8; e[9] = this.e9; },
  free() { if (this.h) for (const t of this.h) t.dispose(); this.h = null; this.has = false; },
  /* who moved since the last picture: you first, then the nearest cars and people */
  movers(U) {
    const c = R.camera.position, L = []; let n = 0; const add = (k, x, y, z, r, yaw, lo) => { let q = k._ta; if (!q) q = k._ta = { f: -9, x, y, z, w: yaw }; const M = U.uM.value[n], V = U.uV.value[n], ok = q.f === this.fr - 1, dx = x - q.x, dy = y - q.y, dz = z - q.z, s = Math.abs(dx) + Math.abs(dy) + Math.abs(dz); let dw = yaw - q.w; dw -= Math.round(dw / TAU) * TAU; q.x = x; q.y = y; q.z = z; q.w = yaw; q.f = this.fr; if (!ok || s > 6 || s + Math.abs(dw) < 1e-4) return; M.set(x, y, z, r); V.set(dx, dy, dz, clamp(dw, -0.5, 0.5)); U.uL.value[n] = lo; n++; };
    if (Player.pos && Game.fps) { const P = Player.pos; add(this, P.x, P.y + 0.95, P.z, 1.35, Player.yaw || 0, P.y + 0.03); }
    const f = V3(0, 0, -1).applyQuaternion(R.camera.quaternion), put = (o, d2, k) => { L.push([d2, o, k]); }; if (Game.mode === OpenWorld) { for (const o of Traffic.cars) { if (!o.pos) continue; const x = o.pos.x - c.x, z = o.pos.z - c.z, d = x * x + z * z; if (d < 110 * 110 && x * f.x + z * f.z > -4) put(o, d * 0.4, 1); } for (const o of Enemies.list) { if (!o.pos) continue; const x = o.pos.x - c.x, z = o.pos.z - c.z, d = x * x + z * z; if (d < 50 * 50 && x * f.x + z * f.z > -2) put(o, d, 0); } }
    L.sort((a, b) => a[0] - b[0]); for (let i = 0; i < L.length && i < this.N + 6; i++) { const o = L[i][1], y = o.pos.y || o.y || 0; if (n >= this.N) { if (o._ta) o._ta.f = -9; continue; } if (L[i][2]) add(o, o.pos.x, y + 0.8, o.pos.z, 2.75, o.yaw || 0, y + 0.10); else add(o, o.pos.x, y + 0.95, o.pos.z, 1.05, o.yaw || 0, y + 0.03); }
    U.uMn.value = n;
  },
  mat() {
    const u = v => ({ value: v }), N = this.N, vv = () => Array.from({ length: N }, () => new THREE.Vector4()); return this.m = new THREE.ShaderMaterial({ defines: { MN: N }, uniforms: { tC: u(null), tH: u(null), tD: u(null), tS: u(null), uInv: u(new THREE.Matrix4()), uPrev: u(new THREE.Matrix4()), uJ: u(new THREE.Vector2()), e: u(new THREE.Vector2()), uR: u(0), uB: u(0.09), uM: u(vv()), uV: u(vv()), uL: u(new Float32Array(N)), uMn: u(0) },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', depthTest: false, depthWrite: false, fragmentShader: `precision highp float; precision highp sampler2D; varying vec2 vUv; uniform sampler2D tC, tH, tD, tS; uniform mat4 uInv, uPrev; uniform vec2 uJ, e; uniform float uR, uB, uL[MN]; uniform vec4 uM[MN], uV[MN]; uniform int uMn;
vec3 Y(vec3 c){ return vec3(dot(c, vec3(0.25, 0.5, 0.25)), dot(c, vec3(0.5, 0.0, -0.5)), dot(c, vec3(-0.25, 0.5, -0.25))); } vec3 C(vec3 y){ float t = y.x - y.z; return vec3(t + y.y, y.x + y.z, t - y.y); }
// the old picture between its pixels, without going soft
vec3 H(vec2 u){ vec2 s = u / e, c = floor(s - 0.5) + 0.5, f = s - c, w0 = f * (-0.5 + f * (1.0 - 0.5 * f)), w1 = 1.0 + f * f * (-2.5 + 1.5 * f), w2 = f * (0.5 + f * (2.0 - 1.5 * f)), w3 = f * f * (-0.5 + 0.5 * f), w = w1 + w2, o = w2 / w; vec2 a = (c - 1.0) * e, b = (c + 2.0) * e, m = (c + o) * e;
  vec4 r = vec4(texture2D(tH, vec2(m.x, a.y)).rgb, 1.0) * (w.x * w0.y) + vec4(texture2D(tH, vec2(a.x, m.y)).rgb, 1.0) * (w0.x * w.y) + vec4(texture2D(tH, m).rgb, 1.0) * (w.x * w.y) + vec4(texture2D(tH, vec2(b.x, m.y)).rgb, 1.0) * (w3.x * w.y) + vec4(texture2D(tH, vec2(m.x, b.y)).rgb, 1.0) * (w.x * w3.y); return max(r.rgb / r.a, 0.0); }
void main(){
  // this picture, and what its neighbours allow the old one to be
  vec3 m1 = vec3(0.0), m2 = vec3(0.0), lo = vec3(9.0), hi = vec3(-9.0), cu = vec3(0.0); float cw = 0.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)); vec3 s = Y(texture2D(tC, vUv + o * e).rgb); m1 += s; m2 += s * s; lo = min(lo, s); hi = max(hi, s); vec2 q = o + uJ; float w = exp(-2.1 * dot(q, q)); cu += s * w; cw += w; } cu /= cw; m1 /= 9.0; m2 = sqrt(max(m2 / 9.0 - m1 * m1, 0.0));
  // where was this? ask the nearest thing in reach, so that edges travel with what they belong to
  vec2 bo = vec2(0.0); float d = texture2D(tD, vUv).r; for (int i = 0; i < 4; i++) { vec2 o = vec2(i < 2 ? -1.0 : 1.0, (i == 0 || i == 2) ? -1.0 : 1.0); float q = texture2D(tD, vUv + o * e).r; if (q < d) { d = q; bo = o; } }
  vec2 su = vUv + (bo + uJ) * e; vec4 w4 = uInv * vec4(su * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); vec3 w = w4.xyz / w4.w; float mv = 0.0; for (int i = 0; i < MN; i++) { if (i >= uMn) break; vec3 r = w - uM[i].xyz; if (dot(r, r) < uM[i].w * uM[i].w && w.y > uL[i]) { vec4 v = uV[i]; w = uM[i].xyz - v.xyz + r + vec3(-r.z, 0.0, r.x) * v.w; mv = 1.0; break; } }
  vec4 p = uPrev * vec4(w, 1.0); vec2 hu = vUv - (su - (p.xy / p.w * 0.5 + 0.5)); vec3 r;
  if (uR > 0.5 || p.w <= 0.0 || hu.x < 0.0 || hu.y < 0.0 || hu.x > 1.0 || hu.y > 1.0) r = Y(texture2D(tC, vUv).rgb);
  else { float px = length((hu - vUv) / e), g = mix(1.35, 0.95, clamp(px * 0.12 + mv * 0.5, 0.0, 1.0)); vec3 a = max(lo, m1 - m2 * g), b = min(hi, m1 + m2 * g), h = Y(H(hu)), ce = (a + b) * 0.5, ex = (b - a) * 0.5 + 1e-4, dl = h - ce, un = abs(dl / ex); float k = max(un.x, max(un.y, un.z)); if (k > 1.0) h = ce + dl / k;
    float re = clamp((texture2D(tS, vUv).a - 1.0) * 1.6, 0.0, 1.0), al = max(mix(uB, uB * 1.7, clamp(px * 0.05 + mv * 0.6, 0.0, 1.0)), re * 0.75), wc = al / (1.0 + cu.x * 2.0), wh = (1.0 - al) / (1.0 + h.x * 2.0); r = (cu * wc + h * wh) / (wc + wh); }
  vec3 o = clamp(C(r), 0.0, 1.0); gl_FragColor = vec4(o, dot(o, vec3(0.299, 0.587, 0.114))); }` });
  },
  /* after the film, before the screen. Gives back the picture to sharpen */
  run(P) {
    this.fr++; if (!this.on) return P.cA.texture; if (!this.h || this.h[0].width !== P.w || this.h[0].height !== P.h) { this.free(); this.h = [P.mk(P.w, P.h), P.mk(P.w, P.h)]; } const M = this.m || this.mat(), U = M.uniforms, K = P.mComp.uniforms, c = R.camera.position, l = this.last || (this.last = { p: c.clone(), q: R.camera.quaternion.clone(), f: 0, s: null });
    const jump = l.p.distanceToSquared(c) > 36 || Math.abs(l.q.dot(R.camera.quaternion)) < 0.94 || l.s !== R.scene || l.fv && Math.abs(l.fv - R.camera.fov) > 6; l.p.copy(c); l.q.copy(R.camera.quaternion); l.s = R.scene; l.fv = R.camera.fov; this.movers(U);
    U.tC.value = P.cA.texture; U.tH.value = this.h[this.hi].texture; U.tD.value = P.rt.depthTexture; U.tS.value = P.rt.texture; U.uInv.value.copy(K.uInv.value); U.uPrev.value.copy(K.uPrev.value); U.uJ.value.copy(this.j); U.e.value.set(1 / P.w, 1 / P.h); U.uR.value = this.has && !jump ? 0 : 1; this.hi ^= 1; P.pass(M, this.h[this.hi]); this.has = true; return this.h[this.hi].texture;
  }
};
{
  const f0 = Post.free; Post.free = function () { PHTaa.free(); return f0.apply(this, arguments); };
  /* rain and sparks last one picture: they leave a mark in the alpha so that the pile-up lets them through */
  const br = Realism.buildRain; Realism.buildRain = function () { const r = br.apply(this, arguments), one = m => { m.blending = THREE.CustomBlending; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = m.blendDstAlpha = THREE.OneFactor; m.blendEquation = m.blendEquationAlpha = THREE.AddEquation; }; try { one(this.rain.m.material); for (const s of this.rain.spl) one(s.s.material); } catch (e) { void e; } return r; };
}
/* a switch for it on the settings page, under Picture */
{
  const ps = SLMenu.pSettings; SLMenu.pSettings = function (pg) { const r = ps.apply(this, arguments), g = Gfx.s, w = h('div', { class: 'look' }); if (g.gfx === 'low') return r; for (const [q, v] of [['On', true], ['Off', false]]) w.append(h('button', { class: (g.taa !== false) === v ? 'on' : '', onclick: () => { Gfx.set('taa', v); Sfx.click(); this.draw(); } }, q)); const e = h('div', { class: 'st1' }, h('div', {}, h('b', {}, 'Smooth edges'), h('span', {}, 'Uses the last few frames to calm down thin lines and leaves.')), w), k = [...pg.querySelectorAll('h4.gp')].find(x => x.textContent === 'Sound'); pg.insertBefore(e, k || null); return r; };
}
