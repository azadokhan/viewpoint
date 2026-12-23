'use strict';
/* =========================================================
   oc_cops.js — OpenCity's smarter police drivers: they take the
   roads properly, brake for corners, cut you off from ahead, ram
   and spin you out, swap in fresh cars nearby when they fall
   behind, and fan out over a search zone when they lose you.
   ========================================================= */
const OCCops = {
  fresh: 0, last: 0, tip: false, net: null,
  /* how far around your last known spot they look; get outside it and the search ends twice as fast */
  zone() { return 34 + 7 * Math.min(8, Math.max(1, Wanted.stars)); },
  outside() { const P = OpenWorld.pos(), L = Wanted.lastKnown; return Math.hypot(P.x - L.x, P.z - L.z) > this.zone(); },
  onScreen(x, y, z) { const v = this._v || (this._v = V3()); v.set(x, y, z).project(R.camera); return v.z < 1 && Math.abs(v.x) < 1.08 && Math.abs(v.y) < 1.08; },
  seen(x, z) { if (!this.onScreen(x, 1.2, z)) return false; return this.open(R.camera.position.x, R.camera.position.z, x, z, 1.6); },
  /* nothing solid between two points (cars don't count) */
  open(ax, az, bx, bz, y = 0.9) { const a = this._a || (this._a = V3()), d = this._d || (this._d = V3()); a.set(ax, y, az); d.set(bx - ax, 0, bz - az); const L = d.length(); if (L < 0.1) return true; d.multiplyScalar(1 / L); for (const b of World.cur.grid.near((ax + bx) / 2, (az + bz) / 2, L / 2 + 1)) { if (b.car || b.noBullet || b.max.y < y || b.min.y > y) continue; if (rayBox(a, d, b, L) < L) return false; } return true; },
  corridor(ax, az, bx, bz, w) { const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1, nx = -dz / L * w, nz = dx / L * w; return this.open(ax + nx, az + nz, bx + nx, bz + nz) && this.open(ax - nx, az - nz, bx - nx, bz - nz); },
  /* the nearest stretch of road and how far along it */
  edgeAt(x, z) { let best = null, bd = 1e9; for (const e of World.cur.net.edges) { const t = clamp(((x - e.a.x) * (e.b.x - e.a.x) + (z - e.a.z) * (e.b.z - e.a.z)) / (e.len * e.len), 0, 1), px = lerp(e.a.x, e.b.x, t), pz = lerp(e.a.z, e.b.z, t), d = Math.hypot(x - px, z - pz); if (d < bd) { bd = d; best = { e, t, x: px, z: pz, d }; } } return best; },
  /* a driving line from one spot to another, on the right-hand side of the road */
  route(x, z, yaw, tx, tz, off = 1.7) {
    const A = this.edgeAt(x, z), B = this.edgeAt(tx, tz); if (!A || !B) return []; const fx = Math.sin(yaw), fz = Math.cos(yaw), raw = [];
    if (A.e === B.e) raw.push([B.x, B.z]);
    else {
      const dist = new Map(), prev = new Map(), open = []; for (const n of [A.e.a, A.e.b]) { const dx = n.x - x, dz = n.z - z, L = Math.hypot(dx, dz), back = L > 4 && (dx * fx + dz * fz) / L < -0.2; dist.set(n, L + (back ? 26 : 0)); open.push(n); }
      while (open.length) { let bi = 0; for (let i = 1; i < open.length; i++) if (dist.get(open[i]) < dist.get(open[bi])) bi = i; const n = open.splice(bi, 1)[0]; for (const e of n.edges) { const o = e.a === n ? e.b : e.a, d = dist.get(n) + e.len; if (!dist.has(o) || d < dist.get(o) - 0.01) { dist.set(o, d); prev.set(o, n); if (!open.includes(o)) open.push(o); } } }
      const ca = (dist.get(B.e.a) || 1e9) + B.e.len * B.t, cb = (dist.get(B.e.b) || 1e9) + B.e.len * (1 - B.t); let n = ca < cb ? B.e.a : B.e.b; const ns = []; while (n) { ns.unshift([n.x, n.z]); n = prev.get(n); } raw.push(...ns, [B.x, B.z]);
    }
    const pts = [[A.x, A.z], ...raw].filter((p, i, L) => !i || Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) > 0.5), out = [];
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], c = pts[i + 1], L1 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, r1 = [-(b[1] - a[1]) / L1, (b[0] - a[0]) / L1]; let ox = r1[0], oz = r1[1]; if (c) { const L2 = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1, r2 = [-(c[1] - b[1]) / L2, (c[0] - b[0]) / L2]; if (Math.abs(r1[0] * r2[0] + r1[1] * r2[1]) < 0.7) { ox += r2[0]; oz += r2[1]; } } out.push([b[0] + ox * off, b[1] + oz * off]); }
    return out;
  },
  /* somewhere out of sight on a road near you, ahead of you if you're moving fast */
  spot(minD = 62, maxD = 130) {
    const P = OpenWorld.pos(), blind = Wanted.searching, O = blind ? Wanted.lastKnown : P, v = OCHeat.vel(V3()), sp = Math.hypot(v.x, v.z), fast = !blind && sp > 12, E = World.cur.net.edges;
    for (let k = 0; k < 60; k++) { const e = pick(E), t = rand(0.12, 0.88), x = lerp(e.a.x, e.b.x, t), z = lerp(e.a.z, e.b.z, t), d = Math.hypot(x - O.x, z - O.z); if (d < minD || d > (k > 40 ? maxD * 1.5 : maxD) || !Traffic.clearAt(x, z, 8)) continue; if (Math.hypot(x - P.x, z - P.z) < 45 || (k < 50 && this.seen(x, z))) continue; const ahead = fast && ((x - P.x) * v.x + (z - P.z) * v.z) / (sp * d) > 0.75; if (fast && k < 26 && !ahead) continue; const ux = (e.b.x - e.a.x) / e.len, uz = (e.b.z - e.a.z) / e.len, s = (P.x - x) * ux + (P.z - z) * uz >= 0 ? 1 : -1; return { x: x - uz * s * OAHU.LANE, z: z + ux * s * OAHU.LANE, yaw: Math.atan2(ux * s, uz * s), ahead }; }
    return null;
  },
  /* quick enough to matter against whatever you're driving */
  top(c) { const b = c._top || (c._top = c.T.maxSp), p = OpenWorld.car, S = Wanted.stars; return p && !c.T.tank ? Math.max(b, Math.min(b * 1.45, p.T.maxSp * (S >= 2 ? 0.93 : 0.82))) : b; },
  tick(dt) {
    const S = Wanted.stars; if (!S) { this.last = 0; this.fresh = 0; this.tip = false; return; }
    if (S > this.last) { this.fresh = Math.max(this.fresh, this.last ? 3 : 5); if (S >= 8 && this.last < 8) this.relieve(); } this.last = S; this.fresh = Math.max(0, this.fresh - dt);
    if (Wanted.searching) { if (!this.tip && !OCHeat.hidden()) { this.tip = true; UI.toast('They lost sight of you', 'Get out of the search circle on the map to shake them faster.', 3800); } if (this.outside() || OCHeat.hidden() && !Inside.cur.known) Wanted.searchT += dt; }
  },
  /* the army takes over: whoever is out of sight goes home and soldiers fill the gap */
  relieve() { for (const c of Traffic.cars.slice()) if (c.ai instanceof ChaseAI && c.police !== 'army' && !this.seen(c.pos.x, c.pos.z)) Traffic.remove(c); for (const e of Enemies.list.slice()) if (e.ow === 'cop' && !e.dead && e.type !== 'soldier' && !e._inCop && !this.seen(e.pos.x, e.pos.z)) Enemies.remove(e); OpenWorld.copT = 0; OpenWorld.carT = 0.5; }
};
{
  const bump = ChaseAI.prototype.onBump; void bump;
  ChaseAI.prototype.update = function (dt) {
    const c = this.car; if (c.wreck || c.flipped) return [0, 0, true]; if (!Wanted.stars && !this.patrol) return [-0.6, 0, true];
    if (!c._own) { c._own = true; c._top = c.T.maxSp; c.T = Object.assign(Object.create(Object.getPrototypeOf(c.T) || Object.prototype), c.T); if (!c.T.tank) { c.T.acc = Math.max(c.T.acc, 11 + Math.min(6, Wanted.stars) * 0.9); c.T.mu = Math.max(c.T.mu, 1.4); } }
    const pl = OW.car, P = OW.pos(), hid = OCHeat.hidden(), blind = Wanted.searching, v = c.vf, sp = Math.abs(v), x = c.pos.x, z = c.pos.z, fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), far = Math.hypot(P.x - x, P.z - z), S = Wanted.stars; let tx, tz, stop = this.bailAt, final = true;
    c.T.maxSp = OCCops.top(c) * (far > 85 && !this.vis ? 1.3 : 1); if ((this.vT = (this.vT || 0) - dt) <= 0) { this.vT = 0.5; this.vis = far < 160 && OCCops.seen(x, z); }
    // where to go: you, a spot ahead of you, or a piece of the search zone
    if (blind) { const L = Wanted.lastKnown, q = this.sT; if (!q || (this.sTt -= dt) <= 0 || Math.hypot(q.x - x, q.z - z) < 11) { const r = Math.min(OCCops.zone(), 14 + Wanted.searchT * 5), near = World.cur.net.edges.map(e => { const t = rand(0.1, 0.9); return { x: lerp(e.a.x, e.b.x, t), z: lerp(e.a.z, e.b.z, t) }; }).filter(p => Math.hypot(p.x - L.x, p.z - L.z) < r + 22); this.sT = near.length ? pick(near) : { x: L.x, z: L.z }; this.sTt = 12; this.path = null; } tx = this.sT.x; tz = this.sT.z; stop = 0; final = false; }
    else {
      this.sT = null; tx = P.x; tz = P.z;
      if (pl && pl.driver === 'player') {
        const psp = Math.hypot(pl.vel.x, pl.vel.z), ux = psp > 2 ? pl.vel.x / psp : Math.sin(pl.yaw), uz = psp > 2 ? pl.vel.z / psp : Math.cos(pl.yaw), lead = clamp(far / 40, 0.2, 1.1), id = c.id; stop = 0; final = false;
        if (S < 2) { tx -= ux * 9; tz -= uz * 9; stop = 5; }                                                     // one star: sit on your tail
        else if (c.T.tank) stop = this.bailAt;
        else if (c._cut && far > 24) { tx += pl.vel.x * lead * 1.6; tz += pl.vel.z * lead * 1.6; }                 // coming the other way: cut you off
        else if (id % 3 === 1 && far < 28) { const s = id % 2 ? 1 : -1; tx += -ux * 1.6 - uz * s * 1.3 + pl.vel.x * 0.25; tz += -uz * 1.6 + ux * s * 1.3 + pl.vel.z * 0.25; }   // the rear quarter: spin you round
        else { tx += pl.vel.x * lead * 0.6; tz += pl.vel.z * lead * 0.6; } if (far < 60) c._cut = false;
      } else if (hid) { const d = Inside.cur.door; tx = d.ox + d.nx * 6; tz = d.oz + d.nz * 6; stop = 7; }
    }
    const d = Math.hypot(tx - x, tz - z);
    // straight at it when the way is clear, by road when it isn't
    if ((this.losT -= dt) <= 0) { this.losT = 0.35; this.los = d < 75 && OCCops.corridor(x, z, tx, tz, c.T.w * 0.5 + 0.15); }
    let px = tx, pz = tz, vt = c.T.maxSp;
    if (!this.los) {
      const m = this.goal; if (!this.path || !this.path.length || (this.reT -= dt) <= 0 || !m || Math.hypot(m[0] - tx, m[1] - tz) > 26) { this.reT = 4; this.goal = [tx, tz]; this.path = OCCops.route(x, z, c.yaw, tx, tz); this.pi = 0; this.from = [x, z]; }
      const L = this.path; let a = this.pi ? L[this.pi - 1] : this.from;
      while (this.pi < L.length - 1) { const b = L[this.pi], sx = b[0] - a[0], sz = b[1] - a[1], q = Math.hypot(sx, sz) || 1, left = ((b[0] - x) * sx + (b[1] - z) * sz) / q; if (left > 2.2 && Math.hypot(b[0] - x, b[1] - z) > 3.6) break; a = b; this.pi++; }
      // look ahead along the line, and slow down for the corners on it
      let look = clamp(4.6 + sp * 0.42, 5.4, 17), cx = x, cz = z, run = 0; for (let i = this.pi; i < L.length; i++) { const b = L[i], q = Math.hypot(b[0] - cx, b[1] - cz) || 0.01, n = L[i + 1]; if (look > 0) { if (q >= look) { px = cx + (b[0] - cx) * look / q; pz = cz + (b[1] - cz) * look / q; look = 0; } else { look -= q; px = b[0]; pz = b[1]; } } run += q; if (n && run < 70) { const q2 = Math.hypot(n[0] - b[0], n[1] - b[1]) || 1, dot = ((b[0] - cx) * (n[0] - b[0]) + (b[1] - cz) * (n[1] - b[1])) / (q * q2), vc = dot > 0.8 ? 99 : dot > 0.3 ? 14 : c.T.tank ? 5 : c.T.len > 5.6 ? 6.8 : 8.6; vt = Math.min(vt, Math.sqrt(vc * vc + 2 * c.T.brake * 0.55 * Math.max(0, run - 5))); } cx = b[0]; cz = b[1]; if (run > 70) break; }
    }
    // go round whatever is parked in the way
    if (sp > 3 && (this.los ? d > 14 : true)) { let push = 0; for (const o of Traffic.cars) { if (o === c || o === pl || o.disposed || o.speed > sp * 0.7) continue; const dx = o.pos.x - x, dz = o.pos.z - z, f = dx * fx + dz * fz, r = -dx * fz + dz * fx; if (f < 2 || f > 7 + sp * 0.75 || Math.abs(r) > (c.T.w + o.T.w) / 2 + 0.7) continue; push = (r > 0 ? -1 : 1) * ((c.T.w + o.T.w) / 2 + 1.1 - Math.abs(r)); } if (push) { px += -fz * push * 1.6; pz += fx * push * 1.6; } }
    const diff = angDiff(c.yaw, Math.atan2(px - x, pz - z)), ad = Math.abs(diff), LA = Math.max(4, Math.hypot(px - x, pz - z)), wb = c.ka + c.kb; let steer = clamp(Math.atan(2 * wb * Math.sin(clamp(diff, -1.5, 1.5)) / LA) * (1 + sp * 0.045) / c.T.steer * 1.15 + diff * 0.25, -1, 1);
    if (final && stop) vt = Math.min(vt, Math.max(0, (d - stop) * 0.9)); else if (stop) vt = Math.min(vt, Math.max(pl ? pl.speed : 0, (d - stop) * 1.3)); else if (blind) vt = Math.min(vt, 15); if (this.los && !pl) vt = Math.min(vt, 7 + d * 0.55); if (ad > 0.5) vt = Math.min(vt, lerp(16, 5.5, clamp((ad - 0.5) / 1.1, 0, 1)));
    // wrong way round: a three-point turn beats driving in circles
    if (this.revT > 0) { this.revT -= dt; if (ad < 0.75 && this.turn) this.revT = 0; return [v > 3 ? -1 : -0.95, this.turn ? -Math.sign(diff) : -steer, false]; } this.turn = false;
    if (ad > 1.75 && sp < 9 && d > 7) { this.fwdT = (this.fwdT || 0) + dt; if (this.fwdT > 0.3) { this.fwdT = 0; this.turn = true; this.revT = 1.7; } } else this.fwdT = 0;
    const thr = clamp((vt - v) * 0.6, -1, 1);
    if (thr > 0.3 && sp < 1.1) { this.stuckT += dt; if (this.stuckT > 1.1) { this.stuckT = 0; this.revT = 1.15; this.stuckN = (this.stuckN || 0) + 1; this.path = null; } } else { this.stuckT = Math.max(0, this.stuckT - dt); if (sp > 9) this.stuckN = 0; }
    // hopelessly behind or wedged, and you can't see it: a fresh car comes in from somewhere closer
    this.farT = !this.vis && !hid && (far > 140 || this.stuckN >= 3) ? (this.farT || 0) + dt : 0; if (this.farT > 4) { this.farT = 0; const q = OCCops.spot(60, 105); if (q) { c.pos.set(q.x, 0, q.z); c.yaw = q.yaw; c.vel.set(Math.sin(q.yaw) * 9, 0, Math.cos(q.yaw) * 9); c.vf = 9; c.yawRate = 0; c._cut = q.ahead; this.path = null; this.stuckN = 0; } }
    if (this.stuckN >= 3 && this.vis && !pl && far < 48 && sp < 2 && !c.T.tank && !blind) { OW.bail(c); return [0, 0, true]; }
    return [thr, steer, false];
  };
  // fresh units arrive nearer, out of sight, and from ahead when you're running
  const sc = OpenWorld.spawnChase; OpenWorld.spawnChase = function (type) { const q = OCCops.spot(); const c = sc.call(this, type); if (c && q) { c.pos.set(q.x, 0, q.z); c.yaw = q.yaw; c.vel.set(Math.sin(q.yaw) * 8, 0, Math.cos(q.yaw) * 8); c.vf = 8; c._cut = q.ahead; c.y = c.groundAt(q.x, q.z); c.place(); } return c; };
  const wu = Wanted.update; Wanted.update = function (dt) { if (this.stars && OCCops.fresh > 0 && !this.searching && this.seenT > 1) { this.seenT = 1; this.lastKnown.copy(OpenWorld.pos()); } return wu.apply(this, arguments); };
  const up = OpenWorld.update; OpenWorld.update = function (dt) { const r = up.apply(this, arguments); if (Game.mode === this && this.W) try { OCCops.tick(dt); } catch (e) { if (!OCCops._w) { OCCops._w = true; console.error(e); } } return r; };
}
