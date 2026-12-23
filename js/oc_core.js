'use strict';
/* =========================================================
   oc_core.js — pieces brought over from OpenCity, shared by its
   aircraft, boats, cars and interiors.
   ========================================================= */
const OC = {
  col: h => new THREE.Color(h),
  canvasTex(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
  },
  /* join geometries into one triangle soup (position, normal, uv, optional colour per part) */
  merge(list) {
    let n = 0; const gs = list.map(q => { const it = q.geo ? q : { geo: q }; let g = it.geo; if (it.m) { g = g.clone(); g.applyMatrix4(it.m); } if (g.index) g = g.toNonIndexed(); if (!g.attributes.normal) g.computeVertexNormals(); n += g.attributes.position.count; return { g, c: it.c || null }; });
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), C = new Float32Array(n * 3); let o = 0;
    for (const { g, c } of gs) {
      const k = g.attributes.position.count; P.set(g.attributes.position.array.subarray(0, k * 3), o * 3); N.set(g.attributes.normal.array.subarray(0, k * 3), o * 3);
      if (g.attributes.uv) U.set(g.attributes.uv.array.subarray(0, k * 2), o * 2);
      const cc = c ? (c.isColor ? c : new THREE.Color(c)) : null, vc = g.attributes.color;
      for (let i = 0; i < k; i++) { if (vc) { C[(o + i) * 3] = vc.getX(i); C[(o + i) * 3 + 1] = vc.getY(i); C[(o + i) * 3 + 2] = vc.getZ(i); } else { C[(o + i) * 3] = cc ? cc.r : 1; C[(o + i) * 3 + 1] = cc ? cc.g : 1; C[(o + i) * 3 + 2] = cc ? cc.b : 1; } }
      o += k;
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3)); out.setAttribute('uv', new THREE.BufferAttribute(U, 2)); out.setAttribute('color', new THREE.BufferAttribute(C, 3));
    out.computeBoundingSphere(); return out;
  },
  mat(p, r = [0, 0, 0], s = [1, 1, 1]) { return new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s)); }
};
