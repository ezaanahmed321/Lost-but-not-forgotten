/* ---------- WORLD: SOLAR SYSTEM ---------- */
function makeProbe(kind,gold,white){
 const g=new THREE.Group();
 if(kind==='voyager'){box(1.2,.8,1.2,gold,0,0,0,g);const d=sph(2.4,white,0,.4,-1.2,g);d.scale.set(1,1,.25);cyl(.05,.05,5,LM(0x555555),2.5,0,.5,g,6).rotation.z=PI/2;box(.3,.3,1,LM(0x222222),0,0,1,g);const rec=cyl(.45,.45,.06,gold,0,.9,.2,g,16)}
 else if(kind==='pioneer'){box(1.4,1,.6,gold,0,0,0,g);const d=sph(2.4,white,0,0,-1,g);d.scale.set(1,1,.22);cyl(.05,.05,5,LM(0x555555),2.4,0,1,g,6).rotation.z=PI/2}
 else if(kind==='telescope'){cyl(1.6,1.6,6,white,0,0,0,g,16).rotation.x=PI/2;box(10,.15,2.2,LM(0x1f3f8a,0x0a1a40),0,0,1,g)}
 else if(kind==='jwst'){const s=box(9,.1,5,LM(0xb0b8c4),0,-1.2,0,g);for(let i=0;i<7;i++){const h=cyl(.55,.55,.08,LM(0xe8c26a,0x4a3a0a),(i%3-1)*1.0+(i>2?.5:0)-.2,Math.floor(i/3)*.9-.1+1,0,g,6);h.rotation.x=PI/2}}
 else if(kind==='lander'){cyl(1.2,1.4,.5,white,0,.3,0,g,12);for(let i=0;i<4;i++){const a=i*PI/2+PI/4;box(.12,.1,1.6,LM(0x1f3f8a,0x0a1a40),Math.cos(a)*1.5,.5,Math.sin(a)*1.5,g).rotation.y=-a}}
 else if(kind==='capsule'){cyl(.7,1.3,1.2,LM(0xb0b5bb),0,.35,0,g,12)}
 else if(kind==='sat'){sph(1,LM(0xc8ccd2),0,0,0,g);for(let i=0;i<4;i++)cyl(.03,.03,2,LM(0x999999),Math.cos(i*PI/2)*.9,.3,Math.sin(i*PI/2)*.9,g,4)}
 else if(kind==='rover'){box(2.2,.7,1.4,white,0,.9,0,g);for(const x of[-.9,.9])for(const z of[-.8,.8])cyl(.35,.35,.3,LM(0x222222),x,.35,z,g,10).rotation.x=PI/2;cyl(.05,.05,1.6,LM(0x666666),.5,1.9,0,g,4)}
 else if(kind==='orbiter'){box(1.8,1.2,1.2,gold,0,0,0,g);box(8,.08,1.8,LM(0x1f3f8a,0x0a1a40),0,0,0,g);sph(.9,white,0,.9,0,g)}
 else if(kind==='iss'){box(30,.8,.8,white,0,0,0,g);box(.8,.8,12,white,0,0,0,g);for(const x of[-12,-8,8,12])box(5,.1,9,LM(0x1f3f8a,0x0a1a40),x,0,0,g);box(1.4,1.4,6,LM(0xcfd2d6),0,0,0,g)}
 else if(kind==='wreck'){box(3,.5,2,LM(0x9aa0a8),0,0,0,g);box(1,.3,2.5,LM(0x7a808a),1,.3,.4,g).rotation.z=.5}
 else if(kind==='lm'){cyl(2.2,2.4,1.4,gold,0,1.8,0,g,8);for(let i=0;i<4;i++){const a=i*PI/2+PI/4;box(.2,2.2,.2,LM(0x888888),Math.cos(a)*2.8,.9,Math.sin(a)*2.8,g).rotation.z=Math.cos(a)*.35}}
 else if(kind==='lunokhod'){box(3,1.1,2,LM(0x8a8f96),0,1.2,0,g);for(let i=0;i<8;i++)cyl(.45,.45,.3,LM(0x222),(i%4-1.5)*.9,.45,i<4?1.25:-1.25,g,8).rotation.x=PI/2;cyl(1.4,1.4,.1,white,0,1.9,0,g,16).rotation.x=.3}
 else if(kind==='philae'){box(1,1,1,gold,0,.5,0,g);for(let i=0;i<3;i++){const a=i*TAU/3;box(.1,.8,.1,LM(0x888888),Math.cos(a)*.7,.2,Math.sin(a)*.7,g)}}
 else if(kind==='monolith'){box(4,22,1.2,LM(0x1a1a22,0x1a0d00),0,11,0,g);const cv=document.createElement('canvas');cv.width=256;cv.height=512;const c=cv.getContext('2d');c.fillStyle='#08090c';c.fillRect(0,0,256,512);c.fillStyle='#ffb04a';c.font='bold 30px Georgia';c.textAlign='center';c.fillText('LOST,',128,70);c.fillText('BUT NOT',128,110);c.fillText('FORGOTTEN',128,150);c.font='17px Georgia';c.fillStyle='#d8cfba';['BEAGLE 2','APOLLO 11','LUNOKHOD 1','MARS POLAR LANDER','MARS CLIMATE ORBITER','SCHIAPARELLI','MARS OBSERVER','VOYAGER 1 · 2','PIONEER 10 · 11','PHILAE','VANGUARD 1','SKYLAB','GENESIS'].forEach((t,i)=>c.fillText(t,128,210+i*22));
  const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;mesh(new THREE.PlaneGeometry(3.6,18),new THREE.MeshBasicMaterial({map:tex(tx)}),0,11,.65,g)}
 return g}
function tex(t){return t}
function buildSol(){
 const gold=LM(0xc9a24a),white=LM(0xdadada);
 const sunTick=()=>{};
 sunE=makeBody({id:'sun',name:'The Sun',cat:'star',R:1200,GM:GM_SUN,g:274,tex:'sun',emissive:true,fixed:new V3(),deadly:'sun',color:'#ffd23f',spinW:TAU/(609/24*DAY),seed:3});
 {const c1=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture('rgba(255,244,215,1)','rgba(255,170,60,.5)'),color:0xffffff,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));c1.scale.set(7000,7000,1);sunE.node.add(c1);sunE.corona=c1;
  const c2=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture('rgba(255,255,255,.5)','rgba(255,200,140,.18)'),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));c2.scale.set(20000,20000,1);sunE.node.add(c2)}
 const B=(id,name,R,g,par,r,ph,tex,x)=>makeBody(Object.assign({id,name,R,g,tex,orbit:orbOf(par,r,ph,0),hill:true,seed:ph+1,big:true,color:'#8cf'},x||{}));
 B('mercury','Mercury',80,3.7,null,4000,1.0,'mercury',{color:'#b9a99a',spinW:TAU/(58.6*DAY),bump:.6,tilt:.03});
 B('venus','Venus',190,8.87,null,7000,4.2,'venus',{atmoH:90,atmo:{s:.05,c:0xffd9a0,p:3},color:'#f0d090',spinW:-TAU/(243*DAY),tilt:177,scape:'venus'});
 earth=B('earth','Earth',200,9.8,null,10500,0,'earth',{atmoH:60,atmo:{s:.06,c:0x5aa8ff,p:3},clouds:true,lights:true,color:'#4da6ff',spinW:TAU/DAY,tilt:23.4,seed:0,scape:'earth'});
 earth.seedFix=1;
 moonE=B('moon','The Moon',55,1.62,earth,700,2.0,'moon',{color:'#ccc',bump:1.2});moonE.spinW=moonE.orbit.w;
 mars=B('mars','Mars',110,3.71,null,15000,1.745,'mars',{atmoH:25,atmo:{s:.035,c:0xff9a6a,p:4},color:'#ff7a4d',spinW:TAU/(24.6/24*DAY),tilt:25.2,bump:.9,scape:'mars'});
 for(const [id,nm,R,par,r,ph,t,g] of [['phobos','Phobos',5,mars,260,.5,'rock',.006],['deimos','Deimos',4,mars,420,2.5,'rock',.003]]){const b=makeBody({id,name:nm,R,g,GM:g*R*R*40,tex:t,orbit:orbOf(par,r,ph,.1),hill:true,lumpy:true,seed:ph+3,color:'#aaa'});b.spinW=b.orbit.w}
 {const o=orbOf(null,20000,.4,.06);const b=makeBody({id:'ceres',name:'Ceres',R:34,g:.28,tex:'ceres',orbit:o,hill:true,color:'#b8a89a',seed:2,hi:true,big:true,bump:1});b.spinW=TAU/(9.07/24*DAY)}
 for(const [id,nm,R,r,ph,t,g,hrs,inc,lump] of [['vesta','Vesta',24,18200,2.0,'vesta',.25,5.34,.12,true],['pallas','Pallas',22,21600,4.4,'rock',.21,7.8,.5,true],['eros','Eros',9,9300,5.5,'rock',.0059,5.27,.1,true],['bennu','Bennu',3,11600,3.3,'rock',.00001,4.3,.08,true]]){
  const b=makeBody({id,name:nm,R,g,GM:Math.max(g*R*R,.05),tex:t,orbit:orbOf(null,r,ph,inc),hill:true,lumpy:lump,seed:ph*3,color:'#a9a095'});b.spinW=TAU/(hrs/24*DAY)}
 B('jupiter','Jupiter',900,24.8,null,28000,2.6,'jupiter',{gas:true,deadly:'gas',atmoH:260,color:'#e0b080',spinW:TAU/(9.93/24*DAY),tilt:3.1,scape:'jupiter'});
 for(const [id,nm,R,r,ph,t,g,ice,col] of [['io','Io',38,2200,.3,'io',1.8,false,'#e8d070'],['europa','Europa',32,3000,1.5,'europa',1.31,true,'#e0d0b8'],['ganymede','Ganymede',55,4000,3.3,'ganymede',1.43,true,'#9a8f84'],['callisto','Callisto',50,5300,5.0,'callisto',1.24,true,'#6c6258']]){
  const b=makeBody({id,name:nm,R,g,tex:t,orbit:orbOf(byId.jupiter,r,ph,.02),hill:true,ice,color:col,seed:ph,hi:true,big:false,bump:.7});b.spinW=b.orbit.w}
 B('saturn','Saturn',780,10.44,null,38000,5.0,'saturn',{gas:true,deadly:'gas',atmoH:220,rings:{i:1.25,o:2.35,k:'saturn'},color:'#e8d49a',spinW:TAU/(10.55/24*DAY),tilt:26.7,scape:'saturn'});
 {const b=makeBody({id:'titan',name:'Titan',R:52,g:1.35,tex:'titan',orbit:orbOf(byId.saturn,4600,1.0,.03),hill:true,atmoH:55,atmo:{s:.08,c:0xffb050,p:2.5},ice:true,color:'#e0a850',seed:4,hi:true,scape:'titan'});b.spinW=b.orbit.w}
 B('uranus','Uranus',400,8.87,null,48000,.7,'uranus',{gas:true,deadly:'gas',atmoH:120,atmo:{s:.04,c:0x88e8ff,p:3},rings:{i:1.6,o:2.0,k:'uranus'},color:'#8de0ee',spinW:-TAU/(17.2/24*DAY),tilt:97.8,scape:'uranus'});
 B('neptune','Neptune',390,11.15,null,58000,3.9,'neptune',{gas:true,deadly:'gas',atmoH:120,atmo:{s:.04,c:0x4a70ff,p:3},rings:{i:1.7,o:2.5,k:'neptune'},color:'#4d6fe8',spinW:TAU/(16.1/24*DAY),tilt:28.3,scape:'neptune'});
 {const b=makeBody({id:'triton',name:'Triton',R:30,g:.78,tex:'triton',orbit:orbOf(byId.neptune,2200,2.0,2.3),hill:true,ice:true,color:'#e0c0b8',seed:5,hi:true});b.orbit.w*=-1;b.spinW=b.orbit.w}
 {const b=makeBody({id:'pluto',name:'Pluto',R:46,g:.62,tex:'pluto',orbit:orbOf(null,70000,.9,.3),hill:true,ice:true,color:'#d8c0a8',seed:6,hi:true,big:true,bump:1.2});b.spinW=-TAU/(6.39*DAY)}
 /* comet 67P */
 {const c=makeBody({id:'comet67p',name:'Comet 67P/C-G',R:22,g:.012,GM:.012*22*22,tex:'rock',orbit:orbOf(null,21500,5.2,.12),hill:true,lumpy:true,scale:[1,.8,.8],ice:true,color:'#9a8f84',seed:9,cat:'planet'});c.spinW=TAU/(12.4/24*DAY);
  const tail=new THREE.Mesh(new THREE.ConeGeometry(14,1200,16,1,true),new THREE.MeshBasicMaterial({color:0x9ad8ff,transparent:true,opacity:.14,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
  tail.geometry.translate(0,600,0);tail.geometry.rotateX(PI/2);const tg=new THREE.Group();tg.add(tail);LG.sol.add(tg);
  c.tick=()=>{_v.copy(c.pos).sub(sunE.pos).normalize();tg.position.copy(c.pos);tg.quaternion.setFromUnitVectors(Z,_v)}}
 /* belts */
 const rockGeo=lumpyGeo(1,2.2,1);
 const mk=(name,o)=>{if(TS)o=TRUE_BELT(o);const n=o.n,mat=new THREE.MeshStandardMaterial({roughness:.95,metalness:0,color:0xffffff,flatShading:true}),im=new THREE.InstancedMesh(rockGeo,mat,n),pos=new Float32Array(n*3),rad=new Float32Array(n),dm=new THREE.Object3D(),col=new THREE.Color();
  for(let i=0;i<n;i++){let x,z,y;if(o.cluster){const a=rnd()*TAU,r=Math.sqrt(rnd())*o.cluster.r;x=o.cluster.x+Math.cos(a)*r;z=o.cluster.z+Math.sin(a)*r;y=(rnd()-.5)*o.cluster.r*.5}
   else{const a=rnd()*TAU,r=lerp(o.rIn,o.rOut,Math.pow(rnd(),.9));x=Math.cos(a)*r;z=Math.sin(a)*r;y=(rnd()-.5)*o.h*(.4+rnd())}
   const rr=lerp(o.rmin,o.rmax,Math.pow(rnd(),2.2));pos[i*3]=x;pos[i*3+1]=y;pos[i*3+2]=z;rad[i]=rr;dm.position.set(x,y,z);dm.rotation.set(rnd()*TAU,rnd()*TAU,rnd()*TAU);dm.scale.set(rr*(.8+rnd()*.5),rr*(.7+rnd()*.5),rr*(.8+rnd()*.5));dm.updateMatrix();im.setMatrixAt(i,dm.matrix);
   col.setHSL(o.hue+rnd()*.04,o.sat,.28+rnd()*.28);im.setColorAt(i,col)}
  im.frustumCulled=false;const grp=new THREE.Group();grp.add(im);LG.sol.add(grp);const f={name,n,mesh:im,node:grp,pos,rad,w:o.w,loc:'sol',band:o.cluster?null:[o.rIn-120,o.rOut+120],cl:o.cluster||null,hh:(o.h||o.cluster&&o.cluster.r||800)+200};rockFields.push(f);return f};
 mk('Main Asteroid Belt',{n:2000,rIn:17000,rOut:24000,h:700,rmin:7,rmax:38,hue:.07,sat:.12,w:.0057});
 mk('Ceres–Vesta family cluster',{n:420,cluster:{x:-14500,z:11000,r:2600},rmin:6,rmax:30,hue:.08,sat:.12,w:.0063});
 mk('Kuiper Belt',{n:1100,rIn:62000,rOut:92000,h:6000,rmin:14,rmax:70,hue:.58,sat:.12,w:.0007});
 /* orbit guide rings + belt dust */
 {const mat=new THREE.LineBasicMaterial({color:0x6a5a3a,transparent:true,opacity:.28});(TS?TRUE_RINGS:[4000,7000,10500,15000,20000,28000,38000,48000,58000,70000]).forEach(r=>{const pts=[];for(let i=0;i<=120;i++){const a=i/120*TAU;pts.push(new V3(Math.cos(a)*r,0,Math.sin(a)*r))}const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),mat);l.frustumCulled=false;l.userData.deco=true;LG.sol.add(l)});
  const bd=(n,rin,rout,h,sz,c)=>{const p=new Float32Array(n*3);for(let i=0;i<n;i++){const a=rnd()*TAU,r=lerp(rin,rout,rnd());p[i*3]=Math.cos(a)*r;p[i*3+1]=(rnd()-.5)*h;p[i*3+2]=Math.sin(a)*r}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));const pt=new THREE.Points(g,new THREE.PointsMaterial({color:c,size:sz,sizeAttenuation:false,transparent:true,opacity:.7,depthWrite:false}));pt.frustumCulled=false;pt.userData.deco=true;LG.sol.add(pt)};
  if(TS){bd(9000,2.1*AU_U,3.3*AU_U,6e5,1.3,0xb09a80);bd(6000,30*AU_U,50*AU_U,6e6,1.2,0x9db8d0)}else{bd(9000,17000,24000,900,1.3,0xb09a80);bd(6000,62000,92000,7000,1.2,0x9db8d0)}
  const p=new Float32Array(5000*3);for(let i=0;i<5000;i++){const u=rnd()*2-1,a=rnd()*TAU,r=Math.sqrt(1-u*u),R=lerp(180000,260000,rnd());p[i*3]=r*Math.cos(a)*R;p[i*3+1]=u*R;p[i*3+2]=r*Math.sin(a)*R}
  const og=new THREE.BufferGeometry();og.setAttribute('position',new THREE.BufferAttribute(p,3));const oc=new THREE.Points(og,new THREE.PointsMaterial({color:0xa8c8e8,size:1.5,sizeAttenuation:false,transparent:true,opacity:.55,depthWrite:false}));oc.frustumCulled=false;oc.visible=!TS;oc.userData.deco=true;LG.sol.add(oc)}
 /* launch pad */
 {const a=surf(earth,28.6,-80.6,0),g=new THREE.Group();g.position.copy(a.off);g.quaternion.setFromUnitVectors(Y,a.off.clone().normalize());earth.node.add(g);earth.padG=g;g.scale.setScalar(.42);
  cyl(22,22,.8,LM(0x555a62),0,.2,0,g,20);cyl(4,4,.9,LM(0xff8a1f,0x552200),0,.3,0,g,12);box(2,34,2,LM(0x9a9fa6),14,16,0,g);box(10,1,1,LM(0x9a9fa6),10,28,0,g);beacon(0xff4030,.02,g,14,35,0)}
 earth.padOff=surf(earth,28.6,-80.6,0).off.clone();
 /* things */
 const T=(o)=>makeThing(o);const led=(sp,c)=>sp;
 {const g=makeProbe('lander',gold,white),b=beacon(0xff4030,.03,g,0,1.4,0);T({id:'beagle2',name:'Beagle 2',cat:'lost',node:g,attach:surf(mars,11.5,90.4,-.25),pickR:9,interact:'collect',verb:'RECOVER',iD:120,color:'#ff7a4d',tick:t=>{b.material.opacity=Math.sin(t*5)>0?1:.1}})}
 T({id:'mpl',name:'Mars Polar Lander',cat:'lost',node:(()=>{const g=makeProbe('lander',gold,white);beacon(0xffc34d,.022,g,0,2,0);return g})(),attach:surf(mars,-76,195,.05),pickR:9,interact:'collect',verb:'RECOVER',color:'#ffc34d'});
 T({id:'schiaparelli',name:'Schiaparelli (ESA)',cat:'lost',node:(()=>{const g=makeProbe('wreck',gold,white);beacon(0xff8a1f,.022,g,0,2,0);return g})(),attach:surf(mars,-2.05,-6.2,.05),pickR:9,interact:'collect',verb:'RECOVER',color:'#ff8a1f'});
 T({id:'perseverance',name:'Perseverance',cat:'craft',node:(()=>{const g=makeProbe('rover',gold,white);beacon(0x66e0ff,.02,g,0,3,0);return g})(),attach:surf(mars,18.4,77.5,0),pickR:9,interact:'scan',verb:'SCAN',iD:200,color:'#66e0ff'});
 T({id:'mco',name:'Mars Climate Orbiter',cat:'lost',node:(()=>{const g=makeProbe('orbiter',gold,white);beacon(0xffc34d,.025,g,0,0,0);return g})(),orbit:orbOf(mars,168,3.2,.9),pickR:12,interact:'collect',verb:'RECOVER',color:'#ffc34d',tick:(t,dt)=>{byId.mco.node.rotation.x+=dt*.7}});
 T({id:'marsobs',name:'Mars Observer',cat:'lost',node:(()=>{const g=makeProbe('orbiter',gold,white);beacon(0xffc34d,.025,g,0,0,0);return g})(),orbit:orbOf(mars,520,.2,.4),pickR:12,interact:'collect',verb:'RECOVER',color:'#ffc34d',tick:(t,dt)=>{byId.marsobs.node.rotation.z+=dt*.2}});
 T({id:'marsexpress',name:'Mars Express (ESA)',cat:'craft',node:(()=>{const g=makeProbe('orbiter',gold,white);beacon(0x44ff88,.022,g,0,0,0);return g})(),orbit:orbOf(mars,390,1.0,1.3),pickR:18,interact:'dock',verb:'DOCK',dock:true,refuel:true,color:'#4dffa6'});
 T({id:'apollo11',name:'Apollo 11 Descent Stage',cat:'lost',node:(()=>{const g=makeProbe('lm',gold,white);beacon(0x66e0ff,.022,g,0,4,0);return g})(),attach:surf(moonE,.67,23.47,0),pickR:9,interact:'collect',verb:'HONOR',color:'#e0c070'});
 T({id:'lunokhod1',name:'Lunokhod 1',cat:'lost',node:(()=>{const g=makeProbe('lunokhod');beacon(0x66e0ff,.022,g,0,3,0);return g})(),attach:surf(moonE,38.3,-35,0),pickR:9,interact:'collect',verb:'RECOVER',color:'#d0d0d0'});
 T({id:'opportunity',name:'Opportunity',cat:'lost',node:(()=>{const g=makeProbe('rover');beacon(0xff4030,.022,g,0,3,0);return g})(),attach:surf(mars,-1.95,354.47,0),pickR:9,interact:'collect',verb:'RECOVER',color:'#ff7a4a'});
 T({id:'spirit',name:'Spirit',cat:'lost',node:(()=>{const g=makeProbe('rover');beacon(0xff4030,.022,g,0,3,0);return g})(),attach:surf(mars,-14.57,175.47,0),pickR:9,interact:'collect',verb:'RECOVER',color:'#ff7a4a'});
 T({id:'viking1',name:'Viking 1',cat:'lost',node:(()=>{const g=makeProbe('lander',gold,white);beacon(0xffc34d,.022,g,0,2,0);return g})(),attach:surf(mars,22.27,-47.95,0),pickR:9,interact:'collect',verb:'RECOVER',color:'#ffc34d'});
 T({id:'viking2',name:'Viking 2',cat:'lost',node:(()=>{const g=makeProbe('lander',gold,white);beacon(0xffc34d,.022,g,0,2,0);return g})(),attach:surf(mars,47.64,134.01,0),pickR:9,interact:'collect',verb:'RECOVER',color:'#ffc34d'});
 T({id:'mars2',name:'Mars 2',cat:'lost',node:(()=>{const g=makeProbe('lander',gold,white);beacon(0xff8a1f,.022,g,0,2,0);return g})(),attach:surf(mars,-45,47,0),pickR:9,interact:'collect',verb:'RECOVER',color:'#ff8a1f'});
 T({id:'mars3',name:'Mars 3',cat:'lost',node:(()=>{const g=makeProbe('lander',gold,white);beacon(0xff8a1f,.022,g,0,2,0);return g})(),attach:surf(mars,-45,-158,0),pickR:9,interact:'collect',verb:'RECOVER',color:'#ff8a1f'});
 T({id:'luna9',name:'Luna 9',cat:'lost',node:(()=>{const g=makeProbe('lander',gold,white);beacon(0x66e0ff,.022,g,0,2,0);return g})(),attach:surf(moonE,7.08,-64.37,0),pickR:9,interact:'collect',verb:'RECOVER',color:'#d0d0d0'});
 T({id:'pathfinder',name:'Mars Pathfinder',cat:'lost',node:(()=>{const g=makeProbe('lander',gold,white);beacon(0x66e0ff,.022,g,0,2,0);return g})(),attach:surf(mars,19.13,-33.22,0),pickR:9,interact:'collect',verb:'RECOVER',color:'#ffc34d'});
 T({id:'sojourner',name:'Sojourner',cat:'lost',node:(()=>{const g=makeProbe('lander',gold,white);beacon(0x66e0ff,.022,g,0,2,0);return g})(),attach:surf(mars,19.1,-33.18,0),pickR:9,interact:'collect',verb:'RECOVER',color:'#ffc34d'});
 T({id:'luna2',name:'Luna 2',cat:'lost',node:(()=>{const g=makeProbe('lander',gold,white);beacon(0x66e0ff,.022,g,0,2,0);return g})(),attach:surf(moonE,29.1,0.0,0),pickR:9,interact:'collect',verb:'RECOVER',color:'#d0d0d0'});
 T({id:'beresheet',name:'Beresheet',cat:'lost',node:(()=>{const g=makeProbe('lander',gold,white);beacon(0x66e0ff,.022,g,0,2,0);return g})(),attach:surf(moonE,32.6,19.35,0),pickR:9,interact:'collect',verb:'RECOVER',color:'#d0d0d0'});
 T({id:'vikram2',name:'Vikram (Chandrayaan-2)',cat:'lost',node:(()=>{const g=makeProbe('lander',gold,white);beacon(0x66e0ff,.022,g,0,2,0);return g})(),attach:surf(moonE,-70.88,22.78,0),pickR:9,interact:'collect',verb:'RECOVER',color:'#d0d0d0'});
 T({id:'venera7',name:'Venera 7',cat:'lost',node:(()=>{const g=makeProbe('lander',gold,white);beacon(0xffa040,.022,g,0,2,0);return g})(),attach:surf(byId.venus,-5,351,0),pickR:9,interact:'collect',verb:'RECOVER',color:'#ffa040'});
 T({id:'genesis',name:'Genesis Capsule',cat:'lost',node:(()=>{const g=makeProbe('capsule');beacon(0xffc34d,.022,g,0,2,0);return g})(),attach:surf(earth,40.2,-113.4,-.2),pickR:9,interact:'collect',verb:'RECOVER',color:'#ffc34d'});
 T({id:'vanguard1',name:'Vanguard 1',cat:'lost',node:(()=>{const g=makeProbe('sat');beacon(0x66e0ff,.022,g,0,0,0);return g})(),orbit:orbOf(earth,440,3,.6),pickR:9,interact:'collect',verb:'HONOR',color:'#c8ccd2'});
 T({id:'skylab',name:'Skylab Debris',cat:'lost',node:(()=>{const g=makeProbe('wreck');beacon(0xff8a1f,.025,g,0,0,0);return g})(),orbit:orbOf(earth,290,5,.9),pickR:22,interact:'collect',verb:'HONOR',color:'#ff8a1f',tick:(t,dt)=>{byId.skylab.node.rotation.x+=dt*.3}});
 T({id:'iss',name:'International Space Station',cat:'craft',node:(()=>{const g=makeProbe('iss',gold,white);beacon(0x44ff88,.02,g,0,0,0);return g})(),orbit:orbOf(earth,330,.5,.7),pickR:42,interact:'dock',verb:'DOCK',dock:true,refuel:true,color:'#6fd8ff'});
 T({id:'hubble',name:'Hubble Space Telescope',cat:'craft',node:(()=>{const g=makeProbe('telescope',gold,white);beacon(0x44ff88,.02,g,0,0,0);return g})(),orbit:orbOf(earth,350,2.4,.5),pickR:14,interact:'scan',verb:'SCAN',iD:220,color:'#6fd8ff'});
 T({id:'jwst',name:'James Webb Space Telescope',cat:'craft',node:(()=>{const g=makeProbe('jwst',gold,white);beacon(0xffd23f,.025,g,0,0,0);return g})(),follow:{body:earth,dist:3200},pickR:20,interact:'scan',verb:'SCAN',iD:260,color:'#ffd23f'});
 const far=(lat,lon,r)=>{const la=lat*D2R,lo=lon*D2R;return new V3(Math.cos(la)*Math.cos(lo),Math.sin(la),Math.cos(la)*Math.sin(lo)).multiplyScalar(r)};
 for(const [id,nm,kind,pos] of [['pioneer10','Pioneer 10','pioneer',far(14,70,TS?135*AU_U:128000)],['pioneer11','Pioneer 11','pioneer',far(-12,-110,TS?114*AU_U:118000)],['voyager1','Voyager 1','voyager',far(35,-78,TS?165*AU_U:112000)],['voyager2','Voyager 2','voyager',far(-38,110,TS?137*AU_U:102000)]]){
  const g=makeProbe(kind,gold,white);beacon(0xffd23f,.03,g,0,0,0);T({id,name:nm,cat:'lost',node:g,fixed:pos,pickR:16,interact:'collect',verb:id.startsWith('voyager')?'HONOR':'RECOVER',iD:150,color:'#ffd23f',tick:(t,dt)=>{g.rotation.y+=dt*.08}})}
 {const g=makeProbe('philae',gold,white);const b=beacon(0xff4030,.03,g,0,1,0);T({id:'philae',name:'Philae (ESA)',cat:'lost',node:g,attach:surf(byId.comet67p,10,0,.1),pickR:9,interact:'collect',verb:'RECOVER',iD:120,color:'#ff7a4d',tick:t=>{b.material.opacity=Math.sin(t*3)>0?1:.2}})}
 if(TS)TRUE_APPLY();
}

/* ---------- WORLD: SAGITTARIUS A* ---------- */
function buildSgrA(){
 const g=LG.sgra,IN=BH_RS*2.4,OUT=BH_RS*10.5;
 const hz=new THREE.Mesh(new THREE.SphereGeometry(BH_RS,64,32),new THREE.MeshBasicMaterial({color:0x000000}));g.add(hz);
 const tilt=new THREE.Group();tilt.rotation.set(.3,0,.14);g.add(tilt);
 bhDisk=new THREE.Mesh(new THREE.RingGeometry(IN,OUT,192,1),new THREE.ShaderMaterial({uniforms:{uT:{value:0}},side:THREE.DoubleSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:`varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform float uT;varying vec2 vP;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){float r=length(vP);float t=(r-${IN.toFixed(1)})/${(OUT-IN).toFixed(1)};if(t<0.||t>1.)discard;float a=atan(vP.y,vP.x);
   float rot=uT*(2.2/(t*3.+.35));float sw=n(vec2(a*3.+rot,r*.0035))*.6+n(vec2(a*9.-rot*1.4,r*.009))*.4;
   float temp=pow(1.-t,1.45);vec3 col=mix(vec3(1.,.34,.07),vec3(1.,.95,.82),temp);
   float dop=.3+.7*pow(.5+.5*cos(a-.7),1.6);
   float I=(temp*2.8+.22)*(.4+sw*1.0)*dop*smoothstep(0.,.04,t)*(1.-smoothstep(.78,1.,t));
   gl_FragColor=vec4(col*I*1.7,1.);}`}));
 bhDisk.rotation.x=-PI/2;tilt.add(bhDisk);
 // relativistic jets: faint blue-white cones along the spin axis
 for(const sg of[1,-1]){const L=BH_RS*46,jg=new THREE.ConeGeometry(BH_RS*.55,L,32,1,true);jg.translate(0,L/2,0);if(sg<0)jg.rotateX(PI);
  const jm=new THREE.Mesh(jg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
   vertexShader:`varying float vH;varying vec3 vN;void main(){vH=abs(position.y)/${L.toFixed(1)};vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying float vH;varying vec3 vN;void main(){float e=pow(abs(dot(vN,vec3(0.,0.,1.))),1.3);float a=(1.-vH)*(1.-vH)*.34*(.35+.65*e);gl_FragColor=vec4(vec3(.5,.7,1.)*a*1.6,a);}`}));tilt.add(jm)}
 const bb=(frag,sc)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:`varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 vP;void main(){float r=length(vP);float a=atan(vP.y,vP.x);${frag}}`}));m.scale.setScalar(sc);g.add(m);return m};
 bhRingA=bb(`float ring=exp(-pow((r-.62)/.014,2.))*3.4+exp(-pow((r-.62)/.07,2.))*.55;float d=.6+.4*cos(a-.7);gl_FragColor=vec4(vec3(1.,.86,.62)*ring*d,1.);`,BH_RS*2.5);
 bhRingB=bb(`float band=exp(-pow((r-.8)/.11,2.))*(.15+.85*pow(abs(sin(a)),2.4));gl_FragColor=vec4(vec3(1.,.55,.18)*band*1.5,1.);if(r>1.)discard;`,BH_RS*2.5);
 bhGlowS=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture('rgba(255,210,140,.55)','rgba(170,70,255,.22)'),transparent:true,opacity:.7,depthWrite:false,blending:THREE.AdditiveBlending}));bhGlowS.scale.set(BH_RS*70,BH_RS*70,1);g.add(bhGlowS);
 const N=900,pos=new Float32Array(N*3),st=[];for(let i=0;i<N;i++)st.push({r:IN*.95+Math.pow(rnd(),1.6)*BH_RS*16,a:rnd()*TAU,y:(rnd()-.5)*BH_RS*.3});
 const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pos,3));
 bhP=new THREE.Points(pg,new THREE.PointsMaterial({color:0xffc890,size:2.2,sizeAttenuation:false,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}));bhP.frustumCulled=false;bhP.userData.st=st;tilt.add(bhP);
 bhE={id:'sgra',name:'Sagittarius A*',cat:'blackhole',loc:'sgra',R:BH_RS,GM:BH_GM,g:BH_GM/(BH_RS*BH_RS),pos:new V3(),vel:new V3(),isBody:true,deadly:'bh',static:true,fixed:ZERO,node:g,proxies:[],pickR:BH_RS*3,color:'#b27cff',rotQ:new THREE.Quaternion()};
 bhE.attach=null;addProxy(bhE,BH_RS*3,g);registerEnt(bhE);
 {const n=900,p=new Float32Array(n*3),c=new Float32Array(n*3);for(let i=0;i<n;i++){const a=rnd()*TAU,b=Math.asin(rnd()*2-1),r=lerp(30000,140000,Math.pow(rnd(),1.3));p[i*3]=Math.cos(a)*Math.cos(b)*r;p[i*3+1]=Math.sin(b)*r;p[i*3+2]=Math.sin(a)*Math.cos(b)*r;const k=.5+rnd()*.7;c[i*3]=k*.8;c[i*3+1]=k*.9;c[i*3+2]=k}
  const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.BufferAttribute(p,3));gg.setAttribute('color',new THREE.BufferAttribute(c,3));const pt=new THREE.Points(gg,new THREE.PointsMaterial({size:3,sizeAttenuation:false,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));pt.frustumCulled=false;pt.userData.deco=true;g.add(pt)}
 {const b=makeBody({id:'s2',name:'S2 (star)',cat:'star',loc:'sgra',R:170,g:5,GM:15000,tex:'star',emissive:true,orbit:{parent:null,center:ZERO,r:40000,e:.88,w:TAU/1100,phase:1.1,incl:.5},deadly:'sun',color:'#bcd8ff',seed:2,seg:16});b.mesh.material.color.setRGB(1.6,1.9,2.6);
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0x9fc8ff,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));sp.scale.set(2200,2200,1);b.node.add(sp)}
 {const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:puffTex,color:0xff5a30,transparent:true,opacity:.35,depthWrite:false,blending:THREE.AdditiveBlending}));sp.scale.set(10000,6200,1);g.add(sp);
  bhE.tick=(t)=>{const a=.5+t*.003,r=64000;sp.position.set(Math.cos(a)*r,Math.sin(a*.7)*9000,Math.sin(a)*r)}}
 {const m=makeProbe('monolith');beacon(0xffb04a,.05,m,0,24,0);m.scale.setScalar(9);
  makeThing({id:'memorial',name:'Memorial Beacon',cat:'craft',loc:'sgra',node:m,fixed:new V3(0,0,-26000),pickR:220,interact:'deploy',verb:'DEPLOY',iD:1600,color:'#ffb04a',tick:(t,dt)=>{m.rotation.y+=dt*.05}})}
}
function updateBH(dt,t){
 bhDisk.material.uniforms.uT.value=t;const IN=BH_RS*2.4;
 const st=bhP.userData.st,pa=bhP.geometry.attributes.position.array;
 for(let i=0;i<st.length;i++){const p=st[i];p.a+=dt*(Math.sqrt(BH_GM/p.r)/p.r)*.35;p.r-=dt*(BH_RS*.045+BH_RS*BH_RS*.02/p.r);if(p.r<IN*.9){p.r=BH_RS*10+rnd()*BH_RS*4;p.a=rnd()*TAU}pa[i*3]=Math.cos(p.a)*p.r;pa[i*3+1]=Math.sin(p.a)*p.r;pa[i*3+2]=p.y*(p.r/(BH_RS*3))}
 bhP.geometry.attributes.position.needsUpdate=true;bhP.rotation.x=-PI/2;
 bhRingA.quaternion.copy(camera.quaternion);bhRingB.quaternion.copy(camera.quaternion);
 const d=S.pos.length();bhGlowS.material.opacity=.75*smooth(BH_RS*4,BH_RS*70,d)
}

/* ---------- WORLD: NEBULAE ---------- */
function buildNebula(loc,o){
 const g=LG[loc],cols=o.colors;
 for(let i=0;i<o.n;i++){const a=rnd()*TAU,b=Math.asin(rnd()*2-1),r=Math.pow(rnd(),.7)*o.R,c=cols[i%cols.length];
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:puffTex,color:new THREE.Color(c[0],c[1],c[2]),transparent:true,opacity:o.op*(.5+rnd()*.7),depthWrite:false,blending:THREE.AdditiveBlending,rotation:rnd()*TAU}));
  s.position.set(Math.cos(a)*Math.cos(b)*r,Math.sin(b)*r*.7,Math.sin(a)*Math.cos(b)*r);const sc=o.R*(.18+rnd()*.35);s.scale.set(sc,sc,1);g.add(s)}
 const n=900,p=new Float32Array(n*3),c=new Float32Array(n*3);for(let i=0;i<n;i++){const a=rnd()*TAU,b=Math.asin(rnd()*2-1),r=lerp(2000,o.R*1.6,rnd());p[i*3]=Math.cos(a)*Math.cos(b)*r;p[i*3+1]=Math.sin(b)*r;p[i*3+2]=Math.sin(a)*Math.cos(b)*r;const k=.6+rnd()*.8;c[i*3]=k*.85;c[i*3+1]=k*.9;c[i*3+2]=k}
 const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.BufferAttribute(p,3));gg.setAttribute('color',new THREE.BufferAttribute(c,3));const pt=new THREE.Points(gg,new THREE.PointsMaterial({size:2.5,sizeAttenuation:false,vertexColors:true,transparent:true,depthWrite:false}));pt.frustumCulled=false;pt.userData.deco=true;g.add(pt);
}
function buildNebulae(){
 buildNebula('orion',{R:30000,n:150,op:.2,colors:[[1.2,.35,.5],[.35,.5,1.2],[1.1,.55,.25]]});
 buildNebula('carina',{R:34000,n:150,op:.2,colors:[[1.2,.45,.2],[.6,.3,1.1],[.3,.7,1.1]]});
 buildNebula('eagle',{R:28000,n:140,op:.2,colors:[[.35,1.1,.6],[1.0,.5,.25],[.5,.5,1.1]]});
 const star=(loc,id,name,pos,R,dead,color)=>{const b=makeBody({id,name,cat:'star',loc,R,g:6,GM:3000,tex:'star',emissive:true,fixed:pos,deadly:dead?'sun':null,color:'#cfe2ff',seed:7,seg:24});b.mesh.material.color.setRGB(color[0],color[1],color[2]);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:new THREE.Color(color[0]*.6,color[1]*.6,color[2]*.7),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));s.scale.set(R*14,R*14,1);b.node.add(s);return b};
 // Orion: Trapezium
 {const g=new THREE.Group();[[0,0,0],[260,60,-120],[-180,-90,200],[90,150,300]].forEach((p,i)=>{beacon(0xaad0ff,.045-i*.005,g,p[0],p[1],p[2])});
  makeThing({id:'trapezium',name:'The Trapezium Cluster',cat:'craft',loc:'orion',node:g,fixed:new V3(0,0,0),pickR:260,interact:'scan',verb:'SCAN',iD:900,color:'#aad0ff'});
  const l=new THREE.PointLight(0xaad0ff,1,0,0);g.add(l);
  makeThing({id:'m42',name:'Orion Nebula (M42)',cat:'craft',loc:'orion',node:new THREE.Group(),fixed:new V3(0,0,6000),pickR:1500,color:'#ff8aa8'})}
 // Eagle: pillars
 {const g=new THREE.Group();
  for(const [x,z,h,r] of [[0,0,9000,1700],[-3600,1500,6800,1300],[3200,800,5200,1100]]){const m=new THREE.Mesh(new THREE.CylinderGeometry(r*.55,r,h,18,6,true),new THREE.MeshStandardMaterial({color:0x4a3320,roughness:1,emissive:0x1a0f08,flatShading:true,side:THREE.DoubleSide}));
   const pp=m.geometry.attributes.position,v=new V3();for(let i=0;i<pp.count;i++){v.fromBufferAttribute(pp,i);const k=1+.28*(fbm(v.x*.0014,v.y*.0014,v.z*.0014,3)-.5);pp.setXYZ(i,v.x*k,v.y,v.z*k)}m.position.set(x,h/2-2000,z);g.add(m);
   beacon(0xffaa66,.03,g,x,h-1900,z)}
  makeThing({id:'pillars',name:'Pillars of Creation',cat:'craft',loc:'eagle',node:g,fixed:new V3(0,0,0),pickR:3500,interact:'scan',verb:'SCAN',iD:3500,color:'#ffaa66'});
  makeThing({id:'eagle',name:'Eagle Nebula (M16)',cat:'craft',loc:'eagle',node:new THREE.Group(),fixed:new V3(0,0,9000),pickR:1500,color:'#5ae0a0'});
  const l=new THREE.PointLight(0xaad8ff,1,0,0);g.add(l);l.position.set(0,12000,-6000)}
 // Carina: Eta Carinae
 {const b=star('carina','etacar','Eta Carinae',new V3(0,0,0),700,true,[2.6,2.4,2.0]);b.cat='craft';b.interact='scan';b.verb='SCAN';b.iD=2500;b.deadly='sun';
  makeThing({id:'carina',name:'Carina Nebula',cat:'craft',loc:'carina',node:new THREE.Group(),fixed:new V3(0,0,9000),pickR:1500,color:'#ff9060'});
  const l=new THREE.PointLight(0xfff0d8,3,0,0);b.node.add(l)}
}

/* ---------- LOCATION SWITCH ---------- */
function setLocation(id,place){
 EVA.end();if(SURF.b)SURF.exit(true);
 S.loc=id;for(const k in LG)LG[k].visible=k===id;
 act=ents.filter(e=>e.loc===id);gravBodies=act.filter(e=>e.GM>0);colBodies=act.filter(e=>e.isBody&&e.R>0);hillBodies=act.filter(e=>e.hill);
 applyScaleView(id);const L=LOC[id];S.gpos=[L.gx,L.gy];ambient.intensity=L.amb;sunLight.visible=id==='sol';
 if(id==='sgra'){locLight.color.set(0xffa860);locLight.intensity=0;ambient.color.set(0x8a7060)}
 else if(id==='sol'){locLight.intensity=0;ambient.color.set(0x6f7a90)}
 else{locLight.color.set(0xc8b0ff);locLight.intensity=.0;ambient.color.set(0xa090c0)}
 updateEnts(S.simTime);syncNodes();
 if(place&&id==='sol'){S.pos.copy(earth.pos).add(_v.set(-900,250,500));S.vel.copy(earth.vel);S.landed=null;S.orbit=false;S.quat.setFromRotationMatrix(new THREE.Matrix4().lookAt(ZERO,_v2.copy(earth.pos).sub(S.pos).normalize(),Y))}
 if(place&&L.arrive){S.pos.set(...L.arrive);S.vel.set(0,0,0);S.landed=null;S.orbit=false;S.quat.setFromRotationMatrix(new THREE.Matrix4().lookAt(ZERO,_v.copy(S.pos).negate().normalize(),Y))}
 if(place)evt('visit:'+id);
 S.radar=id==='sol'?3000:15000;
}

