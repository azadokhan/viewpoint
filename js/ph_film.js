'use strict';
/* ph_film.js: the last word on the picture. Air that is clear on a clear day, sunbeams that never wash the street out, rain you can see falling in front of
   things and not through them, and a curve with real blacks. */
{
  const i0 = Post.init; Post.init = function () {
    const had = !!this.quad, r = i0.apply(this, arguments); if (had || !this.mComp) return r; const E = (a, b) => { const f = this.mComp.fragmentShader; if (!f.includes(a)) console.error('ph_film: not found: ' + a.slice(0, 40)); this.mComp.fragmentShader = f.replace(a, b); };
    E('if (uOnR > 0.5) c += uRayC * air.b; }', `if (uOnR > 0.5) { vec3 ry = uRayC * air.b * 0.30; c += ry / (1.0 + dot(ry, vec3(0.33)) * 5.0); } }
  // rain: four curtains of drops round the camera, each only in front of what stands behind it
  if (uRn > 0.02 && uIns < 0.5) { float lh = max(length(vd.xz), 0.14), az = atan(vd.z, vd.x), el = vd.y / lh, rs = 0.0; for (int i = 0; i < 4; i++) { float fi = float(i), ds = 3.6 + fi * fi * 2.9; if (ds > z + 0.4) break; float cols = floor(50.2655 * ds), a = az / 6.283185 * cols, id = floor(a), h1 = hash(vec2(id, fi * 7.0 + 1.0)), h2 = hash(vec2(id, fi * 3.0 + 5.0)), y = el * ds * 0.62 + uTime * (4.6 + 1.8 * h1) + h2 * 31.0, k = floor(y), fy = y - k, ln = 0.13 + 0.17 * h1; rs += step(hash(vec2(id + mod(k, 97.0) * 17.0, fi + 9.0)), 0.16 + 0.44 * uRn) * smoothstep(0.13, 0.0, abs(a - id - 0.5 + (h2 - 0.5) * 0.6)) * smoothstep(0.0, ln * 0.3, fy) * smoothstep(ln, ln * 0.4, fy) * (1.0 - fi * 0.16); }
    c = mix(c, uHaze * 1.15 + vec3(0.06, 0.058, 0.055), clamp(rs * 0.24 * uRn, 0.0, 0.36)); }`);
    E('vec3 s = film(c * uTint * uExp);', 'vec3 s = film(c * uTint * uExp); s = mix(s, s * s * (3.0 - 2.0 * s), 0.20); { float l0 = dot(s, vec3(0.299, 0.587, 0.114)); s = max(mix(vec3(l0), s, 1.05), 0.0); }');
    E('float ao = mix(air.r, 1.0, 0.35 *', 'float ao = mix(pow(air.r, 1.5), 1.0, 0.30 *');
    return r;
  };
}
