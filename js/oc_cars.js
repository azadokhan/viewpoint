'use strict';
/* =========================================================
   oc_cars.js — OpenCity's cars: smooth lofted bodies with real
   wheel arches and a proper greenhouse, for the everyday traffic,
   the HPD cruisers and the unmarked vans, plus four new cars to
   find: a hatchback, a coupe, a muscle car and a supercar.
   They use the game's own car physics, damage, seats and paint.
   ========================================================= */
const OCCars = (() => {
  const col = OC.col;
  const SHAPES={
 hatch:{L:4.1,W:1.8,wr:.33,wx:1.3,mass:1150,body:[[-2,.3],[1.95,.3],[2.05,.55],[1.95,.85],[1.1,.98],[-1.9,1.02],[-2.05,.7]],cab:[[1.05,.95],[.35,1.5],[-1.55,1.53],[-1.9,.98]]},
 coupe:{L:4.5,W:1.86,wr:.35,wx:1.42,mass:1350,body:[[-2.2,.3],[2.2,.3],[2.3,.5],[2.15,.72],[1.0,.86],[-2.1,.92],[-2.25,.65]],cab:[[.95,.82],[.05,1.28],[-1.2,1.3],[-1.95,.9]]},
 sedan:{L:4.8,W:1.88,wr:.35,wx:1.52,mass:1550,body:[[-2.35,.3],[2.35,.3],[2.42,.55],[2.25,.8],[1.1,.92],[-2.3,.96],[-2.42,.62]],cab:[[1.05,.9],[.2,1.42],[-1.15,1.44],[-1.9,.93]]},
 suv:{L:4.7,W:1.98,wr:.42,wx:1.5,mass:2100,body:[[-2.3,.45],[2.3,.45],[2.36,.72],[2.25,1.05],[1.3,1.15],[-2.25,1.18],[-2.36,.85]],cab:[[1.25,1.12],[.75,1.84],[-2.1,1.87],[-2.2,1.15]]},
 muscle:{L:4.9,W:1.94,wr:.38,wx:1.58,mass:1650,body:[[-2.4,.32],[2.4,.32],[2.46,.6],[2.36,.88],[.8,.95],[-2.3,.99],[-2.46,.68]],cab:[[.75,.93],[-.1,1.38],[-1.2,1.4],[-2.0,.97]]},
 super:{L:4.6,W:1.98,wr:.35,wx:1.45,mass:1420,body:[[-2.25,.28],[2.25,.28],[2.36,.4],[2.1,.62],[.9,.78],[-1.6,.98],[-2.3,.9],[-2.36,.55]],cab:[[1.0,.75],[-.1,1.18],[-1.0,1.18],[-1.75,.95]],wing:true},
 van:{L:5.2,W:2.0,wr:.38,wx:1.75,mass:2600,body:[[-2.6,.4],[2.6,.4],[2.62,.75],[2.4,1.15],[1.6,1.3],[1.4,2.25],[-2.55,2.3],[-2.62,.8]],cab:[[2.05,1.25],[1.5,2.0],[.9,2.02],[.9,1.25]]},
 bicycle:{L:1.75,W:.6,wr:.34,wx:.53,mass:95,bike:true,seatY:.9,seatZ:-.3,body:[[0,0]],cab:[[0,0]]},
 moto:{L:2.15,W:.8,wr:.32,wx:.72,mass:260,bike:true,seatY:.92,seatZ:-.28,body:[[0,0]],cab:[[0,0]]},
 truck:{L:7.4,W:2.4,wr:.48,wx:2.6,mass:7000,body:[[-3.7,.5],[3.7,.5],[3.74,.95],[3.66,1.6],[2.4,1.72],[2.3,3.2],[-3.66,3.25],[-3.74,.95]],cab:[[3.68,1.66],[3.25,2.5],[2.55,2.5],[2.5,1.66]]},
 bus:{L:11.5,W:2.5,wr:.5,wx:3.9,mass:12000,body:[[-5.75,.45],[5.75,.45],[5.8,1.0],[5.75,3.05],[-5.7,3.1],[-5.8,1.0]],cab:[[5.78,1.3],[5.78,2.65],[-5.78,2.65],[-5.78,1.3]],flatCab:true},
};
function polyAt(pts,x){let lo=1e9,hi=-1e9;const n=pts.length;for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n];const x0=Math.min(a[0],b[0]),x1=Math.max(a[0],b[0]);if(x<x0-1e-6||x>x1+1e-6)continue;
  const t=Math.abs(b[0]-a[0])<1e-6?.5:(x-a[0])/(b[0]-a[0]);const y=a[1]+(b[1]-a[1])*clamp(t,0,1);if(Math.abs(b[0]-a[0])<1e-6){lo=Math.min(lo,a[1],b[1]);hi=Math.max(hi,a[1],b[1]);}else{lo=Math.min(lo,y);hi=Math.max(hi,y);}}
  return lo>hi?null:[lo,hi];}
function polyXAt(pts,y,front){let best=front?-1e9:1e9;const n=pts.length;for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n];const y0=Math.min(a[1],b[1]),y1=Math.max(a[1],b[1]);if(y<y0||y>y1||y1-y0<1e-6)continue;const x=a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]);best=front?Math.max(best,x):Math.min(best,x);}return best;}
const SE=(v,e)=>Math.sign(v)*Math.pow(Math.abs(v),e);
/* lofted car body: stations along the length, rounded cross-sections, arches cut at the wheels */
function loftBody(S,shape){
  const pts=S.body,xs=pts.map(p=>p[0]),xmin=Math.min(...xs)+.004,xmax=Math.max(...xs)-.004,xe=Math.max(Math.abs(xmin),Math.abs(xmax));
  const NS=shape==='bus'||shape==='truck'?54:66,M=36,boxy=shape==='van'||shape==='truck'||shape==='bus'?7:shape==='suv'?5.2:4.2,th=shape==='bus'||shape==='truck'?.03:shape==='van'?.05:.13;
  const ya=S.wr+.02,arches=[S.wx,-S.wx].map(w=>({w,ra:S.wr+.085}));
  const P=[],I=[];const st=[];
  for(let i=0;i<NS;i++){const t=i/(NS-1),u=.5-.5*Math.cos(Math.PI*t),x=xmin+(xmax-xmin)*u;const r=polyAt(pts,x);if(!r)continue;st.push([x,r[0],r[1]]);}
  for(const [x,yb,yt] of st){const ax=Math.abs(x)/xe;let ab=0;for(const A of arches){const q=Math.abs(x-A.w)/(A.ra*1.45);if(q<1)ab=Math.max(ab,Math.cos(q*Math.PI/2));}const hw0=S.W/2*(1-.17*Math.pow(clamp((ax-.72)/.28,0,1),2.2)*(1-ab*ab));
    const ym=(yb+yt)/2,hh=Math.max(.005,(yt-yb)/2);
    for(let j=0;j<M;j++){const a=-Math.PI/2+j/M*TAU,c=Math.cos(a),s=Math.sin(a);const bx=s>0?Math.max(boxy,6):boxy;let px=hw0*SE(c,2/bx),py=ym+hh*SE(s,2/bx);
      const up=clamp((py-ym)/hh,0,1),dn=clamp((ym-py)/hh,0,1);px*=1-th*up*up-.05*dn*dn;
      // fender humps where a wheel would poke through a low hood/deck
      if(s>0)for(const A of arches){const dx=x-A.w,R2=A.ra*1.62;if(Math.abs(dx)<R2){const T=S.wr*2+.045;if(T>yt&&py<T){const f=Math.cos(dx/R2*Math.PI/2),lat=clamp((Math.abs(c)-.3)/.42,0,1);py+=(T-py)*f*f*lat*lat*(3-2*lat)*clamp(s*5,0,1);}}}
      // wheel arches: lift the lower skin over each wheel
      for(const A of arches){const dx=x-A.w;if(Math.abs(dx)<A.ra){const ay=ya+Math.sqrt(A.ra*A.ra-dx*dx);if(py<ay&&py<ym+hh*.2)py=Math.min(ay,ym+hh*.2);}}
      P.push(-px,py,x);}}
  const n=st.length;for(let i=0;i<n-1;i++)for(let j=0;j<M;j++){const a=i*M+j,b=i*M+(j+1)%M,c=(i+1)*M+j,d=(i+1)*M+(j+1)%M;I.push(a,c,b,b,c,d);}
  // end caps
  for(const [i,flip] of [[0,true],[n-1,false]]){const ci=P.length/3;let cx=0,cy=0;for(let j=0;j<M;j++){cy+=P[(i*M+j)*3+1];}P.push(0,cy/M,st[i][0]+(flip?-.012:.012));
    for(let j=0;j<M;j++){const a=i*M+j,b=i*M+(j+1)%M;if(flip)I.push(ci,a,b);else I.push(ci,b,a);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g;}
/* greenhouse: glass loft + roof/pillars in paint + black B-pillar trim */
function loftCab(S,shape,bodyHW){
  const c=S.cab,xs=c.map(p=>p[0]),xmin=Math.min(...xs)+.003,xmax=Math.max(...xs)-.003;
  const rf=Math.max(c[1][0],c[2][0]),rr=Math.min(c[1][0],c[2][0]);
  const NS=40,M=22,glass=[],frame=[],trim=[],P=[];const st=[];
  for(let i=0;i<NS;i++){const t=i/(NS-1),u=.5-.5*Math.cos(Math.PI*t),x=xmin+(xmax-xmin)*u;const r=polyAt(c,x);if(r)st.push([x,r[0],r[1]]);}
  const bp=(rf+rr)/2+(shape==='van'?0:.05),cabTop=Math.max(...c.map(p=>p[1]));
  for(const [x,yb0,yt] of st){const br=polyAt(S.body,x),yb=Math.min(yb0,br?br[1]:yb0)-.03,hb=bodyHW(x,yb),hh=Math.max(.004,yt-yb);
    for(let j=0;j<=M;j++){const a=j/M*Math.PI,cc=Math.cos(a),s=Math.sin(a);let px=hb*SE(cc,.42),py=yb+hh*SE(s,.3);const up=clamp((py-yb)/Math.max(.05,cabTop-yb),0,1);px*=1-.3*up*up;P.push(-px,py,x);}}
  const n=st.length,R=M+1;
  for(let i=0;i<n-1;i++){const xm=(st[i][0]+st[i+1][0])/2;for(let j=0;j<M;j++){const a=i*R+j,b=i*R+j+1,cq=(i+1)*R+j,d=(i+1)*R+j+1;const am=(j+.5)/M;
    const top=am>.3&&am<.7,corner=(am>.2&&am<=.3)||(am>=.7&&am<.8),side=!top&&!corner;
    let L=glass;if(top&&xm<rf-.04&&xm>rr+.02)L=frame;else if(corner)L=frame;else if(side&&Math.abs(xm-bp)<.07&&!S.flatCab)L=trim;else if(side&&(xm>rf+.02||xm<rr-.08)&&am>.12&&am<.88)L=glass;
    L.push(a,cq,b,b,cq,d);}}
  const mk=I=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g;};
  return {glass:mk(glass),frame:mk(frame),trim:mk(trim)};}
  const DARK = '#0c0d0f', CHROME = '#c9cdd1';
  /* mirror a geometry left to right (for the wheel on the other side) */
  function mirrorX(g) {
    const m = (g.index ? g.toNonIndexed() : g.clone()); m.applyMatrix4(new THREE.Matrix4().makeScale(-1, 1, 1));
    const p = m.attributes.position.array, n = m.attributes.normal.array;
    for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { let t = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = t; t = n[i + 3 + k]; n[i + 3 + k] = n[i + 6 + k]; n[i + 6 + k] = t; }
    return m;
  }
  const at = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { const q = g.clone(); if (rx || ry || rz) q.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz))); q.translate(x, y, z); return q; };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const sph = (r, a, b, sx = 1, sy = 1, sz = 1) => { const g = new THREE.SphereGeometry(r, a, b); g.scale(sx, sy, sz); return g; };
  /* the template buildCar works from: same parts and names as the game's own cars */
  function template(type) {
    const T = CAR_TYPES[type], shape = T.oc, S = SHAPES[shape], W = S.W, L = S.L;
    const body = loftBody(S, shape), bodyHW = (x, y) => { const ax = Math.abs(x) / Math.max(...S.body.map(p => Math.abs(p[0]))), hw0 = S.W / 2 * (1 - 0.17 * Math.pow(clamp((ax - 0.72) / 0.28, 0, 1), 2.2)); return hw0 * (shape === 'van' ? 0.9 : shape === 'suv' ? 0.8 : 0.72); };
    const cab = loftCab(S, shape, bodyHW), ys = S.body.map(p => p[1]), bl = Math.min(...ys), hy = bl + (Math.max(...ys) - bl) * 0.55;
    const fr = y => polyXAt(S.body, y, true), bk = y => polyXAt(S.body, y, false), sport = shape === 'super' || shape === 'coupe' || shape === 'sedan' || shape === 'hatch' || shape === 'muscle';
    const tw = shape === 'super' ? 0.34 : shape === 'suv' || shape === 'van' ? 0.32 : 0.28, cabTop = Math.max(...S.cab.map(p => p[1]));
    const paint = [], trim = [], lamps = [], labels = [];
    const P = g => paint.push({ g, c: '#ffffff', paint: true }), Tr = (g, c = DARK) => trim.push({ g, c }), Lp = (g, c) => lamps.push({ g, c });
    P(body); if (cab.frame.attributes.position && cab.frame.attributes.position.count) P(cab.frame);
    if (cab.trim.attributes.position && cab.trim.attributes.position.count) Tr(cab.trim, '#101113');
    // lights: slim lenses with a running-light strip, and a light bar across the back
    const hz = fr(hy + 0.02) - 0.03, fz = fr(hy) - 0.035, rz = bk(hy + 0.04) + 0.03;
    for (const sx of [-1, 1]) {
      const hx = sx * W * (shape === 'van' ? 0.36 : 0.31);
      Tr(at(sph(1, 16, 10, sport ? 0.19 : 0.15, sport ? 0.045 : 0.065, 0.06), hx, hy + 0.02, hz - 0.005, 0, sx * 0.2, 0));
      Lp(at(sph(1, 16, 10, sport ? 0.15 : 0.11, sport ? 0.032 : 0.05, 0.05), hx, hy + 0.02, hz + 0.012, 0, sx * 0.2, 0), CC.HEAD);
      Lp(at(box(sport ? 0.3 : 0.22, 0.016, 0.03), sx * W * 0.31, hy - (sport ? 0.045 : 0.07), fz + 0.01, 0, sx * 0.18, 0), '#f4f8ff');
      if (!sport) Lp(at(box(0.3, 0.14, 0.06), sx * W * 0.36, hy + 0.05, rz), CC.TAIL);
      Lp(at(box(0.12, 0.05, 0.05), sx * W * 0.4, bl + 0.25, fr(bl + 0.25) - 0.01), CC.AMBER);
    }
    if (sport) Lp(at(box(W * 0.82, 0.05, 0.05), 0, hy + 0.06, rz), CC.TAIL);
    // grille, bumpers, skirts, exhausts, plate
    const gz = fr(bl + 0.2) - 0.02, big = shape === 'suv' || shape === 'van' || shape === 'muscle';
    Tr(at(box(W * (big ? 0.6 : 0.42), shape === 'suv' || shape === 'van' ? 0.26 : 0.13, 0.05), 0, bl + (shape === 'suv' ? 0.32 : 0.2), gz));
    Tr(at(box(W * 0.86, 0.07, 0.12), 0, bl + 0.04, fr(bl + 0.06) - 0.04)); Tr(at(box(W * 0.8, 0.07, 0.12), 0, bl + 0.04, bk(bl + 0.06) + 0.04));
    if (shape === 'muscle' || shape === 'super' || shape === 'coupe') for (const sx of [-1, 1]) Tr(at(new THREE.CylinderGeometry(0.04, 0.045, 0.14, 12).rotateX(Math.PI / 2), sx * W * 0.3, bl + 0.06, bk(bl + 0.08) + 0.01), CHROME);
    const skL = 2 * S.wx - 2 * (S.wr + 0.1); if (skL > 0.3) for (const sx of [-1, 1]) Tr(at(box(0.05, 0.07, skL), sx * (bodyHW(0, bl + 0.05) - 0.012), bl + 0.04, 0));
    Tr(at(box(0.52, 0.13, 0.025), 0, bl + 0.28, bk(bl + 0.28) - 0.012), '#f4f4f4'); Tr(at(box(0.52, 0.13, 0.025), 0, bl + 0.12, fr(bl + 0.12) + 0.012), '#f4f4f4');
    // wheel wells and a dark cabin floor under the glass
    for (const sz of [-1, 1]) { const ra = S.wr + 0.085, hb = polyAt(S.body, sz * S.wx), top = hb ? hb[1] : S.wr * 2 + 0.2, cy = S.wr + 0.02, ky = clamp((top - 0.045 - cy) / (ra - 0.01), 0.55, 1); const well = new THREE.CylinderGeometry(ra - 0.01, ra - 0.01, W * 0.74, 20, 1, true, 0, Math.PI).rotateZ(Math.PI / 2); well.scale(1, ky, 1); Tr(at(well, 0, cy, sz * S.wx), '#0a0a0b'); const inv = mirrorX(at(well, 0, cy, sz * S.wx)); Tr(inv, '#0a0a0b'); }
    // mirrors, wing, roof rails, exhaust
    { const cy = S.cab[0][1], cz = S.cab[0][0] - 0.18; for (const sx of [-1, 1]) { const hb = bodyHW(cz, cy); P(at(sph(1, 10, 8, 0.06, 0.05, 0.09), sx * (hb + 0.07), cy + 0.07, cz)); Tr(at(box(0.08, 0.025, 0.05), sx * (hb + 0.02), cy + 0.03, cz)); } }
    // the small things that make it read as a real car: handles, arch lips, wipers, slats, badge, exhaust, bumper lips, side strips, aerial
    if (!S.bike) {
      const cy = S.cab[0][1], ra = S.wr + 0.07, tz = [S.cab[0][0] - 0.1, S.cab[1][0], S.cab[2][0], S.cab[3][0]], bp = (Math.max(S.cab[1][0], S.cab[2][0]) + Math.min(S.cab[1][0], S.cab[2][0])) / 2 + (shape === 'van' ? 0 : 0.05), four = shape === 'sedan' || shape === 'suv' || shape === 'hatch', hz = shape === 'van' ? [0.76] : four ? [bp + 0.15, -S.wx + 0.52] : [bp + 0.06];
      const bp0 = body.attributes.position.array, bi = body.index ? body.index.array : null, bn = bi ? bi.length : bp0.length / 3, vx = i => (bi ? bi[i] : i) * 3;
      const sideX = (z, y) => { let best = 0; for (let i = 0; i < bn; i += 3) { const a = vx(i), b = vx(i + 1), c = vx(i + 2), y0 = bp0[a + 1], z0 = bp0[a + 2], y1 = bp0[b + 1], z1 = bp0[b + 2], y2 = bp0[c + 1], z2 = bp0[c + 2], d = (y1 - y2) * (z0 - z2) + (z2 - z1) * (y0 - y2); if (Math.abs(d) < 1e-9) continue; const u = ((y1 - y2) * (z - z2) + (z2 - z1) * (y - y2)) / d, v = ((y2 - y0) * (z - z2) + (z0 - z2) * (y - y2)) / d, w = 1 - u - v; if (u < -1e-4 || v < -1e-4 || w < -1e-4) continue; const x = bp0[a] * u + bp0[b] * v + bp0[c] * w; if (x > best) best = x; } return best || W * 0.47; };
      for (const sx of [-1, 1]) {
        for (const z of hz) { const y = cy - 0.115, x = sideX(z, y); Tr(at(sph(1, 12, 8, 0.012, 0.026, 0.085), sx * (x - 0.004), y, z), '#0c0c0d'); P(at(box(0.020, 0.022, 0.165), sx * (x + 0.024), y + 0.004, z)); for (const q of [-0.075, 0.075]) P(at(box(0.034, 0.020, 0.020), sx * (x + 0.010), y + 0.004, z + q)); }
        const y = bl + 0.30, x = sideX(0, y), L0 = 2 * S.wx - 2 * ra - 0.12; if (L0 > 0.5 && four) Tr(at(box(0.016, 0.035, L0), sx * (x + 0.002), y, 0), '#141517');
        Tr(at(box(0.11, 0.075, 0.012), sx * (bodyHW(S.cab[0][0] - 0.18, cy) + 0.075), cy + 0.07, S.cab[0][0] - 0.18 - 0.088), '#8b97a3');
        Tr(at(new THREE.CylinderGeometry(0.032, 0.034, 0.12, 12, 1, true).rotateX(Math.PI / 2), sx * W * 0.30, bl + 0.03, bk(bl + 0.08) + 0.0), CHROME); Tr(at(box(0.11, 0.035, 0.02), sx * W * 0.38, bl + 0.13, bk(bl + 0.13) - 0.004), '#7a1410');
      }
      const c0 = S.cab[0], c1 = S.cab[1][0] > S.cab[2][0] ? S.cab[1] : S.cab[2], sl = Math.atan2(c0[0] - c1[0], c1[1] - c0[1]); for (const q of [-0.30, 0.12]) { const g = box(0.016, 0.44, 0.012); g.rotateZ(1.45); g.rotateX(-sl); Tr(at(g, q * W + 0.10, c0[1] + 0.105 * Math.cos(sl) + 0.02, c0[0] - 0.105 * Math.sin(sl) + 0.022), '#0b0b0c'); }
      const gy = bl + (shape === 'suv' ? 0.32 : 0.2), gh = shape === 'suv' || shape === 'van' ? 0.26 : 0.13, gw = W * (big ? 0.6 : 0.42), n = gh > 0.2 ? 5 : 3; for (let i = 0; i < n; i++) Tr(at(box(gw * 0.96, 0.011, 0.02), 0, gy - gh / 2 + (i + 0.5) / n * gh, gz + 0.028), '#5d6166'); Tr(at(box(gw + 0.03, 0.014, 0.02), 0, gy + gh / 2, gz + 0.024), CHROME); Tr(at(box(gw + 0.03, 0.014, 0.02), 0, gy - gh / 2, gz + 0.024), CHROME);
      Tr(at(new THREE.CylinderGeometry(0.042, 0.042, 0.014, 20).rotateX(Math.PI / 2), 0, gy + gh / 2 + 0.07, fr(gy + gh / 2 + 0.07) + 0.004), CHROME); Tr(at(new THREE.CylinderGeometry(0.042, 0.042, 0.014, 20).rotateX(Math.PI / 2), 0, bl + 0.44, bk(bl + 0.44) - 0.004), CHROME);
      P(at(sph(1, 10, 6, 0.016, 0.040, 0.085), 0, cabTop + 0.01, Math.min(S.cab[1][0], S.cab[2][0]) + 0.16)); Tr(at(box(W * 0.62, 0.05, 0.10), 0, bl - 0.02, fr(bl + 0.04) - 0.07), '#0e0f10');
    }
    if (S.wing) { const wy = (polyAt(S.body, -L / 2 + 0.4) || [0, 1])[1]; Tr(at(box(W * 0.88, 0.035, 0.3), 0, wy + 0.2, -L / 2 + 0.4)); for (const sx of [-0.3, 0.3]) Tr(at(box(0.04, 0.2, 0.1), sx * W, wy + 0.09, -L / 2 + 0.45)); }
    if (shape === 'suv') { const x0 = Math.min(S.cab[1][0], S.cab[2][0]) + 0.1, x1 = Math.max(S.cab[1][0], S.cab[2][0]) - 0.1; for (const sx of [-1, 1]) Tr(at(box(0.04, 0.04, x1 - x0), sx * W * 0.34, cabTop + 0.035, (x0 + x1) / 2), CHROME); }
    if (T.police === 'hpd') {
      labels.push({ k: 'police', text: 'POLICE', o: { size: 64, color: '#1f3f86', font: "'Dela Gothic One', sans-serif", pad: 6 }, w: 1.2, y: S.cab[0][1] - 0.26, z: -0.15, side: W / 2 + 0.012 });
      // a push bar on the nose, and the black hood and trunk of a patrol car
      Tr(at(box(W * 0.7, 0.24, 0.08), 0, bl + 0.24, fr(bl + 0.24) + 0.05), '#15161a');
    }
    const belt = (polyAt(S.body, 0) || [0, S.cab[0][1]])[1], seatZ = Math.min(0.35, S.cab[1][0] - 0.35);
    const out = {
      paint: mergeColored(paint), trim: mergeColored(trim), glass: null, lamps: mergeColored(lamps), plates: null, labels,
      wheels: [-1, 1].flatMap(sx => [-1, 1].map(sz => ({ x: sx * (W / 2 - tw * 0.5 - 0.02), z: sz * S.wx, front: sz > 0 }))),
      seat: new THREE.Vector3(W * 0.22, belt - 0.05, seatZ), bar: T.police ? { w: W * 0.6, y: cabTop + 0.02, z: (S.cab[1][0] + S.cab[2][0]) / 2 } : null, parts: {}, engine: new THREE.Vector3(0, S.cab[0][1] - 0.05, L * 0.3), tw, zf: S.wx, zr: -S.wx
    };
    { const g = cab.glass.index ? cab.glass.toNonIndexed() : cab.glass; if (!g.attributes.normal) g.computeVertexNormals(); g.computeBoundingSphere(); out.glass = g; }
    return out;
  }
  /* OpenCity wheels for every car: rounded tyres, bright rims with a lip and ten spokes */
  function wheel(wr, tw) {
    return CarKit.geo('ocw' + wr + '|' + tw, () => {
      const pts = [], rr = wr * 0.66, sh = tw * 0.22; pts.push(new THREE.Vector2(rr, -tw / 2 + 0.01), new THREE.Vector2(wr - sh * 0.9, -tw / 2));
      for (let k = 0; k <= 4; k++) { const a = -Math.PI / 2 + k / 4 * Math.PI / 2; pts.push(new THREE.Vector2(wr - sh + Math.cos(a) * sh, -tw / 2 + sh + Math.sin(a) * sh)); }
      for (let k = 0; k <= 4; k++) { const a = k / 4 * Math.PI / 2; pts.push(new THREE.Vector2(wr - sh + Math.cos(a) * sh, tw / 2 - sh + Math.sin(a) * sh)); }
      pts.push(new THREE.Vector2(wr - sh * 0.9, tw / 2), new THREE.Vector2(rr, tw / 2 - 0.01));
      const tire = new THREE.LatheGeometry(pts, 26); tire.rotateZ(Math.PI / 2); tire.computeVertexNormals();
      const items = [{ g: tire, c: '#141414' }], r = rr;
      for (const s of [-1, 1]) {
        const lip = new THREE.TorusGeometry(r * 0.93, r * 0.06, 6, 24); lip.rotateY(Math.PI / 2); lip.translate(s * tw * 0.4, 0, 0); items.push({ g: lip, c: '#c8ccd2' });
        const well = new THREE.CircleGeometry(r * 0.9, 20); well.rotateY(s * Math.PI / 2); well.translate(s * tw * 0.22, 0, 0); items.push({ g: well, c: '#1b1d20' });
        for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, g = new THREE.BoxGeometry(tw * 0.08, r * 0.72, r * 0.1); g.translate(0, r * 0.5, 0); g.rotateX(a); g.translate(s * tw * 0.33, 0, 0); items.push({ g, c: '#b9bec5' }); }
        const hub = new THREE.CylinderGeometry(r * 0.18, r * 0.2, tw * 0.1, 12); hub.rotateZ(Math.PI / 2); hub.translate(s * tw * 0.36, 0, 0); items.push({ g: hub, c: '#8d9196' });
      }
      const m = mergeColored(items); m.userData = {}; return m;
    });
  }
  return { SHAPES, template, wheel, loftBody, loftCab };
})();
/* the everyday cars get OpenCity bodies; four new ones join the traffic */
{
  const S = OCCars.SHAPES, use = (t, shape) => { const s = S[shape]; Object.assign(CAR_TYPES[t], { oc: shape, len: s.L, w: s.W, h: Math.max(...s.cab.map(p => p[1])) + 0.02, wr: s.wr }); };
  use('compact', 'sedan'); use('suv', 'suv'); use('van', 'van'); use('cruiser', 'sedan'); CAR_TYPES.compact.name = 'Sedan'; CAR_TYPES.cruiser.name = 'HPD cruiser';
  const base = CAR_TYPES.compact, add = (id, shape, o) => { CAR_TYPES[id] = Object.assign({}, base, o); use(id, shape); };
  add('hatch', 'hatch', { name: 'Hatchback', maxSp: 31, acc: 10.5, cam: 6.2, hp: 850, colors: ['#d9d2c5', '#b8302a', '#2a5fa8', '#3f7a5a', '#e8b923', '#6b6f76', '#f2f2ee'] });
  add('coupe', 'coupe', { name: 'Coupe', maxSp: 38, acc: 13.5, brake: 22, mu: 1.45, cam: 6.4, hp: 950, colors: ['#1f2228', '#b8302a', '#e8e6df', '#2a5fa8', '#c9a227', '#5e8fa8'] });
  add('muscle', 'muscle', { name: 'Muscle car', maxSp: 41, acc: 15, brake: 20, mu: 1.36, cam: 6.8, hp: 1100, mass: 1.2, colors: ['#b8302a', '#1f2228', '#e8b923', '#2f6db5', '#3d4a3a'] });
  add('super', 'super', { name: 'Supercar', maxSp: 54, acc: 19, brake: 28, mu: 1.7, cs: 20, cam: 6.4, hp: 1000, colors: ['#e8432e', '#f2c314', '#101216', '#f4f4f2', '#1f7fd1'] });
  const ct = carTemplate; carTemplate = function (type) { const T = CAR_TYPES[type]; if (T && T.oc && !CarKit.tpl[type]) { try { CarKit.tpl[type] = OCCars.template(type); } catch (e) { console.error(e); T.oc = null; } } return ct.apply(this, arguments); };
  const wg = wheelGeo; wheelGeo = function (wr, tw) { return tw <= 0.13 ? wg.apply(this, arguments) : OCCars.wheel(wr, tw); };
}
