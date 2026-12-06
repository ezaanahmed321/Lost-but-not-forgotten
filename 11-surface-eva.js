/* ---------- INIT ---------- */
/* ---------- v7: SURFACE MODE — entering an atmosphere upscales the planet to (near) real size ---------- */
const REAL_KM={earth:6371,mars:3390,venus:6052,mercury:2440,moon:1737,io:1822,europa:1561,ganymede:2634,callisto:2410,titan:2575,triton:1353,pluto:1188,ceres:473,vesta:263};
function spaceDeco(on){for(const c of LG.sol.children){if(!c.userData.deco)continue;if(on){if(c.userData.hid){c.visible=true;c.userData.hid=false}}else if(c.visible){c.visible=false;c.userData.hid=true}}}
const SURF={b:null,k:1,kT:1,down:false,eh0:1,_R0:1,keep:[],hid:[],sky:null,sunS:null,moonS:null,cool:0,orig:null,t:0,
 eligible(b){return b&&b.isBody&&!b.gas&&!b.deadly&&!b.lumpy&&b.R>=30&&b.R<1000&&b!==sunE&&b!==bhE&&S.loc==='sol'&&REAL_KM[b.id]},
 enterH(b){return Math.max((b.atmoH||0)*1.2,b.R*.3)},
 sp(){if(!this.b)return S.pos;const b=this.b;return _sv.copy(S.pos).sub(b.pos).divideScalar(this.k).add(b.pos)},
 lo(){return this.b&&S.landed===this.b?_sv2.copy(S.landOff).normalize().multiplyScalar(this.b.R/this.k+SHIP_R*.7):S.landOff},
 rescale(b,f){ // multiply the host's physical size by f
  b.R*=f;b.pickR=b.R;b.GM=b.g*b.R*b.R;b.atmoH*=f;
  b.node.scale.setScalar(b.node.scale.x*f);
  // attached props: keep their own size, only move them out with the surface
  for(const e of ents){if(e.attach&&e.attach.body===b){e.attach.off.multiplyScalar(f);e.node.scale.multiplyScalar(1/f)}}
  if(b.padG)b.padG.scale.multiplyScalar(1/f);
  // spin: keep ground speed unchanged, keep rotation phase continuous
  // for a planet orbiting the Sun, stretch the solar day (spin plus orbit), or daylight would still pass in minutes
  if(b.spinW){const t=S.simTime,ang=b.spin0+b.spinW*t,yr=b.orbit&&!b.orbit.parent?b.orbit.w:0;b.spinW=(b.spinW+yr)/f-yr;b.spin0=ang-b.spinW*t}
  if(b.orbit){} },
 hd(on){for(const e of ents){if(e.loc!=='sol'||e===this.b||this.keep.includes(e))continue;if(on){e._sv=e.node.visible;e.node.visible=false}else if(e._sv!==undefined){e.node.visible=e._sv;delete e._sv}}
  for(const f of rockFields)f.node.visible=on?false:f.loc===S.loc},
 mkSky(){if(this.sky)return;const g=this.sky=new THREE.Group();
  const mk=(a,b,s)=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture(a,b),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));sp.scale.set(s,s,1);g.add(sp);return sp};
  this.sunS=mk('rgba(255,250,235,1)','rgba(255,190,90,.35)',9000);
  this.moonS=mk('rgba(235,235,240,1)','rgba(190,190,200,.0)',3200);
  g.visible=false;scene.add(g)},
 enter(b){
  const kT=Math.max(8,Math.min(40000,Math.max(REAL_KM[b.id]*4,b.R*20))/b.R),inst=!!S.landed||!!settings.reduce;
  this.inAtm=false;this._R0=b.R;this.b=b;this.kT=kT;this.k=1;this.down=false;this.t=0;this.eh0=this.enterH(b);this.eh=this.eh0;this.keep=ents.filter(e=>e.attach&&e.attach.body===b);
  this.mkSky();S.orbit=false;{const t=S.ap&&byId[S.ap.id];if(!(t&&(t===b||(t.attach&&t.attach.body===b))))S.ap=null}
  if(inst)this.ramp(kT);
  const k=kT;
  // high-resolution ground mesh so the horizon is round at this size
  const m=b.mesh;this.orig=m.geometry;const hi=settings.gfx==='low'?[128,64]:isTouch?[192,96]:[256,128];
  m.geometry=new THREE.SphereGeometry(this._R0*(1+(1-Math.cos(Math.PI/hi[0]))*.5),hi[0],hi[1]);
  {const mt=b.mesh.material;mt.userData=mt.userData||{};if(!mt.userData.det)this.addDetail(mt)}
  this.hd(true);
  act=[b,...this.keep];gravBodies=[b];colBodies=[b];hillBodies=[b];
  for(const c of b.node.children){if(c.material===b.atmoMat)b.atmoMesh=c}
  this.sky.visible=true;
  if(this.k>=this.kT*.999)this.blur();if(!S.landed)toast('ENTERING '+b.name.toUpperCase()+' · REAL-SCALE SURFACE','cyan');try{AUD.whoosh&&AUD.whoosh()}catch(e){logErr(e)}
  try{evt('surface:'+b.id)}catch(e){logErr(e)}
 },
 exit(silent){
  const b=this.b;if(!b)return;EVA.end();try{TERR.off()}catch(e){logErr(e)}const k=this.k;
  this.rescale(b,1/k);S.pos.sub(b.pos).divideScalar(k).add(b.pos);
  if(S.landed===b)S.landOff.normalize().multiplyScalar(b.R+SHIP_R*.7);
  if(this.orig){b.mesh.geometry.dispose();b.mesh.geometry=this.orig;this.orig=null}
  this.hd(false);this.b=null;this.k=1;this.down=false;this.keep=[];ambient.intensity=.05;ambient.color.setHex(0x6f7a90);spaceDeco(true);
  if(b.atmoMesh)b.atmoMesh.visible=true;if(starsPts&&starsPts.material)starsPts.material.opacity=1;
  {const du=(b.mesh.material.userData||{}).detU;if(du)du.uDet.value=0}
  act=ents.filter(e=>e.loc===S.loc);gravBodies=act.filter(e=>e.GM>0);colBodies=act.filter(e=>e.isBody&&e.R>0);hillBodies=act.filter(e=>e.hill);
  if(this.sky)this.sky.visible=false;if(bloomPass)bloomPass.strength=(GFX[settings.gfx]||GFX.high).bloom;
  const el=$('surfSky');if(el)el.style.opacity=0;
  updateEnts(S.simTime);syncNodes();
  if(!silent){if(k>1.5)this.blur();toast('LEAVING '+b.name.toUpperCase()+' ATMOSPHERE','cyan')}
 },
 ramp(f){const b=this.b;S.pos.sub(b.pos).multiplyScalar(f).add(b.pos);this.rescale(b,f);this.k*=f;this.eh=this.eh0*this.k;if(S.landed===b)S.landOff.normalize().multiplyScalar(b.R+SHIP_R*.7)},
 blur(){const c=$('c');if(!c||settings.reduce)return;try{c.style.transition='none';c.style.filter='blur(5px)';void c.offsetWidth;setTimeout(()=>{c.style.transition='filter 1.6s ease-out';c.style.filter='blur(0px)'},220);setTimeout(()=>{c.style.filter='';c.style.transition=''},2100)}catch(e){logErr(e)}},
 addDetail(mat){const U={uDet:{value:0}};mat.userData.det=true;mat.userData.detU=U;
  mat.onBeforeCompile=sh=>{sh.uniforms.uDet=U.uDet;
   sh.fragmentShader=sh.fragmentShader.replace('#include <map_pars_fragment>','#include <map_pars_fragment>\nuniform float uDet;\nfloat dh21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\nfloat dvn(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(dh21(i),dh21(i+vec2(1.0,0.0)),f.x),mix(dh21(i+vec2(0.0,1.0)),dh21(i+vec2(1.0,1.0)),f.x),f.y);}')
   .replace('#include <map_fragment>','#include <map_fragment>\n#ifdef USE_MAP\n{vec2 q=vMapUv*vec2(4096.0,2048.0);float fw=length(fwidth(q));float d=0.0;float tot=0.0;float w;w=clamp(1.0-fw*6.0,0.0,1.0)*0.5;d+=dvn(q*6.0)*w;tot+=w;w=clamp(1.0-fw*28.0,0.0,1.0)*0.32;d+=dvn(q*28.0)*w;tot+=w;w=clamp(1.0-fw*130.0,0.0,1.0)*0.22;d+=dvn(q*130.0)*w;tot+=w;w=clamp(1.0-fw*600.0,0.0,1.0)*0.16;d+=dvn(q*600.0)*w;tot+=w;d=tot>0.001?d/tot:0.5;diffuseColor.rgb*=mix(1.0,0.4+1.2*d,uDet);}\n#endif')};
  mat.customProgramCacheKey=()=>'det2';mat.needsUpdate=true},
 alt(){const b=this.b;return S.pos.distanceTo(b.pos)-b.R},
 tick(dtR){
  if((S.hyper||S.warp)&&this.b){this.exit(true);this.cool=2;return}
  if(S.ui!=='play'||S.hyper||S.warp||S.over||!worldReady){return}
  this.t+=dtR;
  if(!this.b){
   if(this.cool>0){this.cool-=dtR;return}
   if(S.loc!=='sol')return;
   const b=S.ref;if(!this.eligible(b))return;
   const alt=S.pos.distanceTo(b.pos)-b.R;if(alt<this.enterH(b))this.enter(b);
   return}
  const b=this.b;
  if(S.landed===b&&this.k<this.kT*.9995&&!this.down)this.ramp(this.kT/this.k);
  else if(this.k<this.kT*.9995&&!this.down)this.ramp(Math.min(this.kT/this.k,Math.exp(dtR*Math.log(this.kT)/2.6)));
  else if(this.down){this.ramp(Math.max(1/this.k,Math.exp(-dtR*Math.log(this.kT)/2.2)));if(this.k<=1.0005){this.down=false;this.exit();this.cool=3;return}}
  const alt=this.alt();
  if(b.atmoH>0&&!this.down&&!S.landed&&!EVA.on){if(alt<b.atmoH*.97)this.inAtm=true;else if(this.inAtm&&alt>=b.atmoH&&this.k>=this.kT*.99){if(V9.atmoExit(b)){this.exit();this.cool=6;return}}}
  if(!this.down&&alt>this.exitH()){if(settings.reduce||this.k<1.5){this.exit();this.cool=3;return}this.down=true;try{TERR.off()}catch(e){logErr(e)}}
  else if(this.down&&alt<this.eh*.9)this.down=false;
  safe('terr',()=>TERR.update());
  // atmosphere look
  const aH=b.atmoH||b.R*.3,f=clamp(1-alt/aH,0,1);
  const sunDir=_v.copy(sunE.pos).sub(b.pos).normalize(),up=_v2.copy(S.pos).sub(b.pos).normalize(),el=sunDir.dot(up);
  const day=clamp(el*3+.25,0,1),sky=f*(b.atmoH>0?1:0)*(.15+.85*day);
  ambient.intensity=lerp(.05,lerp(.95,.8,day),clamp(f*1.6,0,1));ambient.color.setHex(day>.35?0x9fb4d8:0x8ea6d6);
  spaceDeco(alt>aH*.75);
  const s=$('surfSky');if(s){s.style.opacity=(sky*(b===earth?.8:.5)*(S.cam===0&&!EVA.on?.45:1)).toFixed(3);if(starsPts&&starsPts.material){const sm=starsPts.material;if(!sm.transparent){sm.transparent=true;sm.needsUpdate=true}sm.opacity=1-clamp(sky*1.7,0,.96)};const c=b===earth?'88,150,235':b===mars?'210,150,110':b.id==='venus'?'230,190,120':b.id==='titan'?'200,140,60':'120,140,170';s.style.background='linear-gradient(to bottom,rgba('+(b===earth?'40,90,190':'25,35,70')+',.9) 0%,rgba('+c+',.55) 38%,rgba('+c+',0) 72%)'}
  if(b.atmoMesh)b.atmoMesh.visible=alt>aH*.8;
  if(bloomPass&&bloomPass.enabled)bloomPass.strength=(GFX[settings.gfx]||GFX.high).bloom*(.25+.75*clamp(alt/aH,0,1));
  const U=(b.mesh.material.userData||{}).detU;if(U)U.uDet.value=clamp(1-alt/(aH*.9+1),0,1)*.9;
  // upright on landing
  if(S.landed===b&&TERR.on)S.landOff.setLength(b.R+SHIP_R*.7+TERR.gh(b,S.pos));
  if(S.landed===b){_v.copy(S.landOff).applyQuaternion(b.rotQ).normalize();_q.setFromUnitVectors(_v3.set(0,1,0).applyQuaternion(S.quat),_v);_q.slerp(_qI,1-Math.exp(-dtR*2.2));S.quat.premultiply(_q).normalize();S.prevRot.copy(b.rotQ)}
 },
 exitH(){return this.eh*1.3},
 light(t){const b=this.b;_v.copy(sunE.pos).sub(b.pos).normalize();sunLight.position.copy(b.pos).addScaledVector(_v,b.R*8+60000);
  this.sky.position.copy(camera.position);
  this.sunS.position.copy(_v).multiplyScalar(4e5);
  if(b===earth||b.parent===earth||true){const mo=(b===earth?moonE:(b===moonE?earth:null));if(mo){_v2.copy(mo.pos).sub(b.pos).normalize();const dd=mo.pos.distanceTo(b.pos),real=b===earth?3300:12000;this.moonS.visible=true;this.moonS.position.copy(_v2).multiplyScalar(4e5);this.moonS.scale.setScalar(b===earth?3400:9000)}else this.moonS.visible=false}}
};
const _sv=new V3(),_sv2=new V3(),_qI=new THREE.Quaternion();
/* ---------- v7: LEAVE THE COCKPIT — walk the ship, step out onto the surface ---------- */
const NOKEYS={};
const EVA={on:false,mode:'cabin',grp:null,cp:new V3(0,0,-.4),yaw:0,pitch:0,pos:new V3(),fwd:new V3(0,0,-1),up:new V3(0,1,0),vr:0,hv:new V3(),o2:100,body:null,prevRot:new THREE.Quaternion(),prevBP:new V3(),fx:[],smp:[],step:0,hint:'',busy:0,jump:false,inter:[],flagN:0,
 cabin(){return this.on&&this.mode==='cabin'},
 pov(){return this.on&&this.mode==='out'?this.pos:S.pos},
 look(y,p){this.yaw+=y;this.pitch=clamp(this.pitch+p*(settings.invertY?-1:1),-1.4,1.4)},
 build(){
  if(this.grp)return;const g=this.grp=new THREE.Group(),wall=LM(0x5d6573),dark=LM(0x2a2f38),floor=LM(0x3b414c),blue=LM(0x2f4f7a),warm=LM(0x8a6a3a);
  const ems=(c)=>new THREE.MeshBasicMaterial({color:c});
  box(3.2,.1,8,floor,0,-1.55,1.7,g);box(3.2,.1,8,wall,0,1.05,1.7,g);box(3.2,2.6,.1,wall,0,-.25,5.7,g);
  for(const sx of[-1.6,1.6]){box(.1,1,8,wall,sx,-1,1.7,g);box(.1,.6,8,wall,sx,.75,1.7,g);for(const z of[-2.25,0,1.6,3.2,4.8,5.65])box(.1,1.6,.3,wall,sx,-.05,z,g)}
  box(3.2,.9,.1,dark,0,-1.05,-2.3,g);box(3.2,.5,.1,wall,0,.8,-2.3,g);for(const sx of[-1,1])box(.12,1.6,.12,wall,sx*1.05,-.1,-2.3,g);
  box(2.4,.25,.9,dark,0,-.92,-1.75,g);for(const sx of[-.7,0,.7]){const s=box(.6,.02,.4,ems(sx?0x3ad0ff:0xffb04a),sx,-.78,-1.7,g);s.rotation.x=-.25}
  box(.6,.2,.6,warm,0,-1.3,-.7,g);box(.6,.8,.12,warm,0,-.85,-.38,g);
  box(.9,.3,2,blue,1.1,-1.35,3.1,g);box(.8,.12,.5,LM(0xdddddd),1.1,-1.15,2.4,g);
  box(.5,1.6,1.4,dark,-1.3,-.7,2.6,g);for(let i=0;i<4;i++)box(.03,.06,.06,ems(i%2?0x59e07a:0xffb04a),-1.04,-.2-i*.25,2.3+(i%2)*.3,g);
  box(.8,.05,.8,warm,-.9,-.85,.6,g);cyl(.04,.04,.65,dark,-.9,-1.2,.6,g,8);
  box(1.1,1.9,.06,LM(0x4a5058),0,-.55,5.62,g);box(1.2,.08,.08,ems(0x59e07a),0,.45,5.58,g);const rl=box(.1,.1,.06,ems(0x59e07a),.7,-.2,5.58,g);this.hatchLamp=rl;
  const L1=new THREE.PointLight(0xfff0dd,2.4,10,1.4);L1.position.set(0,.8,2);g.add(L1);const L2=new THREE.PointLight(0xaee8ff,1.2,6,1.4);L2.position.set(0,.4,-1.4);g.add(L2);
  this.inter=[{n:'PILOT SEAT',p:new V3(0,0,-.6),r:1.5,t:'SIT DOWN · RESUME FLYING',f:()=>this.toPilot()},{n:'AIRLOCK',p:new V3(0,0,4.9),r:1.5,t:'CYCLE AIRLOCK',f:()=>this.airlock()},
   {n:'MISSION TABLE',p:new V3(-.7,0,.7),r:1.3,t:'REVIEW MISSION BOARD',f:()=>this.board()},{n:'LOCKER',p:new V3(-1,0,2.6),r:1.3,t:'OPEN LOCKER · SAMPLE CASE',f:()=>this.locker()},{n:'BUNK',p:new V3(.8,0,3.1),r:1.5,t:'REST · RECOVER SUIT AIR',f:()=>this.rest()}];
  g.visible=false;cockScene.add(g)},
 canStart(){return S.ui==='play'&&!S.hyper&&!S.warp&&!S.over&&!S.photo&&!S.cine&&!S.tabletEnt},
 toggle(){if(!this.canStart()){return}if(!this.on)this.begin();else if(this.mode==='cabin')this.toPilot();else this.toast('RETURN TO THE SHIP AND PRESS E AT THE HATCH')},
 toast(m,c){toast(m,c||'cyan')},
 begin(){this.build();this.on=true;S.eva=this;this.mode='cabin';this.cp.set(0,0,-.4);this.yaw=0;this.pitch=0;this.grp.visible=true;document.body.classList.add('eva');$('evaHud').classList.remove('gone');
  this.toast('LEFT THE PILOT SEAT · WASD WALK · E INTERACT · N RETURN','good');try{AUD.click()}catch(e){logErr(e)}if(S.loc&&!S.landed)this.toast('AUTO-HOLD ENGAGED — SHIP STABILISING','cyan')},
 toPilot(){if(this.mode==='out'){return}this.end();this.toast('BACK IN THE PILOT SEAT','good')},
 end(){if(!this.on)return;this.cleanupFx();this.on=false;S.eva=null;if(this.grp)this.grp.visible=false;this.body=null;document.body.classList.remove('eva');$('evaHud').classList.add('gone');camera.near=.4;camera.updateProjectionMatrix();S.pendYaw=S.pendPitch=0},
 airlock(){
  const b=S.landed;if(!b){this.toast('AIRLOCK LOCKED — NO SPACEWALKS IN FLIGHT · LAND FIRST','warn');return}
  if(!(SURF.b&&SURF.b===b)){this.toast('SURFACE EVA NEEDS A PLANET OR LARGE MOON — THIS BODY IS TOO SMALL AND IRREGULAR','warn');return}
  if(Math.hypot(S.vel.x-b.vel.x,S.vel.y-b.vel.y,S.vel.z-b.vel.z)>.5){this.toast('SHIP NOT SETTLED','warn');return}
  this.mode='out';this.body=b;this.grp.visible=false;
  _v.copy(S.pos).sub(b.pos).normalize();this.up.copy(_v);
  _v2.set(1,0,0).applyQuaternion(S.quat);_v2.addScaledVector(_v,-_v2.dot(_v)).normalize();
  this.pos.copy(b.pos).addScaledVector(_v,b.R).addScaledVector(_v2,SHIP_R*1.6);_v3.copy(this.pos).sub(b.pos).normalize();{const gH0=TERR.gh(b,this.pos);this.pos.copy(b.pos).addScaledVector(_v3,b.R+gH0)}this.up.copy(_v3);
  this.fwd.set(0,0,-1).applyQuaternion(S.quat);this.fwd.addScaledVector(this.up,-this.fwd.dot(this.up)).normalize();this.pitch=0;this.vr=0;this.hv.set(0,0,0);this.prevRot.copy(b.rotQ);this.prevBP.copy(b.pos);this.o2=Math.min(100,Math.max(this.o2,60));
  this.spawnSamples();S.stat.eva=(S.stat.eva||0)+1;try{evt('eva:'+b.id);AUD.thud()}catch(e){logErr(e)}
  this.toast('AIRLOCK CYCLED · YOU ARE ON '+b.name.toUpperCase(),'good');subs([['SUIT','Pressure good. Boots on '+b.name+'. Take it easy out there.']])},
 returnShip(){this.mode='cabin';this.cleanupFx();this.cp.set(0,0,4.5);this.yaw=0;this.pitch=0;this.grp.visible=true;this.toast('BACK ABOARD · AIRLOCK SEALED','good')},
 board(){const m=MISSIONS.find(x=>x.id===S.track)||MISSIONS.find(x=>!S.mdone[x.id]);this.toast(m?('MISSION BOARD · '+m.title.toUpperCase()):'ALL MISSIONS COMPLETE','cyan')},
 locker(){const n=S.stat.samples||0;this.toast('SAMPLE CASE · '+n+' SAMPLE'+(n===1?'':'S')+' COLLECTED','cyan')},
 rest(){this.o2=100;S.hull=Math.min(100,S.hull+2);this.toast('YOU CATCH YOUR BREATH · SUIT AIR REFILLED','good')},
 spawnSamples(){this.cleanupFx();const b=this.body,rng=mulberry(hashStr(b.id)+(S.stat.eva||0));const cols=[[0x9a9a9a,0],[0x7fe8ff,0x3a9ac0],[0xf0f4ff,0x607090],[0xffb060,0x804010]];
  for(let i=0;i<16;i++){const ang=rng()*TAU,dist=18+rng()*190;_v.set(Math.cos(ang),0,Math.sin(ang));_v2.copy(this.fwd).cross(this.up);_v.copy(this.fwd).multiplyScalar(_v.x*dist).addScaledVector(_v2,_v.z*dist);
   _v3.copy(this.pos).add(_v).sub(b.pos).normalize();const wp=b.pos.clone().addScaledVector(_v3,b.R+.4+TERR.gh(b,_gp.copy(b.pos).addScaledVector(_v3,b.R)));
   const c=cols[Math.floor(rng()*4)],m=new THREE.Mesh(new THREE.IcosahedronGeometry(.45,0),new THREE.MeshStandardMaterial({color:c[0],emissive:c[1],roughness:.5,metalness:.2}));
   const loc=wp.clone().sub(b.pos).applyQuaternion(_q.copy(b.rotQ).invert());m.position.copy(loc).divideScalar(SURF.k);m.scale.setScalar(1/SURF.k);b.node.add(m);
   const gl=beacon(c[1]||0xffffff,.012,m,0,1.2,0);gl.scale.set(.02/SURF.k*SURF.k,.02,1);
   this.smp.push({m,loc,col:c,got:false,kind:i%4})}},
 cleanupFx(){for(const s of this.smp){if(s.m.parent)s.m.parent.remove(s.m)}this.smp.length=0;for(const f of this.fx){if(f.parent)f.parent.remove(f)}this.fx.length=0},
 samplePos(s,out){return out.copy(s.loc).applyQuaternion(this.body.rotQ).add(this.body.pos)},
 interact(){
  if(this.mode==='cabin'){const t=this.nearInter();if(t)t.f();else this.toast('NOTHING TO INTERACT WITH HERE','warn');return}
  // outside
  for(const s of this.smp){if(s.got)continue;if(this.samplePos(s,_v).distanceTo(this.pos)<3.2){this.collect(s);return}}
  if(S.pos.distanceTo(this.pos)<SHIP_R*2.6){this.returnShip();return}
  const l=interactables();if(l.length&&l[0][1]<(l[0][0].iD||50)){interactShip();return}
  this.flag()},
 collect(s){s.got=true;if(s.m.parent)s.m.parent.remove(s.m);S.stat.samples=(S.stat.samples||0)+1;const v=[10,40,25,30][s.kind];S.score+=v;S.stat['smp'+s.kind]=(S.stat['smp'+s.kind]||0)+1;
  chimeToast(['ROCK SAMPLE','CRYSTAL FIND','ICE CORE','MINERAL VEIN'][s.kind]+' COLLECTED  +'+v);buzz(20);try{evt('sample:'+this.body.id);if(S.stat.samples===1)subs([['HOUSTON','First sample in the bag. The lab is going to be very happy.']])}catch(e){logErr(e)}},
 flag(){if(!this.on||this.mode!=='out')return;const b=this.body,m=new THREE.Group();const pole=cyl(.03,.03,2.2,LM(0xdddddd),0,1.1,0,m,6);box(.9,.55,.03,new THREE.MeshBasicMaterial({color:0xff4d3a}),.5,1.95,0,m);
  _v.copy(this.pos).sub(b.pos);const loc=_v.clone().applyQuaternion(_q.copy(b.rotQ).invert()).divideScalar(SURF.k);m.position.copy(loc);m.scale.setScalar(1/SURF.k);m.quaternion.setFromUnitVectors(Y,_v2.copy(this.up));b.node.add(m);this.fx.push(m);
  S.stat.flags=(S.stat.flags||0)+1;if(MP.on)MP.send({t:'plant'});chimeToast('FLAG PLANTED ON '+b.name.toUpperCase());try{evt('flag:'+b.id)}catch(e){logErr(e)}},
 nearInter(){let best=null,bd=9;for(const t of this.inter){const d=Math.hypot(this.cp.x-t.p.x,this.cp.z-t.p.z);if(d<t.r&&d<bd){bd=d;best=t}}return best},
 cockUpdate(dt,t){ // runs while the dash overlay is replaced by the cabin
  cockCam.fov=camera.fov;cockCam.updateProjectionMatrix();cockCam.position.set(this.cp.x,0,this.cp.z);cockCam.quaternion.setFromEuler(_e.set(this.pitch,this.yaw,0,'YXZ'))},
 frame(dt,t){
  if(!this.on)return;const k=S.keys;
  if(!this.canStart()&&S.ui!=='play'){return}
  // arrow keys look
  this.look(((k.ArrowLeft?1:0)-(k.ArrowRight?1:0))*1.6*dt,((k.ArrowUp?1:0)-(k.ArrowDown?1:0))*1.2*dt);
  const am=analogMove(),mv=am?-am.y:((k.KeyW?1:0)-(k.KeyS?1:0)),st=am?am.x:((k.KeyD?1:0)-(k.KeyA?1:0)),run=!!(k.ShiftLeft||k.ShiftRight);
  if(this.mode==='cabin'){
   const sp=(run?3.6:1.8)*dt,sy=Math.sin(this.yaw),cy=Math.cos(this.yaw);
   this.cp.x=clamp(this.cp.x+(-sy*mv+cy*st)*sp,-1.25,1.25);this.cp.z=clamp(this.cp.z+(-cy*mv-sy*st)*sp,-1.5,5.1);
   if(mv||st){this.step+=dt*(run?7:4.5);if(this.step>1){this.step=0;try{AUD.tone(90,.05,'triangle',.05)}catch(e){logErr(e)}}}
   shuttle.visible=false;camera.position.copy(S.pos);camera.quaternion.copy(S.quat).multiply(_q.setFromEuler(_e.set(this.pitch,this.yaw,0,'YXZ')));
   const t2=this.nearInter();this.hint=t2?'[E] '+t2.t:'[N] RETURN TO PILOT SEAT';
   $('evaO2').textContent='CABIN · PRESSURISED';$('evaPrompt').textContent=this.hint;return}
  // ---- outside ----
  const b=this.body;if(!b||!SURF.b){this.end();return}
  // co-rotate with the planet
  _q.copy(b.rotQ).multiply(_q2.copy(this.prevRot).invert());this.pos.sub(this.prevBP).applyQuaternion(_q).add(b.pos);this.fwd.applyQuaternion(_q);this.prevRot.copy(b.rotQ);this.prevBP.copy(b.pos);
  this.up.copy(this.pos).sub(b.pos).normalize();
  this.fwd.addScaledVector(this.up,-this.fwd.dot(this.up)).normalize();
  // heading from pending yaw was already added to this.yaw by look(): consume it
  if(this.yaw){_q.setFromAxisAngle(this.up,this.yaw);this.fwd.applyQuaternion(_q);this.yaw=0}
  _v2.copy(this.fwd).cross(this.up); // right (fwd x up)
  const spd=run?26:8,g=b.g;
  _v.set(0,0,0).addScaledVector(this.fwd,mv).addScaledVector(_v2,st);if(_v.lengthSq()>1)_v.normalize();_v.multiplyScalar(spd);
  const gH=b.R+TERR.gh(b,this.pos),grounded=this.pos.distanceTo(b.pos)<=gH+.02;
  this.hv.lerp(_v,1-Math.exp(-dt*(grounded?10:1.2)));
  if(grounded&&this.vr<=0&&(k.Space||this.jump)){this.vr=4.9+(run?.8:0);try{AUD.tone(180,.09,'sine',.06,260)}catch(e){logErr(e)}}
  this.vr-=g*dt;
  this.pos.addScaledVector(this.hv,dt).addScaledVector(this.up,this.vr*dt);
  let r=this.pos.distanceTo(b.pos);{const gH2=b.R+TERR.gh(b,this.pos);if(r<gH2||(grounded&&this.vr<=0&&r-gH2<.9)){this.pos.sub(b.pos).multiplyScalar(gH2/r).add(b.pos);if(this.vr<0){if(this.vr<-14)this.o2=Math.max(0,this.o2-8);this.vr=0}}}
  if(grounded&&(mv||st)){this.step+=dt*(run?3.2:2.2);if(this.step>1){this.step=0;try{AUD.noise(.07,900,300,.05)}catch(e){logErr(e)}}}
  // suit air
  const breathable=b===earth,drain=breathable?-6:(b.id==='venus'?1.1:.28)*(S.perks.suit?.5:1);this.o2=clamp(this.o2-drain*dt,0,100);
  if(this.o2<=0){this.o2=40;this.pos.copy(S.pos).sub(b.pos).normalize().multiplyScalar(b.R).add(b.pos);this.returnShip();this.toast('SUIT AIR EMERGENCY — RECALLED TO AIRLOCK','bad');try{AUD.alarm()}catch(e){logErr(e)};S.score=Math.max(0,S.score-50);return}
  // camera
  _v3.copy(this.fwd).multiplyScalar(Math.cos(this.pitch)).addScaledVector(this.up,Math.sin(this.pitch));
  camera.position.copy(this.pos).addScaledVector(this.up,.8);camera.quaternion.setFromRotationMatrix(_m4.lookAt(ZERO,_v3,this.up));
  shuttle.visible=true;
  // prompts
  let h='';for(const s of this.smp){if(s.got)continue;const d=this.samplePos(s,_v).distanceTo(this.pos);s.m.rotation.y+=dt;if(d<3.2){h='[E] COLLECT '+['ROCK','CRYSTAL','ICE','MINERAL'][s.kind]+' SAMPLE';break}}
  if(!h&&S.pos.distanceTo(this.pos)<SHIP_R*2.6)h='[E] ENTER AIRLOCK';
  if(!h){const l=interactables();if(l.length)h='[E] '+(l[0][0].verb||'INTERACT')+' · '+l[0][0].name.toUpperCase()}
  const sa=this.samplesLeft();
  $('evaO2').innerHTML='SUIT AIR <b style="color:'+(this.o2<25?'#ff6a4a':'#6ee7ff')+'">'+Math.round(this.o2)+'%</b>'+(breathable?' · BREATHABLE':'')+' &nbsp; ALT '+(this.pos.distanceTo(b.pos)-b.R).toFixed(1)+' · SAMPLES NEARBY '+sa;
  $('evaPrompt').textContent=h||'[WASD] WALK · [SPACE] JUMP · [SHIFT] RUN · [I] PLANT FLAG'},
 samplesLeft(){let n=0;for(const s of this.smp)if(!s.got)n++;return n}
};
const _m4=new THREE.Matrix4();
function hashStr(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
