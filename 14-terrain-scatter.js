/* ---------------------- TERRAIN ---------------------- */
const sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const TPAR={earth:{A:115,l:3400,oct:6,ocean:1},mars:{A:210,l:3800,oct:6,crat:.9},moon:{A:130,l:3200,oct:6,crat:1.2},mercury:{A:130,l:3200,oct:6,crat:1},venus:{A:150,l:3800,oct:5},io:{A:230,l:2600,oct:6},europa:{A:45,l:3200,oct:5,ridge:1},ganymede:{A:110,l:3200,oct:6,crat:.8},callisto:{A:100,l:3200,oct:6,crat:1.3},titan:{A:120,l:3200,oct:5},triton:{A:80,l:3200,oct:5},pluto:{A:120,l:3200,oct:5},ceres:{A:80,l:2600,oct:5,crat:1}};
const _th=(a,b,c)=>{let h=Math.imul(a|0,374761393)^Math.imul(b|0,668265263)^Math.imul(c|0,2147483647);h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return(h>>>0)/4294967296};
function craterSum(px,py,pz,cr,seed){
 const C=650,ix=Math.floor(px/C),iy=Math.floor(py/C),iz=Math.floor(pz/C);let d=0;
 for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++){
  const cx=ix+a,cy=iy+b,cz=iz+c;if(_th(cx+seed,cy*7+3,cz*13+5)>.3*cr)continue;
  const r=C*(.12+.34*_th(cx,cy+seed,cz*3+1)),qx=(cx+_th(cx,cy,cz+seed))*C,qy=(cy+_th(cx+9,cy,cz))*C,qz=(cz+_th(cx,cy+9,cz+4))*C;
  const dd=Math.hypot(px-qx,py-qy,pz-qz)/r;
  if(dd<1)d+=r*.2*(1-dd*dd);else if(dd<1.3)d-=r*.05*(1-(dd-1)/.3)}
 return d}
/* height (>=0, game units) above the ground sphere for a unit direction in the planet's own frame */
function terrH(b,dx,dy,dz,raw){
 const p=TPAR[b.id];if(!p)return 0;
 if(b.id==='earth'&&V9E.ready)return V9E.terrH(b,dx,dy,dz,raw);
 const Rs=b.R,x=dx*Rs,y=dy*Rs,z=dz*Rs,l=p.l,sd=b._sd!==undefined?b._sd:(b._sd=(hashStr(b.id)%97)*3.1);
 const wq=fbm(x/(l*2.6)+sd+4.1,y/(l*2.6),z/(l*2.6),2)-.5,n=fbm(x/l+sd+wq*.9,y/l+wq*.7,z/l-wq*.8,p.oct);let m=clamp((n-.5)*2.7,-1,1);if(p.ridge)m=1-2*Math.abs(m);else{const rg=1-Math.abs(fbm(x/(l*.55)+sd+9,y/(l*.55),z/(l*.55),4)*2-1);m=clamp(m*.7+(rg*rg-.35)*.8,-1,1)}
 let h;
 if(p.ocean){const t=fbm(-dx*2.3+17.13,dy*2.3,dz*2.3,5),lm=clamp((t-.5)/.06,0,1),cf=clamp((t-.52)*2.2,0,1);h=lm*p.A*(.12+.88*cf)*(.4+.6*(.5+.5*m))}
 else h=p.A*(.45+.55*m);
 if(p.crat){h+=70*p.crat-craterSum(x,y,z,p.crat,sd|0);if(h<0)h=0}
 if(!p.ocean||h>0)h+=(fbm(x/24+sd,y/24,z/24,3)-.5)*6+(fbm(x/5,y/5,z/5,2)-.5)*1.2;
 if(h<0)h=0;
 if(!raw)h=applySpots(h,dx,dy,dz,Rs);
 return h}
/* flatten the ground around attached objects and sites; the launch pad is applied last so nothing can sink it */
function flatten(h,s,dx,dy,dz,Rs){const dt=dx*s.d.x+dy*s.d.y+dz*s.d.z;if(dt<=s.cosR)return h;const w=1-sstep(s.r0,s.r1,Math.acos(Math.min(1,dt))*Rs);return w>0?h+(s.h-h)*w:h}
function applySpots(h,dx,dy,dz,Rs){const sp=TERR.spots;for(let i=0;i<sp.length;i++)h=flatten(h,sp[i],dx,dy,dz,Rs);return TERR.pad?flatten(h,TERR.pad,dx,dy,dz,Rs):h}
function nearPad(d,units){const p=TERR.pad;return!!p&&TERR.b===earth&&d.x*p.d.x+d.y*p.d.y+d.z*p.d.z>Math.cos(units/earth.R)}
const _gv=new V3(),_gq=new THREE.Quaternion(),_gp=new V3(),_cr=new V3();
const TERR={on:false,b:null,G:null,lv:[],lift:0,spots:[],NLV:7,N:22,_padP0:null,
 gh(b,P){if(!this.on||b!==this.b)return 0;try{_gv.copy(P).sub(b.pos).applyQuaternion(_gq.copy(b.rotQ).invert());const l=_gv.length()||1;return this.lift+terrH(b,_gv.x/l,_gv.y/l,_gv.z/l)}catch(e){return 0}},
 mkSpot(b,d,r0,r1,h){return{d,r0,r1,h,cosR:Math.cos(Math.min(3.1,r1/b.R)),cos0:Math.cos(Math.min(3.1,r0/b.R))}},
 activate(b){
  this.b=b;this.lift=b.R*4e-4;this.on=true;this.spots=[];const k=SURF.k;
  if(!this.G)this.G=new THREE.Group();this.G.scale.setScalar(1/k);b.node.add(this.G);
  const map=b.mesh.material.map;if(map&&map.wrapS!==THREE.RepeatWrapping){map.wrapS=THREE.RepeatWrapping;map.needsUpdate=true}
  for(const e of ents){if(!(e.attach&&e.attach.body===b))continue;const d=e.attach.off.clone().normalize(),hh=terrH(b,d.x,d.y,d.z,true);
   this.spots.push(this.mkSpot(b,d,150,260,hh));e._lift=this.lift+hh;e._p0=e.node.position.clone();e.node.position.setLength(e._p0.length()+e._lift/k)}
  if(b===earth&&earth.padG&&earth.padOff){this._padP0=earth.padG.position.clone();this.pad=this.mkSpot(b,earth.padOff.clone().normalize(),300,900,10);this.spots.push(this.pad);earth.padG.position.setLength(this._padP0.length()+(this.lift+10)/k)}
  if(b===earth)INFRA.plan(b);
  this.lv.length=0;SCAT.key='';
  if(b===earth)INFRA.build(b)},
 off(){
  if(!this.on)return;this.on=false;
  for(const e of ents)if(e._p0){e.node.position.copy(e._p0);delete e._p0;delete e._lift}
  if(this._padP0&&earth.padG){earth.padG.position.copy(this._padP0);this._padP0=null}
  for(const l of this.lv){if(l.mesh){if(l.mesh.parent)l.mesh.parent.remove(l.mesh);l.mesh.geometry.dispose()}}this.lv.length=0;
  INFRA.clear();SCAT.clear();if(this.G&&this.G.parent)this.G.parent.remove(this.G);this.b=null;this.spots=[];this.pad=null},
 tmat(){const b=this.b,base=b.mesh.material;let m=b._tmat;if(!m){m=b._tmat=base.clone();m.vertexColors=true;if(b===earth)m.map=null;m.userData={det:true,detU:(base.userData||{}).detU};m.onBeforeCompile=base.onBeforeCompile;m.customProgramCacheKey=base.customProgramCacheKey;m.needsUpdate=true}if(b!==earth&&m.map!==base.map){m.map=base.map;m.bumpMap=base.bumpMap;m.needsUpdate=true}return m},
 mkLevel(){
  const N=this.N,W=2*N+1,g=new THREE.BufferGeometry();g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(W*W*3).fill(1),3));
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(W*W*3),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(W*W*2),2));
  const ix=new Uint16Array(2*N*2*N*6);let q=0;for(let j=0;j<2*N;j++)for(let i=0;i<2*N;i++){const a=j*W+i,b2=a+1,c=a+W,d=c+1;ix[q++]=a;ix[q++]=b2;ix[q++]=c;ix[q++]=b2;ix[q++]=d;ix[q++]=c}
  g.setIndex(new THREE.BufferAttribute(ix,1));
  const m=new THREE.Mesh(g,this.tmat());m.frustumCulled=false;this.G.add(m);return{mesh:m,key:''}},
 fill(lv,L,s,a,sg,ea,eb,cu,cv){
  const N=this.N,W=2*N+1,g=lv.mesh.geometry,pos=g.attributes.position.array,uv=g.attributes.uv.array,b=this.b,Rs=b.R,lift=this.lift;
  const D=L>0?.35*s:0,Dn=L<this.NLV-1?.35*s*2:-1,vec=[0,0,0];
  vec[a]=sg*Rs;vec[ea]=cu*s;vec[eb]=cv*s;let ln=Math.hypot(vec[0],vec[1],vec[2]);
  let u0=Math.atan2(vec[2]/ln,-vec[0]/ln)/TAU;u0=u0-Math.floor(u0);
  const hs=this._hs||(this._hs=new Float32Array(W*W)),ds=this._ds||(this._ds=new Float32Array(W*W));let q=0,t=0;
  for(let j=0;j<W;j++)for(let i=0;i<W;i++){
   vec[a]=sg*Rs;vec[ea]=(cu+i-N)*s;vec[eb]=(cv+j-N)*s;ln=Math.hypot(vec[0],vec[1],vec[2]);
   const dx=vec[0]/ln,dy=vec[1]/ln,dz=vec[2]/ln,h=lift+terrH(b,dx,dy,dz);hs[j*W+i]=h-lift;ds[j*W+i]=dy;
   const w=sstep(.72,1,Math.max(Math.abs(i-N),Math.abs(j-N))/N);
   const rad=Dn>=0?Rs+h-(D*(1-w)+Dn*w):Rs+(h-D)*(1-w);
   pos[q++]=dx*rad;pos[q++]=dy*rad;pos[q++]=dz*rad;
   let uu=Math.atan2(dz,-dx)/TAU;uu=uu-Math.floor(uu);let du=uu-u0;du-=Math.round(du);
   uv[t++]=u0+du;uv[t++]=1-Math.acos(clamp(dy,-1,1))/PI}
  g.attributes.position.needsUpdate=true;g.attributes.uv.needsUpdate=true;g.computeVertexNormals();
  {const nr=g.attributes.normal.array,cl=g.attributes.color.array,A=(TPAR[b.id]||{A:100}).A,snowy=(b===earth||b.id==='mars'||b.ice);let k=0;
   for(let v=0;v<W*W;v++,k+=3){const px=pos[k],py=pos[k+1],pz=pos[k+2],pl=Math.hypot(px,py,pz)||1,nd=(nr[k]*px+nr[k+1]*py+nr[k+2]*pz)/pl,hn=(pl-Rs)/A,sl=clamp((1-nd-.04)*5,0,1);
    let r=1-.36*sl,gc=1-.38*sl,bc=1-.42*sl;
    if(b===earth){const raw=this._hs[v],al=Math.abs(this._ds[v]),nz=fbm(px/90,py/90,pz/90,2),vr=.82+.36*nz;
     if(raw<.25){const dp=.5+.5*nz;r=.03+.03*dp;gc=.17+.12*dp;bc=.32+.2*dp}
     else{const dry=sstep(.2,.5,al)*(1-sstep(.5,.64,al))*sstep(.4,.62,nz);r=lerp(.11,.52,dry);gc=lerp(.31,.42,dry);bc=lerp(.09,.22,dry);
      const bch=clamp(1-raw/3.5,0,1);r=lerp(r,.62,bch);gc=lerp(gc,.57,bch);bc=lerp(bc,.4,bch);
      const rk=Math.max(sstep(.3,.55,hn),sl*.9);r=lerp(r,.4,rk);gc=lerp(gc,.37,rk);bc=lerp(bc,.34,rk);
      const sn=Math.max(sstep(.58,.8,hn)*(1-sl*.6),sstep(.78,.92,al));r=lerp(r,.88,sn);gc=lerp(gc,.9,sn);bc=lerp(bc,.94,sn);r*=vr;gc*=vr;bc*=vr}
     cl[k]=r;cl[k+1]=gc;cl[k+2]=bc;continue}
    if(snowy&&hn>.55){const sn=sstep(.55,.85,hn)*(1-sl*.75);r+=sn*.9;gc+=sn*.9;bc+=sn*1.0}
    cl[k]=r;cl[k+1]=gc;cl[k+2]=bc}g.attributes.color.needsUpdate=true}},
 face(dx,dy,dz){const ax=Math.abs(dx),ay=Math.abs(dy),az=Math.abs(dz),a=ax>=ay&&ax>=az?0:(ay>=az?1:2),dv=[dx,dy,dz],comp=dv[a],sg=comp<0?-1:1,ea=sg>0?(a+1)%3:(a+2)%3,eb=sg>0?(a+2)%3:(a+1)%3;return{a,sg,ea,eb,pu:dv[ea]/Math.abs(comp),pv:dv[eb]/Math.abs(comp)}},
 update(){
  const b=SURF.b,ok=b&&TPAR[b.id]&&settings.terrain!==false&&SURF.k>=SURF.kT*.999&&!SURF.down;
  if(!ok){if(this.on)this.off();return}
  const alt=SURF.alt();
  if(!this.on){if(alt>6500)return;this.activate(b)}else if(alt>8200){this.off();return}
  const P=(EVA.mode==='out')?EVA.pos:S.pos;
  this.G.scale.setScalar(1/SURF.k);this.tmat();
  _gv.copy(P).sub(b.pos).applyQuaternion(_gq.copy(b.rotQ).invert());const l=_gv.length()||1,dx=_gv.x/l,dy=_gv.y/l,dz=_gv.z/l;
  const f=this.face(dx,dy,dz),Rs=b.R;
  for(let L=0;L<this.NLV;L++){const s=3*(1<<L),cu=Math.round(f.pu*Rs/s),cv=Math.round(f.pv*Rs/s),key=f.a+'|'+f.sg+'|'+cu+'|'+cv;
   let lv=this.lv[L];if(!lv)lv=this.lv[L]=this.mkLevel();
   if(lv.key!==key){lv.key=key;this.fill(lv,L,s,f.a,f.sg,f.ea,f.eb,cu,cv)}}
  INFRA.update(dx,dy,dz);SCAT.update(dx,dy,dz,alt)}};

/* ---------------------- SCATTER: trees (Earth) / boulders (other worlds) ---------------------- */
const SCAT={mesh:null,key:'',
 clear(){if(this.mesh){this.mesh.geometry.dispose();this.mesh.material.dispose();if(this.mesh.parent)this.mesh.parent.remove(this.mesh);this.mesh=null}this.key=''},
 update(dx,dy,dz,alt){
  const b=TERR.b;if(settings.terrain===false||settings.gfx==='low'||alt>380){if(this.mesh)this.mesh.visible=false;return}
  const CS=34,Rs=b.R,tree=b===earth,f=TERR.face(dx,dy,dz),ci=Math.round(f.pu*Rs/CS),cj=Math.round(f.pv*Rs/CS),ci0=Math.round(ci/4)*4,cj0=Math.round(cj/4)*4,key=f.a+'|'+f.sg+'|'+ci0+'|'+cj0;
  if(this.mesh&&this.key===key){this.mesh.visible=true;return}
  this.key=key;const MAXN=1400;
  if(!this.mesh){const geo=tree?new THREE.ConeGeometry(2.2,9,6):new THREE.IcosahedronGeometry(1,0);geo.translate(0,tree?5.5:.3,0);
   this.mesh=new THREE.InstancedMesh(geo,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.95,metalness:0,flatShading:true}),MAXN);this.mesh.frustumCulled=false;TERR.G.add(this.mesh)}
  const im=this.mesh,vec=[0,0,0],dens=tree?.17:.1,base=new THREE.Color(b.color||'#999'),m4=new THREE.Matrix4(),qa=new THREE.Quaternion(),qb=new THREE.Quaternion(),pp=new V3(),sc=new V3(),col=new THREE.Color();
  let n=0;
  for(let j=-36;j<=36&&n<MAXN;j++)for(let i=-36;i<=36&&n<MAXN;i++){
   const I=ci0+i,J=cj0+j;if(_th(I,J,f.a*2+(f.sg>0?1:0)+11)>dens)continue;
   vec[f.a]=f.sg*Rs;vec[f.ea]=(I+_th(I,J,3))*CS;vec[f.eb]=(J+_th(I,J,5))*CS;const ln=Math.hypot(vec[0],vec[1],vec[2]),ex=vec[0]/ln,ey=vec[1]/ln,ez=vec[2]/ln;
   if(tree&&Math.abs(ey)>.88)continue;
   let skip=TERR.pad&&TERR.b===b&&ex*TERR.pad.d.x+ey*TERR.pad.d.y+ez*TERR.pad.d.z>Math.cos(700/Rs);for(const s of TERR.spots){if(ex*s.d.x+ey*s.d.y+ez*s.d.z>s.cos0){skip=true;break}}if(skip)continue;
   const h=terrH(b,ex,ey,ez);if(tree&&(h<.3||h>TPAR.earth.A*.7))continue;
   const r1=_th(I,J,7),r2=_th(I,J,9);
   qa.setFromUnitVectors(Y,pp.set(ex,ey,ez));qb.setFromAxisAngle(Y,r2*TAU);qa.multiply(qb);pp.multiplyScalar(Rs+TERR.lift+h-(tree?.4:.2));
   if(tree){const sz=.8+r1*1.1;sc.set(sz,sz*(.8+r2*.5),sz);col.setHSL(.24+.08*r1,.45,.17+.1*r2)}else{sc.set(1+r1*5,.6+r2*3.5,1+r2*5);col.copy(base).multiplyScalar(.45+.4*r1)}
   m4.compose(pp,qa,sc);im.setMatrixAt(n,m4);im.setColorAt(n,col);n++}
  im.count=n;im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;im.visible=true}};

/* ---------------------- EARTH INFRASTRUCTURE ---------------------- */
const SITES=[
 {n:'Kennedy Space Center',kind:'ksc',R:1500},
 {n:'Houston · Mission Control',lat:29.76,lon:-95.37,kind:'city',R:650},
 {n:'Los Angeles',lat:34.05,lon:-118.24,kind:'city',R:850,rw:1},
 {n:'New York',lat:40.71,lon:-74.0,kind:'city',R:900},
 {n:'London',lat:51.5,lon:-.12,kind:'city',R:800,rw:1},
 {n:'Cairo · Giza',lat:30.04,lon:31.24,kind:'city',R:700},
 {n:'Karachi',lat:24.86,lon:67.0,kind:'city',R:800,rw:1},
 {n:'Mumbai',lat:19.07,lon:72.88,kind:'city',R:800},
 {n:'Beijing',lat:39.9,lon:116.4,kind:'city',R:850},
 {n:'Tokyo',lat:35.68,lon:139.7,kind:'city',R:900,rw:1},
 {n:'Sydney',lat:-33.87,lon:151.2,kind:'city',R:700},
 {n:'São Paulo',lat:-23.55,lon:-46.63,kind:'city',R:800},
 {n:'Baikonur Cosmodrome',lat:45.96,lon:63.3,kind:'pad',R:500},
 {n:'Kourou',lat:5.24,lon:-52.77,kind:'pad',R:500},
 {n:'Goldstone DSN',lat:35.43,lon:-116.89,kind:'dish',R:400},
 {n:'Canberra DSN',lat:-35.4,lon:148.98,kind:'dish',R:400}];
const INFRA={G:null,list:[],Rs:0,rad:0,box:null,
 dirOf(la,lo){return new V3(Math.cos(la)*Math.cos(lo),Math.sin(la),Math.cos(la)*Math.sin(lo))},
 landDir(lat,lon){
  if(V9E.ready)return V9E.landDirLL(lat,lon);
  const mask=(la,lo)=>{const c=Math.cos(la);return fbm(-c*Math.cos(lo)*2.3+17.13,Math.sin(la)*2.3,c*Math.sin(lo)*2.3,5)};
  const la0=lat*D2R,lo0=lon*D2R;if(mask(la0,lo0)>.575)return this.dirOf(la0,lo0);
  for(let r=1;r<=30;r++)for(let k=0;k<12;k++){const a=k/12*TAU,la=la0+Math.sin(a)*r*.025,lo=lo0+Math.cos(a)*r*.025/Math.max(.3,Math.cos(la0));if(Math.abs(la)>1.1)continue;if(mask(la,lo)>.575)return this.dirOf(la,lo)}
  return null},
 plan(b){
  this.list=[];
  for(const s of SITES){const d=s.kind==='ksc'?(earth.padOff?earth.padOff.clone().normalize():null):this.landDir(s.lat,s.lon);if(!d)continue;
   const t1=new V3().crossVectors(Y,d);if(t1.lengthSq()<1e-4)t1.set(1,0,0);t1.normalize();const t2=new V3().crossVectors(d,t1);
   {const q0=new THREE.Quaternion().setFromUnitVectors(Y,d),xp=new V3(1,0,0).applyQuaternion(q0),dxp=new V3().crossVectors(d,xp);this.list.push({s,d,t1,t2,R:s.R,rng:mulberry(hashStr(s.n)),grp:null,yaw0:Math.atan2(t1.dot(dxp),t1.dot(xp))})}
   TERR.spots.push(TERR.mkSpot(b,d,s.R+280,s.R+900,10))}},
 mat(st,x,z,yaw,sx,sy,sz,lift){
  const m=this._m||(this._m={m:new THREE.Matrix4(),q:new THREE.Quaternion(),q2:new THREE.Quaternion(),p:new V3(),s:new V3()});
  m.p.copy(st.d).multiplyScalar(this.Rs).addScaledVector(st.t1,x).addScaledVector(st.t2,z).normalize();m.q.setFromUnitVectors(Y,m.p);m.q2.setFromAxisAngle(Y,yaw+(st.yaw0||0));m.q.multiply(m.q2);
  m.p.multiplyScalar(this.rad+(lift||0));m.s.set(sx,sy,sz);return m.m.compose(m.p,m.q,m.s)},
 inst(st,list,mat,colorFn){ // list of [x,z,yaw,sx,sy,sz,lift]
  if(!list.length)return;const im=new THREE.InstancedMesh(this.box,mat,list.length),col=new THREE.Color();
  for(let i=0;i<list.length;i++){const a=list[i];im.setMatrixAt(i,this.mat(st,a[0],a[1],a[2],a[3],a[4],a[5],a[6]));if(colorFn){colorFn(col,a,i);im.setColorAt(i,col)}}
  im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;im.frustumCulled=false;st.grp.add(im)},
 one(st,geo,material,x,z,yaw,sx,sy,sz,lift){const m=new THREE.Mesh(geo,material);m.matrixAutoUpdate=false;m.matrix.copy(this.mat(st,x,z,yaw,sx,sy,sz,lift));m.frustumCulled=false;st.grp.add(m);return m},
 build(b){
  this.Rs=b.R;this.rad=b.R+TERR.lift+10;this.G=new THREE.Group();TERR.G.add(this.G);
  this.box=new THREE.BoxGeometry(1,1,1);this.box.translate(0,.5,0);
  const bm=this.bm=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.85,metalness:.08,emissive:0xffc070,emissiveIntensity:.05}),rm=new THREE.MeshStandardMaterial({color:0x202328,roughness:.95,metalness:0}),
   cm=new THREE.MeshStandardMaterial({color:0xd8d8d4,roughness:.8,metalness:.1}),dk=new THREE.MeshStandardMaterial({color:0x8a8f96,roughness:.6,metalness:.4}),
   rwm=new THREE.MeshStandardMaterial({color:0x2c2f34,roughness:.95,metalness:0}),wh=new THREE.MeshStandardMaterial({color:0xf0f0f0,roughness:.7,metalness:.1});
  const cyl=new THREE.CylinderGeometry(1,1,1,16);cyl.translate(0,.5,0);const dome=new THREE.SphereGeometry(1,20,10,0,TAU,0,1.0);const sph=new THREE.SphereGeometry(1,14,10);
  const city=(st,cx,cz,R,rng)=>{
   const B=70,n=Math.floor(R/B),bl=[],rd=[];
   for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){const x=cx+i*B,z=cz+j*B,r=Math.hypot(i*B,j*B);if(r>R)continue;const f=1-r/R,cnt=1+Math.floor(rng()*3);
    for(let q=0;q<cnt;q++){const w=14+rng()*26,d=14+rng()*26,h=7+Math.pow(rng(),2.2)*(30+f*f*270);bl.push([x+(rng()-.5)*(B-w-12),z+(rng()-.5)*(B-d-12),0,w,h,d,0])}}
   for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){const x=cx+i*B-B/2,z=cz+j*B-B/2;if(Math.hypot(x-cx,z-cz)>R)continue;rd.push([x+B/2,z,0,B,.6,7,.05]);rd.push([x,z+B/2,Math.PI/2,B,.6,7,.05])}
   this.inst(st,bl,bm,(c,a)=>{c.setHSL(.56+((a[0]*7.3+a[1]*3.1)%1+1)%1*.1,.06+(((a[0]*1.7)%1+1)%1)*.1,.32+(((a[1]*5.9)%1+1)%1)*.4)});
   this.inst(st,rd,rm,null)};
  const runway=(st,x,z,yaw,len)=>{this.one(st,this.box,rwm,x,z,yaw,len,.5,70,.05);this.one(st,this.box,wh,x,z,yaw,len*.9,.6,2,.1);this.one(st,this.box,cm,x+Math.sin(yaw)*0,z+110,yaw,60,26,120);};
  for(const st of this.list){
   st.grp=new THREE.Group();this.G.add(st.grp);const s=st.s,rng=st.rng;
   if(s.kind==='city'){city(st,0,0,s.R,rng);if(s.rw)runway(st,s.R+650,0,Math.PI/2,1300)}
   else if(s.kind==='ksc'){
    this.one(st,this.box,cm,1000,-250,0,150,160,120);this.one(st,this.box,dk,1000,-250,0,152,12,122,60);this.one(st,this.box,dk,1000,-250,0,152,12,122,120);
    const rdl=[];for(let i=0;i<=14;i++){const t=i/14;rdl.push([1000*(1-t),-250*(1-t),Math.atan2(250,-1000),80,.6,26,.05])}this.inst(st,rdl,rm,null);
    runway(st,-300,-1250,0,1500);city(st,600,700,350,rng);
    for(const a of[[-250,120],[-290,150]])this.one(st,sph,wh,a[0],a[1],0,18,18,18,18);
    for(const a of[[-60,-60],[60,-60],[-60,60],[60,60]])this.one(st,this.box,dk,a[0],a[1],0,2,70,2);
    this.one(st,cyl,dk,1500,600,0,4,22,4);this.one(st,dome,wh,1500,600,0,24,24,24,28)}
   else if(s.kind==='pad'){
    this.one(st,cyl,rwm,0,0,0,70,1.2,70);this.one(st,this.box,dk,38,0,0,8,95,8);this.one(st,cyl,wh,0,0,0,5,52,5,1.2);this.one(st,cyl,dk,0,0,0,5.6,6,5.6,52);
    for(const a of[[-120,60],[-150,90],[140,-70]])this.one(st,sph,wh,a[0],a[1],0,16,16,16,16);
    const rdl=[];for(let i=0;i<10;i++)rdl.push([-300+i*30,0,0,30,.6,20,.05]);this.inst(st,rdl,rm,null)}
   else if(s.kind==='dish'){
    for(const a of[[-90,0],[90,40],[0,-110]]){this.one(st,cyl,dk,a[0],a[1],0,5,26,5);this.one(st,dome,wh,a[0],a[1],0,34,34,34,22)}
    this.one(st,this.box,cm,0,120,0,40,9,28)}}
  },
 clear(){if(this.G){this.G.traverse(o=>{if(o.isMesh){if(o.geometry&&o.geometry!==this.box&&o.geometry.dispose&&!o.geometry._shared)o.geometry.dispose()}});if(this.G.parent)this.G.parent.remove(this.G);this.G=null}this.list=[]},
 update(dx,dy,dz){
  const Rs=this.Rs;
  if(this.bm){_cr.copy(sunE.pos).sub(earth.pos).normalize();_gv.set(dx,dy,dz).applyQuaternion(earth.rotQ);const el=_cr.dot(_gv),night=clamp(.5-el*3,0,1);this.bm.emissiveIntensity=.04+night*.55}
  for(const st of this.list){if(!st.grp)continue;
   if(!st.seen){const dd=Math.acos(Math.min(1,dx*st.d.x+dy*st.d.y+dz*st.d.z))*Rs;if(dd<st.R*1.1){st.seen=true;toast('OVER '+st.s.n.toUpperCase(),'cyan')}}const dt=dx*st.d.x+dy*st.d.y+dz*st.d.z;st.grp.visible=Math.acos(Math.min(1,dt))*Rs<24000}}};

/* ---------------------- UI + quality of life ---------------------- */
const F9={errs:[],
 init(){
  addEventListener('error',e=>{this.errs.push((new Date()).toISOString()+' '+(e.message||'')+' @'+(e.filename||'')+':'+(e.lineno||''));if(this.errs.length>60)this.errs.shift()});
  addEventListener('unhandledrejection',e=>{this.errs.push((new Date()).toISOString()+' promise: '+(e.reason&&e.reason.message||e.reason));if(this.errs.length>60)this.errs.shift()});
  const hud=$('hud');if(hud&&!$('btnScale')){const bt=document.createElement('button');bt.id='btnScale';bt.className='key sm';bt.title='Switch between 1:1 true scale and compact scale (reloads)';bt.onclick=()=>toggleScale();$('extraSet').parentNode.appendChild(bt)}
  const upd=()=>{const bt=$('btnScale');if(bt)bt.textContent='SCALE · '+(TS?'1:1 REAL'+(CR.cap()>1700?' · CRUISE '+fmt(CR.cap())+' u/s':''):'COMPACT')};upd();every(500,upd,true);

  document.body.classList.toggle('dys',!!settings.dys);
  const host=document.createElement('div');host.id='extraSet9';const par=$('extraSet')&&$('extraSet').parentNode;if(par)par.insertBefore(host,$('extraSet'));
  const row=(label,btn)=>{const r=document.createElement('div');r.className='sideRow';const sp=document.createElement('span');sp.textContent=label;const g=document.createElement('div');g.className='grp';g.appendChild(btn);r.append(sp,g);host.appendChild(r)};
  const B=(t,f)=>{const b=document.createElement('button');b.className='key sm';b.textContent=t;b.onclick=()=>{try{AUD.click()}catch(e){logErr(e)}f(b)};return b};
  const h=document.createElement('div');h.className='cap';h.style.cssText='margin:12px 0 4px;letter-spacing:3px';h.textContent='WORLD · V8';host.appendChild(h);
  row('World scale',B(TS?'1:1 REAL':'COMPACT',()=>toggleScale()));
  row('Terrain & structures',B(settings.terrain===false?'OFF':'ON',b=>{settings.terrain=settings.terrain===false?true:false;b.textContent=settings.terrain===false?'OFF':'ON';saveSettings()}));
  row('Dyslexia-friendly font',B(settings.dys?'ON':'OFF',b=>{settings.dys=!settings.dys;b.textContent=settings.dys?'ON':'OFF';document.body.classList.toggle('dys',!!settings.dys);saveSettings()}));
  row('Error log',B('Copy',()=>{const t=this.errs.join('\n')||'No errors recorded.';try{navigator.clipboard.writeText(t);toast('ERROR LOG COPIED','good')}catch(e){prompt('Error log',t)}}));
  row('What\'s new',B('v8',()=>uiConfirm(this.notes,null,null,['Close',null])))},
 notes:'V8 · WHAT CHANGED\n\n• Fuel tank ×10 and engines burn 25% less\n• Hull ×10 stronger\n• 1:1 TRUE SCALE toggle (button, settings, or the ] key) with an automatic cruise drive\n• Real terrain on every large world, with boulders and forests\n• Earth cities, runways, launch sites and DSN dishes\n• Smooth space-to-planet transition\n• A / D fixed when walking on a planet\n• Safer multiplayer names, save import and collision checks'};

/* =====================================================================
   v9 PACK — real Earth (data, texture, mask, borders), cities, landmarks, airports,
   terrain v2, contracts, tools, accessibility, new missions
   ===================================================================== */
const CITY_DATA=`Tokyo,35.68,139.69,37;Delhi,28.61,77.21,32;Shanghai,31.23,121.47,28;Dhaka,23.81,90.41,22;Sao Paulo,-23.55,-46.63,22;Cairo,30.04,31.24,21;Mexico City,19.43,-99.13,22;Beijing,39.90,116.41,21;Mumbai,19.08,72.88,21;Osaka,34.69,135.50,19;Chongqing,29.56,106.55,17;Karachi,24.86,67.01,16;Istanbul,41.01,28.98,15;Kinshasa,-4.44,15.27,15;Lagos,6.52,3.38,15;Buenos Aires,-34.60,-58.38,15;Kolkata,22.57,88.36,15;Manila,14.60,120.98,14;Tianjin,39.34,117.36,14;Guangzhou,23.13,113.26,14;Rio de Janeiro,-22.91,-43.17,13;Lahore,31.55,74.34,13;Bangalore,12.97,77.59,13;Moscow,55.76,37.62,12.5;Shenzhen,22.54,114.06,12.5;Chennai,13.08,80.27,11;Bogota,4.71,-74.07,11;Paris,48.86,2.35,11;Jakarta,-6.21,106.85,11;Lima,-12.05,-77.04,10.7;Bangkok,13.76,100.50,10.5;Hyderabad,17.39,78.49,10;Seoul,37.57,126.98,10;Nagoya,35.18,136.91,9.5;London,51.51,-0.13,9.5;Chengdu,30.57,104.07,9.5;Tehran,35.69,51.39,9.4;Ho Chi Minh City,10.82,106.63,9;Luanda,-8.84,13.23,9;Wuhan,30.59,114.31,9;Xian,34.34,108.94,8.5;Ahmedabad,23.02,72.57,8.4;Kuala Lumpur,3.14,101.69,8;New York,40.71,-74.01,18.8;Los Angeles,34.05,-118.24,12.5;Chicago,41.88,-87.63,8.9;Dallas,32.78,-96.80,7.6;Houston,29.76,-95.37,7.1;Washington,38.91,-77.04,6.4;Miami,25.76,-80.19,6.1;Philadelphia,39.95,-75.17,5.7;Atlanta,33.75,-84.39,5.8;Boston,42.36,-71.06,4.9;Phoenix,33.45,-112.07,5;San Francisco,37.77,-122.42,4.7;Seattle,47.61,-122.33,4;Toronto,43.65,-79.38,6.2;Montreal,45.50,-73.57,4.3;Vancouver,49.28,-123.12,2.6;Denver,39.74,-104.99,3;Las Vegas,36.17,-115.14,2.3;Detroit,42.33,-83.05,4.3;Minneapolis,44.98,-93.27,3.7;Orlando,28.54,-81.38,2.7;Anchorage,61.22,-149.90,.4;Honolulu,21.31,-157.86,1;Havana,23.11,-82.37,2.1;Guadalajara,20.66,-103.35,5.3;Monterrey,25.69,-100.32,5;Panama City,8.98,-79.52,1.9;Santiago,-33.45,-70.67,6.8;Caracas,10.49,-66.88,2.9;Brasilia,-15.79,-47.88,4.6;Belo Horizonte,-19.92,-43.94,6;Salvador,-12.97,-38.51,4;Fortaleza,-3.73,-38.53,4;Manaus,-3.12,-60.02,2.3;Porto Alegre,-30.03,-51.23,4.3;Quito,-0.18,-78.47,2.8;La Paz,-16.49,-68.12,1.9;Montevideo,-34.90,-56.16,1.7;Asuncion,-25.26,-57.58,3.3;Medellin,6.25,-75.56,4;Madrid,40.42,-3.70,6.7;Barcelona,41.39,2.17,5.6;Rome,41.90,12.50,4.3;Milan,45.46,9.19,4.3;Berlin,52.52,13.40,3.8;Hamburg,53.55,9.99,1.9;Munich,48.14,11.58,2.9;Vienna,48.21,16.37,2;Budapest,47.50,19.04,1.8;Prague,50.08,14.44,1.3;Warsaw,52.23,21.01,3.1;Kyiv,50.45,30.52,3;St Petersburg,59.93,30.34,5.4;Amsterdam,52.37,4.90,2.5;Brussels,50.85,4.35,2.1;Zurich,47.38,8.54,1.4;Stockholm,59.33,18.07,2.4;Oslo,59.91,10.75,1.6;Copenhagen,55.68,12.57,2;Helsinki,60.17,24.94,1.5;Dublin,53.35,-6.26,1.4;Lisbon,38.72,-9.14,2.9;Athens,37.98,23.73,3.2;Bucharest,44.43,26.10,2.3;Sofia,42.70,23.32,1.3;Belgrade,44.79,20.45,1.7;Manchester,53.48,-2.24,2.8;Edinburgh,55.95,-3.19,.9;Birmingham,52.49,-1.89,2.6;Reykjavik,64.15,-21.94,.23;Minsk,53.90,27.57,2;Novosibirsk,55.03,82.92,1.6;Yekaterinburg,56.84,60.61,1.5;Vladivostok,43.12,131.89,.6;Kazan,55.79,49.12,1.3;Omsk,54.99,73.37,1.2;Krasnoyarsk,56.01,92.85,1.1;Irkutsk,52.29,104.30,.6;Murmansk,68.97,33.09,.3;Baku,40.41,49.87,2.3;Tbilisi,41.72,44.79,1.2;Riyadh,24.71,46.68,7.5;Jeddah,21.49,39.19,4.7;Mecca,21.42,39.83,2;Dubai,25.20,55.27,3.5;Abu Dhabi,24.45,54.38,1.5;Doha,25.29,51.53,2.4;Kuwait City,29.38,47.99,3;Baghdad,33.31,44.37,7.5;Tel Aviv,32.09,34.78,4;Jerusalem,31.77,35.21,1;Amman,31.95,35.93,4;Beirut,33.89,35.50,2.4;Damascus,33.51,36.29,2.5;Ankara,39.93,32.86,5.4;Izmir,38.42,27.14,3;Kabul,34.53,69.17,4.6;Islamabad,33.68,73.05,1.2;Rawalpindi,33.60,73.04,2.5;Faisalabad,31.42,73.08,3.2;Multan,30.20,71.45,2;Peshawar,34.01,71.58,2.3;Quetta,30.18,66.98,1.2;Hyderabad PK,25.40,68.37,1.9;Tashkent,41.30,69.24,2.6;Almaty,43.24,76.89,2;Colombo,6.93,79.86,.8;Kathmandu,27.72,85.32,1.5;Yangon,16.87,96.20,5.4;Hanoi,21.03,105.85,5;Singapore,1.35,103.82,5.9;Hong Kong,22.32,114.17,7.5;Taipei,25.03,121.57,7;Busan,35.18,129.08,3.4;Pyongyang,39.04,125.76,3;Ulaanbaatar,47.89,106.91,1.6;Sapporo,43.06,141.35,2;Fukuoka,33.59,130.40,2.5;Kyoto,35.01,135.77,1.4;Hangzhou,30.27,120.15,10;Nanjing,32.06,118.80,8.5;Shenyang,41.80,123.43,7.5;Harbin,45.80,126.53,5.4;Kunming,25.04,102.71,5.6;Dalian,38.91,121.61,6;Qingdao,36.07,120.38,6;Zhengzhou,34.75,113.62,7;Changsha,28.23,112.94,7;Urumqi,43.83,87.62,3.5;Lhasa,29.65,91.12,.9;Lanzhou,36.06,103.83,4;Pune,18.52,73.86,6.3;Surat,21.17,72.83,6.5;Jaipur,26.91,75.79,4;Lucknow,26.85,80.95,3.7;Kanpur,26.45,80.35,3;Nagpur,21.15,79.09,2.5;Patna,25.59,85.14,2.3;Chittagong,22.36,91.78,5;Surabaya,-7.26,112.75,3;Bandung,-6.92,107.61,2.6;Medan,3.59,98.67,2.3;Davao,7.07,125.61,1.8;Cebu,10.32,123.89,1;Perth,-31.95,115.86,2;Sydney,-33.87,151.21,5.3;Melbourne,-37.81,144.96,5;Brisbane,-27.47,153.03,2.6;Adelaide,-34.93,138.60,1.4;Auckland,-36.85,174.76,1.7;Wellington,-41.29,174.78,.4;Darwin,-12.46,130.84,.15;Johannesburg,-26.20,28.05,6;Cape Town,-33.92,18.42,4.6;Durban,-29.86,31.02,3.2;Pretoria,-25.75,28.19,2.5;Nairobi,-1.29,36.82,5;Addis Ababa,9.03,38.74,5;Dar es Salaam,-6.79,39.21,7;Kampala,0.35,32.58,3.6;Khartoum,15.50,32.56,5.8;Alexandria,31.20,29.92,5.4;Casablanca,33.57,-7.59,3.8;Algiers,36.75,3.06,3.4;Tunis,36.81,10.18,2.4;Tripoli,32.89,13.19,1.2;Accra,5.60,-0.19,2.6;Abidjan,5.36,-4.01,5.5;Dakar,14.72,-17.47,3.3;Kano,12.00,8.52,4.1;Abuja,9.08,7.40,3.5;Ibadan,7.38,3.95,3.6;Maputo,-25.97,32.57,1.8;Lusaka,-15.39,28.32,3;Harare,-17.83,31.05,2;Antananarivo,-18.88,47.51,3.4;Kigali,-1.95,30.06,1.3;Bamako,12.64,-8.00,3;Ouagadougou,12.37,-1.52,3;Mogadishu,2.05,45.32,2.6;Lome,6.17,1.23,2;Windhoek,-22.56,17.08,.4;Gaborone,-24.65,25.91,.3;Cartagena,10.39,-75.48,1;Cali,3.45,-76.53,2.8;Recife,-8.05,-34.88,4;Curitiba,-25.43,-49.27,3.5;Cordoba AR,-31.42,-64.18,1.5;Rosario,-32.95,-60.64,1.4;San Jose CR,9.93,-84.08,1.4;Guatemala City,14.63,-90.51,3;Santo Domingo,18.49,-69.93,3.5;Kingston,17.97,-76.79,1.2;San Juan,18.47,-66.11,2;New Orleans,29.95,-90.07,1.3;Nashville,36.16,-86.78,2;Kansas City,39.10,-94.58,2.2;St Louis,38.63,-90.20,2.8;Salt Lake City,40.76,-111.89,1.2;Portland,45.52,-122.68,2.5;San Diego,32.72,-117.16,3.3;Pittsburgh,40.44,-79.99,2.4;Cleveland,41.50,-81.69,2;Cincinnati,39.10,-84.51,2.2;Baltimore,39.29,-76.61,2.8;Calgary,51.05,-114.07,1.5;Edmonton,53.55,-113.49,1.4;Ottawa,45.42,-75.70,1.4;Winnipeg,49.90,-97.14,.8;Halifax,44.65,-63.57,.4;Gothenburg,57.71,11.97,1;Lyon,45.76,4.84,2.3;Marseille,43.30,5.37,1.8;Naples,40.85,14.27,3.1;Turin,45.07,7.69,1.8;Porto,41.15,-8.61,1.7;Valencia,39.47,-.38,1.6;Seville,37.39,-5.99,1.5;Cologne,50.94,6.96,2.1;Frankfurt,50.11,8.68,2.3;Stuttgart,48.78,9.18,2.7;Rotterdam,51.92,4.48,1.8;Krakow,50.06,19.94,1.8;Lviv,49.84,24.03,.8;Odessa,46.48,30.73,1;Thessaloniki,40.64,22.94,1;Tallinn,59.44,24.75,.5;Riga,56.95,24.11,.9;Vilnius,54.69,25.28,.7;Valletta,35.90,14.51,.4;Muscat,23.59,58.41,1.5;Sanaa,15.37,44.19,3;Aden,12.78,45.04,1;Basra,30.51,47.78,1.5;Mosul,36.34,43.13,1.7;Mashhad,36.30,59.60,3.4;Isfahan,32.65,51.67,2.2;Shiraz,29.59,52.58,1.7;Karaj,35.84,50.99,1.9;Dushanbe,38.56,68.77,.9;Bishkek,42.87,74.59,1;Ashgabat,37.96,58.33,.8;Visakhapatnam,17.69,83.22,2;Kochi,9.93,76.27,2.1;Thiruvananthapuram,8.52,76.94,1;Coimbatore,11.02,76.96,2.2;Madurai,9.93,78.12,1.6;Bhopal,23.26,77.41,2.4;Indore,22.72,75.86,3;Vadodara,22.31,73.18,2.2;Amritsar,31.63,74.87,1.4;Chandigarh,30.73,76.78,1.2;Guwahati,26.14,91.74,1.1;Srinagar,34.08,74.80,1.3;Yogyakarta,-7.80,110.36,.8;Makassar,-5.15,119.43,1.6;Palembang,-2.98,104.76,1.8;Denpasar,-8.65,115.22,.9;Phnom Penh,11.56,104.93,2.3;Vientiane,17.97,102.60,.9;Bandar Seri Begawan,4.89,114.94,.3;Port Moresby,-9.44,147.18,.4;Suva,-18.14,178.44,.2;Christchurch,-43.53,172.64,.4;Canberra,-35.28,149.13,.5;Hobart,-42.88,147.33,.2;Nuuk,64.18,-51.72,.02;Lubumbashi,-11.66,27.48,2.5;Kisangani,0.52,25.19,.7;Douala,4.05,9.77,3.7;Yaounde,3.85,11.50,3.7;Libreville,.39,9.45,.8;Brazzaville,-4.27,15.28,2.4;Conakry,9.64,-13.58,2;Freetown,8.48,-13.23,1.2;Monrovia,6.30,-10.80,1.5;Niamey,13.51,2.11,1.4;N Djamena,12.13,15.06,1.5;Asmara,15.34,38.93,.9;Juba,4.85,31.58,.5;Lilongwe,-13.96,33.79,1.1;Blantyre,-15.79,35.01,1;Port Louis,-20.16,57.50,.15;Tamatave,-18.15,49.40,.3;Marrakesh,31.63,-8.01,1.1;Oran,35.70,-.63,1.5;Benghazi,32.12,20.07,.9;Luxor,25.69,32.64,.5;Aswan,24.09,32.90,.4`;
const COUNTRY_DATA=`United States,39.5,-98.5;Canada,58,-105;Mexico,23.6,-102.5;Guatemala,15.5,-90.3;Cuba,21.6,-79;Colombia,4.5,-73;Venezuela,7,-66;Brazil,-10,-53;Peru,-9.5,-75;Bolivia,-17,-65;Chile,-33,-71;Argentina,-35,-65;Paraguay,-23.4,-58.4;Uruguay,-33,-56;Ecuador,-1.4,-78.4;Greenland,72,-40;Iceland,64.9,-18;United Kingdom,54,-2.5;Ireland,53.2,-8;France,46.5,2.5;Spain,40,-3.5;Portugal,39.6,-8;Germany,51,10.3;Italy,42.8,12.5;Poland,52,19.4;Norway,61,9;Sweden,62.5,16;Finland,64,26;Ukraine,49,31.5;Belarus,53.5,28;Romania,45.9,24.9;Greece,39,22;Turkey,39,35;Russia,61,95;Kazakhstan,48,67;Uzbekistan,41.5,64;Mongolia,46.8,103;China,35,103;Japan,36.5,138;South Korea,36.5,128;North Korea,40.2,127;India,22,79;Pakistan,30,70;Afghanistan,33.8,66;Iran,32.5,54.3;Iraq,33,43.7;Saudi Arabia,24.2,45;Yemen,15.6,48;Oman,21,57;United Arab Emirates,23.5,54;Syria,35,38;Israel,31,35;Egypt,26.5,29.8;Libya,27,17;Algeria,28,2.6;Morocco,31.8,-6.5;Tunisia,34,9.5;Sudan,15.5,30;Ethiopia,9,40;Somalia,5.5,46;Kenya,.5,38;Tanzania,-6.3,34.9;Uganda,1.3,32.3;DR Congo,-2.9,23.6;Angola,-12,17.5;Zambia,-13.5,27.8;Zimbabwe,-19,29.8;Mozambique,-18.5,35;Madagascar,-19.5,46.8;South Africa,-29,24;Namibia,-22,17;Botswana,-22,24;Nigeria,9.5,8.1;Niger,17,9;Mali,17.5,-3.5;Mauritania,20.5,-10.5;Senegal,14.5,-14.5;Ghana,7.9,-1.2;Ivory Coast,7.6,-5.5;Cameroon,5.7,12.7;Chad,15.4,18.7;Central African Republic,6.6,20.5;Gabon,-.6,11.7;Thailand,15.3,101;Vietnam,15.5,107.5;Laos,19.6,102.5;Cambodia,12.7,104.9;Myanmar,21,96;Malaysia,3.8,102;Indonesia,-2.2,117;Philippines,12.8,122;Papua New Guinea,-6.5,145;Australia,-25.5,134;New Zealand,-41,172.5;Bangladesh,23.8,90.2;Nepal,28.3,84;Sri Lanka,7.8,80.7;Kyrgyzstan,41.5,74.6;Turkmenistan,39,59.5;Azerbaijan,40.3,47.7;Georgia,42,43.5;Armenia,40.2,45;Jordan,31.2,36.8;Lebanon,33.9,35.9;Kuwait,29.3,47.6;Qatar,25.3,51.2;Cyprus,35,33;Bulgaria,42.7,25.5;Serbia,44,20.8;Hungary,47,19.5;Austria,47.5,14.5;Switzerland,46.8,8.2;Czechia,49.8,15.5;Netherlands,52.2,5.5;Belgium,50.6,4.7;Denmark,56,9.5;Estonia,58.7,25.5;Latvia,56.9,24.9;Lithuania,55.3,23.9;Croatia,45.2,15.5;Panama,8.5,-80;Costa Rica,9.9,-84;Honduras,14.8,-86.5;Nicaragua,12.9,-85;Dominican Republic,18.9,-70.5;Haiti,19,-72.5;Jamaica,18.1,-77.3;Eritrea,15.4,38.9;South Sudan,7.5,30;Malawi,-13.5,34;Rwanda,-2,29.9;Burkina Faso,12.2,-1.6;Guinea,10.5,-11;Sierra Leone,8.5,-11.8;Liberia,6.5,-9.5;Togo,8.6,1;Benin,9.5,2.3;Tajikistan,38.8,71;Antarctica,-82,0`;
/* name, lat, lon, kind, height(u) */
const LM_DATA=[['Eiffel Tower',48.8584,2.2945,'tower',160],['Big Ben',51.5007,-.1246,'spire',90],['Statue of Liberty',40.6892,-74.0445,'statue',90],['Empire State Building',40.7484,-73.9857,'spire',140],['Burj Khalifa',25.1972,55.2744,'spire',230],['Great Pyramid of Giza',29.9792,31.1342,'pyr',100],['Taj Mahal',27.1751,78.0421,'dome',70],['Colosseum',41.8902,12.4922,'stad',50],['Sydney Opera House',-33.8568,151.2153,'opera',50],['Golden Gate Bridge',37.8199,-122.4783,'bridge',90],['Christ the Redeemer',-22.9519,-43.2105,'statue',90],['Machu Picchu',-13.1631,-72.545,'pyr',40],['Kaaba',21.4225,39.8262,'cube',40],['CN Tower',43.6426,-79.3871,'spire',190],['Tokyo Skytree',35.7101,139.8107,'spire',200],['Tokyo Tower',35.6586,139.7454,'tower',120],['Petronas Towers',3.1579,101.7116,'twin',190],['Shanghai Tower',31.2335,121.5055,'spire',210],['Oriental Pearl Tower',31.2397,121.4998,'sphere',90],['Space Needle',47.6205,-122.3493,'tower',100],['Gateway Arch',38.6247,-90.1848,'arch',100],['Sagrada Familia',41.4036,2.1744,'spire',100],['Leaning Tower of Pisa',43.723,10.3966,'spire',60],['Acropolis',37.9715,23.7257,'pyr',40],['Hagia Sophia',41.0086,28.9802,'dome',60],['St Basil Cathedral',55.7525,37.6231,'dome',60],['Angkor Wat',13.4125,103.867,'pyr',60],['Forbidden City',39.9163,116.3972,'cube',50],['Mount Rushmore',43.8791,-103.4591,'statue',60],['Hoover Dam',36.016,-114.7377,'wall',40],['Uluru',-25.3444,131.0369,'dome',80],['Vehicle Assembly Building',28.5729,-80.649,'cube',160],['Gagarin Start Baikonur',45.965,63.305,'spire',100],['Guiana Space Centre',5.2322,-52.7693,'spire',100],['Atomium',50.8949,4.3415,'sphere',70],['Brandenburg Gate',52.5163,13.3777,'arch',40],['London Eye',51.5033,-.1195,'wheel',60],['Burj Al Arab',25.1412,55.1853,'sail',100],['Marina Bay Sands',1.2834,103.8607,'twin',70],['Gateway of India',18.922,72.8347,'arch',35],['India Gate',28.6129,77.2295,'arch',40],['Faisal Mosque',33.7295,73.0372,'dome',60],['Badshahi Mosque',31.5883,74.31,'dome',40],['Mazar-e-Quaid',24.8756,67.0394,'dome',40],['Minar-e-Pakistan',31.5925,74.3095,'spire',50],['Great Wall (Badaling)',40.4319,116.5704,'wall',40],['Petra Treasury',30.3285,35.4444,'cube',40],['Table Mountain Cableway',-33.9628,18.4098,'tower',40],['Kremlin',55.752,37.6175,'cube',50],['Lotus Temple',28.5535,77.2588,'opera',40],['Blue Mosque',41.0054,28.9768,'dome',50],['Neuschwanstein',47.5576,10.7498,'spire',50],['Stonehenge',51.1789,-1.8262,'stad',20],['Arc de Triomphe',48.8738,2.295,'arch',50],['Sheikh Zayed Mosque',24.4128,54.4749,'dome',70],['Hollywood Sign',34.1341,-118.3215,'wall',30],['White House',38.8977,-77.0365,'cube',30],['Chichen Itza',20.6843,-88.5678,'pyr',50],['Moai Easter Island',-27.1127,-109.3497,'statue',30]];
/* name, lat, lon, runway heading deg */
const AP_DATA=[['JFK',40.64,-73.78,40],['LAX',33.94,-118.41,90],['ORD',41.98,-87.9,90],['ATL',33.64,-84.43,90],['DFW',32.9,-97.04,170],['DEN',39.86,-104.67,170],['SFO',37.62,-122.38,10],['MIA',25.79,-80.29,90],['LHR',51.47,-.45,90],['CDG',49.01,2.55,90],['FRA',50.03,8.57,70],['AMS',52.31,4.76,60],['MAD',40.49,-3.57,150],['IST',41.26,28.74,170],['DXB',25.25,55.36,120],['DOH',25.27,51.61,160],['DEL',28.56,77.1,100],['BOM',19.09,72.87,90],['KHI Jinnah',24.91,67.16,250],['LHE Allama Iqbal',31.52,74.4,350],['ISB',33.55,72.83,250],['PEK',40.08,116.58,0],['PVG',31.14,121.81,170],['HKG',22.31,113.91,70],['SIN Changi',1.36,103.99,20],['BKK',13.69,100.75,10],['NRT',35.77,140.39,160],['HND',35.55,139.78,160],['ICN',37.46,126.44,150],['SYD',-33.95,151.18,160],['MEL',-37.67,144.84,160],['JNB',-26.14,28.24,30],['CAI',30.12,31.41,50],['NBO',-1.32,36.93,60],['GRU',-23.43,-46.47,90],['EZE',-34.82,-58.54,170],['MEX',19.44,-99.07,50],['YYZ',43.68,-79.63,150],['SVO',55.97,37.41,60],['LOS',6.58,3.32,180],['ADD',8.98,38.8,70],['KSC Shuttle Landing',28.62,-80.69,150]];
/* lat, lon, height(u), radius(deg) */
const RANGE_DATA=[[28.4,84,62,3],[28,88,62,3],[29.2,92,50,3],[33,90,34,9],[36,70,42,3],[38,75,38,3],[-10,-77,40,2.5],[-18,-69,48,2.5],[-25,-68,48,2.5],[-33,-70,46,2.2],[-42,-72,28,2.2],[50,-117,28,3],[44,-110,34,3],[38,-107,34,3],[33,-108,22,3],[46.5,9,34,2],[46,12.5,32,2],[42.6,44,34,1.8],[42,47,30,1.8],[60,60,14,1.6],[55,59,12,1.6],[65,62,14,1.6],[32,-6,22,2],[37,-81,14,2],[42,-76,12,2],[9,39,26,4],[63,-150,34,2.5],[36,138,28,1.2],[-30,150,14,2],[72,-40,30,8],[-85,0,40,15],[-4,37,22,1.3],[19,-100,24,2],[35,-110,12,3],[27,12,10,4],[-20,-45,12,3],[44,86,22,3],[40,-5,10,2],[62,12,22,2.5],[-45,170,28,1.5]];
const POLY=[
[-168,66,-162,70,-156,71.5,-141,69.7,-128,70,-115,68,-95,72,-82,69,-80,63,-94,59,-93,57,-85,55,-82,52,-79,52,-77,60,-70,59,-64,60,-62,57,-56,52,-60,47,-66,44.5,-70,43,-70,41.7,-74,40.5,-75,38,-76,35,-81,31,-80,25.5,-82,26.5,-83,29,-85,30,-89,30,-91,29,-94,29.5,-97,27,-97.5,22,-96,19,-94,18,-91,19,-90,21,-87,21.5,-88,17,-84,15.5,-83,11,-81,8.8,-79,9,-77.5,8,-78,7,-80,7.5,-83,8.5,-86,12,-88,13.3,-92,14.5,-96,15.8,-100,17,-105.5,20,-105.5,23,-109,26,-112.5,29.5,-114.7,31,-114,28,-112,25,-110,23,-110,24.5,-112,27,-115,30,-117,32.5,-120.5,34.5,-122.5,37.5,-124,40.5,-124,46,-125,48.5,-130,54.5,-135,58,-140,60,-148,60.5,-152,59,-158,57,-163,55,-158,58.5,-162,60,-165,62.5,-166,64.5],
[-77,8,-72,12,-64,10.5,-60,8,-52,5,-50,0,-44,-2.5,-35,-5,-35,-9,-39,-14,-39,-18,-41,-22,-45,-24,-48.5,-26,-48.5,-29,-53,-34,-57,-35,-58,-38,-62,-39,-65,-41,-64,-45,-67,-46.5,-66,-48,-69,-51,-68.5,-54.5,-72,-53,-74,-50,-75,-46,-73.5,-40,-73,-37,-71.5,-30,-70.5,-23,-70,-18,-76,-14,-79,-8,-81,-5,-80,-2,-80,1,-78,2.5,-77.5,6],
[-9,37,-9,43,-2,43.5,-1.5,46,-4.5,48.5,-1,49.5,2,51,4.5,53,8.5,54,8.5,57,10.5,57.5,10.5,54.5,14,54,19,54.5,21,57,24,59.5,30,60,22,60.5,21.5,63,25,65.5,22,66,17.5,62,18.5,60,16,56,13,55.5,11,59,8,58,5,61,8,63.5,14,68,20,70,26,71,31,70,41,67,44,68,60,69,68,69,73,72,80,73,88,75,100,77,113,74,130,71,140,72.5,160,70,170,70,180,68,180,65,170,60,163,58,156,51,156,57,160,61,150,59.5,142,59,137,54,141,53,140,48,135,43,130,42.5,129,40,128,35,126.5,34.5,126,37.5,125,39.5,121.5,40,118,39,119,37,122.5,37,120,34,122,31,121,28,119,25,116,22.8,110,21,108,21.5,106,18.5,109,13,107,10.5,105,8.5,103,10.5,100,13.5,100,9,103,5,104,1.5,101,3,98.5,8,98,15,94.5,16,94,19,91,22.5,87,21,85,19.5,80.3,15.5,80,10,77.5,8,76,10,73,17,72.8,21,69,22.5,67,24.8,61.5,25.2,57,26.3,56.4,27,53,26.8,50,30,48.5,30,48,28.5,50,26,51.5,24.5,54.5,24,56.5,26,59.8,22.5,57.5,19,55,17,52,16,45,13,43,13,42,16,39,21.5,35,28,34.5,29.5,32.5,30,34.5,31.5,35,34,36,36.5,32,36.2,28,36.7,27,38.5,26.5,40,29,41,31,41.2,36,41.8,41,41,41.5,42,37.5,44.5,38,47,34,46,33,45.5,30.5,46.5,28.5,43.5,28,41.5,26,40.8,23,40.3,24,38,22.5,36.5,21,38,19.5,41,16.5,41.5,18.5,40,16,38,15.7,40,12,42,10,44,8,44.2,3.5,43.2,3,41.5,0,39.5,-.5,38.5,-2,36.7,-5.3,36,-6.5,36.8],
[-17,21,-16.5,24,-13,27.5,-10,29.5,-9.5,32,-6,35.8,-2,35.1,3,36.8,10,37.3,11,35,10,33.5,15,32.3,20,32,20,30.5,25,31.7,30,31.4,32.5,31.2,34,29,32.5,29.5,33,27,35,24,37,21,38.5,18,40,15,43,12.5,44.5,10.5,51,11.8,51,10,48,5,44,1,41,-2,39.3,-5,40,-10.5,40.5,-15,35,-20,35.5,-24,32.8,-26.5,32.5,-29,28.5,-33,25.5,-34,20,-34.8,18.2,-33,16.5,-28.5,14.5,-22.5,11.8,-17,13.5,-12,12,-6,9,-1,9.5,3.5,6,4.3,-1,5,-4.5,5.2,-8,4.5,-11.5,7,-13.5,9.5,-15,11,-17,14.7,-16.2,19],
[114,-22,114,-26,115,-34,118,-35,123.5,-34,128,-32,131,-31.5,135,-35,138,-34.5,140,-38,143.5,-38.8,146.5,-39,150,-37.5,153,-31,153.5,-26,150,-22,146,-19,145.5,-15,143.5,-14,142.3,-10.7,141.5,-13,141,-17,139.5,-17.5,136.5,-15.5,137,-12,132.5,-11.5,130.5,-12.5,127,-14,125,-15,122,-17,121,-19.5,116.5,-20.7],
[-73,78,-60,82,-30,83.5,-20,80,-18,75,-22,70,-30,68,-40,65,-43,60,-48,61,-52,65,-54,69,-58,75,-66,76],
[-180,-90,180,-90,180,-72,150,-68,120,-66,90,-66,60,-67,30,-70,0,-70,-30,-72,-60,-66,-64,-68,-75,-73,-100,-74,-140,-76,-165,-78,-180,-78],
[-5,50,1.5,51,1.7,53,-.5,54.5,-2,56,-2,57.7,-4,58.6,-6,58,-5.5,56,-5,54.8,-3,54,-3,53,-4.5,52,-5.2,51.7,-3,51.3,-4.5,50.5],
[-10,51.8,-6,52,-6,54,-8,55,-10,54],[-24,65.5,-22,66.4,-16,66.5,-13.5,65,-18,63.5,-22,63.8],
[130.8,31,132,34,135,34,136,35.5,138,35,140,35,141,38,142,40,141.5,41.5,140,40,139.8,38,137,37,136,36,133,35.5,131,34.5],
[140,42,141.5,43,145,43.5,144,42.8,142,42,141,45.3],
[95,5.5,98,4,104,-1,106,-3,105,-5.8,102,-4,98,0,95.5,3],[109,1.5,113,3,117,7,119,5,118,1,116,-3.5,111,-3,109,-1],[105.5,-6,108,-6.5,114,-7.5,114.5,-8.5,107,-7.7],
[131,-1,135,-3.3,141,-2.6,147,-6,150,-10,146,-8,141,-9,138,-8,135,-4],[120,18.5,122,18.3,121.5,14,124,13,121,13.5,120,16],[122,7,126,7,125.5,9.5,123,8.5],
[43.5,-23,47,-25,50,-15,49.5,-12,47,-15,44,-17],[172.7,-34.5,178,-37.5,175,-41.5,174,-39.5],[172,-40.5,174,-41.7,171,-45,168,-46.5,166.5,-45.5,170,-43],
[79.8,9.5,81.8,7.5,81,6,80,6.2,79.8,8],[120,23,121.5,25.2,122,24,120.8,22],[-85,22,-80,23,-74,20,-77,19.8,-82,22],[-74.5,18.5,-72,20,-68.5,18.5,-71,17.8],
[52,71,56,75,68,77,58,73.5,54,70.5],[142,46,143.5,49,143,54,142,53.5],[144.5,-41,148.3,-41,148,-43.2,146,-43.8],
[-80,63,-70,63,-62,66,-70,70,-80,73,-90,70],[-90,76,-70,78,-62,82,-90,81],[-118,71,-105,73,-100,69,-110,68],[119,-1,125,1,124,-5.5,120,-5],[-88,48,-84,47,-85,46,-90,47]];
const CITIES=CITY_DATA.split(';').map(s=>{const a=s.split(',');return{n:a[0],la:+a[1],lo:+a[2],p:+a[3]}});
const COUNTRIES=COUNTRY_DATA.split(';').map(s=>{const a=s.split(',');return{n:a[0],la:+a[1],lo:+a[2],area:0}});
const dirLL=(la,lo)=>new V3(Math.cos(la*D2R)*Math.cos(lo*D2R),Math.sin(la*D2R),-Math.cos(la*D2R)*Math.sin(lo*D2R));
for(const c of CITIES)c.d=dirLL(c.la,c.lo);
for(const c of COUNTRIES)c.d=dirLL(c.la,c.lo);

