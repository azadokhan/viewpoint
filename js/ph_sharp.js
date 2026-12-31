'use strict';
/* ph_sharp.js: the last three steps to the screen. The city is drawn at whatever size the machine can keep up with, then
   1. the stair steps along edges are smoothed (after FXAA 3.11 by Timothy Lottes), and flat texture gets a little of its bite back (after AMD CAS, MIT);
   2. the picture is brought up to the size of the screen along its edges, not across them (after AMD FSR 1 EASU, MIT);
   3. film grain goes on last, as fine as the screen itself. */
Post.up = true; Post.k = 1;
{
  const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', u = v => ({ value: v });
  const i0 = Post.init; Post.init = function () {
    const had = !!this.quad, r = i0.apply(this, arguments); if (had || !this.mComp) return r;
    const G = 's += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) * mix(0.024, 0.008, L); gl_FragColor = vec4(s, 1.0);', f = this.mComp.fragmentShader; if (!f.includes(G)) console.error('ph_sharp: the grain has moved'); this.mComp.fragmentShader = f.replace(G, 's = clamp(s, 0.0, 1.0); gl_FragColor = vec4(s, dot(s, vec3(0.299, 0.587, 0.114)));');
    this.mFx = new THREE.ShaderMaterial({ uniforms: { t: u(null), e: u(new THREE.Vector2()), uS: u(0.8), uA: u(1) }, vertexShader: VS, depthTest: false, depthWrite: false, fragmentShader: `precision highp float; precision highp sampler2D; uniform sampler2D t; uniform vec2 e; uniform float uS, uA; varying vec2 vUv;
#define T(q) texture2D(t, q)
#define Y(q) texture2D(t, q).a
void main(){
  vec4 M = T(vUv), S = T(vUv - vec2(0.0, e.y)), N = T(vUv + vec2(0.0, e.y)), W = T(vUv - vec2(e.x, 0.0)), E = T(vUv + vec2(e.x, 0.0));
  float mx = max(M.a, max(max(S.a, N.a), max(W.a, E.a))), mn = min(M.a, min(min(S.a, N.a), min(W.a, E.a))), rg = mx - mn;
  // texture, not an edge: sharpen it by as much as it can take without ringing
  vec3 hi = max(M.rgb, max(max(S.rgb, N.rgb), max(W.rgb, E.rgb))), lo = min(M.rgb, min(min(S.rgb, N.rgb), min(W.rgb, E.rgb))), am = sqrt(clamp(min(lo, 1.0 - hi) / max(hi, vec3(1e-3)), 0.0, 1.0)), w = am * (-1.0 / mix(8.0, 5.0, uS)) * smoothstep(0.010, 0.045, rg); // open sky has nothing to sharpen but noise
 
  vec3 sh = clamp((M.rgb + (S.rgb + N.rgb + W.rgb + E.rgb) * w) / (1.0 + 4.0 * w), 0.0, 1.0);
  if (uA < 0.5 || rg < max(0.036, mx * 0.115)) { gl_FragColor = vec4(sh, 1.0); return; }
  float a = Y(vUv + vec2(-e.x, e.y)), b = Y(vUv + e), c = Y(vUv - e), d = Y(vUv + vec2(e.x, -e.y));
  float sb = clamp(abs((2.0 * (S.a + N.a + W.a + E.a) + a + b + c + d) / 12.0 - M.a) / rg, 0.0, 1.0); sb = sb * sb * (3.0 - 2.0 * sb); sb = sb * sb * 0.55;
  float eh = abs(a + b - 2.0 * N.a) + 2.0 * abs(W.a + E.a - 2.0 * M.a) + abs(c + d - 2.0 * S.a), ev = abs(a + c - 2.0 * W.a) + 2.0 * abs(N.a + S.a - 2.0 * M.a) + abs(b + d - 2.0 * E.a); bool hz = eh >= ev;
  float l1 = hz ? S.a : W.a, l2 = hz ? N.a : E.a, g1 = abs(l1 - M.a), g2 = abs(l2 - M.a), gs = 0.25 * max(g1, g2), st = hz ? e.y : e.x, av; if (g1 >= g2) { st = -st; av = 0.5 * (l1 + M.a); } else av = 0.5 * (l2 + M.a);
  vec2 cu = vUv, of = hz ? vec2(e.x, 0.0) : vec2(0.0, e.y); if (hz) cu.y += st * 0.5; else cu.x += st * 0.5;
  vec2 u1 = cu - of, u2 = cu + of; float d1 = Y(u1) - av, d2 = Y(u2) - av; bool r1 = abs(d1) >= gs, r2 = abs(d2) >= gs;
  for (int i = 0; i < 7; i++) { if (r1 && r2) break; float q = i < 1 ? 1.0 : i < 3 ? 1.5 : i < 6 ? 2.0 : 5.0; if (!r1) { u1 -= of * q; d1 = Y(u1) - av; r1 = abs(d1) >= gs; } if (!r2) { u2 += of * q; d2 = Y(u2) - av; r2 = abs(d2) >= gs; } }
  float a1 = hz ? vUv.x - u1.x : vUv.y - u1.y, a2 = hz ? u2.x - vUv.x : u2.y - vUv.y, fo = 0.0; if (((a1 < a2 ? d1 : d2) < 0.0) != (M.a < av)) fo = 0.5 - min(a1, a2) / (a1 + a2); fo = max(fo, sb);
  vec2 fu = vUv; if (hz) fu.y += fo * st; else fu.x += fo * st; gl_FragColor = vec4(T(fu).rgb, 1.0);
}` });
    this.mUp = new THREE.ShaderMaterial({ uniforms: { t: u(null), uK: u(new THREE.Vector2(1, 1)), uTime: u(0), uS: u(0.7) }, vertexShader: VS, depthTest: false, depthWrite: false, fragmentShader: `precision highp float; precision highp int; precision highp sampler2D; uniform sampler2D t; uniform vec2 uK; uniform float uTime, uS; varying vec2 vUv; ivec2 sz;
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 F(ivec2 p){ return texelFetch(t, clamp(p, ivec2(0), sz), 0).rgb; } float Y(vec3 c){ return c.g + 0.5 * (c.r + c.b); }
void S(inout vec2 dr, inout float ln, float w, float a, float b, float c, float d, float e){ float dc = d - c, cb = c - b, x = d - b, m = max(max(abs(dc), abs(cb)), 1e-5); dr.x += x * w; m = clamp(abs(x) / m, 0.0, 1.0); ln += m * m * w; float ec = e - c, ca = c - a, y = e - a; m = max(max(abs(ec), abs(ca)), 1e-5); dr.y += y * w; m = clamp(abs(y) / m, 0.0, 1.0); ln += m * m * w; }
void P(inout vec3 ac, inout float aw, vec2 o, vec2 dr, vec2 l2, float lob, float clp, vec3 c){ vec2 v = vec2(o.x * dr.x + o.y * dr.y, o.y * dr.x - o.x * dr.y) * l2; float d = min(dot(v, v), clp), wb = 0.4 * d - 1.0, wa = lob * d - 1.0; wb *= wb; wa *= wa; wb = 1.5625 * wb - 0.5625; float w = wb * wa; ac += c * w; aw += w; }
void main(){
  sz = textureSize(t, 0) - 1; vec2 pp = gl_FragCoord.xy * uK - 0.5, fp = floor(pp); pp -= fp; ivec2 q = ivec2(fp); vec3 r;
  vec3 f = F(q), g = F(q + ivec2(1, 0)), j = F(q + ivec2(0, 1)), k = F(q + ivec2(1, 1)), lo = min(min(f, g), min(j, k)), hi = max(max(f, g), max(j, k)), md = mix(mix(f, g, pp.x), mix(j, k, pp.x), pp.y);
  if (uK.x > 0.985) r = md;
  else {
    vec3 b = F(q + ivec2(0, -1)), c = F(q + ivec2(1, -1)), e = F(q + ivec2(-1, 0)), h = F(q + ivec2(2, 0)), i = F(q + ivec2(-1, 1)), l = F(q + ivec2(2, 1)), n = F(q + ivec2(0, 2)), o = F(q + ivec2(1, 2));
    float bL = Y(b), cL = Y(c), eL = Y(e), fL = Y(f), gL = Y(g), hL = Y(h), iL = Y(i), jL = Y(j), kL = Y(k), lL = Y(l), nL = Y(n), oL = Y(o), ln = 0.0; vec2 dr = vec2(0.0);
    S(dr, ln, (1.0 - pp.x) * (1.0 - pp.y), bL, eL, fL, gL, jL); S(dr, ln, pp.x * (1.0 - pp.y), cL, fL, gL, hL, kL); S(dr, ln, (1.0 - pp.x) * pp.y, fL, iL, jL, kL, nL); S(dr, ln, pp.x * pp.y, gL, jL, kL, lL, oL);
    float d2 = dot(dr, dr); if (d2 < 3.0e-5) dr = vec2(1.0, 0.0); else dr *= inversesqrt(d2); ln *= 0.5; ln *= ln; float sr = 1.0 / max(abs(dr.x), abs(dr.y)); vec2 l2 = vec2(1.0 + (sr - 1.0) * ln, 1.0 - 0.5 * ln); float lob = 0.5 - 0.29 * ln, clp = 1.0 / lob, aw = 0.0; vec3 ac = vec3(0.0);
    P(ac, aw, vec2(0.0, -1.0) - pp, dr, l2, lob, clp, b); P(ac, aw, vec2(1.0, -1.0) - pp, dr, l2, lob, clp, c); P(ac, aw, vec2(-1.0, 1.0) - pp, dr, l2, lob, clp, i); P(ac, aw, vec2(0.0, 1.0) - pp, dr, l2, lob, clp, j); P(ac, aw, -pp, dr, l2, lob, clp, f); P(ac, aw, vec2(-1.0, 0.0) - pp, dr, l2, lob, clp, e);
    P(ac, aw, vec2(1.0, 1.0) - pp, dr, l2, lob, clp, k); P(ac, aw, vec2(2.0, 1.0) - pp, dr, l2, lob, clp, l); P(ac, aw, vec2(2.0, 0.0) - pp, dr, l2, lob, clp, h); P(ac, aw, vec2(1.0, 0.0) - pp, dr, l2, lob, clp, g); P(ac, aw, vec2(1.0, 2.0) - pp, dr, l2, lob, clp, o); P(ac, aw, vec2(0.0, 2.0) - pp, dr, l2, lob, clp, n);
    r = ac / aw; vec2 a1 = 1.0 - pp; vec4 wx = vec4(a1.x * a1.x * a1.x, 4.0 - 6.0 * pp.x * pp.x + 3.0 * pp.x * pp.x * pp.x, 4.0 - 6.0 * a1.x * a1.x + 3.0 * a1.x * a1.x * a1.x, pp.x * pp.x * pp.x) / 6.0, wy = vec4(a1.y * a1.y * a1.y, 4.0 - 6.0 * pp.y * pp.y + 3.0 * pp.y * pp.y * pp.y, 4.0 - 6.0 * a1.y * a1.y + 3.0 * a1.y * a1.y * a1.y, pp.y * pp.y * pp.y) / 6.0;
    vec3 sf = ((b * wx.y + c * wx.z) * wy.x + (e * wx.x + f * wx.y + g * wx.z + h * wx.w) * wy.y + (i * wx.x + j * wx.y + k * wx.z + l * wx.w) * wy.z + (n * wx.y + o * wx.z) * wy.w) / (1.0 - (wx.x + wx.w) * (wy.x + wy.w)); r = clamp(r + (r - sf) * uS, lo - (hi - lo) * 0.10, hi + (hi - lo) * 0.10); }
  float L = dot(r, vec3(0.299, 0.587, 0.114)); r += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) * mix(0.026, 0.009, L); gl_FragColor = vec4(r, 1.0);
}` });
    return r;
  };
  const f0 = Post.free; Post.free = function () { if (this.cA) { this.cA.dispose(); this.cB.dispose(); this.cA = this.cB = null; } return f0.apply(this, arguments); };
  const r0 = Post.resize; Post.resize = function () { const r = r0.apply(this, arguments); if (this.rt && this.up && !this.cA) { const o = { type: THREE.UnsignedByteType }; this.cA = this.mk(this.w, this.h, o); this.cB = this.mk(this.w, this.h, o); } return r; };
  const sz = new THREE.Vector2(); Post.finish = function () {
    const A = this.mFx.uniforms, B = this.mUp.uniforms; A.t.value = PHTaa.run(this); A.uA.value = PHTaa.on ? 0 : 1; A.uS.value = PHTaa.on ? 1.0 : 0.8; A.e.value.set(1 / this.w, 1 / this.h); this.pass(this.mFx, this.cB);
    R.renderer.getDrawingBufferSize(sz); B.t.value = this.cB.texture; B.uK.value.set(this.w / sz.x, this.h / sz.y); B.uTime.value = this.t % 1000; this.pass(this.mUp, null);
  };
}
