'use strict';
/* ph_see.js: you always see all of him. Whatever stands between the camera and his body (the vine he rides, its leaves, the car he drives, a tree) opens up around him, from his head to
   his feet, in a pattern of fine dots at the rim. And whoever drives has legs: he sits in the seat with his feet on the floor, in every kind of vehicle, and so do your friends. */
const PHSee = {
  A: { value: new THREE.Vector4(0, 0, -1, 0.6) }, B: { value: new THREE.Vector4(0, 0, -1, 0) }, k: 0, r: 0.6, _a: V3(), _b: V3(), _c: V3(),
  GL: `uniform vec4 uSeeA, uSeeB; float seeB2(vec2 a){ a = floor(a); return fract(a.x * 0.5 + a.y * a.y * 0.75); }
float seeB4(vec2 a){ return seeB2(0.5 * a) * 0.25 + seeB2(a); }
void seeThrough(vec3 V){ if (uSeeB.w < 0.02) return; float z = max(0.05, -V.z); vec2 p = V.xy / z, a = uSeeA.xy / -uSeeA.z, b = uSeeB.xy / -uSeeB.z, ab = b - a; float t = clamp(dot(p - a, ab) / max(1e-6, dot(ab, ab)), 0.0, 1.0), dz = mix(-uSeeA.z, -uSeeB.z, t), d = length(p - a - ab * t) * dz; float k = smoothstep(uSeeA.w, uSeeA.w * 0.62, d) * smoothstep(0.02, 0.16, dz - z) * uSeeB.w; if (k > seeB4(gl_FragCoord.xy) + 0.03) discard; }
`,
  /* a material that makes way */
  patch(m) {
    if (!m || !m.isMeshStandardMaterial || m.userData.see) return m; m.userData.see = 1; const o = m.onBeforeCompile, own = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey'), k = m.customProgramCacheKey, k0 = own ? null : o.toString();
    m.onBeforeCompile = function (sh, r) { o.call(this, sh, r); const f = sh.fragmentShader; if (!f.includes('vViewPosition') || !f.includes('#include <clipping_planes_fragment>')) return; sh.uniforms.uSeeA = PHSee.A; sh.uniforms.uSeeB = PHSee.B; sh.fragmentShader = PHSee.GL + f.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nseeThrough(-vViewPosition);'); };
    m.customProgramCacheKey = function () { return (k0 != null ? k0 : k.call(this)) + '|see'; }; if (m.version > 0) m.needsUpdate = true; return m;
  },
  /* where he is on the screen, worked out right before the picture is taken */
  aim() {
    const b = Snap.body, on = Game.mode === OpenWorld && OpenWorld.active && b && b.h && b.h.root.visible && !(typeof VPCine !== 'undefined' && VPCine.on) && !(Inside && Inside.cur) && !SLTitle.el, now = performance.now(), dt = Math.min(0.1, (now - (this.t || now)) / 1000); this.t = now; this.k = damp(this.k, on ? 1 : 0, 9, dt); this.B.value.w = this.k < 0.02 ? 0 : this.k; if (!on) return;
    const j = b.h.j || b.h, c = R.camera, A = this._a, B = this._b, C = this._c; if (!j.footL || !j.head) { this.B.value.w = 0; return; } j.footL.getWorldPosition(A); j.footR.getWorldPosition(C); A.add(C).multiplyScalar(0.5); j.head.getWorldPosition(B); B.y += 0.12; c.updateMatrixWorld(); const V = c.matrixWorldInverse; A.applyMatrix4(V); B.applyMatrix4(V); if (A.z > -0.6 || B.z > -0.6) { this.B.value.w = 0; return; }
    const car = OpenWorld.car && !OpenWorld.car.T.bike; this.r = damp(this.r, car ? 0.78 : VPM.mode === 'ride' ? 0.66 : 0.52, 5, dt); this.A.value.set(A.x, A.y, A.z, this.r); this.B.value.x = B.x; this.B.value.y = B.y; this.B.value.z = B.z;
  },
  /* sat down in something that has no doors to climb through: a bus, a lorry, a boat */
  sit(b, dummy, yaw, dt, steer = 0) {
    const h = b.h, p = this._p || (this._p = V3()), q = this._q || (this._q = V3()); dummy.getWorldPosition(p); b.pose(dt, p, { vel: V3(), ground: true, yaw, clip: { n: 'drive', t: 0.4, d: 1, k: 14 } }); const j = h.j || h; h.root.position.copy(p); h.root.updateMatrixWorld(true); j.hips ? j.hips.getWorldPosition(q) : q.copy(p); h.root.position.y += p.y + 0.02 - q.y; h.root.updateMatrixWorld(true); const s = Math.sin(yaw), c = Math.cos(yaw), at = (x, y, z) => V3(p.x + c * x + s * z, p.y + y, p.z - s * x + c * z);
    this.feet(h, at(0.13, -0.40, 0.62), at(-0.13, -0.40, 0.62), yaw, 1); const f = V3(c, -0.5, -s); VIK.reach(h, 'arm', 'L', at(0.17, 0.30 + steer * 0.08, 0.40), f, 1); VIK.reach(h, 'arm', 'R', at(-0.17, 0.30 - steer * 0.08, 0.40), f.clone().multiplyScalar(-1).setY(-0.5), 1); h.root.updateMatrixWorld(true); b.show(true);
  },
  feet(h, l, r, yaw, w) { const f = V3(Math.sin(yaw) * 0.5, 0.9, Math.cos(yaw) * 0.5); VIK.reach(h, 'leg', 'L', l, f, w); VIK.reach(h, 'leg', 'R', r, f, w); h.root.updateMatrixWorld(true); }
};
{
  const S = PHSee, wrap = (o, k) => { const f = o[k]; o[k] = function () { return S.patch(f.apply(this, arguments)); }; };
  wrap(PHBig, 'mat'); wrap(PHVine, 'mat'); wrap(PHVine, 'stem'); wrap(VPB, 'mat');
  const rn = Post.render; Post.render = function () { try { S.aim(); } catch (e) { S.B.value.w = 0; if (!S._e) { S._e = 1; console.error(e); } } return rn.apply(this, arguments); };
  /* his legs are really there when he drives, with his feet on the floor of the car */
  const I = PHCarIn; I.legs = function () { const h = Snap.body && Snap.body.h, j = h && (h.j || h); if (j && j.hipL && j.hipL.scale.x !== 1) { j.hipL.scale.setScalar(1); j.hipR.scale.setScalar(1); } };
  const ps = I.pose; I.pose = function (c, k) { c.root.updateMatrixWorld(true); const q = ps.apply(this, arguments); if (k > 0.55 && c.dr && c.dr.fl != null) { const D = c.dr, w = smooth(clamp((k - 0.55) / 0.4, 0, 1)), y = D.fl + 0.12, z = D.seatZ + 0.60; S.feet(Snap.body.h, this.at(c, D.sx + 0.10, z, y, V3()), this.at(c, D.sx - 0.13, z + 0.03, y, V3()), c.yaw, w); } return q; };
  /* the traffic does not take a car away while you are climbing into it */
  const st = I.start; I.start = function (c) { c.touched = true; c.root.updateMatrixWorld(true); return st.apply(this, arguments); };
  const cb = I.cabin; I.cabin = function (c, D) { const G = cb.apply(this, arguments); D.fl = Math.min(...OCCars.SHAPES[c.T.oc].body.map(p => p[1])) + 0.06; const M = this._cm || (this._cm = new Map()); G.traverse(o => { if (!o.material || !o.material.isMeshStandardMaterial) return; let m = M.get(o.material); if (!m) { const s = o.material; m = s.clone(); m.onBeforeCompile = s.onBeforeCompile; const kk = s.customProgramCacheKey; m.customProgramCacheKey = () => kk.call(s); M.set(s, m); S.patch(m); } o.material = m; }); return G; };
  /* buses, vans and everything else you can sit in */
  const af = Snap.after; Snap.after = function (dt) {
    const r = af.apply(this, arguments), c = OpenWorld.car, b = this.body; if (I.seat && I.seat.dummy) I.seat.dummy.visible = false; /* one of him is enough */ if (!c || !b || c.T.bike || I.on || I.seat || !c.dummy || Game.mode !== OpenWorld || !(World.cur && World.cur.sora)) return r; try { c.dummy.visible = false; if (c.root) c.root.updateMatrixWorld(true); S.sit(b, c.dummy, c.yaw, dt, clamp((c.steer || 0) / 0.6, -1, 1)); } catch (e) { if (!S._s) { S._s = 1; console.error(e); } b.show(false); } return r;
  };
  /* a friend in a car, or on a bike */
  if (typeof PHFriend !== 'undefined') {
    const cr = PHFriend.prototype.car; PHFriend.prototype.car = function () {
      const was = this.cm; cr.apply(this, arguments); const q = this.cm; if (was && was !== q && was.B) was.B.kill(true); if (!q || !q.dummy || !this.known) return; if (!q.hum) try { const own = Object.prototype.hasOwnProperty.call(TECH, 'fi') ? TECH.fi : null, k = this.k || 0; TECH.fi = () => k; try { q.hum = makePlayerAvatar(this.apx || Object.assign({}, DEFAULT_AP, this.ap, { wear: 'suit' }), {}); } finally { if (own) TECH.fi = own; else delete TECH.fi; } if (q.bike) { poseRider(q.hum); q.hum.root.position.set(0, 0.085 - q.hum.legLen, 0.02); q.dummy.add(q.hum.root); } else { World.cur.scene.add(q.hum.root); q.B = new SLBody(q.hum, World.cur.scene); } q.dummy.visible = q.bike; } catch (e) { q.hum = {}; console.error(e); }
      if (q.B) { if (q.root.visible) { q.root.updateMatrixWorld(true); S.sit(q.B, q.dummy, q.root.rotation.y, 0.016); } else q.B.show(false); }
    };
  }
}
/* the mirror in the puddles looks from somewhere else: there the car has no hole in it */
if (typeof PHMirror !== 'undefined') { const d = PHMirror.draw; PHMirror.draw = function () { const b = PHSee.B.value, w = b.w; b.w = 0; try { return d.apply(this, arguments); } finally { b.w = w; } }; }
