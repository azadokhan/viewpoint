'use strict';
/* sl_look.js — Snapline's look: cel-shaded light with coloured shadows, ink outlines from depth,
   speed blur and speed lines, bloom, grade, and quality that follows your frame rate. */
const SL_TOUCH = matchMedia('(pointer: coarse)').matches && !matchMedia('(pointer: fine)').matches || /[?&]touch=1/.test(location.search);
const SLU = { uSLStep: { value: 1 }, uSLShade: { value: new THREE.Color('#bcc6f6') }, uSLRim: { value: new THREE.Color('#ffd9c2') }, uSLOn: { value: 1 } };
{
  const pr = THREE.MeshStandardMaterial.prototype, o0 = pr.onBeforeCompile;
  pr.onBeforeCompile = function (sh, r) {
    o0.call(this, sh, r); sh.uniforms.uDtAmt.value *= 0.3; Object.assign(sh.uniforms, SLU, { uSLSoft: { value: (this.userData && this.userData.slSoft) || 0 } });
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSLStep, uSLOn, uSLSoft; uniform vec3 uSLShade, uSLRim;').replace('#include <aomap_fragment>', `#include <aomap_fragment>
{ // light falls in two clean steps instead of a smooth ramp, and shade goes cool instead of grey
  vec3 alb = max(diffuseColor.rgb, vec3(0.015));
  float a = dot(alb, vec3(0.333)), d = dot(reflectedLight.directDiffuse, vec3(0.333)) / a;
  float q = d / uSLStep, f = floor(q), b = (f + smoothstep(0.42, 0.52, q - f)) * uSLStep;
  float want = mix(d, min(b, uSLStep * 2.0 + (b - uSLStep * 2.0) * 0.4), uSLOn * step(0.0001, d));
  reflectedLight.directDiffuse *= want / max(d, 1e-4);
  float lit = clamp(want / uSLStep, 0.0, 1.0); reflectedLight.directDiffuse = max(reflectedLight.directDiffuse, alb * uSLStep * uSLSoft * vec3(1.0, 0.84, 0.88));
  reflectedLight.indirectDiffuse *= mix(uSLShade, vec3(1.0), lit);
  float rim = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 4.0);
  reflectedLight.indirectDiffuse += alb * uSLRim * smoothstep(0.35, 0.5, rim) * 0.32 * (0.35 + lit);
}`);
  };
}
/* quality steps: phones start light */
Object.assign(GFX_PRESETS.low, { pr: 0.8, post: true, bloom: false, desc: 'Ink outlines only. For phones and old laptops.' });
Object.assign(GFX_PRESETS.medium, { post: true, bloom: true, desc: 'Soft shadows, outlines and glow.' });
GFX_PRESETS.high.desc = 'Sharp shadows, smooth edges, contact shading and speed blur.'; if (SL_TOUCH) SETTING_DEFAULTS.gfx = 'low';
const SLFx = { speed: 0, hit: 0, prev: new THREE.Matrix4(), inv: new THREE.Matrix4(), vp: new THREE.Matrix4(), has: false };
{
  const init0 = Post.init; Post.init = function () {
    if (this.quad) return; init0.call(this);
    this.mComp = new THREE.ShaderMaterial({
      uniforms: { tSrc: { value: null }, tDepth: { value: null }, tB0: { value: null }, tB1: { value: null }, tB2: { value: null }, uOnB: { value: 1 }, uTime: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uPx: { value: 1 }, uSpeed: { value: 0 }, uHit: { value: 0 }, uHurt: { value: 0 }, uHi: { value: 1 }, uTint: { value: new THREE.Color(1, 1, 1) }, uInv: { value: new THREE.Matrix4() }, uPrev: { value: new THREE.Matrix4() }, uNight: { value: 0 }, uFar: { value: 9000 }, uNear: { value: 0.1 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', depthTest: false, depthWrite: false,
      fragmentShader: `precision highp float; precision highp sampler2D;
uniform sampler2D tSrc, tDepth, tB0, tB1, tB2; uniform float uOnB, uTime, uPx, uSpeed, uHit, uHurt, uHi, uNight, uFar, uNear; uniform vec2 uRes; uniform vec3 uTint; uniform mat4 uInv, uPrev; varying vec2 vUv;
float D(vec2 u){ return texture2D(tDepth, u).r; }
float lin(float d){ return uNear * uFar / (uFar - d * (uFar - uNear)); }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 toS(vec3 c){ c = max(c, 0.0); return mix(pow(c, vec3(0.41666)) * 1.055 - 0.055, c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308)))); }
void main(){
  vec2 px = uPx / uRes; float d = D(vUv), z = lin(d);
  vec3 c = texture2D(tSrc, vUv).rgb;
  if (uHi > 0.5 && uSpeed > 0.12 && z > 7.0) { // things you rush past smear a little; you and what's near stay sharp
    vec4 w = uInv * vec4(vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); vec4 p = uPrev * vec4(w.xyz / w.w, 1.0);
    vec2 v = clamp((vUv - (p.xy / p.w * 0.5 + 0.5)) * 0.5, -0.018, 0.018) * uSpeed * smoothstep(7.0, 14.0, z);
    for (int i = 1; i < 5; i++) c += texture2D(tSrc, vUv - v * float(i) * 0.25).rgb; c *= 0.2;
  }
  // ink: depth is flat across any flat surface, so a bend or a jump in it is an edge
  float l = D(vUv - vec2(px.x, 0.0)), r = D(vUv + vec2(px.x, 0.0)), u = D(vUv + vec2(0.0, px.y)), b = D(vUv - vec2(0.0, px.y));
  float near = max(1.0 - min(min(l, r), min(min(u, b), d)), 1e-6);
  float e = max(abs(l + r - 2.0 * d), abs(u + b - 2.0 * d)) / near, zn = lin(1.0 - near);
  float ink = smoothstep(0.035, 0.12, e) * mix(0.85, 0.0, smoothstep(45.0, 210.0, zn));
  if (uHi > 0.5 && z < 60.0) { // a soft dark where things meet
    float o = 0.0, rad = clamp(0.55 / z, 0.002, 0.05), a = fract(52.9829189 * fract(dot(floor(vUv * uRes), vec2(0.06711056, 0.00583715)))) * 1.047;
    for (int i = 0; i < 6; i++) { float t = a + float(i) * 1.047; vec2 q = vec2(cos(t), sin(t) * uRes.x / uRes.y) * rad * (0.35 + 0.65 * fract(float(i) * 0.618)); float dz = z - lin(D(vUv + q)); o += smoothstep(0.03, 0.12, dz) * (1.0 - smoothstep(0.5, 1.2, dz)); }
    c *= 1.0 - vec3(0.34, 0.33, 0.22) * o / 6.0;
  }
  c = mix(c, c * 0.12 + vec3(0.012, 0.006, 0.035), ink);
  if (uOnB > 0.5) c += (texture2D(tB0, vUv).rgb * 0.45 + texture2D(tB1, vUv).rgb * 0.7 + texture2D(tB2, vUv).rgb) * 0.42;
  c *= uTint; float L = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(L), c, 1.16);
  c += vec3(-0.004, -0.002, 0.016) * (1.0 - smoothstep(0.0, 0.3, L)) + vec3(0.022, 0.002, 0.0) * smoothstep(0.5, 1.0, L);
  vec2 q = vUv - 0.5; q.x *= uRes.x / uRes.y; float rr = length(q);
  vec3 s = toS(c);
  // speed lines, only out at the rim so the middle stays readable
  if (uSpeed > 0.25) { float an = atan(q.y, q.x) / 6.2832 * 150.0, id = floor(an), h = hash(vec2(id, floor(uTime * 16.0))); float w = abs(fract(an) - 0.5); float len = mix(0.92, 0.60, h * uSpeed); float k = step(0.80, h) * smoothstep(len, len + 0.22, rr) * smoothstep(0.42, 0.1, w); s = mix(s, vec3(1.0), k * 0.5 * smoothstep(0.25, 0.9, uSpeed)); }
  s = mix(s, vec3(1.0, 0.25, 0.32), uHurt * smoothstep(0.35, 1.0, rr) * 0.6); s = mix(s, vec3(1.0), uHit * 0.16);
  gl_FragColor = vec4(s, 1.0);
}` });
    this.quad.material = this.mComp;
  };
  const rs0 = Post.resize; Post.resize = function () { const before = this.rt; rs0.call(this); if (this.rt && this.rt !== before) { const t = new THREE.DepthTexture(this.w, this.h); t.type = THREE.UnsignedIntType; t.minFilter = t.magFilter = THREE.NearestFilter; this.rt.depthTexture = t; SLFx.has = false; } };
  Post.render = function (dt) {
    const r = R.renderer, U = this.mComp.uniforms, cam = R.camera, P = Gfx.preset(); dt = dt || 0.016; this.t += dt; r.setRenderTarget(this.rt); r.clear(); r.render(R.scene, cam);
    if (this.bloomOn) { this.mBright.uniforms.uTh.value = 0.92; this.mBright.uniforms.tSrc.value = this.rt.texture; this.pass(this.mBright, this.lv[0].a); this.lv.forEach((L, i) => { if (i) { this.mCopy.uniforms.tSrc.value = this.lv[i - 1].a.texture; this.pass(this.mCopy, L.a); } const u = this.mBlur.uniforms; u.tSrc.value = L.a.texture; u.uDir.value.set(1 / L.w, 0); this.pass(this.mBlur, L.b); u.tSrc.value = L.b.texture; u.uDir.value.set(0, 1 / L.h); this.pass(this.mBlur, L.a); }); U.tB0.value = this.lv[0].a.texture; U.tB1.value = this.lv[1].a.texture; U.tB2.value = this.lv[2].a.texture; }
    SLFx.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); U.uInv.value.copy(SLFx.vp).invert(); U.uPrev.value.copy(SLFx.has ? SLFx.prev : SLFx.vp); SLFx.prev.copy(SLFx.vp); SLFx.has = true;
    U.uOnB.value = this.bloomOn ? 1 : 0; U.uHi.value = P === GFX_PRESETS.high || P === GFX_PRESETS.ultra ? 1 : 0; U.uFar.value = cam.far; U.uNear.value = cam.near; U.uTime.value = this.t; U.uPx.value = Math.max(1, r.getPixelRatio() * 0.9); U.uRes.value.set(this.w, this.h); U.tSrc.value = this.rt.texture; U.tDepth.value = this.rt.depthTexture;
    U.uSpeed.value = damp(U.uSpeed.value, SLFx.speed, 6, dt); SLFx.hit = Math.max(0, SLFx.hit - dt * 7); U.uHit.value = SLFx.hit; const hurt = Game.fps ? clamp(1 - Player.hp / Math.max(1, Player.maxHp), 0, 1) : 0; U.uHurt.value = damp(U.uHurt.value, hurt > 0.6 ? (hurt - 0.6) * 2.2 : 0, 4, dt);
    this.pass(this.mComp, null);
  };
  /* resolution follows the frame rate, so fights stay smooth on weak machines */
  const DR = { acc: 0, n: 0, k: 1, warm: 0 }; SLFx.DR = DR;
  const ap0 = Gfx.apply; Gfx.apply = function () { const p = this.preset(), pr = p.pr; p.pr = pr * DR.k; try { ap0.call(this); } finally { p.pr = pr; } };
  const rr0 = R.render; let last = performance.now(); R.render = function () {
    const n = performance.now(), dt = (n - last) / 1000; last = n;
    if (Game.fps && Player.enabled && dt < 0.5 && !SLFx.noDR) { DR.warm += dt; if (DR.warm > 5) { DR.acc += dt; DR.n++; if (DR.acc > 2.5) { const f = DR.n / DR.acc, k = f < 38 ? DR.k * 0.86 : f > 57 ? DR.k * 1.06 : DR.k; DR.acc = DR.n = 0; const q = clamp(k, 0.55, 1); if (Math.abs(q - DR.k) > 0.03) { DR.k = q; Gfx.apply(); } } } }
    const W = World.cur, ins = typeof Inside !== 'undefined' && !!Inside.cur; SLU.uSLShade.value.set(ins ? '#efe6ee' : '#bcc6f6'); if (ins) SLU.uSLStep.value = 0.42; else if (W && W.sun) { SLU.uSLStep.value = Math.max(0.1, (W.sun.intensity || 0.6) * 0.46); } else SLU.uSLStep.value = 0.6; return rr0.apply(this, arguments);
  };
}
