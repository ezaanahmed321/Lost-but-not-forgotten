/* ---------------------------------------------------------------------
   V9 ENGINE — real Earth, geography, city streaming, terrain, atmosphere exit,
   new missions and tools. Everything below is wrapped so a failure here
   can never break the core game loop.
   --------------------------------------------------------------------- */
const sstep9=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const V9E={ready:false,W:1024,H:512,land:null,dist:null,mt:null,imgOK:false,texState:'pending',borders:null,bMat:null,
 TEX:['assets/earth/earth_atmos_2048.jpg','https://cdn.jsdelivr.net/gh/mrdoob/three.js@r160/examples/textures/planets/earth_atmos_2048.jpg','https://raw.githubusercontent.com/mrdoob/three.js/r160/examples/textures/planets/earth_atmos_2048.jpg','https://threejs.org/examples/textures/planets/earth_atmos_2048.jpg'],
 LIGHTS:['assets/earth/earth_lights_2048.png','https://cdn.jsdelivr.net/gh/mrdoob/three.js@r160/examples/textures/planets/earth_lights_2048.png','https://raw.githubusercontent.com/mrdoob/three.js/r160/examples/textures/planets/earth_lights_2048.png'],
 CLOUDS:['assets/earth/earth_clouds_1024.png','https://cdn.jsdelivr.net/gh/mrdoob/three.js@r160/examples/textures/planets/earth_clouds_1024.png','https://raw.githubusercontent.com/mrdoob/three.js/r160/examples/textures/planets/earth_clouds_1024.png'],
 GEO:['assets/data/ne_110m_admin_0_countries.geojson','https://cdn.jsdelivr.net/gh/nvkelso/natural-earth-vector@master/geojson/ne_110m_admin_0_countries.geojson','https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson','https://cdn.jsdelivr.net/gh/datasets/geo-countries@master/data/countries.geojson'],
 /* ---- grids ---- */
 buildFromPoly(){const W=this.W,H=this.H,cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');c.fillStyle='#000';c.fillRect(0,0,W,H);c.fillStyle='#fff';
  for(const p of POLY){c.beginPath();for(let i=0;i+1<p.length;i+=2){const x=(p[i]+180)/360*W,y=(90-p[i+1])/180*H;i?c.lineTo(x,y):c.moveTo(x,y)}c.closePath();c.fill()}
  const d=c.getImageData(0,0,W,H).data,L=new Float32Array(W*H);for(let i=0;i<W*H;i++)L[i]=d[i*4]/255;this.setLand(L)},
 buildFromImage(img){try{const W=this.W,H=this.H,cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d',{willReadFrequently:true});c.drawImage(img,0,0,W,H);const d=c.getImageData(0,0,W,H).data,L=new Float32Array(W*H);
   for(let i=0;i<W*H;i++){const r=d[i*4],g=d[i*4+1],b=d[i*4+2],sea=(b>r+14&&b>=g-6&&b>60)||(b<70&&r<30&&g<60);const ice=r>190&&g>190&&b>190;L[i]=(sea&&!ice)?0:1}
   this.setLand(L);this.imgOK=true}catch(e){console.warn('[v9] image mask failed',e)}},
 setLand(L){const W=this.W,H=this.H,T=new Float32Array(W*H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){let s=0;for(let a=-1;a<=1;a++){const yy=Math.min(H-1,Math.max(0,y+a));for(let b=-1;b<=1;b++)s+=L[yy*W+((x+b+W)%W)]}T[y*W+x]=s/9}
  this.land=T;
  // chamfer distance to coast (in cells) for land cells
  const D=new Float32Array(W*H);for(let i=0;i<W*H;i++)D[i]=T[i]>.5?1e4:0;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(!D[i])continue;let m=D[i];if(x>0)m=Math.min(m,D[i-1]+1);if(y>0){m=Math.min(m,D[i-W]+1);if(x>0)m=Math.min(m,D[i-W-1]+1.41);if(x<W-1)m=Math.min(m,D[i-W+1]+1.41)}D[i]=m}
  for(let y=H-1;y>=0;y--)for(let x=W-1;x>=0;x--){const i=y*W+x;if(!D[i])continue;let m=D[i];if(x<W-1)m=Math.min(m,D[i+1]+1);if(y<H-1){m=Math.min(m,D[i+W]+1);if(x<W-1)m=Math.min(m,D[i+W+1]+1.41);if(x>0)m=Math.min(m,D[i+W-1]+1.41)}D[i]=m}
  this.dist=D;
  // mountain-range field 0..1
  const M=new Float32Array(W*H);
  for(const r of RANGE_DATA){const la=r[0],lo=r[1],ht=r[2]/62,rad=r[3];const x0=Math.floor((lo-rad*3+180)/360*W),x1=Math.ceil((lo+rad*3+180)/360*W),y0=Math.max(0,Math.floor((90-la-rad*3)/180*H)),y1=Math.min(H-1,Math.ceil((90-la+rad*3)/180*H));
   for(let y=y0;y<=y1;y++)for(let xx=x0;xx<=x1;xx++){const x=((xx%W)+W)%W,lat=90-(y+.5)/H*180,lon=(x+.5)/W*360-180;let dl=Math.abs(lon-lo);if(dl>180)dl=360-dl;const dd=Math.hypot((lat-la),dl*Math.cos(lat*D2R))/rad;M[y*W+x]+=ht*Math.exp(-dd*dd)}}
  for(let i=0;i<W*H;i++)M[i]=Math.min(1,M[i]);this.mt=M;this.ready=true},
 samp(G,u,v){const W=this.W,H=this.H;let x=u*W-.5,y=v*H-.5;const x0=Math.floor(x),y0=Math.max(0,Math.min(H-2,Math.floor(y))),fx=x-x0,fy=Math.max(0,Math.min(1,y-y0));const xa=((x0%W)+W)%W,xb=(xa+1)%W;
  return(G[y0*W+xa]*(1-fx)+G[y0*W+xb]*fx)*(1-fy)+(G[(y0+1)*W+xa]*(1-fx)+G[(y0+1)*W+xb]*fx)*fy},
 uv(dx,dy,dz){return[(Math.atan2(-dz,dx)/PI+1)*.5,.5-Math.asin(Math.max(-1,Math.min(1,dy)))/PI]},
 isLand(la,lo){if(!this.ready)return false;const u=(lo+180)/360,v=(90-la)/180;return this.samp(this.land,u,v)>.5},
 landDirLL(lat,lon){if(this.isLand(lat,lon))return dirLL(lat,lon);
  for(let r=1;r<=60;r++)for(let k=0;k<16;k++){const a=k/16*TAU,la=lat+Math.sin(a)*r*.25,lo=lon+Math.cos(a)*r*.25/Math.max(.3,Math.cos(lat*D2R));if(Math.abs(la)<85&&this.isLand(la,lo))return dirLL(la,lo)}return dirLL(lat,lon)},
 /* ---- terrain height (game units above sea sphere) ---- */
 terrH(b,dx,dy,dz,raw){
  const Rs=b.R,A=118,x=dx*Rs,y=dy*Rs,z=dz*Rs,[u,v]=this.uv(dx,dy,dz);
  const lf=this.samp(this.land,u,v),wob=(fbm(x/260+3.3,y/260,z/260,3)-.5)*.34+(fbm(x/45,y/45,z/45,2)-.5)*.12,lm=sstep9(.38,.62,lf+wob);let h=0;
  if(lm>0){const cd=this.samp(this.dist,u,v),inl=1-Math.exp(-cd/16),mt=this.samp(this.mt,u,v),n=fbm(x/3000+7,y/3000,z/3000,6),rg=1-Math.abs(fbm(x/800+2,y/800,z/800,5)*2-1);
   const base=.03+.10*inl+.20*Math.max(0,n-.35)*inl,rel=mt*(.35+1.0*rg*rg)*inl,pl=(rg*.5)*mt*.5;
   h=lm*A*Math.min(1.15,base+rel*.85+pl*.2);
   h+=lm*((fbm(x/30+5,y/30,z/30,3)-.5)*7*(.3+mt*1.4)+(fbm(x/6,y/6,z/6,2)-.5)*1.4);if(h<.05)h=.05*lm}
  if(h<0)h=0;
  if(!raw)h=applySpots(h,dx,dy,dz,Rs);
  return h},
 /* ---- textures ---- */
 n:0,gPend:false,
 loadImg(urls,cb,fail){let i=0;this.n++;const tryN=()=>{if(i>=urls.length){this.n--;fail&&fail();return}const im=new Image();im.crossOrigin='anonymous';im.onload=()=>{this.n--;try{cb(im)}catch(e){console.warn('[v9] tex',e)}};im.onerror=()=>{i++;tryN()};im.src=urls[i]};tryN()},
 setMap(mat,field,img,srgb){const t=new THREE.Texture(img);t.colorSpace=srgb===false?THREE.NoColorSpace:THREE.SRGBColorSpace;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());t.needsUpdate=true;
  mat.userData=mat.userData||{};mat.userData.v9real=mat.userData.v9real||{};mat.userData.v9real[field==='uniforms'?'uniforms':'map']=true;
  if(field==='uniforms'){const o=mat.uniforms.map.value;mat.uniforms.map.value=t;if(o&&o.dispose)o.dispose()}else{const o=mat.map;mat.map=t;if(o&&o.dispose)o.dispose()}mat.needsUpdate=true},
 loadTextures(){
  const m=earth.mesh.material;m.userData=m.userData||{};m.userData.v9real={map:true};this.texState='loading';
  this.loadImg(this.TEX,im=>{this.setMap(m,'map',im);this.buildFromImage(im);this.texState='real';this.afterMask();toast('EARTH · REAL SATELLITE IMAGERY LOADED','cyan')},()=>{this.texState='fallback';this.startFallbackTex()});
  if(earth.lightMat)this.loadImg(this.LIGHTS,im=>this.setMap(earth.lightMat,'uniforms',im));
  if(earth.clouds){this.loadImg(this.CLOUDS,im=>{try{const cm=earth.clouds.material,cv=document.createElement('canvas');cv.width=im.width;cv.height=im.height;const c=cv.getContext('2d',{willReadFrequently:true});c.drawImage(im,0,0);const id=c.getImageData(0,0,cv.width,cv.height),d=id.data;let op=true;for(let i=3;i<d.length;i+=4)if(d[i]<250){op=false;break}if(op){for(let i=0;i<d.length;i+=4){d[i+3]=d[i];d[i]=d[i+1]=d[i+2]=255}c.putImageData(id,0,0)}cm.userData=cm.userData||{};this.setMap(cm,'map',cv)}catch(e){logErr(e)}})}
  this.loadBorders()},
 afterMask(){try{for(const lv of TERR.lv)if(lv)lv.key='';0}catch(e){logErr(e)}},
 /* offline texture generated from the embedded outlines, in slices across frames */
 fb:null,
 startFallbackTex(){const W=1024,H=512,cv=document.createElement('canvas');cv.width=W;cv.height=H;this.fb={cv,cx:cv.getContext('2d'),img:cv.getContext('2d').createImageData(W,H),y:0,W,H}},
 fbStep(){const f=this.fb;if(!f)return;const t0=performance.now();
  while(f.y<f.H&&performance.now()-t0<5){const y=f.y++,lat=(.5-(y+.5)/f.H)*PI,cl=Math.cos(lat),sl=Math.sin(lat);
   for(let x=0;x<f.W;x++){const lon=((x+.5)/f.W)*TAU-PI,dx=cl*Math.cos(lon),dz=-cl*Math.sin(lon),i=(y*f.W+x)*4,lf=this.land[y*f.W+x];let r,g,b;
    if(lf<.5){const dd=Math.min(1,this.dist?0:0);const n=fbm(dx*5+9,sl*5,dz*5,3);const dp=.35+.3*n;r=10+20*dp;g=50+60*dp;b=110+80*dp;
     if(Math.abs(lat)>1.25){r=g=b=235}}
    else{const n=fbm(dx*3,sl*3,dz*3,4),m=fbm(dx*9+4,sl*9,dz*9,3),al=Math.abs(lat),mt=this.mt[y*f.W+x],dry=Math.max(0,1-Math.abs(al-.45)/.3)*(m>.45?1:.3);
     r=60+50*n+dry*120+mt*80;g=105+40*n+dry*70+mt*30;b=55+30*n+dry*20+mt*50;if(al>1.1||mt>.8){r=g=b=Math.max(r,230)}else if(al>.95){r=r*.5+120;g=g*.5+125;b=b*.5+115}}
    f.img.data[i]=r;f.img.data[i+1]=g;f.img.data[i+2]=b;f.img.data[i+3]=255}}
  if(f.y>=f.H){f.cx.putImageData(f.img,0,0);const m=earth.mesh.material;this.setMap(m,'map',f.cv);this.fb=null;toast('EARTH · OFFLINE MAP IN USE','warn')}},
 /* ---- borders ---- */
 mkLines(segs,color,op){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(segs),3));
  const m=new THREE.LineBasicMaterial({color,transparent:true,opacity:op,depthWrite:false});const l=new THREE.LineSegments(g,m);l.frustumCulled=false;l.renderOrder=2;return l},
 ring2seg(ring,out,R){let p=null;for(const c of ring){const d=dirLL(c[1],c[0]);if(p&&Math.abs(c[0]-p[0])<100){out.push(p.d.x*R,p.d.y*R,p.d.z*R,d.x*R,d.y*R,d.z*R)}p={0:c[0],d:d}}},
 geoSegs(gj){const out=[],R=earth.R/earth.node.scale.x*1.0016;const fs=gj.features||[];for(const f of fs){const g=f.geometry;if(!g)continue;const polys=g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[];for(const p of polys)for(const ring of p)this.ring2seg(ring,out,R)}return out},
 loadBorders(){
  const place=segs=>{if(!segs.length)return;if(this.borders){earth.node.remove(this.borders);this.borders.geometry.dispose()}const l=this.mkLines(segs,0xffd89a,.0);earth.node.add(l);this.borders=l;this.bMat=l.material};
  // offline fallback: continent outlines
  const fb=[],R=earth.R/earth.node.scale.x*1.0016;for(const p of POLY){this.ring2seg((()=>{const a=[];for(let i=0;i+1<p.length;i+=2)a.push([p[i],p[i+1]]);a.push([p[0],p[1]]);return a})(),fb,R)}place(fb);this.bKind='coast';
  let i=0;this.gPend=true;setTimeout(()=>{this.gPend=false},12000);const tryN=()=>{if(i>=this.GEO.length){this.gPend=false;return}fetch(this.GEO[i]).then(r=>{if(!r.ok)throw 0;return r.json()}).then(j=>{const s=this.geoSegs(j);if(s.length){place(s);this.bKind='borders';this.gPend=false;toast('COUNTRY BORDERS LOADED','cyan')}else{i++;tryN()}}).catch(()=>{i++;tryN()})};tryN()},
 /* ---- screen labels ---- */
 cv:null,cx:0,lbT:0,
 labels(dt){
  if(!this.cv){const c=this.cv=document.createElement('canvas');c.id='geoCv';c.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:3';document.body.appendChild(c);this.cx=c.getContext('2d')}
  const W=innerWidth,H=innerHeight,dpr=Math.min(devicePixelRatio||1,2);if(this.cv.width!==Math.round(W*dpr)){this.cv.width=Math.round(W*dpr);this.cv.height=Math.round(H*dpr)}
  const c=this.cx;c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H);
  if(S.ui!=='play'||S.photo||S.hyper||S.warp||S.cine||settings.geo===false||S.loc!=='sol'||EVA.cabin())return;
  const R=earth.R,dist=S.pos.distanceTo(earth.pos),alt=dist-R,a=alt/R;if(a>8||a<0)return;
  // fade borders with altitude
  if(this.bMat){this.bMat.opacity=Math.min(.55,Math.max(0,(a-.015)/.08)*.55)*(a>6?Math.max(0,(8-a)/2):1)}
  if(a<.0015&&!(SURF.b===earth))return;
  c.font='600 12px "Barlow Condensed",sans-serif';c.textBaseline='middle';c.shadowColor='#000';c.shadowBlur=4;
  const q=earth.rotQ,cp=camera.position,_n=this._n||(this._n=new V3()),_p2=this._p2||(this._p2=new V3());let drawn=0;
  const vis=(d,rr)=>{_n.copy(d).applyQuaternion(q);_p2.copy(earth.pos).addScaledVector(_n,rr);_v.copy(_p2).sub(cp);const dd=_v.length();if(dd<1)return null;if(_v.dot(_n)>0.02*dd)return null;_p2.project(camera);if(_p2.z>1||Math.abs(_p2.x)>1.05||Math.abs(_p2.y)>1.05)return null;return[(_p2.x*.5+.5)*W,(-_p2.y*.5+.5)*H,dd]};
  const minPop=a>1.4?14:a>.6?6:a>.25?2.5:a>.08?.9:a>.02?.35:0;
  if(a>.07){c.fillStyle='rgba(255,226,170,.92)';c.textAlign='center';c.font='700 '+(a>1?11:13)+'px "Barlow Condensed",sans-serif';
   for(const k of COUNTRIES){if(drawn>46)break;const s=vis(k.d,R*1.003);if(!s)continue;c.fillText(k.n.toUpperCase(),s[0],s[1]);drawn++}}
  c.textAlign='left';c.font='600 12px "Barlow Condensed",sans-serif';drawn=0;
  for(const k of CITIES){if(k.p<minPop||drawn>70)continue;const s=vis(k.d,R*1.002);if(!s)continue;c.fillStyle='rgba(240,248,255,.95)';c.beginPath();c.arc(s[0],s[1],Math.max(1.5,Math.min(3.5,Math.sqrt(k.p)*.7)),0,TAU);c.fill();c.fillText(k.n,s[0]+6,s[1]);drawn++}
  if(a<.12){c.fillStyle='rgba(143,227,166,.95)';for(const k of LM_DATA){if(drawn>110)break;const d=k.d||(k.d=dirLL(k[1],k[2]));const s=vis(d,R*1.002);if(!s)continue;c.fillText('◆ '+k[0],s[0]+6,s[1]);drawn++}
   c.fillStyle='rgba(150,205,255,.95)';for(const k of AP_DATA){const d=k.d||(k.d=dirLL(k[1],k[2]));const s=vis(d,R*1.002);if(!s)continue;c.fillText('✈ '+k[0],s[0]+6,s[1]);drawn++}}
  c.shadowBlur=0},
 /* ---- streaming sites (cities, landmarks, airports) ---- */
 live:new Map(),sT:0,mats:null,geos:null,
 mk(){if(this.mats)return;this.mats={road:new THREE.MeshStandardMaterial({color:0x1d2025,roughness:.95}),rw:new THREE.MeshStandardMaterial({color:0x2c2f34,roughness:.95}),wh:new THREE.MeshStandardMaterial({color:0xefefef,roughness:.7}),
  stone:new THREE.MeshStandardMaterial({color:0xcfc3a8,roughness:.85}),steel:new THREE.MeshStandardMaterial({color:0xaab4c0,roughness:.45,metalness:.5}),dome:new THREE.MeshStandardMaterial({color:0xe9e4d6,roughness:.6}),
  red:new THREE.MeshStandardMaterial({color:0xb8412f,roughness:.6}),gold:new THREE.MeshStandardMaterial({color:0xd8b04a,roughness:.4,metalness:.6}),green:new THREE.MeshStandardMaterial({color:0x58783f,roughness:.9})};
  this.geos={box:INFRA.box,cyl:(g=>{g.translate(0,.5,0);return g})(new THREE.CylinderGeometry(1,1,1,18)),cone:(g=>{g.translate(0,.5,0);return g})(new THREE.ConeGeometry(1,1,4,1)),cone2:(g=>{g.translate(0,.5,0);return g})(new THREE.ConeGeometry(1,1,16,1)),sph:new THREE.SphereGeometry(1,16,10),hemi:new THREE.SphereGeometry(1,18,8,0,TAU,0,PI/2),tor:new THREE.TorusGeometry(1,.06,6,28)}},
 stFor(d,name,R){const t1=new V3().crossVectors(Y,d);if(t1.lengthSq()<1e-4)t1.set(1,0,0);t1.normalize();const t2=new V3().crossVectors(d,t1);const q0=new THREE.Quaternion().setFromUnitVectors(Y,d),xp=new V3(1,0,0).applyQuaternion(q0),dxp=new V3().crossVectors(d,xp);
  return{s:{n:name},d,t1,t2,R,rng:mulberry(hashStr(name)),grp:new THREE.Group(),yaw0:Math.atan2(t1.dot(dxp),t1.dot(xp))}},
 buildCity(c){const st=this.stFor(c.d,c.n,0),rng=st.rng,gfx=settings.gfx,sc=gfx==='low'?.55:gfx==='med'?.8:1;const R=Math.round(Math.min(2100,Math.max(380,(260+300*Math.sqrt(c.p))*sc)));st.R=R;
  const B=70,n=Math.floor(R/B),bl=[],rd=[];
  for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){const x=i*B,z=j*B,r=Math.hypot(x,z);if(r>R)continue;const f=1-r/R;if(rng()>.35+.65*Math.min(1,f*1.6))continue;const cnt=1+Math.floor(rng()*(f>.5?3:2));
   for(let q=0;q<cnt;q++){const w=12+rng()*24,d=12+rng()*24,h=6+Math.pow(rng(),2.3)*(24+f*f*(110+Math.min(260,c.p*14)));bl.push([x+(rng()-.5)*(B-w-12),z+(rng()-.5)*(B-d-12),0,w,h,d,0])}}
  for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){const x=i*B-B/2,z=j*B-B/2;if(Math.hypot(x,z)>R)continue;rd.push([x+B/2,z,0,B,.6,6,.05]);rd.push([x,z+B/2,Math.PI/2,B,.6,6,.05])}
  INFRA.inst(st,bl,INFRA.bm,(col,a)=>{col.setHSL(.56+((a[0]*7.3+a[1]*3.1)%1+1)%1*.1,.06+(((a[0]*1.7)%1+1)%1)*.1,.32+(((a[1]*5.9)%1+1)%1)*.4)});
  INFRA.inst(st,rd,this.mats.road,null);
  // park / river-ish green patches on the outskirts
  const gr=[];for(let k=0;k<Math.min(24,n*2);k++){const a=rng()*TAU,r=R*(.5+rng()*.5);gr.push([Math.cos(a)*r,Math.sin(a)*r,0,B*(1+rng()*2),.3,B*(1+rng()*2),.04])}INFRA.inst(st,gr,this.mats.green,null);
  return{st,reach:R+5200,kind:'city',R,spot:TERR.mkSpot(earth,c.d,R+280,R+900,10),lift:0}},
 buildLM(l){const d=l.d||(l.d=dirLL(l[1],l[2])),st=this.stFor(d,l[0],160),h0=terrH(earth,d.x,d.y,d.z,true),lift=h0-10,H=l[4],g=this.geos,m=this.mats,one=(geo,mat,x,z,yaw,sx,sy,sz,ly)=>INFRA.one(st,geo,mat,x,z,yaw,sx,sy,sz,(ly||0)+lift);
  switch(l[3]){
   case'tower':one(g.cone,m.steel,0,0,.78,H*.22,H,H*.22);one(g.box,m.steel,0,0,0,H*.3,H*.12,H*.3);break;
   case'spire':one(g.box,m.steel,0,0,0,H*.14,H*.7,H*.14);one(g.cone,m.steel,0,0,.78,H*.1,H*.45,H*.1,H*.7);break;
   case'statue':one(g.box,m.stone,0,0,0,H*.4,H*.3,H*.4);one(g.cyl,m.stone,0,0,0,H*.14,H*.7,H*.14,H*.3);one(g.sph,m.stone,0,0,0,H*.08,H*.08,H*.08,H*.95);break;
   case'pyr':one(g.cone,m.stone,0,0,.78,H*.9,H,H*.9);break;
   case'dome':one(g.box,m.dome,0,0,0,H*1.1,H*.35,H*1.1);one(g.hemi,m.dome,0,0,0,H*.6,H*.6,H*.6,H*.35);for(const[a,b]of[[1,1],[-1,1],[1,-1],[-1,-1]])one(g.cyl,m.dome,a*H*.7,b*H*.7,0,H*.07,H*.8,H*.07);break;
   case'stad':one(g.cyl,m.stone,0,0,0,H*1.3,H*.35,H*1.3);one(g.cyl,m.road,0,0,0,H*.9,H*.4,H*.9);break;
   case'opera':for(let i=0;i<4;i++)one(g.hemi,m.wh,(i-1.5)*H*.4,0,0,H*.35,H*.55-i*.04*H,H*.35);one(g.box,m.stone,0,0,0,H*2,H*.12,H*.9);break;
   case'bridge':one(g.box,m.red,0,0,0,H*3,H*.05,H*.14);for(const x of[-H*.9,H*.9])one(g.box,m.red,x,0,0,H*.1,H*.9,H*.1);break;
   case'cube':one(g.box,m.stone,0,0,0,H*.9,H,H*.9);break;
   case'twin':for(const x of[-H*.15,H*.15])one(g.box,m.steel,x,0,0,H*.14,H,H*.14);one(g.box,m.steel,0,0,0,H*.3,H*.04,H*.06,H*.6);break;
   case'sphere':one(g.cyl,m.steel,0,0,0,H*.08,H*.7,H*.08);one(g.sph,m.red,0,0,0,H*.22,H*.22,H*.22,H*.72);break;
   case'arch':for(const x of[-H*.4,H*.4])one(g.box,m.stone,x,0,0,H*.2,H*.9,H*.25);one(g.box,m.stone,0,0,0,H,H*.2,H*.25,H*.8);break;
   case'wheel':{const t=one(g.tor,m.wh,0,0,0,H*.5,H*.5,H*.5,H*.55);one(g.box,m.wh,0,0,0,H*.04,H*.55,H*.04);break}
   case'sail':one(g.cone,m.wh,0,0,.78,H*.4,H,H*.12);break;
   case'wall':one(g.box,m.stone,0,0,0,H*4,H*.4,H*.18);break;
   default:one(g.box,m.stone,0,0,0,H*.5,H*.5,H*.5)}
  return{st,reach:4200,kind:'lm',R:160,spot:TERR.mkSpot(earth,d,200,520,h0),lift:0}},
 buildAP(a){const d=a.d||(a.d=dirLL(a[1],a[2])),st=this.stFor(d,a[0]+'AP',700),h0=terrH(earth,d.x,d.y,d.z,true),lift=h0-10,g=this.geos,m=this.mats,yaw=(a[3]||90)*D2R,one=(geo,mat,x,z,yw,sx,sy,sz,ly)=>INFRA.one(st,geo,mat,x,z,yw,sx,sy,sz,(ly||0)+lift);
  one(g.box,m.rw,0,0,yaw,1500,.7,48);one(g.box,m.wh,0,0,yaw,1350,.8,1.6);one(g.box,m.rw,60,-130,yaw,1100,.6,26);
  const tx=Math.cos(yaw)*0+Math.sin(yaw)*-140,tz=Math.cos(yaw)*140;one(g.box,m.steel,tx,tz,yaw,160,22,60);one(g.cyl,m.wh,tx+Math.sin(yaw)*90,tz+Math.cos(yaw)*90,0,5,45,5);
  return{st,reach:5200,kind:'ap',R:700,spot:TERR.mkSpot(earth,d,820,1500,h0),lift:0}},
 clearAll(){for(const[k,o]of this.live){this.drop(o,true)}this.live.clear()},
 drop(o,quiet){const i=TERR.spots.indexOf(o.spot);if(i>=0)TERR.spots.splice(i,1);o.st.grp.traverse(x=>{if(x.isInstancedMesh)x.dispose()});if(o.st.grp.parent)o.st.grp.parent.remove(o.st.grp);if(!quiet)for(const lv of TERR.lv)if(lv)lv.key=''},
 streamTick(dt){
  if(!(TERR.on&&TERR.b===earth&&INFRA.G&&this.ready)){if(this.live.size)this.clearAll();return}
  if(settings.terrain===false||settings.gfx==='low')return;
  this.sT-=dt;if(this.sT>0)return;this.sT=.6;this.mk();
  const P=EVA.mode==='out'?EVA.pos:S.pos;_gv.copy(P).sub(earth.pos).applyQuaternion(_gq.copy(earth.rotQ).invert());const l=_gv.length()||1,dx=_gv.x/l,dy=_gv.y/l,dz=_gv.z/l,Rs=earth.R;
  const arc=d=>Math.acos(Math.min(1,dx*d.x+dy*d.y+dz*d.z))*Rs;
  const skipSite=d=>{for(const s of INFRA.list)if(s.d.dot(d)>Math.cos(1400/Rs))return true;return false};
  // drop far ones
  let removed=false;for(const[k,o]of[...this.live]){if(arc(o.st.d)>o.reach*1.25){this.drop(o,true);this.live.delete(k);removed=true}}if(removed)for(const lv of TERR.lv)if(lv)lv.key='';
  const maxLive=settings.gfx==='med'?5:9;if(this.live.size>=maxLive)return;
  let best=null,bd=1e9;
  const consider=(key,d,reach,make,skip)=>{if(this.live.has(key)||nearPad(d,key[0]==='a'?1800:1200))return;const a=arc(d);if(a<reach&&a<bd&&!(skip&&skipSite(d))){bd=a;best={key,make}}};
  for(const c of CITIES){if(c.p<(settings.gfx==='med'?1.5:.5))continue;consider('c'+c.n,c.d,Math.min(2100,260+300*Math.sqrt(c.p))+3600,()=>this.buildCity(c),true)}
  for(const l2 of LM_DATA){const d=l2.d||(l2.d=dirLL(l2[1],l2[2]));consider('l'+l2[0],d,3600,()=>this.buildLM(l2),false)}
  for(const a2 of AP_DATA){const d=a2.d||(a2.d=dirLL(a2[1],a2[2]));if(a2[0].indexOf('Shuttle')>=0)continue;consider('a'+a2[0],d,4200,()=>this.buildAP(a2),false)}
  if(!best)return;
  try{const o=best.make();INFRA.G.add(o.st.grp);TERR.spots.push(o.spot);this.live.set(best.key,o);for(const lv of TERR.lv)if(lv)lv.key=''}catch(e){console.warn('[v9] site build failed',best.key,e)}}};

/* ====================== V9 CORE ====================== */
const V9={ver:'v9',nlog:[],inited:false,
 atmoExit(b){
  const up=S.pos.clone().sub(b.pos),r=up.length();if(r<1)return false;up.multiplyScalar(1/r);
  const rel=S.vel.clone().sub(b.vel);if(rel.dot(up)<=0)return false;
  const dir=rel.lengthSq()>1e-6?rel.clone().normalize():up.clone();
  S.pos.copy(b.pos).addScaledVector(up,b.R+b.atmoH);S.vel.copy(b.vel).addScaledVector(dir,10);S.orbit=false;S.ap=null;S.inAtmo=false;S.heat=0;
  chimeToast('ATMOSPHERE BOUNDARY · SPEED SET TO 10 m/s','cyan');subs([['HOUSTON','You are at the edge of '+b.name+'\'s atmosphere. We have slowed you to ten metres per second so you can line up your next burn.']]);return true},
 init(){
  if(this.inited)return;this.inited=true;
  // ---- Earth ----
  try{V9E.buildFromPoly();V9E.loadTextures()}catch(e){console.error('[v9] earth',e)}
  // ---- quality-of-life ----
  this.applyMode();this.ui();this.missions();
  // ---- loading gate: nothing can start until everything is ready ----
  {const bs=$('btnStart'),bc=$('btnContinue'),lm=$('loadmsg'),t0=performance.now();this.gate=true;
   const iv=setInterval(()=>{const el=(performance.now()-t0)/1000;if(S.ui!=='intro'){this.gate=false;clearInterval(iv);return}
    const pend=[];if(texJobs.length)pend.push('PLANET TEXTURES '+texDone+'/'+texTotal);if(V9E.n>0||V9E.texState==='loading')pend.push('EARTH IMAGERY');if(V9E.fb)pend.push('OFFLINE MAP');if(V9E.gPend)pend.push('COUNTRY BORDERS');
    if(pend.length&&el<20){bs.disabled=true;bc.disabled=true;if(lm)lm.textContent='LOADING · '+pend.join(' · ')}
    else{this.gate=false;clearInterval(iv);bs.disabled=false;try{refreshSlots()}catch(e){logErr(e)}if(lm)lm.textContent=(pend.length?'READY (SOME ONLINE DATA UNAVAILABLE) · ':'ALL SYSTEMS READY · ')+'EARTH: '+(V9E.texState==='real'?'SATELLITE IMAGERY':'OFFLINE MAP')+' · '+(V9E.bKind==='borders'?'BORDERS':'COASTLINES')}},250)}
  addEventListener('keydown',e=>{if(e.target&&/INPUT|TEXTAREA/.test(e.target.tagName))return;if(S.ui!=='play')return;
   if(e.code==='Backquote'&&!e.repeat){toggleOrbitLine()}else if(e.code==='Backslash'&&!e.repeat){this.where()}else if(e.code==='Quote'&&!e.repeat){this.hangar()}else if(e.code==='Semicolon'&&!e.repeat){this.atlas()}});
  every(60000,()=>this.anniv());setTimeout(()=>this.anniv(),9000);
  // notification log

 },
 applyMode(){const d=settings.diff||'pilot';HULL_K={explorer:.25,pilot:.45,veteran:.6}[d]||.45;FUEL_USE_K={explorer:.075,pilot:.2,veteran:.5}[d]||.2;document.body.classList.toggle('psafe',!!settings.psafe)},
 tick(dt,t){
  V9E.fbStep();V9E.labels(dt);V9E.streamTick(dt);
  if(settings.sandbox&&S.started&&!S.over){S.fuel=100;S.hfuel=100;S.hull=Math.max(S.hull,100)}
  this.dvT=(this.dvT||0)-dt;if(this.dvT<=0){this.dvT=.5;const el=$('stDV');if(el){const burn=fuelK()*.6*(S.perks.cells?.85:1)*FUEL_USE_K,acc=MAX_ACC*(S.perks.thrust?1.15:1)*(1+.1*(1-S.fuel/100))*(S.upg&&S.upg.eng?1+.06*S.upg.eng:1);el.textContent=settings.sandbox||burn<=0?'∞':Math.round(S.fuel*acc/burn).toLocaleString()+' m/s';el.title='Velocity change left in the tank at normal thrust (boost uses more)'}}
  this.dbgT=(this.dbgT||0)-dt;if(settings.debug&&this.dbgT<=0){this.dbgT=.5;let el=$('dbgInfo');if(!el){el=document.createElement('div');el.id='dbgInfo';el.style.cssText='position:fixed;left:8px;bottom:8px;z-index:30;font:11px monospace;color:#8f8;background:rgba(0,0,0,.5);padding:4px 6px;pointer-events:none';document.body.appendChild(el)}const i=renderer.info.render;el.textContent='calls '+i.calls+' tris '+i.triangles+' geo '+renderer.info.memory.geometries+' tex '+renderer.info.memory.textures+' · errors '+ERRLOG.size;el.title=[...ERRLOG].map(([k,n])=>n+'× '+k).join('\n')}else if(!settings.debug){const el=$('dbgInfo');if(el)el.remove()}
  this.contractTick();
 },
 hangar(){if(S.ui!=='play')return;if(!S.side)toggleSide(true);if(S.openSec!=='shop'){const h=document.querySelector('.acc[data-sec="shop"] .hd');if(h)h.click()}},
 atlas(){
  let el=$('atlasP');if(el){el.remove();return}if(S.ui!=='play'||S.loc!=='sol')return;try{unlockMouse()}catch(e){logErr(e)}
  el=document.createElement('div');el.id='atlasP';el.style.cssText='position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(440px,92vw);max-height:78vh;display:flex;flex-direction:column;z-index:40;background:rgba(10,13,18,.95);border:1px solid #556;border-radius:8px;padding:12px;font:600 14px sans-serif;color:#dfe8f5';
  el.innerHTML='<div style="letter-spacing:3px;font-size:11px;margin-bottom:6px">EARTH ATLAS · FLY TO A PLACE &nbsp; <button class="key sm" id="atX">Close</button></div><input id="atQ" placeholder="Search city, landmark or airport…" style="width:100%;padding:8px;margin-bottom:6px;background:#161b22;color:#fff;border:1px solid #445;border-radius:6px"><div id="atL" style="overflow-y:auto;flex:1"></div>';document.body.appendChild(el);
  const all=[...CITIES.map(c=>({n:c.n,k:'City',la:c.la,lo:c.lo,p:c.p})),...LM_DATA.map(l=>({n:l[0],k:'Landmark',la:l[1],lo:l[2],p:.05})),...AP_DATA.map(a=>({n:a[0]+' airport',k:'Airport',la:a[1],lo:a[2],p:.01}))].sort((a,b)=>b.p-a.p);
  const draw=()=>{const q=$('atQ').value.trim().toLowerCase(),L=all.filter(x=>!q||x.n.toLowerCase().includes(q)).slice(0,60);$('atL').innerHTML='';for(const x of L){const b=document.createElement('button');b.className='key sm';b.style.cssText='display:block;width:100%;text-align:left;margin:2px 0';b.textContent=x.n+' · '+x.k;b.onclick=()=>{this.flyTo(x.la,x.lo,x.n);el.remove()};$('atL').appendChild(b)}};
  $('atQ').oninput=draw;$('atX').onclick=()=>el.remove();draw();setTimeout(()=>{try{$('atQ').focus()}catch(e){logErr(e)}},50)},
 flyTo(la,lo,name){if(S.loc!=='sol'||S.hyper||S.warp){toast('CANNOT FLY THERE FROM HERE','warn');return}
  if(EVA.on)EVA.end();const d=dirLL(la,lo).applyQuaternion(earth.rotQ),alt=(SURF.b===earth)?2200:earth.R*.3;
  S.landed=null;S.pos.copy(earth.pos).addScaledVector(d,earth.R+alt);S.vel.copy(earth.vel);S.orbit=false;S.ap=null;
  toast('OVER '+name.toUpperCase(),'cyan');subs([['HOUSTON','Teleport complete. You are above '+name+'. Descend gently.']])},
 where(){const b=S.ref,t=S.target&&byId[S.target],m=MBY[S.track],o=currentObj();
  const alt=b&&b.isBody?Math.max(0,S.pos.distanceTo(b.pos)-b.R):0;
  const L=['NEAREST BODY · '+(b?b.name:'deep space')+(b&&b.isBody?' · ALT '+fmt(alt)+' u':''),'TARGET · '+(t?t.name+' · '+fmt(S.pos.distanceTo(t.pos))+' u':'none'),'MISSION · '+(m?m.title:'none'),'OBJECTIVE · '+(o?o.t:'—'),'FUEL '+Math.round(S.fuel)+'% · HULL '+Math.round(S.hull)+'%'];
  uiConfirm(L.join('\n'),null,null,['Close',null])},
 anniv(){if(!S.started||S.ui!=='play')return;const d=new Date(),k=(d.getMonth()+1)+'-'+d.getDate(),A={'12-25':'Today is the anniversary of Beagle 2\'s landing attempt, Christmas Day 2003.','7-20':'Today is the anniversary of Apollo 11\'s landing, July 20, 1969.','9-5':'Today is the anniversary of Voyager 1\'s launch, September 5, 1977.','10-4':'Today is the anniversary of Sputnik 1, October 4, 1957.','1-31':'Today is the anniversary of Explorer 1, January 31, 1958.','4-12':'Today is the anniversary of Gagarin\'s flight, April 12, 1961.','12-3':'Today is the anniversary of Mars Polar Lander\'s last signal, December 3, 1999.'}[k];
  if(A&&S.flags['an'+k]!==d.getFullYear()){S.flags['an'+k]=d.getFullYear();S.score+=100;subs([['HOUSTON',A+' A little something for remembering.']]);toast('ANNIVERSARY BONUS +100','good')}},
 ui(){
  const hud=$('hud');
  if(hud&&!$('btnHG')){const b=document.createElement('button');b.id='btnHG';b.className='key sm';b.textContent='HANGAR';b.title='Hangar shop [\']';b.onclick=()=>this.hangar();hud.appendChild(b)}
  if(hud&&!$('btnAT')){const b=document.createElement('button');b.id='btnAT';b.className='key sm';b.textContent='ATLAS';b.title='Earth atlas [;]';b.onclick=()=>this.atlas();hud.appendChild(b)}
  if(hud&&!$('btnFS')){const b=document.createElement('button');b.id='btnFS';b.className='key sm';b.textContent='FULLSCREEN';b.title='Fullscreen [U]';b.onclick=()=>toggleFullscreen();hud.appendChild(b)}
  const host=$('extraSet9');if(!host)return;
  const row=(label,btn)=>{const r=document.createElement('div');r.className='sideRow';const sp=document.createElement('span');sp.textContent=label;const g=document.createElement('div');g.className='grp';g.appendChild(btn);r.append(sp,g);host.appendChild(r)};
  const B=(t,f)=>{const b=document.createElement('button');b.className='key sm';b.textContent=t;b.onclick=()=>{try{AUD.click()}catch(e){logErr(e)}f(b)};return b};
  const tg=(key,label,on,off,cb)=>row(label,B(settings[key]?on:off,b=>{settings[key]=!settings[key];b.textContent=settings[key]?on:off;saveSettings();cb&&cb()}));
  const h=document.createElement('div');h.className='cap';h.style.cssText='margin:12px 0 4px;letter-spacing:3px';h.textContent='WORLD · V9';host.appendChild(h);
  row('Geography labels',B(settings.geo===false?'OFF':'ON',b=>{settings.geo=settings.geo===false?true:false;b.textContent=settings.geo===false?'OFF':'ON';saveSettings()}));

  tg('sandbox','Sandbox (infinite fuel & hull)','ON','OFF');
  tg('psafe','Photosensitive-safe (no flashes)','ON','OFF',()=>this.applyMode());
  tg('debug','Debug overlay (draw calls)','ON','OFF');
  row('Where am I?  [\\]',B('Show',()=>this.where()));row('Hangar shop  [\']',B('Open',()=>this.hangar()));row('Earth atlas  [;]',B('Open',()=>this.atlas()));
  row('Notification log',B('Open',()=>uiConfirm(this.nlog.slice(-24).join('\n')||'Nothing yet.',null,null,['Close',null])));
  row('Settings presets',B('Low-end phone',()=>{Object.assign(settings,{gfx:'low',geo:false,bloom:0});saveSettings();toast('PRESET · LOW-END PHONE — RESTART TO APPLY','good')}));
  row('Reset settings',B('Reset',()=>uiConfirm('Reset every setting to default?',()=>{try{localStorage.removeItem('lbnf_settings')}catch(e){logErr(e)}location.reload()},null)));
  row('Contract',B('New',()=>this.newContract(true)));
  row('What\'s new',B('v9',()=>uiConfirm('V9 · WHAT CHANGED\n\n• Real Earth: satellite imagery, country borders, 330+ cities, landmarks and airports at their true positions\n• Cities, landmarks and runways stream in as you fly low\n• Terrain v2: ridged mountains, coast-aware land, slope and snow shading\n• Leaving an atmosphere places you at its exact edge at 10 m/s\n• 11 more lost machines and 4 new missions\n• Bug fixes, Veteran mode, Sandbox, notification log, Δv readout',null,null,['Close',null])));
 },
 /* ---- contracts ---- */
 contractTick(){const c=S.stat&&S.stat.v9c;if(!c||c.done)return;if(S.landed&&S.landed.id===c.id&&!c.done){c.done=1;S.score+=c.reward;chimeToast('CONTRACT COMPLETE · '+byId[c.id].name.toUpperCase()+'  +'+c.reward)}},
 newContract(force){if(!S.started)return;const pool=ents.filter(e=>e.isBody&&e.loc==='sol'&&!e.gas&&!e.deadly&&e.id!=='sun'&&e.id!=='earth'&&e.R<1000);if(!pool.length)return;const e=pool[Math.floor(Math.random()*pool.length)];S.stat.v9c={id:e.id,reward:150+Math.floor(Math.random()*350),done:0};S.target=e.id;toast('CONTRACT · LAND ON '+e.name.toUpperCase()+' · +'+S.stat.v9c.reward,'cyan');subs([['HOUSTON','New contract: touch down on '+e.name+'. Target set.']])},
 /* ---- new lost machines and missions ---- */
 missions(){
  const gold=LM(0xc9a24a),white=LM(0xdadada),T=makeThing;
  const add=(id,name,kind,col,opts)=>{if(byId[id])return;const g=makeProbe(kind,gold,white);beacon(col,.022,g,0,kind==='orbiter'?0:2,0);T(Object.assign({id,name,cat:'lost',node:g,pickR:10,interact:'collect',verb:opts.verb||'RECOVER',color:'#'+col.toString(16).padStart(6,'0')},opts.o))};
  const D=(id,type,o)=>db(id,type,o);
  D('isee3','Space Probe (revived, then retired)',{status:'Revived by citizen scientists in 2014; ignition failed; still in solar orbit',launch:'Aug 12, 1978',agency:'NASA',location:'Heliocentric orbit near Earth',what:'ISEE-3 became the first comet probe as ICE. In 2014 a crowd-funded team of volunteers talked to it again after 36 years.',why:'A reminder that old machines can be woken by people who care.',fun:'The team used spare radio gear and an old operations manual found in a basement.'});
  D('image','Magnetosphere Satellite',{status:'Silent from Dec 2005; rediscovered by an amateur in Jan 2018',launch:'Mar 25, 2000',agency:'NASA',location:'High Earth orbit',what:'IMAGE imaged Earth\'s plasma environment. An amateur astronomer noticed its signal while looking for another craft.',why:'It showed that lost does not always mean gone.',fun:'NASA briefly heard from it again before it fell quiet.'});
  D('dawn','Asteroid Belt Orbiter',{status:'Out of fuel Nov 2018; silent in a stable orbit',launch:'Sep 27, 2007',agency:'NASA / JPL',location:'Orbit around Ceres',what:'Dawn orbited both Vesta and Ceres, the first mission to orbit two bodies beyond Earth.',why:'It will circle Ceres for decades with no one to call it.',fun:'Its ion engines ran for more than 5 years in total.'});
  D('surveyor3','Lunar Lander',{status:'Landed Apr 20, 1967; visited by Apollo 12, Nov 1969',launch:'Apr 17, 1967',agency:'NASA',location:'Ocean of Storms, Moon',what:'Apollo 12 astronauts landed within walking distance and brought pieces of Surveyor 3 back to Earth.',why:'It proved that a landing could be exact.',fun:'Scientists found Earth bacteria in the camera foam. The claim is now debated.'});
  D('ingenuity','Mars Helicopter',{status:'Final flight Jan 18, 2024; grounded',launch:'Jul 30, 2020 on Perseverance',agency:'NASA / JPL',location:'Jezero Crater, Mars',what:'It was meant to fly five times. It flew 72 times.',why:'The first powered flight on another world.',fun:'Its wing fragment on the sand is still there.'});
  D('slim','Lunar Lander (landed upside down)',{status:'Landed Jan 19, 2024 · working despite orientation',launch:'Sep 7, 2023',agency:'JAXA',location:'Near Shioli crater, Moon',what:'The Smart Lander for Investigating Moon made a pinpoint touchdown. One engine failed and it landed nose-down, yet it survived lunar nights.',why:'Landing within 100 m of a target changes how we plan missions.',fun:'It was nicknamed the Moon Sniper.'});
  D('vikram','Lunar Lander and Rover',{status:'Landed Aug 23, 2023 · silent after lunar night',launch:'Jul 14, 2023',agency:'ISRO',location:'Near the lunar south pole',what:'Chandrayaan-3\'s Vikram and Pragyan made India the fourth nation to land on the Moon and the first near the south pole.',why:'The south pole may hold water ice for future explorers.',fun:'Pragyan drove about 100 metres.'});
  D('phoenix','Mars Polar Lander',{status:'Landed May 25, 2008 · silent Nov 2008 · seen by MRO in 2010',launch:'Aug 4, 2007',agency:'NASA / University of Arizona',location:'Vastitas Borealis, Mars',what:'Phoenix dug into the ice and tasted it. When winter came, it stopped. MRO later photographed it under frost.',why:'It confirmed water ice below the surface.',fun:'It tweeted in the first person.'});
  D('zhurong','Mars Rover',{status:'Landed May 14, 2021 · silent since May 2022',launch:'Jul 23, 2020',agency:'CNSA',location:'Utopia Planitia, Mars',what:'China\'s first Mars rover drove nearly 2 km, then went into hibernation for winter and did not wake.',why:'It found hints of water-altered minerals.',fun:'Named after the god of fire in Chinese myth.'});
  D('sputnik1','First Artificial Satellite (memorial)',{status:'Launched Oct 4, 1957 · re-entered Jan 4, 1958',launch:'Oct 4, 1957',agency:'USSR',location:'Memorial in low Earth orbit',what:'A polished sphere with four antennas, transmitting beeps for 21 days.',why:'It started the space age.',fun:'Its beeps were heard by radio amateurs worldwide.'});
  D('explorer1','First US Satellite (memorial)',{status:'Launched Jan 31, 1958 · re-entered 1970',launch:'Jan 31, 1958',agency:'US Army / JPL',location:'Memorial in low Earth orbit',what:'Explorer 1 detected the Van Allen radiation belts, the first big discovery of the space age.',why:'It showed that space around Earth is full of trapped radiation.',fun:'It was built in about 3 months.'});
  const SIG={isee3:'A 2014 carrier wave, strong and steady, then thrusters that would not fire.',image:'Last data Dec 2005. In 2018 a faint tone: still there.',dawn:'Final contact Oct 2018: a quiet orbit around a dwarf planet.',surveyor3:'Camera shutter closed Apr 1967. Apollo 12 visited it 30 months later.',ingenuity:'Flight 72. Rotor damage. Last words: it is time to rest on the sand.',slim:'It woke after the night and sent a picture of its feet in the air.',vikram:'A message from the south pole: all quiet, and the night is coming.',phoenix:'Final report, Nov 2008: dusk, dust and a very cold lander.',zhurong:'Hibernation entered, May 2022. Wake-up commands unanswered.',sputnik1:'Beep. Beep. Beep. For 21 days the world listened.',explorer1:'First counts of trapped particles, 1958. A discovery in a little tube.'};
  Object.assign(LASTSIG,SIG);
  add('isee3','ISEE-3 / ICE','orbiter',0xffc34d,{o:{orbit:orbOf(null,10560,.9,.02),tick:(t,dt)=>{byId.isee3.node.rotation.y+=dt*.3}}});
  add('image','IMAGE Satellite','orbiter',0xffc34d,{o:{orbit:orbOf(earth,332,2.1,1.2),pickR:14}});
  add('dawn','Dawn','orbiter',0xffc34d,{o:{orbit:orbOf(byId.ceres,80,1,.6),pickR:12}});
  add('surveyor3','Surveyor 3','lander',0xe0c070,{verb:'HONOR',o:{attach:surf(moonE,-3.01,-23.42,0)}});
  add('ingenuity','Ingenuity','lander',0x66e0ff,{o:{attach:surf(mars,18.45,77.47,0)}});
  add('slim','SLIM','lander',0xe0c070,{o:{attach:surf(moonE,-13.3,25.25,0)}});
  add('vikram','Chandrayaan-3 Vikram','lander',0xff9a3a,{o:{attach:surf(moonE,-69.37,32.32,0)}});
  add('phoenix','Phoenix','lander',0xffc34d,{o:{attach:surf(mars,68.22,-125.7,0)}});
  add('zhurong','Zhurong','rover',0xff6a5a,{o:{attach:surf(mars,25.07,109.9,0)}});
  add('sputnik1','Sputnik 1 (memorial)','orbiter',0x9ad0ff,{verb:'HONOR',o:{orbit:orbOf(earth,258,.7,1.1),pickR:12}});
  add('explorer1','Explorer 1 (memorial)','orbiter',0x9ad0ff,{verb:'HONOR',o:{orbit:orbOf(earth,272,4.0,.9),pickR:12}});
  for(const id of['isee3','image','dawn','surveyor3','ingenuity','slim','vikram','phoenix','zhurong','sputnik1','explorer1'])if(!LOSTIDS.includes(id))LOSTIDS.push(id);
  const M=(id,n,title,tag,brief,ids,done,score)=>{if(MBY[id])return;const m={id,n,title,tag,brief,intro:[['HOUSTON','New file on my desk, pilot. '+title.toLowerCase()+'. Take your time.']],obj:ids.map(x=>({id:x,t:(byId[x].name)+' — press E to '+(byId[x].verb==='HONOR'?'honour':'recover'),ev:'collect:'+x,tgt:x})),done:[['HOUSTON',done]],reward:{score,txt:'Archive Rank +1'}};MISSIONS.push(m);MBY[id]=m};
  M('m18',18,'THE LUNAR WITNESSES','Moon · 1967 – 2024','Surveyor 3 waited on the Ocean of Storms until astronauts walked up to it. SLIM landed upside down and kept working. Chandrayaan-3 reached the south pole and slept through the night. Visit all three.',['surveyor3','slim','vikram'],'Three landers, three decades. All three told us where to go next.',3000);
  M('m19',19,'RED PLANET, LAST WORDS','Mars · 2008 – 2024','Phoenix dug into the ice, Zhurong drove across Utopia Planitia, and Ingenuity flew where no helicopter had flown. Find where each came to rest.',['phoenix','zhurong','ingenuity'],'Three machines, three last words. The Archive is fuller for them.',3000);
  M('m20',20,'REVIVED & REMEMBERED','Earth orbit · asteroid belt','Not every silence is permanent. Volunteers woke ISEE-3 after 36 years. An amateur found IMAGE. Dawn will circle Ceres for ever. Go and say hello.',['isee3','image','dawn'],'Some were woken, some found, one left in peace. Thank you for visiting.',3500);
  M('m21',21,'WHERE IT BEGAN','Earth orbit · 1957 – 1958','Sputnik 1 and Explorer 1 are long gone, but every satellite since follows them. Honour the first two.',['sputnik1','explorer1'],'The first beep and the first discovery. Everything else came after.',2500);
  QUIZ.m18=['Which Apollo mission visited Surveyor 3?',['Apollo 12','Apollo 11','Apollo 14','Apollo 17'],0];QUIZ.m19=['How many flights did Ingenuity make?',['5','72','12','200'],1];QUIZ.m20=['ISEE-3 was revived after about how many years?',['36','5','12','100'],0];QUIZ.m21=['Which satellite discovered the Van Allen belts?',['Explorer 1','Sputnik 1','Vanguard 1','Telstar'],0];
  QUIZ.m17=QUIZ.m17||['Which lander worked for three years in Utopia Planitia?',['Viking 2','Mars 2','Beagle 2','Phoenix'],0];
  for(const m of MISSIONS.slice(-4))for(const o of m.obj){if(o.ev.startsWith('near:')){const[,id,d]=o.ev.split(':');NEAR.push({ev:o.ev,id,d:+d})}}
  act=ents.filter(e=>e.loc===S.loc);gravBodies=act.filter(e=>e.GM>0);colBodies=act.filter(e=>e.isBody&&e.R>0);hillBodies=act.filter(e=>e.hill);
  try{buildMissionList();refreshMissions()}catch(e){logErr(e)}
 }};

const TRUE_RINGS=[.387,.723,1,1.524,2.77,5.203,9.537,19.19,30.07,39.48].map(a=>a*AU_U);


