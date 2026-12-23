'use strict';
/* =========================================================
   oc_fly.js — fly and sail, from OpenCity: two helicopters, a
   propeller plane, a jet, a speedboat and a jet ski, with
   OpenCity's flight and boat handling. Walk up to one and press E.
   Bail out in the air and a parachute opens.
   ========================================================= */
const OCCraft = (() => {
  const col = OC.col, canvasTex = OC.canvasTex;
  const SHAPES = {
    heli: { L: 9.6, W: 2.4, craft: 'heli' }, plane: { L: 8.6, W: 2.4, craft: 'plane' }, jet: { L: 12.4, W: 2.6, craft: 'plane', jet: true },
    boat: { L: 7.4, W: 2.6, craft: 'boat' }, jetski: { L: 3.2, W: 1.2, craft: 'boat', rider: true }
  };
  const CRAFTS = {
    hummingbird: { id: 'hummingbird', name: 'Hummingbird', kind: 'Helicopter', shape: 'heli', top: 50, acc: 14, grip: 8, color: '#ecebe6', stripe: '#d7263d' },
    kestrel: { id: 'kestrel', name: 'Kestrel', kind: 'Helicopter', shape: 'heli', top: 60, acc: 16, grip: 8, color: '#1d2633', stripe: '#f5b82e' },
    skylark: { id: 'skylark', name: 'Skylark', kind: 'Plane', shape: 'plane', top: 72, acc: 10, grip: 8, color: '#f4f4f2', stripe: '#1f6fd1' },
    falcon: { id: 'falcon', name: 'Falcon Jet', kind: 'Jet', shape: 'jet', top: 125, acc: 18, grip: 8, color: '#c9ced6', stripe: '#d7263d' },
    riptide: { id: 'riptide', name: 'Riptide', kind: 'Speedboat', shape: 'boat', top: 40, acc: 12, grip: 2.6, color: '#f4f4f2', stripe: '#1f6fd1' },
    wavedart: { id: 'wavedart', name: 'Wave Dart', kind: 'Jet ski', shape: 'jetski', top: 34, acc: 15, grip: 2.2, color: '#ffd60a', stripe: '#14161a' }
  };
function loftRing(st,N,colFn){
  const P=[],C=[],I=[];
  for(const s of st)for(let i=0;i<N;i++){const t=i/N*TAU,c=Math.cos(t),sn=Math.sin(t),e=2/(s.n||2);
    const x=s.w*Math.sign(c)*Math.pow(Math.abs(c),e),y=s.cy+s.h*Math.sign(sn)*Math.pow(Math.abs(sn),e);P.push(x,y,s.z);
    if(colFn){const cc=colFn(x,y,sn,s);C.push(cc.r,cc.g,cc.b);}}
  for(let k=0;k<st.length-1;k++)for(let i=0;i<N;i++){const a=k*N+i,b=k*N+(i+1)%N,c=(k+1)*N+i,d=(k+1)*N+(i+1)%N;I.push(a,b,c,b,d,c);}
  for(const [k,flip] of [[0,true],[st.length-1,false]]){const s=st[k],ci=P.length/3;P.push(0,s.cy,s.z);if(colFn){const cc=colFn(0,s.cy,0,s);C.push(cc.r,cc.g,cc.b);}
    for(let i=0;i<N;i++){const a=k*N+i,b=k*N+(i+1)%N;if(flip)I.push(ci,b,a);else I.push(ci,a,b);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));if(colFn)g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();return g;
}
function hullGeo(st,colFn){ // st tail→bow: {z,hw,deck,chine,keel}
  const P=[],C=[],I=[],DP=[];
  for(const s of st){const pts=[[-s.hw,s.deck],[-s.hw*.94,s.chine],[0,s.keel],[s.hw*.94,s.chine],[s.hw,s.deck]];for(const [x,y] of pts){P.push(x,y,s.z);const cc=colFn(x,y,s);C.push(cc.r,cc.g,cc.b);}}
  for(let k=0;k<st.length-1;k++)for(let i=0;i<4;i++){const a=k*5+i,b=k*5+i+1,c=(k+1)*5+i,d=(k+1)*5+i+1;I.push(a,b,c,b,d,c);}
  const ci=P.length/3,s0=st[0];P.push(0,(s0.deck+s0.keel)/2,s0.z);const c0=colFn(0,s0.chine,s0);C.push(c0.r,c0.g,c0.b);
  for(let i=0;i<5;i++){const a=i,b=(i+1)%5;I.push(ci,b,a);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();
  for(let k=0;k<st.length-1;k++){const a=st[k],b=st[k+1];DP.push(-a.hw,a.deck,a.z,-b.hw,b.deck,b.z,a.hw,a.deck,a.z,a.hw,a.deck,a.z,-b.hw,b.deck,b.z,b.hw,b.deck,b.z);}
  const dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.Float32BufferAttribute(DP,3));dg.computeVertexNormals();
  return {hull:g,deck:dg};
}
const CMAT={};
function cmat(k,f){return CMAT[k]||(CMAT[k]=f());}
function craftMats(spec,paint){
  const base=col(paint||spec.color),str=col(spec.stripe||'#222');
  return {base,str,
    body:new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.3,metalness:.3,envMapIntensity:1.2}),
    paint:new THREE.MeshStandardMaterial({color:base,roughness:.3,metalness:.35,envMapIntensity:1.2}),
    stripe:new THREE.MeshStandardMaterial({color:str,roughness:.35,metalness:.3}),
    glass:cmat('glass',()=>new THREE.MeshStandardMaterial({color:0x0b1118,roughness:.05,metalness:.75,envMapIntensity:1.6})),
    dark:cmat('dark',()=>new THREE.MeshStandardMaterial({color:0x17181b,roughness:.62,metalness:.3})),
    metal:cmat('metal',()=>new THREE.MeshStandardMaterial({color:0xb9bec5,roughness:.28,metalness:.9})),
    tire:cmat('tire',()=>new THREE.MeshStandardMaterial({color:0x111111,roughness:.9})),
    seat:cmat('seat',()=>new THREE.MeshStandardMaterial({color:0x2b2c30,roughness:.75})),
    teak:cmat('teak',()=>new THREE.MeshStandardMaterial({color:col('#9a6b43'),roughness:.7})),
    navR:cmat('navR',()=>new THREE.MeshBasicMaterial({color:new THREE.Color(3,.15,.1)})),
    navG:cmat('navG',()=>new THREE.MeshBasicMaterial({color:new THREE.Color(.1,2.5,.4)})),
    navW:cmat('navW',()=>new THREE.MeshBasicMaterial({color:new THREE.Color(3,3,3)})),
    blur:new THREE.MeshBasicMaterial({color:0x1a1a1a,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}),
  };
}
function decalTex(text,fg,w,h){return canvasTex(w||512,h||128,(c,W,H)=>{c.clearRect(0,0,W,H);c.fillStyle=fg||'#1d1d1f';c.font=`800 ${Math.round(H*.62)}px Inter,Arial,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(text,W/2,H*.55);});}
function taperBox(w,h,d,tipScale,sweep,axis){ // box along x (span) that tapers in z toward the tips
  const g=new THREE.BoxGeometry(w,h,d,16,1,1),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),a=Math.abs(x)/(w/2),k=1+(tipScale-1)*a;p.setZ(i,p.getZ(i)*k-a*(sweep||0));p.setY(i,p.getY(i)*(1-a*.45));}
  g.computeVertexNormals();return g;}
function buildCraftModel(spec,paint){
  const S=SHAPES[spec.shape],M=craftMats(spec,paint),g=new THREE.Group(),root=new THREE.Group();g.add(root);
  const add=(geo,m,x,y,z,par,noShadow)=>{const o=new THREE.Mesh(geo,m);o.position.set(x||0,y||0,z||0);if(!noShadow){o.castShadow=true;o.receiveShadow=true;}(par||root).add(o);return o;};
  const pivot=(x,y,z,par)=>{const p=new THREE.Group();p.position.set(x,y,z);(par||root).add(p);return p;};
  const out={group:g,wheels:[],bodyMat:M.paint,S,bar:null,craft:S.craft,mats:M,root,ail:[],elev:[],rud:[]};
  const kind=spec.shape,belly=col('#2b2d31');
  const chrome=cmat('chrome',()=>new THREE.MeshStandardMaterial({color:0xe6e8eb,roughness:.12,metalness:1}));
  const decal=(txt,x,y,z,ry,w,h,fg)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:decalTex(txt,fg),transparent:true,roughness:.4,polygonOffset:true,polygonOffsetFactor:-2}));m.position.set(x,y,z);m.rotation.y=ry;root.add(m);return m;};
  if(kind==='heli'){
    const st=[{z:-1.95,w:.4,h:.42,cy:1.8,n:2.2},{z:-1.5,w:.72,h:.74,cy:1.66,n:2.4},{z:-.8,w:.98,h:.95,cy:1.55,n:2.8},{z:.2,w:1.04,h:1.02,cy:1.5,n:3},{z:1.1,w:1.0,h:.96,cy:1.44,n:2.8},{z:1.8,w:.84,h:.8,cy:1.34,n:2.5},{z:2.35,w:.58,h:.56,cy:1.26},{z:2.7,w:.26,h:.26,cy:1.2},{z:2.82,w:.04,h:.04,cy:1.18}];
    add(loftRing(st,32,(x,y,sn,s)=>sn<-.62?belly:Math.abs(y-1.36)<.08?M.str:M.base),M.body);
    const gl=new THREE.SphereGeometry(1,28,18,0,TAU,0,1.25);gl.scale(.98,.84,1.3);gl.rotateX(1.05);add(gl,M.glass,0,1.38,1.28);
    for(const s of [-1,1]){add(new THREE.BoxGeometry(.04,.42,1.15),M.glass,s*1.0,1.78,-.12);add(new THREE.BoxGeometry(.04,.36,.5),M.glass,s*.98,1.74,-1.05);
      for(const z of [.6,-.72])add(new THREE.BoxGeometry(.035,1.15,.03),M.dark,s*1.035,1.45,z);add(new THREE.BoxGeometry(.035,.03,.14),chrome,s*1.04,1.35,.35);}
    add(new THREE.SphereGeometry(1,20,12).scale(.64,.38,1.25),M.paint,0,2.46,-.45);add(new THREE.BoxGeometry(.9,.08,1.4),M.dark,0,2.2,-.35);
    for(const s of [-1,1])add(new THREE.CylinderGeometry(.11,.13,.5,10).rotateX(Math.PI/2+.25),M.dark,s*.32,2.35,-1.62);
    add(new THREE.CylinderGeometry(.34,.15,4.6,16).rotateX(Math.PI/2),M.paint,0,1.92,-3.95);
    add(new THREE.CylinderGeometry(.345,.3,.9,16,1,true).rotateX(Math.PI/2),M.stripe,0,1.92,-2.25);
    const fin=new THREE.BoxGeometry(.09,1.6,.8,1,4,1);{const p=fin.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setZ(i,p.getZ(i)*(1-(y+.8)*.2)-(y+.8)*.5);}fin.computeVertexNormals();}
    add(fin,M.stripe,0,2.5,-6.05);add(new THREE.BoxGeometry(.1,.55,.5),M.paint,0,1.6,-6.0);
    add(taperBox(1.9,.06,.5,.7,0),M.paint,0,1.95,-5.55);for(const s of [-1,1])add(new THREE.BoxGeometry(.04,.36,.42),M.stripe,s*.96,1.98,-5.6);
    add(new THREE.SphereGeometry(.07,8,6),M.navR,-.98,2.2,-5.6,null,true);add(new THREE.SphereGeometry(.07,8,6),M.navG,.98,2.2,-5.6,null,true);add(new THREE.SphereGeometry(.06,8,6),M.navW,0,3.3,-6.6,null,true);
    out.beacon=add(new THREE.SphereGeometry(.09,8,6),M.navR,0,2.74,-.95,null,true);add(new THREE.SphereGeometry(.12,10,8),M.dark,0,.62,2.2);
    add(new THREE.CylinderGeometry(.09,.12,.5,10),M.dark,0,2.86,0);
    const rot=new THREE.Group();rot.position.set(0,3.12,0);root.add(rot);add(new THREE.CylinderGeometry(.26,.2,.2,14),M.dark,0,0,0,rot);add(new THREE.CylinderGeometry(.05,.05,.35,8),chrome,0,.2,0,rot);
    for(let k=0;k<3;k++){const bg=new THREE.BoxGeometry(5.2,.045,.32,12,1,1),p=bg.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)+2.6;p.setX(i,x+.15);p.setZ(i,p.getZ(i)*(1-x/5.2*.35));p.setY(i,p.getY(i)-x*x*.006);}bg.computeVertexNormals();
      const b=new THREE.Mesh(bg,M.dark);b.rotation.y=k*TAU/3;b.castShadow=true;rot.add(b);const tip=new THREE.Mesh(new THREE.BoxGeometry(.4,.05,.24),M.str.getHex?M.stripe:M.stripe);tip.position.set(5.05,-.16,0);b.add(tip);}
    out.rotor=rot;out.blur=add(new THREE.CircleGeometry(5.45,48).rotateX(-Math.PI/2),M.blur,0,3.1,0,null,true);
    const tr=new THREE.Group();tr.position.set(-.24,2.32,-6.15);root.add(tr);for(let k=0;k<2;k++){const b=new THREE.Mesh(new THREE.BoxGeometry(.03,1.25,.13),M.dark);b.rotation.x=k*Math.PI/2;tr.add(b);}out.rotor2=tr;
    add(new THREE.CylinderGeometry(.07,.07,.12,8).rotateZ(Math.PI/2),M.dark,-.15,2.32,-6.15);
    for(const s of [-1,1]){add(new THREE.CylinderGeometry(.065,.065,3.9,10).rotateX(Math.PI/2),M.metal,s*1.02,.08,.15);
      const tip=add(new THREE.CylinderGeometry(.065,.065,.55,10).rotateX(Math.PI/2-.65),M.metal,s*1.02,.22,2.3);
      for(const z of [-.75,.95]){const c=new THREE.CylinderGeometry(.055,.055,1.15,8);c.rotateZ(-s*.42);add(c,M.metal,s*.8,.56,z);}}
    decal(spec.name.toUpperCase(),1.045,1.12,-1.25,Math.PI/2,1.5,.38,'#ffffff');decal(spec.name.toUpperCase(),-1.045,1.12,-1.25,-Math.PI/2,1.5,.38,'#ffffff');
    out.hint='<b>W/S</b> fly forward/back · <b>A/D</b> turn · <b>Space</b> climb · <b>Shift</b> descend';
  }else if(kind==='plane'||kind==='jet'){
    const jet=kind==='jet';
    const st=jet?[{z:-6.1,w:.3,h:.36,cy:1.55},{z:-5.2,w:.72,h:.58,cy:1.47,n:2.4},{z:-3.6,w:.98,h:.74,cy:1.38,n:2.5},{z:-1.2,w:1.0,h:.8,cy:1.32,n:2.5},{z:1.2,w:.9,h:.78,cy:1.3,n:2.3},{z:3.0,w:.72,h:.68,cy:1.26},{z:4.4,w:.5,h:.5,cy:1.2},{z:5.5,w:.26,h:.26,cy:1.14},{z:6.3,w:.04,h:.04,cy:1.1}]
      :[{z:-4.3,w:.09,h:.16,cy:1.64},{z:-3.6,w:.22,h:.3,cy:1.56},{z:-2.6,w:.4,h:.48,cy:1.46,n:2.3},{z:-1.2,w:.58,h:.64,cy:1.36,n:2.5},{z:.4,w:.67,h:.75,cy:1.3,n:2.6},{z:1.7,w:.66,h:.68,cy:1.21,n:2.5},{z:2.6,w:.56,h:.56,cy:1.15,n:2.3},{z:3.3,w:.44,h:.44,cy:1.12},{z:3.72,w:.26,h:.26,cy:1.12},{z:3.82,w:.05,h:.05,cy:1.12}];
    add(loftRing(st,32,(x,y,sn,s)=>(!jet&&s.z>2.55)?M.str:sn<-.7?belly:Math.abs(y-s.cy+.02)<s.h*.13?M.str:M.base),M.body);
    if(jet){const gl=new THREE.SphereGeometry(1,28,16,0,TAU,0,1.3);gl.scale(.6,.5,2.0);add(gl,M.glass,0,1.9,2.4);for(const z of [1.2,3.3])add(new THREE.TorusGeometry(.56,.035,6,24,Math.PI).rotateY(Math.PI/2),M.dark,0,1.88,z);
      add(new THREE.ConeGeometry(.26,.9,16).rotateX(Math.PI/2),M.dark,0,1.1,6.55);}
    else{const gl=new THREE.SphereGeometry(1,28,16,0,TAU,0,1.32);gl.scale(.6,.5,1.45);add(gl,M.glass,0,1.82,.55);for(const z of [1.6,-.2])add(new THREE.TorusGeometry(.56,.03,6,24,Math.PI).rotateY(Math.PI/2),M.dark,0,1.8,z);
      for(const s of [-1,1])add(new THREE.CylinderGeometry(.05,.06,.3,8).rotateX(Math.PI/2+.4),M.dark,s*.32,.82,2.55);}
    const wingAil=(span,rc,tc,sweep,y,z,dih,thick)=>{const half=span/2;
      for(const s of [-1,1]){const w=new THREE.Group();w.position.set(0,y,z);w.rotation.z=s*dih;root.add(w);
        const geo=new THREE.BoxGeometry(half,thick,1,10,1,1),p=geo.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)+half/2,a=x/half,ch=rc+(tc-rc)*a;p.setX(i,x*s);p.setZ(i,p.getZ(i)*ch*.78+ch*.11-a*sweep);p.setY(i,p.getY(i)*(1-a*.5));}geo.computeVertexNormals();
        const wm=new THREE.Mesh(geo,M.paint);wm.castShadow=true;w.add(wm);
        const tip=new THREE.Mesh(new THREE.SphereGeometry(1,12,8).scale(.12,thick*.5,tc*.39),M.paint);tip.position.set(s*half,0,tc*.11-sweep);w.add(tip);
        const ac=tc+(rc-tc)*.3,az=-ac*.28-sweep*.75;const hinge=new THREE.Group();hinge.position.set(s*half*.72,0,az);w.add(hinge);
        const ail=new THREE.Mesh(new THREE.BoxGeometry(half*.5,thick*.7,ac*.24),M.stripe);ail.position.set(0,0,-ac*.12);ail.castShadow=true;hinge.add(ail);out.ail.push({g:hinge,s:-s});
        const nav=new THREE.Mesh(new THREE.SphereGeometry(.07,8,6),s<0?M.navR:M.navG);nav.position.set(s*(half+.1),0,tc*.11-sweep);w.add(nav);
        if(!jet){const ll=new THREE.Mesh(new THREE.SphereGeometry(.07,8,6),M.navW);ll.position.set(s*half*.55,-.02,rc*.48-sweep*.5);w.add(ll);}}};
    const tail=(span,chord,y,z,sweep)=>{const t=new THREE.Mesh(taperBox(span,.08,chord*.7,.65,sweep),M.paint);t.position.set(0,y,z+chord*.12);t.castShadow=true;root.add(t);
      const hinge=pivot(0,y,z-chord*.25);const e=new THREE.Mesh(taperBox(span*.96,.06,chord*.3,.7,sweep*.6),M.stripe);e.position.z=-chord*.15;hinge.add(e);out.elev.push(hinge);};
    const finR=(h,chord,x,y,z,cant)=>{const fg=new THREE.BoxGeometry(.08,h,chord*.72,1,4,1),p=fg.attributes.position;for(let i=0;i<p.count;i++){const yy=p.getY(i)+h/2;p.setZ(i,p.getZ(i)*(1-yy/h*.4)-yy*.5+chord*.1);}fg.computeVertexNormals();
      const f=new THREE.Group();f.position.set(x,y,z);f.rotation.z=cant||0;root.add(f);const fm=new THREE.Mesh(fg,M.paint);fm.position.y=h/2;fm.castShadow=true;f.add(fm);
      const hinge=new THREE.Group();hinge.position.set(0,0,-chord*.26);f.add(hinge);const rg=new THREE.BoxGeometry(.06,h*.9,chord*.28,1,4,1),q=rg.attributes.position;for(let i=0;i<q.count;i++){const yy=q.getY(i)+h*.45;q.setZ(i,q.getZ(i)-yy*.5);}rg.computeVertexNormals();
      const r=new THREE.Mesh(rg,M.stripe);r.position.set(0,h*.45,-chord*.14);hinge.add(r);out.rud.push(hinge);};
    if(jet){wingAil(9.8,4.4,1.2,2.5,1.05,-.4,.04,.17);tail(4.2,1.7,1.5,-5.0,.7);finR(1.9,1.6,.55,1.75,-4.6,-.28);finR(1.9,1.6,-.55,1.75,-4.6,.28);
      for(const s of [-1,1]){add(new THREE.BoxGeometry(.5,.55,1.6),M.paint,s*.95,1.2,.8);add(new THREE.BoxGeometry(.4,.45,.05),M.dark,s*.95,1.2,1.62);}
      out.nozzles=[];for(const s of [-.42,.42]){add(new THREE.CylinderGeometry(.36,.32,.8,18,1,true).rotateX(Math.PI/2),M.dark,s,1.45,-6.1);const gl2=add(new THREE.CircleGeometry(.31,18),new THREE.MeshBasicMaterial({color:new THREE.Color(2.6,1.2,.4),transparent:true,opacity:0}),s,1.45,-6.45,null,true);gl2.rotation.y=Math.PI;out.nozzles.push(gl2);}
      out.nozzle={material:{set opacity(v){for(const n of out.nozzles)n.material.opacity=v;}}};}
    else{wingAil(10.6,1.6,.95,.12,.95,.55,.06,.15);tail(3.6,.95,1.62,-3.75,.2);finR(1.35,1.15,0,1.68,-3.5,0);
      for(const s of [-1,1]){add(new THREE.BoxGeometry(.06,.5,.06),M.metal,s*.75,1.1,.3);}
      const prop=new THREE.Group();prop.position.set(0,1.12,3.9);root.add(prop);add(new THREE.ConeGeometry(.24,.5,16).rotateX(Math.PI/2),M.stripe,0,0,.12,prop);
      for(let k=0;k<2;k++){const bg=new THREE.BoxGeometry(.17,.95,.045,1,6,1),p=bg.attributes.position;for(let i=0;i<p.count;i++){const yy=p.getY(i)+.475;p.setX(i,p.getX(i)*(1-yy*.35));p.setY(i,yy+.05);}bg.computeVertexNormals();
        for(const r of [0,Math.PI]){const b=new THREE.Mesh(bg,M.dark);b.rotation.z=k*Math.PI/2*0+r;b.rotation.y=.28;prop.add(b);const t=new THREE.Mesh(new THREE.BoxGeometry(.12,.1,.05),M.stripe);t.position.set(0,.95,0);b.add(t);}break;}
      out.prop=prop;out.blur=add(new THREE.CircleGeometry(1.0,32),M.blur,0,1.12,3.93,null,true);}
    out.beacon=add(new THREE.SphereGeometry(.08,8,6),M.navR,0,jet?2.18:2.06,jet?-.6:-1.0,null,true);
    const gear=(x,z,r,h,spat)=>{add(new THREE.CylinderGeometry(.05,.05,h,8),M.metal,x,r+h/2-.05,z);add(new THREE.CylinderGeometry(r,r,.17,18).rotateZ(Math.PI/2),M.tire,x,r,z);
      if(spat)add(new THREE.SphereGeometry(1,14,10).scale(.17,r*1.05,r*2.2),M.paint,x,r+.05,z+.04);};
    if(jet){gear(0,4.1,.27,.92,false);gear(-1.35,-.9,.33,.75,false);gear(1.35,-.9,.33,.75,false);}else{gear(0,2.75,.23,.82,false);gear(-1.15,.3,.29,.62,true);gear(1.15,.3,.29,.62,true);}
    const reg=jet?'RB-1JT':'RB-27K';decal(reg,jet?.84:.47,1.42,jet?-3.4:-2.25,Math.PI/2,jet?1.6:1.2,jet?.4:.3);decal(reg,-(jet?.84:.47),1.42,jet?-3.4:-2.25,-Math.PI/2,jet?1.6:1.2,jet?.4:.3);
    out.hint=jet?'<b>W/S</b> throttle · <b>Space</b> pull up · <b>Shift</b> dive · <b>A/D</b> bank · take off above 85 mph':'<b>W/S</b> throttle · <b>Space</b> pull up · <b>Shift</b> dive · <b>A/D</b> bank · take off above 60 mph';
  }else if(kind==='boat'){
    const st=[{z:-3.65,hw:1.2,deck:1.0,chine:.36,keel:.1},{z:-3,hw:1.25,deck:1.0,chine:.33,keel:.02},{z:-1.6,hw:1.29,deck:1.02,chine:.31,keel:0},{z:0,hw:1.3,deck:1.05,chine:.32,keel:0},{z:1.2,hw:1.22,deck:1.09,chine:.38,keel:.06},{z:2.1,hw:1.04,deck:1.13,chine:.5,keel:.18},{z:2.8,hw:.76,deck:1.17,chine:.66,keel:.38},{z:3.3,hw:.44,deck:1.21,chine:.84,keel:.62},{z:3.68,hw:.07,deck:1.26,chine:1.05,keel:.95}];
    const H=hullGeo(st,(x,y,s)=>y<.34?col('#1f3b5a'):y<.44?M.str:M.base);const hm=add(H.hull,M.body);hm.material=hm.material.clone();hm.material.side=THREE.DoubleSide;add(H.deck,M.paint);
    for(const s of [-1,1]){const pts=st.map(q=>new THREE.Vector3(s*(q.hw+.02),q.deck-.04,q.z));const rub=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),40,.06,6),M.dark);root.add(rub);
      const rp=st.filter(q=>q.z>.6).map(q=>new THREE.Vector3(s*(q.hw-.1),q.deck+.38,q.z));rp.push(new THREE.Vector3(0,1.62,3.62));const rail=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rp),30,.025,6),chrome);root.add(rail);
      for(const q of st.filter(q=>q.z>.6&&q.z<3.4))add(new THREE.CylinderGeometry(.02,.02,.38,6),chrome,s*(q.hw-.1),q.deck+.19,q.z);}
    add(new THREE.BoxGeometry(2.2,.06,3.4),M.teak,0,1.03,-1.6);add(new THREE.BoxGeometry(2.3,.08,.6),M.teak,0,.62,-3.95);
    add(new THREE.BoxGeometry(.95,.8,.75),M.paint,.4,1.43,.55);add(new THREE.BoxGeometry(.8,.05,.45),M.dark,.4,1.84,.45);
    const wheel=add(new THREE.TorusGeometry(.17,.025,8,24),M.dark,.4,1.72,.12);wheel.rotation.x=-.6;
    const ws=new THREE.Mesh(new THREE.CylinderGeometry(1.25,1.25,.55,32,1,true,-1.15,2.3),M.glass);ws.rotation.y=0;ws.position.set(0,1.62,-.05);ws.scale.set(1,1,.62);root.add(ws);
    const wf=new THREE.Mesh(new THREE.TorusGeometry(1.25,.025,6,32,2.3),chrome);wf.rotation.set(Math.PI/2,0,Math.PI/2-1.15);wf.position.set(0,1.9,-.05);wf.scale.set(1,.62,1);root.add(wf);
    for(const s of [-1,1]){add(new THREE.BoxGeometry(.66,.18,.62),M.seat,s*.5,1.17,-.4);add(new THREE.BoxGeometry(.66,.5,.14),M.seat,s*.5,1.45,-.7);}
    add(new THREE.BoxGeometry(2.2,.2,.6),M.seat,0,1.18,-2.6);add(new THREE.BoxGeometry(2.2,.45,.14),M.seat,0,1.42,-2.92);
    add(new THREE.BoxGeometry(.3,.9,.3),M.dark,0,.95,-4.0);add(new THREE.SphereGeometry(1,16,10).scale(.36,.32,.45),M.stripe,0,1.55,-4.05);add(new THREE.BoxGeometry(.06,.5,.3),M.dark,0,.35,-4.05);
    for(const z of [-3.2,2.9])for(const s of [-1,1])add(new THREE.BoxGeometry(.08,.05,.22),chrome,s*1.05,1.08,z);
    add(new THREE.SphereGeometry(.06,8,6),M.navR,-.95,1.3,2.4,null,true);add(new THREE.SphereGeometry(.06,8,6),M.navG,.95,1.3,2.4,null,true);
    decal(spec.name.toUpperCase(),1.31,.8,.1,Math.PI/2,1.4,.34);decal(spec.name.toUpperCase(),-1.31,.8,.1,-Math.PI/2,1.4,.34);
    root.position.y=-.42;
    out.hint='<b>W/S</b> throttle · <b>A/D</b> steer · <b>Shift</b> boost';
  }else if(kind==='jetski'){
    const st=[{z:-1.5,hw:.5,deck:.6,chine:.24,keel:.1},{z:-1.0,hw:.55,deck:.62,chine:.22,keel:.02},{z:-.2,hw:.57,deck:.64,chine:.22,keel:0},{z:.6,hw:.53,deck:.7,chine:.27,keel:.05},{z:1.15,hw:.4,deck:.76,chine:.36,keel:.16},{z:1.5,hw:.2,deck:.8,chine:.5,keel:.34},{z:1.68,hw:.04,deck:.82,chine:.66,keel:.55}];
    const H=hullGeo(st,(x,y,s)=>y<.27?M.str:M.base);const hm=add(H.hull,M.body);hm.material=hm.material.clone();hm.material.side=THREE.DoubleSide;add(H.deck,M.dark);
    add(new THREE.SphereGeometry(1,20,12,0,TAU,0,1.7).scale(.44,.36,.78),M.paint,0,.66,.9);add(new THREE.SphereGeometry(1,16,10).scale(.25,.17,.88),M.seat,0,.8,-.45);add(new THREE.BoxGeometry(.06,.03,1.3),M.stripe,0,.96,-.45);
    add(new THREE.BoxGeometry(.32,.3,.3),M.paint,0,.9,.48);add(new THREE.CylinderGeometry(.025,.025,.86,8).rotateZ(Math.PI/2),M.dark,0,1.06,.42);
    for(const s of [-1,1])add(new THREE.CylinderGeometry(.04,.04,.12,8).rotateZ(Math.PI/2),M.seat,s*.46,1.06,.42);
    add(new THREE.CylinderGeometry(.12,.15,.25,12).rotateX(Math.PI/2),M.dark,0,.22,-1.55);
    for(const s of [-1,1])decal(spec.name.toUpperCase(),s*.575,.5,.25,s*Math.PI/2,.9,.22);
    root.position.y=-.32;
    out.hint='<b>W/S</b> throttle · <b>A/D</b> steer · <b>Shift</b> boost';
  }
  return out;
}

/* ---------- collision data ---------- */

  return { buildCraftModel, SHAPES, CRAFTS };
})();

/* ---------- the world, as a pilot needs it ---------- */
const FlyEnv = {
  water(x, z) { const s = Sea.surfaceAt(x, z); if (s == null) return null; return Phys.base(x, z) < s - 0.4 ? s : null; },
  /* the highest thing you could land on under a point at height y */
  surf(x, z, y) {
    const W = World.cur, w = this.water(x, z); let g = w != null ? w : Phys.base(x, z), water = w != null;
    for (const b of W.grid.near(x, z, 0.6)) {
      if (b.car || !(x >= b.min.x && x <= b.max.x && z >= b.min.z && z <= b.max.z)) continue;
      if (b.max.y <= y + 0.7 && b.max.y > g) { g = b.max.y; water = false; }
    }
    return { y: g, water };
  },
  solid(x, y, z) { for (const b of World.cur.grid.near(x, z, 0.4)) if (!b.car && x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z && y > b.min.y && y < b.max.y) return true; return false; }
};
/* ---------- one aircraft or boat, shaped like a car so the rest of the game knows what to do with it ---------- */
let CRAFT_SEQ = 1;
class Craft {
  constructor(id, x, y, z, h, o = {}) {
    const spec = OCCraft.CRAFTS[id], S = OCCraft.SHAPES[spec.shape];
    this.isCraft = true; this.id = 'craft' + CRAFT_SEQ++; this.spec = spec; this.S = S; this.home = { x, y, z, h };
    const m = this.m = OCCraft.buildCraftModel(spec); this.root = new THREE.Group(); this.root.add(m.group); this.root.rotation.order = 'YXZ';
    const boat = S.craft === 'boat', heli = S.craft === 'heli';
    this.T = { name: spec.name, len: S.L, w: S.W, h: boat ? 1.5 : heli ? 3.2 : 2.6, hp: 100, bike: false, cam: 12, colors: [spec.color] };
    this.hp = 100; this.type = 'craft'; this.color = spec.color; this.locked = false; this.driver = null; this.parkBrake = true; this.police = null; this.trunk = false; this.spot = null;
    this.x = x; this.y = y; this.z = z; this.h = h; this.vx = this.vy = this.vz = 0; this.w = 0; this.steer = 0; this.nitro = 1; this.thr = 0; this.spd = 0; this.fpa = 0; this.rollA = 0; this.pitchT = 0; this.rollT = 0; this.pitchV = 0; this.rollV = 0; this.rotor = 0;
    this.pos = V3(x, y, z); this.vel = V3(); this.ctl = { up: false, down: false, steer: 0, hb: false, boost: false };
    this.wrecked = false; this.wreck = false; this.disposed = false; this.wt = 0;
    Object.assign(this, { wheels: [], steerP: [], meshes: {}, detached: {}, blown: 0, hop: 0, air: false, flipped: false, shattered: false, touched: false, fireT: 0, vr: 0, yawRate: 0, pitch: 0, roll: 0, tp: {}, own: [], ai: null });
    // your avatar sits at the controls (the same seat system the cars use): x, y, z of the seat and how high the cabin roof is
    const st = { heli: [0.36, 1.3, 0.75, 2.4], plane: [0, 1.15, 0.3, 2.3], jet: [0, 1.25, 1.9, 2.45], boat: [0.5, 1.6, -0.45, 9], jetski: [0, 1.35, -0.3, 9] }[spec.shape];
    this.dummy = new THREE.Group(); this.dummy.position.set(st[0], st[1], st[2]); m.root.add(this.dummy);
    Object.assign(this.dummy.userData, { T: { h: st[3], body: 'craft' }, tp: { seat: { x: st[0], y: st[1], z: st[2] } }, sil: [] });
    this.box = new THREE.Box3(); this.box.car = this; const W = World.cur; W.scene.add(this.root); W.boxes.push(this.box); W.grid.dyn.push(this.box);
    this.sync(0);
  }
  get yaw() { return this.h; } set yaw(v) { this.h = v; }
  get speed() { return Math.hypot(this.vx, this.vz); }
  get vf() { return this.vF || 0; }
  get crashed() { return this.wrecked; }
  fwd(out = V3()) { return out.set(Math.sin(this.h), 0, Math.cos(this.h)); }
  right(out = V3()) { return out.set(-Math.cos(this.h), 0, Math.sin(this.h)); }
  local(p) { const dx = p.x - this.pos.x, dz = p.z - this.pos.z, c = Math.cos(this.h), s = Math.sin(this.h); return { x: dx * c - dz * s, z: dx * s + dz * c }; }
  toWorld(lx, lz, y = 0) { const c = Math.cos(this.h), s = Math.sin(this.h); return V3(this.x + lx * c + lz * s, this.y + y, this.z - lx * s + lz * c); }
  contains(p, pad = 0) { const l = this.local(p); return Math.abs(l.x) < this.T.w / 2 + pad && Math.abs(l.z) < this.T.len / 2 + pad; }
  setRider() { }
  hit(dmg, p, o = {}) { if (this.wrecked) return; this.hp = Math.max(0, this.hp - dmg * 0.02); if (this.hp <= 0) Fly.crash(this, 'Engine destroyed', this.S.craft === 'boat'); }
  sync(dt) {
    this.pos.set(this.x, this.y, this.z); this.vel.set(this.vx, this.vy, this.vz);
    const k = 1 - Math.exp(-(this.S.craft === 'boat' ? 5 : 3.5) * dt); this.pitchV = this.wrecked ? this.pitchT : lerp(this.pitchV, this.pitchT, k); this.rollV = this.wrecked ? this.rollT : lerp(this.rollV, this.rollT, k);
    this.root.position.copy(this.pos); this.root.rotation.set(this.pitchV, this.h, this.rollV);
    const c = Math.abs(Math.cos(this.h)), s = Math.abs(Math.sin(this.h)), ex = c * this.T.w / 2 + s * this.T.len / 2, ez = s * this.T.w / 2 + c * this.T.len / 2;
    this.box.min.set(this.x - ex, this.y, this.z - ez); this.box.max.set(this.x + ex, this.y + this.T.h, this.z + ez);
    this.visual(dt);
  }
  visual(dt) {
    const m = this.m, p = this, pil = Fly.cur === this;
    if (m.rotor) { m.rotor.rotation.y += dt * p.rotor * 32; if (m.rotor2) m.rotor2.rotation.x += dt * p.rotor * 45; if (m.blur && !p.wrecked) m.blur.material.opacity = Math.max(0, p.rotor - 0.4) * 0.3; }
    if (m.prop) { const sp = p.thr * 0.85 + p.spd / 90; m.prop.rotation.z += dt * sp * 60; if (m.blur && !p.wrecked) m.blur.material.opacity = clamp(sp, 0, 1) * 0.32; }
    if (m.nozzle) m.nozzle.material.opacity = p.wrecked ? 0 : clamp(p.thr * 1.2 - 0.1, 0, 1);
    if (!p.wrecked) {
      if (m.ail) for (const a of m.ail) a.g.rotation.x = a.s * p.rollT * 0.45;
      if (m.elev) { const pin = pil ? (p.ctl.hb ? 1 : p.ctl.boost ? -1 : 0) : 0; for (const e of m.elev) e.rotation.x = lerp(e.rotation.x, pin * 0.32, 0.2); }
      if (m.rud) { const st = pil ? p.ctl.steer : 0; for (const r of m.rud) r.rotation.y = lerp(r.rotation.y, st * 0.32, 0.2); }
    }
    if (m.beacon) m.beacon.visible = !p.wrecked && Math.floor(performance.now() / 600) % 2 === 0;
  }
  burn() { if (!this._bm) this._bm = new THREE.MeshStandardMaterial({ color: '#1c1b1a', roughness: 0.95, metalness: 0.1 }); this.m.group.traverse(o => { if (o.isMesh) { if (o.material && o.material.transparent && o.material.depthWrite === false) { o.visible = false; return; } o.material = this._bm; } }); }
  dispose() {
    this.disposed = true; if (typeof Seat !== 'undefined') { Seat.clear(this.dummy); Seat.clear(this.dummy, 'pas'); } const W = World.cur; if (this.root.parent) this.root.parent.remove(this.root);
    if (W) { let i = W.boxes.indexOf(this.box); if (i >= 0) W.boxes.splice(i, 1); i = W.grid.dyn.indexOf(this.box); if (i >= 0) W.grid.dyn.splice(i, 1); }
    this.root.traverse(o => { if (o.isMesh && o.geometry) o.geometry.dispose(); });
  }
}
/* ---------- OpenCity's handling ---------- */
const FlyPhys = {
  heli(v, dt, pil) {
    const c = v.ctl, s = v.spec;
    v.rotor = clamp(v.rotor + (pil ? dt / 1.4 : -dt / 5), 0, 1);
    const sur = FlyEnv.surf(v.x, v.z, v.y), onG = v.y <= sur.y + 0.06, lift = pil && v.rotor > 0.8;
    const fx = Math.sin(v.h), fz = Math.cos(v.h), rx = -fz, rz = fx;
    let vF = v.vx * fx + v.vz * fz, vR = v.vx * rx + v.vz * rz;
    const yin = pil ? c.steer : 0; v.w = lerp(v.w || 0, -yin * 1.55, 1 - Math.exp(-4 * dt)); if (!onG || lift) v.h += v.w * dt;
    const fwd = lift ? (c.up ? 1 : c.down ? -0.45 : 0) : 0;
    if (!onG) { vF += (fwd * s.top - vF) * Math.min(1, dt * (fwd ? 0.55 : 0.4)); vR *= Math.exp(-1.8 * dt); } else { vF *= Math.exp(-5 * dt); vR *= Math.exp(-5 * dt); }
    if (lift) { const tvy = c.hb ? 12 : c.boost ? -10 : 0; v.vy += (tvy - v.vy) * Math.min(1, dt * 2.2); } else v.vy -= 9.8 * (1 - v.rotor * 0.85) * dt;
    if (onG && v.vy < 0) v.vy = 0;
    v.vx = fx * vF + rx * vR; v.vz = fz * vF + rz * vR;
    const px = v.x, pz = v.z; v.x += v.vx * dt; v.z += v.vz * dt; v.y += v.vy * dt;
    if (v.y > Fly.MAXALT) { v.y = Fly.MAXALT; v.vy = Math.min(0, v.vy); }
    if (!onG && (FlyEnv.solid(v.x, v.y + 1.4, v.z) || FlyEnv.solid(v.x + fx * 3.2, v.y + 1.4, v.z + fz * 3.2) || FlyEnv.solid(v.x - fx * 4.5, v.y + 1.8, v.z - fz * 4.5))) {
      const sp = Math.hypot(v.vx, v.vz); if (sp > 16) { v.x = px; v.z = pz; v.vx *= -0.15; v.vz *= -0.15; Fly.crash(v, 'You crashed'); return; }
      v.x = px; v.z = pz; v.vx *= -0.4; v.vz *= -0.4; if (pil) { OpenWorld.shake(0.5); Fly.thump(8); v.hp = Math.max(1, v.hp - sp * 1.5); }
    }
    const s2 = FlyEnv.surf(v.x, v.z, v.y + 1.2);
    if (v.y <= s2.y) {
      if (s2.water) { Fly.crash(v, 'Splashdown', true); return; }
      if (v.vy < -11) { Fly.crash(v, 'Hard landing'); return; }
      if (Math.hypot(v.vx, v.vz) > 18 && v.y > s2.y - 1) { Fly.crash(v, 'You crashed'); return; }
      if (v.vy < -4 && pil) { Fly.thump(-v.vy * 1.5); OpenWorld.shake(0.4); }
      v.y = s2.y; v.vy = Math.max(0, v.vy);
    }
    v.vF = vF; v.vR = vR; const air = v.y > s2.y + 0.1;
    v.pitchT = air ? clamp(vF / s.top, -0.6, 1) * 0.26 + (pil && c.up ? 0.05 : pil && c.down ? -0.05 : 0) : 0;
    v.rollT = air ? clamp(-yin * 0.16 + vR * 0.02, -0.35, 0.35) : 0;
  },
  plane(v, dt, pil) {
    const c = v.ctl, s = v.spec, jet = !!v.S.jet;
    const sur = FlyEnv.surf(v.x, v.z, v.y), onG = v.y <= sur.y + 0.06;
    v.thr = clamp(v.thr + (pil ? (c.up ? 0.5 : c.down ? -0.7 : 0) : -0.5) * dt, 0, 1);
    let spd = v.spd || 0; const top = s.top;
    spd += (v.thr * top - spd) * dt * (jet ? 0.42 : 0.3);
    if (!onG) spd -= Math.sin(v.fpa || 0) * 9.8 * dt * 0.7;
    if (onG) { if (pil && c.down && v.thr < 0.05) spd = Math.max(0, spd - 16 * dt); else if (v.thr < 0.05) spd = Math.max(0, spd - 3 * dt); }
    spd = Math.max(0, spd);
    const TO = jet ? 38 : 27, stall = jet ? 30 : 20, pin = pil ? (c.hb ? 1 : c.boost ? -1 : 0) : 0;
    if (onG) { v.fpa = 0; if (pin > 0 && spd > TO) { v.fpa = 0.14; v.y = sur.y + 0.15; if (!v.toTip) { v.toTip = true; Fly.tip('Airborne! Space climbs, Shift dives'); } } }
    else {
      v.fpa = (v.fpa || 0) + pin * dt * (jet ? 1.05 : 0.8); if (!pin) v.fpa *= Math.exp(-0.7 * dt);
      if (spd < stall) v.fpa -= (1 - spd / stall) * dt * 1.5;
      v.fpa = clamp(v.fpa, -1.15, 0.9);
    }
    const steer = pil ? c.steer : 0;
    if (onG) { v.rollA = lerp(v.rollA, 0, 1 - Math.exp(-6 * dt)); v.h -= steer * dt * 1.0 * clamp(spd / 8, 0, 1) * (spd > 22 ? 0.45 : 1); }
    else { v.rollA = lerp(v.rollA, steer * (jet ? 1.15 : 0.9), 1 - Math.exp(-(jet ? 4.2 : 2.8) * dt)); v.h -= v.rollA * dt * (jet ? 1.05 : 0.8) * clamp(spd / stall, 0.35, 1.2); }
    const ch = Math.cos(v.fpa || 0), fx = Math.sin(v.h), fz = Math.cos(v.h);
    v.vx = fx * spd * ch; v.vz = fz * spd * ch; v.vy = onG ? 0 : spd * Math.sin(v.fpa || 0);
    const px = v.x, pz = v.z; v.x += v.vx * dt; v.z += v.vz * dt; v.y += v.vy * dt;
    if (v.y > Fly.MAXALT) { v.y = Fly.MAXALT; if (v.fpa > 0) v.fpa = 0; }
    const L = v.S.L * 0.5;
    if (FlyEnv.solid(v.x + fx * L, v.y + 1.2, v.z + fz * L) || FlyEnv.solid(v.x, v.y + 1.2, v.z)) {
      if (spd > 12 || !onG) { v.x = px; v.z = pz; v.vx *= -0.15; v.vz *= -0.15; v.vy = Math.min(0, v.vy); Fly.crash(v, 'You crashed'); return; }
      v.x = px; v.z = pz; spd = 0;
    }
    const s2 = FlyEnv.surf(v.x, v.z, v.y + 1);
    if (v.y <= s2.y) {
      if (s2.water && (spd > 3 || !onG)) { Fly.crash(v, 'Splashdown', true); return; }
      if (!onG) { if (v.vy < -9 || Math.abs(v.rollA) > 0.65) { Fly.crash(v, 'Rough landing'); return; } if (pil) { Fly.thump(5); if (spd > 15 && !v.landTip) { v.landTip = true; Fly.tip('Touchdown. Nice landing'); } } }
      v.y = s2.y; v.fpa = Math.max(0, v.fpa || 0); if (v.fpa > 0 && spd < TO) v.fpa = 0;
    }
    v.spd = spd; v.vF = spd; v.vR = 0; v.pitchT = -(v.fpa || 0); v.rollT = v.rollA || 0;
  },
  boat(v, dt, pil) {
    const c = v.ctl, s = v.spec, fx = Math.sin(v.h), fz = Math.cos(v.h), rx = -fz, rz = fx, ski = !!v.S.rider;
    let vF = v.vx * fx + v.vz * fz, vR = v.vx * rx + v.vz * rz;
    v.steer += ((pil ? c.steer : 0) - v.steer) * Math.min(1, dt * 5);
    const boost = pil && c.boost && v.nitro > 0.02 && c.up;
    if (pil) { if (boost) v.nitro = Math.max(0, v.nitro - dt * 0.3); else v.nitro = Math.min(1, v.nitro + dt * 0.02); }
    const top = s.top * (boost ? 1.28 : 1), acc = s.acc * (boost ? 1.7 : 1);
    if (pil && c.up) { vF += acc * dt * Math.max(0, 1 - (vF / top) * (vF / top)); if (vF > top) vF -= (vF - top) * dt * 1.5; }
    else if (pil && c.down) { if (vF > 0.5) vF -= acc * 1.3 * dt; else vF = Math.max(-7, vF - acc * 0.5 * dt); }
    vF *= Math.exp(-(pil && (c.up || c.down) ? 0.12 : 0.45) * dt); vR *= Math.exp(-(s.grip || 2.5) * dt);
    const ph = v.h, turn = v.steer * (ski ? 2.1 : 1.6) * clamp(Math.abs(vF) / 7, 0, 1) * (vF < -0.2 ? -1 : 1); v.h -= turn * dt;
    v.vx = fx * vF + rx * vR; v.vz = fz * vF + rz * vR;
    const px = v.x, pz = v.z; v.x += v.vx * dt; v.z += v.vz * dt;
    const nfx = Math.sin(v.h), nfz = Math.cos(v.h), hl = v.S.L * 0.46, wet = (x, z) => FlyEnv.water(x, z) != null && !FlyEnv.solid(x, SEA_Y + 0.6, z);
    if (!wet(v.x + nfx * hl, v.z + nfz * hl) || !wet(v.x - nfx * hl, v.z - nfz * hl) || !wet(v.x, v.z)) {
      const sp = Math.hypot(v.vx, v.vz); v.x = px; v.z = pz; v.h = ph;
      const fv = v.vx * Math.sin(v.h) + v.vz * Math.cos(v.h); v.vx = -Math.sin(v.h) * fv * 0.25; v.vz = -Math.cos(v.h) * fv * 0.25;
      if (pil && sp > 5) { Fly.thump(sp * 0.8); OpenWorld.shake(0.35); v.hp = Math.max(1, v.hp - sp * 0.5); }
    }
    const t = performance.now() * 0.001, w = FlyEnv.water(v.x, v.z);
    v.y = (w != null ? w : SEA_Y) + 0.04 + Math.sin(t * 2.1 + v.x * 0.13) * 0.045 * (1 + Math.min(1, Math.abs(vF) / 10));
    v.vF = vF; v.vR = vR; v.vy = 0;
    const k = clamp(Math.abs(vF) / top, 0, 1); v.boosting = boost;
    v.pitchT = -(k * 0.09 + (boost ? 0.03 : 0)) + Math.sin(t * 3.1 + v.z * 0.2) * 0.012 * (1 + k * 2);
    v.rollT = v.steer * k * (ski ? 0.32 : 0.14) + Math.sin(t * 2.3 + v.x * 0.2) * 0.015;
  },
  wreck(v, dt) {
    v.wt += dt;
    if (v.sinkT != null) { v.sinkT += dt; v.y -= dt * 0.6; v.vx = v.vz = 0; return; }
    const s = FlyEnv.surf(v.x, v.z, v.y);
    if (v.y > s.y + 0.05) { v.vy -= 20 * dt; const ox = v.x, oz = v.z; v.x += v.vx * dt; v.z += v.vz * dt; if (FlyEnv.solid(v.x, v.y, v.z)) { v.x = ox; v.z = oz; v.vx = v.vz = 0; } v.y += v.vy * dt; v.rollT += dt * 0.8; v.pitchT += dt * 0.3; if (v.y <= s.y) { v.y = s.y; if (s.water) v.sinkT = 0; else if (v.vy < -12) Fly.boom(v, 9); v.vy = 0; v.vx = v.vz = 0; } }
    else { v.vx *= Math.exp(-4 * dt); v.vz *= Math.exp(-4 * dt); v.x += v.vx * dt; v.z += v.vz * dt; }
    if (v.wt < 25 && Math.random() < dt * 5 && typeof FX !== 'undefined' && FX.puff) FX.puff(V3(v.x, v.y + 1, v.z), '#2a2725', 2, 1.8);
  }
};
/* debris, Stands and thrown things treat aircraft like cars: anything a car can do that they can't is simply ignored */
Craft.prototype.circles = Car.prototype.circles; Craft.prototype.groundAt = Car.prototype.groundAt;
for (const k of Object.getOwnPropertyNames(Car.prototype)) if (!(k in Craft.prototype) && typeof Object.getOwnPropertyDescriptor(Car.prototype, k).value === 'function') Craft.prototype[k] = function () { };
/* ---------- flying it ---------- */
const Fly = {
  MAXALT: 420, list: [], cur: null, chute: false, t: 0,
  /* where they wait: planes on the airport apron, helicopters at the beach and the NAZA lawn, boats by the pier */
  spots: [
    ['skylark', -590, 0, 165, Math.PI / 2], ['falcon', -590, 0, 179, Math.PI / 2],
    ['hummingbird', -135, 0, 117, -Math.PI / 2], ['kestrel', 305, 0, 85, -Math.PI / 2],
    ['riptide', -33, 0, 150, 0], ['wavedart', -47, 0, 150, 0]
  ],
  add(id, x, y, z, h) { const s = OCCraft.SHAPES[OCCraft.CRAFTS[id].shape]; if (s.craft === 'boat') { const w = FlyEnv.water(x, z); y = w != null ? w : SEA_Y; } else y = FlyEnv.surf(x, z, 3).y; const c = new Craft(id, x, y, z, h); this.list.push(c); return c; },
  populate() {
    this.clear(); for (const [id, x, y, z, h] of this.spots) this.add(id, x, y, z, h);
    const W = World.cur; if (W && W.map && W.map.pois) for (const [id, x, , z] of this.spots) { const s = OCCraft.CRAFTS[id]; W.map.pois.push({ x, z, label: s.kind.toUpperCase(), color: s.shape === 'boat' || s.shape === 'jetski' ? '#6fc3ff' : '#ffd36b', icon: 'star', craft: true }); }
  },
  clear() { if (this.cur) this.leave('land', true); for (const c of this.list) c.dispose(); this.list = []; this.chute = false; this.dropChute(); },
  near(p) { let best = null, bd = 3.2; for (const c of this.list) { if (c.wrecked) continue; const l = c.local(p), ex = Math.max(0, Math.abs(l.x) - c.T.w / 2 - (c.S.craft === 'plane' ? 1.5 : 0)), ez = Math.max(0, Math.abs(l.z) - c.T.len / 2), d = Math.hypot(ex, ez); if (d < bd && Math.abs(p.y - c.y) < 3) { bd = d; best = c; } } return best; },
  tip(t) { UI.toast(t, '', 2600); },
  thump(k) { Sfx.noise({ type: 'lowpass', freq: 160, gain: clamp(k * 0.05, 0.05, 0.5), dur: 0.25 }); },
  boom(v, r) { const p = V3(v.x, Math.max(0.5, v.y), v.z); FX.explosion(p, r * 0.7); Sfx.boom(p); if (OpenWorld.blast) OpenWorld.blast(V3(p.x, Math.max(1, p.y), p.z), r, 220, false, null); },
  /* ---------- in and out ---------- */
  enter(c) {
    const O = OpenWorld; if (O.car || c.wrecked) return;
    this.cur = c; c.driver = 'player'; c.parkBrake = false; O.car = c; O.junction = null; c.box.noBullet = true;
    Player.holster(true); if (typeof StandCtl !== 'undefined') StandCtl.desummon(true); R.vmOn = false; Player.camLock = true; Player.vel.set(0, 0, 0);
    this.camH = c.h; this.camOff = 0; this.camPitch = 0.12; this.camIdle = 0; this.nf = [R.camera.near, R.camera.far]; R.camera.near = 0.3; R.camera.far = 4000; R.camera.updateProjectionMatrix();
    HUD.show({ vitals: true, ammo: false, hotbar: false, xhair: false, stand: false });
    OWHud.driving(c); this.hud(true); this.audio(true);
    const S = c.S.craft; UI.toast(c.spec.name, S === 'heli' ? 'Space climbs, Shift descends. W to go.' : S === 'plane' ? 'Hold W for throttle, then Space to take off.' : 'W to go, Shift to boost.', 4200);
  },
  leave(mode, quiet) {
    const O = OpenWorld, c = this.cur; if (!c) return; const W = O.W;
    c.driver = null; c.parkBrake = true; this.cur = null; O.car = null; if (typeof Seat !== 'undefined') { Seat.clear(c.dummy); Seat.clear(c.dummy, 'pas'); } c.box.noBullet = false; c.ctl = { up: false, down: false, steer: 0, hb: true, boost: false };
    R.camera.near = this.nf ? this.nf[0] : 0.05; R.camera.far = this.nf ? this.nf[1] : 600; R.camera.updateProjectionMatrix(); if (O.fov) R.setFov(O.fov);
    let p = c.toWorld(-(c.T.w / 2 + (c.S.craft === 'plane' ? 3.4 : 1.2)), 0.3, 0);
    if (mode === 'bail') { p.y = c.y - 1.5; Player.vel.set(c.vx * 0.25, 0, c.vz * 0.25); this.chute = true; this.dropChute(); }
    else if (mode === 'swim') { p.y = (FlyEnv.water(p.x, p.z) ?? SEA_Y) - 0.6; Player.vel.set(0, 0, 0); }
    else { p.y = FlyEnv.surf(p.x, p.z, c.y + 1).y; Player.vel.set(c.vx * 0.1, 0, c.vz * 0.1); }
    Player.pos.copy(p); Player.yaw = c.h + Math.PI; Player.pitch = -0.05; Player.camLock = false; Player.onGround = mode !== 'bail';
    HUD.show({ vitals: true, ammo: true, hotbar: true, xhair: true, stand: !!(typeof StandCtl !== 'undefined' && StandCtl.id) });
    OWHud.driving(null); HUD.hotbar(); this.hud(false); this.audio(false);
    if (!quiet) Sfx.noise({ type: 'lowpass', freq: 300, gain: 0.35, dur: 0.1 });
  },
  tryLeave() {
    const c = this.cur; if (!c) return;
    const alt = c.y - FlyEnv.surf(c.x, c.z, c.y).y;
    if (c.S.craft === 'boat') { if (c.speed > 6) { this.tip('Slow down first'); return; } const sh = this.shore(c); if (sh) { this.leave('land'); Player.pos.copy(sh); } else this.leave('swim'); return; }
    if (alt > 4) { this.leave('bail'); UI.toast('Bailed out', 'Parachute open. Steer with WASD.', 3000); return; }
    if (c.speed > 7) { this.tip('Land and stop before getting out'); return; }
    this.leave('land');
  },
  shore(c) {
    let best = null, bd = 10;
    for (let r = 2.5; r <= 10; r += 1.5) for (let k = 0; k < 20; k++) { const a = k / 20 * TAU, px = c.x + Math.cos(a) * r, pz = c.z + Math.sin(a) * r; if (FlyEnv.water(px, pz) != null) continue; const s = FlyEnv.surf(px, pz, c.y + 2); if (s.water || FlyEnv.solid(px, s.y + 1, pz)) continue; if (r < bd) { bd = r; best = V3(px, s.y, pz); } }
    return best;
  },
  crash(v, why, water) {
    if (v.wrecked) return; v.wrecked = true; v.wreck = true; v.wt = 0;
    const mine = this.cur === v, alt = v.y - FlyEnv.surf(v.x, v.z, v.y).y;
    if (mine) {
      if (alt > 9 && !water) { this.leave('bail'); UI.toast(why, 'You bailed out. Parachute open.', 3200); }
      else { this.leave(water ? 'swim' : 'land'); UI.toast(why, water ? 'Your ride sank. Swim for it.' : 'You were thrown clear.', 3200); Player.damage(water ? 15 : 45, V3(v.x, v.y, v.z)); }
    }
    if (water) { v.sinkT = 0; if (typeof FX !== 'undefined') FX.particles(V3(v.x, SEA_Y + 0.5, v.z), 40, FX.geo.drop, FX.mat('#cfe8f0'), 1.2, 7, 6); Sfx.noise({ type: 'lowpass', freq: 500, gain: 0.4, dur: 1 }); }
    else { const hp = Player.hp; this.boom(v, 11); v.burn(); if (mine && alt > 9 && Player.hp < hp) Player.hp = Math.max(Player.hp, hp - 15); }
  },
  /* ---------- every frame while you're at the controls ---------- */
  drive(dt) {
    const c = this.cur; if (!c) return; const on = Player.enabled && !OpenWorld.downing, I = Input;
    const k = c.ctl; k.up = on && (I.held('KeyW') || I.held('ArrowUp')); k.down = on && (I.held('KeyS') || I.held('ArrowDown'));
    k.steer = on ? ((I.held('KeyD') || I.held('ArrowRight')) ? 1 : 0) - ((I.held('KeyA') || I.held('ArrowLeft')) ? 1 : 0) : 0; k.hb = on && I.held('Space'); k.boost = on && (I.held('ShiftLeft') || I.held('ShiftRight'));
    const n = Math.max(1, Math.ceil(dt / 0.02)); for (let i = 0; i < n && this.cur === c && !c.wrecked; i++) this.step(c, dt / n, true);
    if (this.cur !== c) return;
    c.sync(dt); Player.pos.set(c.x, c.y, c.z); Player.vel.copy(c.vel);
    this.camera(dt, c);
    if (on && I.pressed('KeyE')) this.tryLeave();
  },
  step(c, dt, pil) { if (c.wrecked) FlyPhys.wreck(c, dt); else if (c.S.craft === 'heli') FlyPhys.heli(c, dt, pil); else if (c.S.craft === 'plane') FlyPhys.plane(c, dt, pil); else FlyPhys.boat(c, dt, pil); },
  camera(dt, p) {
    const S = p.S, boat = S.craft === 'boat', m = Input.mouse, sens = (Save.data.settings && Save.data.settings.sens) || 1;
    if (Player.enabled) { this.camOff -= m.dx * 0.0032 * sens; this.camPitch = clamp(this.camPitch + m.dy * 0.0022 * sens, -0.5, 1.1); }
    if (Math.abs(m.dx) + Math.abs(m.dy) < 0.5) this.camIdle += dt; else this.camIdle = 0;
    if (this.camIdle > 1.2) { this.camOff = damp(this.camOff, 0, 2.2, dt); this.camPitch = damp(this.camPitch, 0.12, 1.6, dt); }
    this.camH = dampAngle(this.camH, p.h, boat ? 3 : 2.6, dt);
    const yaw = this.camH + this.camOff, d = (boat ? (S.rider ? 6.4 : 10.5) : S.craft === 'heli' ? 15 : S.jet ? 21 : 16.5) + (boat ? 0 : clamp(p.speed / 40, 0, 1) * 3);
    const hh = (boat ? (S.rider ? 2.3 : 3.6) : S.craft === 'heli' ? 4.6 : 4.0) + this.camPitch * d * 0.7;
    const pit = S.craft === 'plane' ? clamp(-(p.pitchV || 0), -0.6, 0.6) * 0.8 : 0, fx = Math.sin(yaw), fz = Math.cos(yaw), ch = Math.cos(pit), sh = Math.sin(pit);
    let cy = p.y + hh - d * sh; const cx = p.x - fx * d * ch, cz = p.z - fz * d * ch, g = FlyEnv.surf(cx, cz, cy).y; cy = Math.max(cy, g + 1.2);
    R.camera.position.set(cx, cy, cz); R.camera.lookAt(p.x + fx * 7 * ch, p.y + (boat ? 1.1 : 1.8) + 7 * sh, p.z + fz * 7 * ch);
    if (S.craft === 'plane') R.camera.rotateZ(-(p.rollV || 0) * 0.22);
    const want = (OpenWorld.fov || 75) + Math.min(16, p.speed * 0.2); if (Math.abs(R.camera.fov - want) > 0.3) R.setFov(damp(R.camera.fov, want, 3, dt));
  },
  /* ---------- everything else, every frame ---------- */
  update(dt) {
    this.t += dt;
    for (const c of this.list) { if (c === this.cur) continue; if (c.wrecked || c.speed > 0.05 || c.S.craft === 'boat' || c.y > c.home.y + 0.1) { this.step(c, dt, false); c.sync(dt); } else if (c.rotor > 0) { c.rotor = Math.max(0, c.rotor - dt / 5); c.visual(dt); } }
    // a burnt-out one is replaced at its spot once you're out of sight
    for (let i = this.list.length - 1; i >= 0; i--) { const c = this.list[i]; if ((c.wrecked && c.wt > 25) && Player.pos.distanceTo(c.pos) > 120) { c.dispose(); this.list.splice(i, 1); const H = c.home; if (!this.list.some(o => Math.hypot(o.x - H.x, o.z - H.z) < 12)) this.list.push(new Craft(c.spec.id, H.x, H.y, H.z, H.h)); } }
    if (this.chute) this.chuteTick(dt);
    if (this.cur) this.hudTick();
  },
  /* ---------- parachute ---------- */
  chuteTick(dt) {
    const P = Player;
    if (!this.cm) {
      const g = new THREE.Group(), can = new THREE.Mesh(new THREE.SphereGeometry(3.2, 20, 10, 0, TAU, 0, Math.PI / 2.4), new THREE.MeshStandardMaterial({ color: '#e8432e', side: THREE.DoubleSide, roughness: 0.8 })); can.scale.y = 0.6; can.position.y = 5.2; g.add(can);
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, geo = new THREE.BufferGeometry().setFromPoints([V3(0, 1.2, 0), V3(Math.cos(a) * 3, 5.4, Math.sin(a) * 3)]); g.add(new THREE.Line(geo, new THREE.LineBasicMaterial({ color: '#222' }))); }
      World.cur.scene.add(g); this.cm = g;
    }
    P.vel.y = Math.max(P.vel.y, -5.5); this.cm.position.copy(P.pos); this.cm.rotation.y = P.yaw;
    if (P.onGround || (typeof Sea !== 'undefined' && Sea.swimming) || this.cur) { this.chute = false; this.dropChute(); }
  },
  dropChute() { if (this.cm) { this.cm.parent && this.cm.parent.remove(this.cm); this.cm = null; } },
  /* ---------- the panel at the bottom right: altitude and throttle ---------- */
  hud(on) {
    if (!this.el) {
      const st = document.createElement('style'); st.textContent = '#ocFly{position:fixed;right:max(18px,env(safe-area-inset-right,0px));bottom:118px;z-index:12;display:flex;gap:18px;align-items:flex-end;color:#fff;text-shadow:0 2px 4px #000;font-family:var(--body,Inter,sans-serif);pointer-events:none}#ocFly[hidden]{display:none}#ocFly .b{text-align:center}#ocFly .b b{display:block;font-size:26px;font-weight:900;font-variant-numeric:tabular-nums;line-height:1}#ocFly .b span{font-size:11px;letter-spacing:.14em;color:#ffe9b8}#ocFly .th{width:12px;height:54px;border-radius:6px;background:#0008;overflow:hidden;position:relative}#ocFly .th i{position:absolute;left:0;right:0;bottom:0;background:#9be08f;height:var(--t,0%)}#ocFly .k{font-size:12px;color:#cfc8b8;max-width:360px}';
      document.head.append(st); this.el = h('div', { id: 'ocFly' }); this.el.innerHTML = '<div class="b"><b class="alt">0</b><span>FT</span></div><div class="th"><i></i></div>'; document.body.append(this.el);
    }
    this.el.hidden = !on;
  },
  hudTick() { const c = this.cur, alt = Math.max(0, c.y - (c.S.craft === 'boat' ? c.y : 0)); this.el.querySelector('.alt').textContent = Math.round((c.y - FlyEnv.surf(c.x, c.z, c.y).y) * 3.28); this.el.querySelector('.th i').style.setProperty('--t', Math.round((c.S.craft === 'plane' ? c.thr : c.S.craft === 'heli' ? c.rotor : clamp(c.speed / c.spec.top, 0, 1)) * 100) + '%'); },
  /* ---------- engine sound ---------- */
  audio(on) {
    if (!Sfx.ctx) return; const ctx = Sfx.ctx;
    if (on) {
      const c = this.cur, g = ctx.createGain(); g.gain.value = 0; g.connect(Sfx.master);
      const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = c.S.jet ? 1800 : 500;
      o1.type = 'sawtooth'; o2.type = 'square'; o1.connect(f); o2.connect(f); f.connect(g); o1.start(); o2.start();
      const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.type = 'square'; lg.gain.value = c.S.craft === 'heli' ? 0.6 : 0; lfo.connect(lg); lg.connect(g.gain); lfo.start();
      this.snd = { g, o1, o2, lfo, f };
    } else if (this.snd) { const s = this.snd; this.snd = null; s.g.gain.cancelScheduledValues(0); s.g.gain.setTargetAtTime(0, ctx.currentTime, 0.2); setTimeout(() => { try { s.o1.stop(); s.o2.stop(); s.lfo.stop(); s.g.disconnect(); } catch (e) { } }, 900); }
  },
  audioTick() {
    const s = this.snd, c = this.cur; if (!s || !c) return; const t = Sfx.ctx.currentTime, S = c.S.craft;
    const p = S === 'heli' ? c.rotor : S === 'plane' ? 0.2 + c.thr * 0.6 + c.spd / c.spec.top * 0.3 : 0.2 + clamp(c.speed / c.spec.top, 0, 1) * 0.8;
    const base = S === 'heli' ? 28 : c.S.jet ? 90 : S === 'plane' ? 55 : 45;
    s.o1.frequency.setTargetAtTime(base * (0.8 + p * 1.4), t, 0.1); s.o2.frequency.setTargetAtTime(base * (0.4 + p * 0.7), t, 0.1); s.lfo.frequency.setTargetAtTime(6 + p * 6, t, 0.1);
    s.g.gain.setTargetAtTime((S === 'heli' ? 0.05 : 0.07) * (0.3 + p * 0.7), t, 0.15);
  }
};
/* ---------- wire it into the open world ---------- */
{
  const KEYS = { heli: 'W/S fly · A/D turn · Space up · Shift down · E get out', plane: 'W/S throttle · A/D bank · Space climb · Shift dive · E get out', boat: 'W/S throttle · A/D steer · Shift boost · E hop off' };
  const dr = OWHud.driving; OWHud.driving = function (c) { const r = dr.apply(this, arguments); if (c && c.isCraft) { const k = this.speedEl && $('.keys', this.speedEl); if (k) k.textContent = KEYS[c.S.craft]; } return r; };
  const du = OpenWorld.driveUpdate; OpenWorld.driveUpdate = function (dt) { if (this.car && this.car.isCraft) { if (typeof TS !== 'undefined' && TS.frozen && !TS.mover()) return; Fly.drive(dt); Fly.audioTick(); return; } return du.apply(this, arguments); };
  const ex = OpenWorld.exitCar; OpenWorld.exitCar = function (force) { if (this.car && this.car.isCraft) { if (force) { const c = this.car; if (Fly.cur === c && c.y - FlyEnv.surf(c.x, c.z, c.y).y > 6) Fly.leave('bail', true); else Fly.leave('land', true); } else Fly.tryLeave(); return; } return ex.apply(this, arguments); };
  const fo = OpenWorld.footOptions; OpenWorld.footOptions = function () { if (!Player.enabled || Fly.chute) return fo.apply(this, arguments); const c = Fly.near(Player.pos); if (c) return { id: 'fly' + c.id, text: (c.S.craft === 'boat' ? 'Hop on the ' : 'Fly the ') + c.spec.name, fn: () => Fly.enter(c) }; return fo.apply(this, arguments); };
  const co = OpenWorld.carOptions; OpenWorld.carOptions = function () { if (this.car && this.car.isCraft) return null; return co.apply(this, arguments); };
  const up = OpenWorld.update; OpenWorld.update = function (dt) { const r = up.apply(this, arguments); if (Game.mode === this && this.W) { try { if (Fly.W !== this.W) { Fly.W = this.W; Fly.populate(); } Fly.update(dt); } catch (e) { if (!Fly._w) { Fly._w = true; console.error(e); } } } return r; };
  const xt = OpenWorld.exit; OpenWorld.exit = function () { Fly.clear(); Fly.W = null; return xt.apply(this, arguments); };
}
