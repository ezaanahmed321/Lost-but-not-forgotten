/* ---------- INPUT ---------- */
function lockMouse(){if(isTouch)return;try{const p=canvas.requestPointerLock();if(p&&p.catch)p.catch(()=>{})}catch(e){logErr(e)}}
function unlockMouse(){S.suppress=true;try{if(document.pointerLockElement)document.exitPointerLock()}catch(e){logErr(e)}setTimeout(()=>{S.suppress=false},250)}
document.addEventListener('pointerlockchange',()=>{S.locked=document.pointerLockElement===canvas;if(!S.locked){S.lastUnlock=performance.now();if(S.ui==='play'&&!S.suppress&&!S.cursor&&!S.side&&!S.tabletEnt&&!S.photo)openPause()}});
addEventListener('mousemove',e=>{S.cx=e.clientX;S.cy=e.clientY;if(S.locked){const s=.0022*settings.sens;S.pendYaw-=e.movementX*s;S.pendPitch-=e.movementY*s}});
/* desktop steering: by default the pointer stays visible (so every button works) and dragging the view steers */
let DRAG=null;
canvas.addEventListener('mousedown',e=>{if(S.cine){endCine();return}if(S.ui!=='play'||e.button!==0)return;if(!S.cursor&&!S.locked&&!isTouch){lockMouse();return}if(S.locked||isTouch){if(!S.photo)inspectClick();return}DRAG={x:e.clientX,y:e.clientY,moved:0};canvas.style.cursor='grabbing'});
addEventListener('mousemove',e=>{if(!DRAG)return;if(S.ui!=='play'||!(e.buttons&1)){DRAG=null;canvas.style.cursor='';return}const dx=e.clientX-DRAG.x,dy=e.clientY-DRAG.y;DRAG.x=e.clientX;DRAG.y=e.clientY;DRAG.moved+=Math.abs(dx)+Math.abs(dy);if(DRAG.moved>5){const k=.0034*settings.sens;S.pendYaw-=dx*k;S.pendPitch-=dy*k}});
addEventListener('mouseup',e=>{const d=DRAG;DRAG=null;canvas.style.cursor='';if(d&&d.moved<=5&&e.button===0&&S.ui==='play'&&!S.photo){S.cx=e.clientX;S.cy=e.clientY;inspectClick()}});
/* a clicked button must not keep keyboard focus, or Space (thrust up) would press it again */
addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('button');if(b&&S.ui==='play')setTimeout(()=>b.blur(),0)});
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('wheel',e=>{if(S.ui!=='play'||S.side||S.tabletEnt||(settings.wheel&&!e.ctrlKey))return;if(e.ctrlKey)e.preventDefault();S.radar=clamp(S.radar*(e.deltaY>0?1.25:.8),500,(TS?2000:1)*(S.perks.scanner?160000:80000))},{passive:false});
const GAMEKEYS=new Set(['KeyW','KeyA','KeyS','KeyD','KeyF','KeyQ','KeyZ','KeyX','Space','ShiftLeft','ShiftRight','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab']);
addEventListener('keydown',e=>{
 if(e.target&&e.target.tagName==='INPUT'&&e.target.type==='text'){if(e.code==='Escape')e.target.blur();return}
 const kc=KEYMAP[e.code]||e.code;
 if(GAMEKEYS.has(kc)&&(S.ui==='play'||S.ui==='map'))e.preventDefault();
 S.keys[kc]=true;if(e.repeat)return;const c=kc;
 if(S.cine){endCine();return}
 if(c==='KeyR'&&e.shiftKey&&S.ui!=='intro'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){askNewGame();return}
 if(c==='Escape'){
  if(S.tabletEnt){closeTablet();return}
  if(S.side){toggleSide(false);return}
  if(S.photo){exitPhoto();return}
  if(S.ui==='map'){closeMap();return}if(S.ui==='dest'){closeDest();return}if(S.ui==='brief'){closeBrief(false);return}
  if(S.ui==='pause'){closePause();return}if(S.ui==='play'){if(performance.now()-S.lastUnlock<200)return;openPause()}return}
 if(S.ui==='play'||S.ui==='map'){
  if(c==='KeyM'){S.ui==='map'?closeMap():openMap();return}
  if(c==='KeyB'){toggleSide();return}
 }
 if(c==='KeyJ'&&(S.ui==='play'||S.ui==='dest')){S.ui==='dest'?closeDest():openDest('warp');return}
 if(c==='KeyH'&&(S.ui==='play'||S.ui==='dest')){S.ui==='dest'?closeDest():openDest('hyper');return}
 if(S.ui!=='play')return;
 if(c==='KeyK'){S.photo?exitPhoto():enterPhoto();return}
 if(S.photo){if(c==='KeyC')S.capture=true;if(c==='KeyT')cycleLapse();return}
 if(c==='KeyE')interact();else if(c==='KeyN')EVA.toggle();else if(c==='KeyI')EVA.flag();else if(c==='KeyO')toggleOrbit();else if(c==='KeyP')cycleCam();else if(c==='KeyV')toggleStats();else if(c==='KeyL')toggleLabels();else if(c==='KeyG')apToggle('goto');else if(c==='KeyC')apToggle('match');else if(c==='KeyT')cycleLapse();
 else if(c==='Tab'){S.cursor=!S.cursor;settings.mouse=S.cursor?'free':'capture';saveSettings();if(S.cursor)unlockMouse();else lockMouse();toast(S.cursor?'CURSOR FREE · DRAG THE VIEW TO STEER':'MOUSE CAPTURED · PRESS TAB TO FREE THE CURSOR','cyan')}
 else if(c.startsWith('Digit')){const d=+c.slice(5);S.throttle=(d===0?10:d)/10;$('throttle').value=S.throttle*100}
});
addEventListener('keyup',e=>{S.keys[KEYMAP[e.code]||e.code]=false;S.keys[e.code]=false});addEventListener('blur',()=>{S.keys={}});
$('throttle').addEventListener('input',e=>{S.throttle=e.target.value/100;e.target.blur()});
function cycleLapse(){const L=[1,10,100,1000];S.lapse=L[(L.indexOf(S.lapse)+1)%L.length];toast('TIME-LAPSE ×'+S.lapse+(S.lapse>1&&!S.landed&&!S.photo?' — applies when landed or in photo mode':''),'cyan')}
function cycleCam(){S.tutCam=(S.tutCam||0)+1;S.cam=(S.cam+1)%3;toast(['FIRST PERSON · COCKPIT','CHASE VIEW','EXTERNAL VIEW'][S.cam],'cyan');AUD.click()}
function toggleStats(force){const o=force!==undefined?force:!$('stats').classList.contains('open');$('stats').classList.toggle('open',o);$('rail').classList.toggle('open',o);$('btnStats').textContent=o?'▸':'◂'}
function toggleSide(force){const o=force!==undefined?force:!S.side;if(o===S.side)return;S.side=o;$('side').classList.toggle('open',o);$('btnSide').classList.toggle('open',o);o?(unlockMouse(),AUD.open(),S.tutMenu=1):AUD.shut();updateMobileVisibility()}
function inspectClick(){const t=S.hover||S.near;if(t)openTablet(t);else AUD.beep(600)}

/* ---------- PHYSICS ---------- */
function refBody(){let best=null,bv=1;for(const b of hillBodies){const d=S.pos.distanceTo(b.pos)/(b.R*14);if(d<bv){bv=d;best=b}}
 if(best){S.ref=best;S.refName=best.name;S.refVel.copy(best.vel)}
 else if(S.loc==='sgra'){S.ref=bhE;S.refName='Sagittarius A*';S.refVel.set(0,0,0)}
 else if(S.loc==='sol'){S.ref=sunE;S.refName='Sun';S.refVel.set(0,0,0)}
 else{S.ref=null;S.refName='Local';S.refVel.set(0,0,0)}}
function orbitRef(){const b=S.ref;if(!b)return null;const d=S.pos.distanceTo(b.pos);if(b===sunE||b===bhE)return d<(b===sunE?sunE.R*50:60000)?b:null;return d<b.R*14?b:null}
function toggleOrbit(){
 if(S.orbit){S.orbit=false;toast('ORBIT AUTOPILOT OFF');return}
 if(S.landed){toast('ORBIT: LIFT OFF FIRST','warn');return}
 const b=orbitRef();if(!b){toast('ORBIT: NO BODY IN RANGE','warn');return}
 const d=S.pos.distanceTo(b.pos);if(d<b.R*1.1){toast('ORBIT: TOO CLOSE','warn');return}
 S.orbit=true;S.orbitR=Math.max(d,b.R*1.25+60);S.orbitBody=b;toast('ORBIT LOCK · '+b.name.toUpperCase()+' · r='+fmt(S.orbitR)+' u','good');AUD.blip()}
function damage(n,why){if(S.hitCd>0&&why!=='heat')return;const k=(S.perks.armor?.8:1)*dmgK()*HULL_K;S.hull-=n*k;if(why!=='heat'){S.shake=Math.max(S.shake,clamp(n/30,.3,1));S.hitCd=.5;AUD.thud();flashDmg();try{FX.burst(S.pos,S.vel,20,[1,.75,.45],45,2.6);buzz(70)}catch(e){logErr(e)}alertFor('IMPACT · HULL −'+(n*k<10?(n*k).toFixed(1):Math.round(n*k))+'%',2.2)}
 if(S.hull<=0){S.hull=0;gameOver('hull')}}
function rockCollide(f){
 if(f.loc!==S.loc||S.landed)return;const a=f.node.rotation.y,c=Math.cos(a),s=Math.sin(a),lx=S.pos.x*c-S.pos.z*s,lz=S.pos.x*s+S.pos.z*c,ly=S.pos.y,P=f.pos,Rr=f.rad,nn=Math.floor(f.n*(GFX[settings.gfx]||GFX.high).rocks);
 if(f.band){const rr=Math.hypot(S.pos.x,S.pos.z);if(rr<f.band[0]||rr>f.band[1])return}else if(f.cl){if(Math.hypot(lx-f.cl.x,lz-f.cl.z)>f.cl.r+160)return}
 for(let i=0;i<nn;i++){const dx=lx-P[i*3];if(dx>60||dx<-60)continue;const dz=lz-P[i*3+2];if(dz>60||dz<-60)continue;const dy=ly-P[i*3+1],lim=Rr[i]*1.1+SHIP_R*.7,d2=dx*dx+dy*dy+dz*dz;
  if(d2<lim*lim){const d=Math.sqrt(d2)||1,wx=P[i*3]*c+P[i*3+2]*s,wz=-P[i*3]*s+P[i*3+2]*c;_v.set(S.pos.x-wx,dy,S.pos.z-wz).normalize();
   const vx=f.w*(-P[i*3]*s+P[i*3+2]*c)*0,rock=_v2.set(f.w*(-P[i*3]*s*0+(-P[i*3]*s+P[i*3+2]*c)),0,-f.w*(P[i*3]*c+P[i*3+2]*s));
   _v3.subVectors(S.vel,rock);const sp=_v3.length(),vn=_v3.dot(_v);
   if(sp>4)damage(clamp((sp-4)*.45,4,45),'rock');
   if(vn<0)_v3.addScaledVector(_v,-1.5*vn);S.vel.copy(rock).addScaledVector(_v3,.6);S.pos.set(wx,P[i*3+1],wz).addScaledVector(_v,lim+.5);S.orbit=false;return}}
}
const _pp0=new V3(),_sw=new V3(),_sw2=new V3();
const WARP_SPEED_CAP=()=>{const b=S.ab?4000:1600;return TS?Math.max(b,CR.cap()):b};
/* While flying near a world's surface the ship moves with that world (its spin and its orbit),
   so the pad stays underneath at lift-off and touchdown speed is measured against the ground. */
const CARRY={b:null,p:new V3(),v:new V3(),q:new THREE.Quaternion(),dq:new THREE.Quaternion(),rel:new V3(),rv:new V3()};
function carryWithGround(dt){const b=SURF.b;if(!b||S.landed||S.hyper||S.warp){CARRY.b=null;return}
 if(CARRY.b===b){const dq=CARRY.dq.copy(CARRY.q).invert().premultiply(b.rotQ);
  CARRY.rel.subVectors(S.pos,CARRY.p).applyQuaternion(dq);CARRY.rv.subVectors(S.vel,CARRY.v).applyQuaternion(dq);
  S.vel.copy(b.vel).add(CARRY.rv);S.pos.copy(b.pos).add(CARRY.rel).addScaledVector(b.vel,-dt);S.quat.premultiply(dq).normalize()}
 CARRY.b=b;CARRY.p.copy(b.pos);CARRY.v.copy(b.vel);CARRY.q.copy(b.rotQ)}
/* near the ground, "level" means level with the horizon below, not with the star map */
const _lf=new V3(),_lr=new V3(),_lu=new V3(),_lw=new V3(),_lq=new THREE.Quaternion();
function levelToGround(dtR){_lu.subVectors(S.pos,SURF.b.pos).normalize();_lf.set(0,0,-1).applyQuaternion(S.quat);_lr.set(1,0,0).applyQuaternion(S.quat);_lw.crossVectors(_lf,_lu);
 if(_lw.lengthSq()<.06)return;_lw.normalize();const a=Math.atan2(_lf.dot(_lu.crossVectors(_lr,_lw)),_lr.dot(_lw));S.quat.premultiply(_lq.setFromAxisAngle(_lf,a*(1-Math.exp(-2.45*dtR)))).normalize()}
/* wing and thruster assist: holding forward near a world keeps the shuttle from dropping, and climbs it clear of the ground */
const _ta=new V3(),_tf=new V3();
function takeoffAssist(dt){const b=SURF.b;if(!b||S.landed||S.eva||S.ap||S.hyper||S.warp||S.fuel<=0||settings.takeoff===false)return;
 const am=analogMove();if(!(S.keys.KeyW||(am&&am.y<-.3))||S.keys.KeyF||S.keys.KeyX)return;
 _ta.subVectors(S.pos,b.pos);const r=_ta.length();_ta.divideScalar(r);if(_tf.set(0,0,-1).applyQuaternion(S.quat).dot(_ta)<-.25)return; /* nose down means dive */
 const alt=r-b.R-(TERR.on?TERR.gh(b,S.pos):0),vu=_tf.subVectors(S.vel,b.vel).dot(_ta);
 S.vel.addScaledVector(_ta,b.g*(settings.physics==='arcade'?.5:1)*dt);
 if(vu<0)S.vel.addScaledVector(_ta,-vu*Math.min(1,3*dt));
 if(alt<620&&vu<35)S.vel.addScaledVector(_ta,16*dt)}
function physics(dtR){
 const dBH=S.loc==='sgra'?S.pos.length():1e9;S.bhDist=dBH;
 const tsT=dBH<1e9?Math.sqrt(Math.max(.04,1-BH_RS/Math.max(dBH,BH_RS))):1;S.timeScale=lerp(S.timeScale,tsT,1-Math.exp(-dtR*4));
 const dt=dtR*S.timeScale;S.hitCd-=dtR;if(S.warpCd>0)S.warpCd-=dtR;if(S.hyperCd>0)S.hyperCd-=dtR;
 const lapse=(S.landed||S.photo)?S.lapse:1;S.simTime+=dt*lapse;if(S.ui==='play')S.playTime+=dtR;
 updateEnts(S.simTime);carryWithGround(dt);takeoffAssist(dt);refBody();if(TS)CR.tick();
 if(S.photo)return;
 const k=S.eva?NOKEYS:S.keys;let yaw=S.pendYaw,pitch=S.pendPitch;S.pendYaw=0;S.pendPitch=0;if(S.eva){S.eva.look(yaw,pitch);yaw=pitch=0}
 yaw+=((k.ArrowLeft?1:0)-(k.ArrowRight?1:0))*1.3*dtR;pitch+=((k.ArrowUp?1:0)-(k.ArrowDown?1:0))*1.3*dtR;const roll=((k.KeyQ?1:0)-(k.KeyZ?1:0))*1.4*dtR;if(settings.invertY)pitch=-pitch;if(S.sas&&(Math.abs(yaw)+Math.abs(pitch)+Math.abs(roll))>.004)S.sas=null;S.tutLook=(S.tutLook||0)+Math.abs(yaw)+Math.abs(pitch);
 if(S.hyper){hyperStep(dtR);return}
 if(S.warp){warpStep(dtR);return}
 if(Math.abs(yaw)<1e-4&&Math.abs(pitch)<1e-4&&Math.abs(roll)<1e-4){if(settings.autoLevel!==false){if(SURF.b)levelToGround(dtR);else{_e.setFromQuaternion(S.quat,'YXZ');_e.z*=Math.exp(-2.45*dtR);S.quat.setFromEuler(_e)}}}
 if(settings.rot==='inertial'){S.w.x+=pitch*7;S.w.y+=yaw*7;S.w.z+=roll*7;S.w.multiplyScalar(Math.exp(-dtR*(S.brake?3:.04)));_q.setFromEuler(_e.set(S.w.x*dtR,S.w.y*dtR,S.w.z*dtR,'YXZ'))}else{S.w.set(0,0,0);_q.setFromEuler(_e.set(pitch,yaw,roll,'YXZ'))}S.quat.multiply(_q).normalize();
 S.ab=!!(k.ShiftLeft||k.ShiftRight);
 let ux=(k.KeyD?1:0)-(k.KeyA?1:0),uy=(k.Space?1:0)-(k.KeyF?1:0),uz=(k.KeyS?1:0)-(k.KeyW?1:0);S.brake=!!k.KeyX||!!(S.eva&&!S.landed);const am=S.eva?null:analogMove();if(am){ux=am.x;uz=am.y}if(S.landed&&!S.eva&&uz<-.3){uy=1;uz=0}
 const ul=Math.hypot(ux,uy,uz);if(ul>1){ux/=ul;uy/=ul;uz/=ul}if(S.fuel<=0){ux=uy=uz=0}
 _v.set(ux,uy,uz);S.thr.lerp(_v,1-Math.exp(-dtR*(settings.physics==='arcade'?14:8)));
 const mag=MAX_ACC*(S.perks.thrust?1.15:1)*S.throttle*(S.ab?AB_MULT:1)*(1+.1*(1-S.fuel/100))*(S.upg&&S.upg.eng?1+.06*S.upg.eng:1)*(TS?CR.k():1);
 _aT.copy(S.thr).multiplyScalar(mag).applyQuaternion(S.quat);S.thrustN=_aT.length()*SHIP_MASS;
 if(ul>0&&S.orbit&&S.thr.length()>.15){S.orbit=false;toast('ORBIT AUTOPILOT OFF — MANUAL THRUST')}
 if(ul>0&&S.ap&&S.thr.length()>.25){S.ap=null;toast('AUTOPILOT OFF — MANUAL THRUST')}
 const arcade=settings.physics==='arcade',gS=arcade?.5:1;
 let fuelUse=fuelK()*.6*S.thr.length()*S.throttle*(S.ab?3:1)*(S.perks.cells?.85:1);
 // landed
 if(S.landed){
  const b=S.landed;_v.copy(S.landOff).applyQuaternion(b.rotQ);_q.copy(b.rotQ).multiply(S.prevRot.invert());S.quat.premultiply(_q);S.prevRot.copy(b.rotQ);
  S.pos.copy(b.pos).add(_v);S.vel.copy(b.vel);S.acc.set(0,0,0);S.gAcc.set(0,0,0);
  _v.normalize();const aN=_aT.dot(_v);
  if(aN>b.g*gS*1.05+.4&&S.fuel>0){S.landed=null;S.vel.addScaledVector(_v,1.5);S.pos.addScaledVector(_v,1.2);toast('LIFT OFF','good')}
  S.fuel=Math.max(0,S.fuel-fuelUse*dt*FUEL_USE_K);
  if(b===earth&&S.fuel<100){S.hfuel=Math.min(100,S.hfuel+4*dtR);S.fuel=Math.min(100,S.fuel+8*dtR);S.hull=Math.min(100,S.hull+2*dtR);S.refuel='REFUELING AT EARTH'}
  else if(b.ice&&S.fuel<100){S.fuel=Math.min(100,S.fuel+3.5*dtR);S.refuel='ISRU · MINING ICE FOR FUEL'}else S.refuel='';
  S.sunElev=sunElev();missionTick(dtR);return}
 S.acc.copy(_aT);if(S.ap)fuelUse+=apStep(dt);
 if(S.brake){_ab.copy(S.refVel).sub(S.vel);const l=_ab.length();if(l<.1)S.vel.copy(S.refVel);else{_ab.multiplyScalar(4);_ab.clampLength(0,(TS?CR.k():1)*MAX_ACC*3*(S.perks.thrust?1.15:1));S.acc.add(_ab);fuelUse+=Math.min(.03,l*.0003)*(S.perks.cells?.85:1)}}
 if(arcade&&ul===0&&!S.orbit){_ab.copy(S.refVel).sub(S.vel);S.acc.addScaledVector(_ab,.25)}
 if(S.orbit){const b=S.orbitBody;
  if(!b||S.pos.distanceTo(b.pos)>(b===sunE?sunE.R*51.7:b===bhE?62000:b.R*16))S.orbit=false;
  else{_ab.subVectors(S.pos,b.pos);const d=_ab.length(),rh=_v2.copy(_ab).divideScalar(d),vr=_v3.subVectors(S.vel,b.vel),vt=vr.clone().addScaledVector(rh,-vr.dot(rh));let tl=vt.length();
   if(tl<.5){vt.crossVectors(Y,rh);if(vt.lengthSq()<.01)vt.set(1,0,0).cross(rh);tl=vt.length()}vt.divideScalar(tl);
   const vc=Math.sqrt(b.GM/S.orbitR),vDes=vt.multiplyScalar(vc).addScaledVector(rh,(S.orbitR-d)*.12),a=vDes.sub(vr).multiplyScalar(1.2);a.clampLength(0,25);S.acc.add(a);fuelUse+=.04*(a.length()/25)}}
 // N-body gravity: a = G·M / r²
 S.gAcc.set(0,0,0);
 for(const b of gravBodies){_v.subVectors(b.pos,S.pos);const dist=_v.length(),d2=Math.max(dist*dist,b.R*b.R),a=b.GM/d2;S.gAcc.addScaledVector(_v,a/Math.max(dist,1e-6))}
 S.acc.addScaledVector(S.gAcc,gS);
 // atmosphere: drag + re-entry heating
 S.inAtmo=false;let heat=0;
 for(const b of colBodies){if(!b.atmoH)continue;const dist=S.pos.distanceTo(b.pos),h=dist-b.R;
  if(h<b.atmoH){const dens=Math.pow(1-h/b.atmoH,2);_v.subVectors(S.vel,b.vel);const sp=_v.length();S.acc.addScaledVector(_v,-(.35+.004*sp)*dens);S.inAtmo=true;
   const hf=dens*sp*sp*sp*2e-7*(arcade?.4:1);heat=Math.max(heat,hf);if(hf>.4)damage(hf*dt,'heat')}}
 S.heat=lerp(S.heat,clamp(heat/3,0,1),1-Math.exp(-dtR*4));
 S.vel.addScaledVector(S.acc,dt);
 const cap=WARP_SPEED_CAP();if(S.vel.length()>cap)S.vel.clampLength(0,cap);
 _pp0.copy(S.pos);S.pos.addScaledVector(S.vel,dt);
 const lim=LOC[S.loc].half;for(const ax of['x','y','z']){if(Math.abs(S.pos[ax])>lim){S.pos[ax]=Math.sign(S.pos[ax])*lim;S.vel[ax]*=-.3;toast('SECTOR BOUNDARY','warn')}}
 // collisions with bodies
 for(const b of colBodies){
  _v.subVectors(S.pos,b.pos);let d=_v.length();
  if(b===bhE){if(d<BH_RS){gameOver('bh');return}continue}
  const lm=b.R+SHIP_R*.7+(TERR.on&&b===TERR.b?TERR.gh(b,S.pos):0);
  if(d>=lm&&b!==sunE){/* swept test: a fast ship must not tunnel through a small body */_sw.subVectors(S.pos,_pp0);const sl=_sw.lengthSq();if(sl>lm*lm*.04){const tt=clamp(_sw2.subVectors(b.pos,_pp0).dot(_sw)/sl,0,1);_sw2.copy(_pp0).addScaledVector(_sw,tt);if(_sw2.distanceTo(b.pos)<lm){S.pos.copy(_sw2);_v.subVectors(S.pos,b.pos);d=_v.length()||1e-6}}}
  if(d<lm){
   if(b.deadly){gameOver(b.deadly);return}
   _v.divideScalar(d);const rel=_v2.subVectors(S.vel,b.vel),speed=rel.length(),vn=rel.dot(_v);
   if(speed<5){S.landed=b;S.landOff.copy(_v).multiplyScalar(lm).applyQuaternion(_q2.copy(b.rotQ).invert());S.prevRot.copy(b.rotQ);S.vel.copy(b.vel);S.orbit=false;
    if(b===earth&&S.collected.beagle2&&!S.mdone.m1)evt('home');else{toast('SAFE LANDING · '+b.name.toUpperCase(),'good');AUD.clunk();S.shake=Math.max(S.shake,.15)}}
   else{damage(clamp((speed-5)*.4,6,100),'body');if(S.over)return;S.orbit=false;rel.addScaledVector(_v,-1.3*Math.min(vn,0));rel.multiplyScalar(.5);S.vel.copy(b.vel).add(rel);S.pos.copy(b.pos).addScaledVector(_v,lm+.6)}
  }
 }
 for(const f of rockFields)rockCollide(f);
 // Sun radiation / BH
 if(S.loc==='sgra'&&S.bhDist<BH_RS*2.4&&S.bhDist>BH_RS){damage(((BH_RS*2.4/S.bhDist)-1)*3*dt,'heat');alertFor('TIDAL STRESS — HULL STRAINED',.5)}
 if(S.loc==='sol'&&!SURF.b){const ds=S.pos.length();if(ds<sunE.R*4.2){const r=sunE.R*4.2/ds-1;damage(r*r*4*dt,'heat');alertFor('SOLAR RADIATION — TURN AWAY',.5)}}
 // fuel + refuel
 S.fuel=Math.max(0,S.fuel-fuelUse*dt*FUEL_USE_K);S.refuel='';
 if(S.loc==='sol'){const alt=S.pos.distanceTo(earth.pos)-earth.R;_v.subVectors(S.vel,earth.vel);if(alt<350&&_v.length()<80&&S.fuel<100){S.fuel=Math.min(100,S.fuel+5*dtR);S.hfuel=Math.min(100,S.hfuel+3*dtR);S.refuel='REFUELING NEAR EARTH'}}
 else if(S.loc!=='sgra'&&S.fuel<100){S.fuel=Math.min(100,S.fuel+.7*dtR);S.refuel='RAMSCOOP · COLLECTING HYDROGEN'}
 else if(S.loc==='sgra'&&S.fuel<100&&S.bhDist>BH_RS*8){S.fuel=Math.min(100,S.fuel+.4*dtR);S.refuel='RAMSCOOP · GAS INFLOW'}
 for(const e of act){if(!e.refuel)continue;if(S.pos.distanceTo(e.pos)<130&&_v.subVectors(S.vel,e.vel).length()<25&&(S.fuel<100||S.hull<100)){S.fuel=Math.min(100,S.fuel+12*dtR);S.hfuel=Math.min(100,S.hfuel+6*dtR);S.hull=Math.min(100,S.hull+3*dtR);S.refuel='REFUELING · '+e.name.toUpperCase()}}
 S.hfuel=Math.min(100,S.hfuel+(S.loc==='sol'?.25:.9)*dtR);S.sunElev=sunElev();missionTick(dtR);
}
/* near a world at real surface scale the planet is larger than its orbit, so aim from its centre */
function toSun(out){return out.copy(sunE.pos).sub(SURF.b?SURF.b.pos:S.pos).normalize()}
function sunElev(){if(S.loc!=='sol'||!S.landed)return 0;toSun(_v);_v2.copy(S.landOff).applyQuaternion(S.landed.rotQ).normalize();return Math.asin(clamp(_v.dot(_v2),-1,1))/D2R}
function gameOver(kind){
 if(S.over)return;S.over=true;S.orbit=false;
 const T={hull:['HULL BREACH','Your orbiter is destroyed. Hull integrity reached 0%.'],bh:['EVENT HORIZON CROSSED','No signal can leave. Somewhere, a clock still ticks slowly for you.'],sun:['INCINERATED','Nothing survives the fires of a star.'],gas:['CRUSHED','Gas giants have no surface — only deeper, denser, hotter air.']}[kind]||['GAME OVER',''];
 S.stat.deaths=(S.stat.deaths||0)+1;const tip={hull:' TIP: Slow below 5 m/s before touchdown, and use X to shed speed cheaply.',sun:' TIP: Stay beyond a few solar radii and watch the heat warning.',bh:' TIP: Keep out of four horizon radii unless you mean it.',gas:' TIP: Gas giants have no surface. Orbit them, do not descend.'}[kind]||'';
 $('goTitle').textContent=T[0];$('goText').textContent=T[1]+tip;setUI('dead');AUD.thud()}
function respawn(){V12.deathCost();EVA.end();if(SURF.b)SURF.exit(true);S.hull=100;S.fuel=100;S.hfuel=100;S.over=false;S.vel.set(0,0,0);S.orbit=false;S.timeScale=1;S.thr.set(0,0,0);S.warp=null;S.hyper=null;S.hyperCd=0;
 if(S.loc!=='sol')setLocation('sol',false);updateEnts(S.simTime);syncNodes();F7.respawnAt();setUI('play');saveGame()}
function placeOnPad(){const n=earth.padOff.clone().normalize();S.landed=earth;S.landOff.copy(n).multiplyScalar(earth.R+SHIP_R*.7);S.prevRot.copy(earth.rotQ);
 S.pos.copy(earth.pos).add(_v.copy(S.landOff).applyQuaternion(earth.rotQ));S.vel.copy(earth.vel);
 const nw=_v2.copy(n).applyQuaternion(earth.rotQ),toMars=_v3.subVectors(mars.pos,earth.pos).normalize(),fwd=nw.clone().multiplyScalar(.78).addScaledVector(toMars,.62).normalize();
 S.quat.setFromRotationMatrix(new THREE.Matrix4().lookAt(ZERO,fwd,nw))}
/* local time at the launch site: an extra spin on Earth that is saved with the game */
let _spin=null;
function spinBase(){return _spin||(_spin={a:earth.spin0,w:earth.spinW})} /* captured before any surface rescale */
function dayNow(){const b=spinBase(),d=(earth.spin0+earth.spinW*S.simTime)-(b.a+b.w*S.simTime);return((d%TAU)+TAU)%TAU}
function setDayOffset(o){const b=spinBase();earth.spin0=b.a+b.w*S.simTime+o-earth.spinW*S.simTime;S.dayOff=o}
function padSunElev(){const up=earth.padOff.clone().normalize().applyQuaternion(earth.rotQ);return up.dot(sunE.pos.clone().sub(earth.pos).normalize())}
function morningOffset(){const base=earth.spin0,dir=Math.sign(earth.spinW)||1;let best=0,bs=1e9;const at=o=>{earth.spin0=base+o;updateEnts(S.simTime);return padSunElev()};
 for(let i=0;i<180;i++){const o=i/180*TAU,e=at(o),rising=at(o+dir*.03)>e,score=Math.abs(e-.5)+(rising?0:10);if(score<bs){bs=score;best=o}}
 earth.spin0=base;updateEnts(S.simTime);return dayNow()+best}
function newGame(){
 Object.assign(S,{hull:100,fuel:100,throttle:.5,score:0,simTime:0,playTime:0,over:false,target:'beagle2',orbit:false,warp:null,hyper:null,warpCd:0,hyperCd:0,timeScale:1,lapse:1,track:'m1'});
 S.flags={launched:false};S.upg={};S.spent=0;S.found={};S.collected={};S.discovered={};S.docked={};S.mobj={};S.mdone={};S.mseen={};S.perks={};S.hfuel=100;S.ach={};S.mstart={};S.mstars={};S.stat={};S.thr.set(0,0,0);S.pendYaw=S.pendPitch=0;
 setLocation('sol',false);setDayOffset(0);updateEnts(0);setDayOffset(morningOffset());updateEnts(0);syncNodes();placeOnPad()}
function loadGame(sv){
 Object.assign(S,{hull:sv.hull,fuel:sv.fuel,throttle:sv.throttle||.5,score:sv.score||0,simTime:sv.simTime||0,playTime:sv.playTime||0,target:sv.target,over:false,orbit:false,warp:null,hyper:null,timeScale:1,lapse:1,track:sv.track||'m1'});
 S.flags=sv.flags||{};S.hfuel=sv.hfuel??100;S.ach=sv.ach||{};S.mstart=sv.mstart||{};S.mstars=sv.mstars||{};S.stat=sv.stat||{};S.found=sv.found||{};S.collected=sv.collected||{};S.discovered=sv.discovered||{};S.docked=sv.docked||{};S.mobj=sv.mobj||{};S.mdone=sv.mdone||{};S.mseen=sv.mseen||{};S.perks=sv.perks||{};
 S.upg=sv.upg||{};S.spent=sv.spent||0;setDayOffset(+sv.dayOff||0);updateEnts(S.simTime);syncNodes();S.jr=sv.jr||{};S.quizDone=sv.quizDone||{};S.lastSafe=sv.ls?sv.ls[0]:null;S.lsDir=sv.ls?sv.ls[1]:null;S.stat=S.stat||{};setLocation(sv.loc||'sol',false);updateEnts(S.simTime);syncNodes();
 S.pos.fromArray(sv.pos);S.vel.fromArray(sv.vel);S.quat.fromArray(sv.quat);S.thr.set(0,0,0);S.gpos=sv.gpos||S.gpos;
 S.landed=sv.landed?byId[sv.landed]:null;if(S.landed){S.landOff.fromArray(sv.landOff);S.prevRot.copy(S.landed.rotQ)}
 try{const raw=localStorage.getItem('lbnf_swap');if(raw){localStorage.removeItem('lbnf_swap');const r=JSON.parse(raw),rb=byId[r.ref];if(r.sc===(TS?'true':'compact')&&rb&&S.loc==='sol'&&!S.landed){S.pos.copy(rb.pos).add(_v.fromArray(r.off));S.vel.copy(rb.vel)}}}catch(e){logErr(e)}}

/* ---------- INTERACTION ---------- */
function interactables(){const out=[];for(const e of act){if(!e.interact)continue;const d=EVA.pov().distanceTo(e.pos);if(d<e.iD+(e.pickR||0)*.3)out.push([e,d])}return out.sort((a,b)=>a[1]-b[1])}
function interact(){if(EVA.on)EVA.interact();else interactShip()}
function interactShip(){
 const l=interactables();if(!l.length){toast('NOTHING WITHIN RANGE TO INTERACT WITH','warn');return}
 const e=l[0][0],rs=_v.subVectors(S.vel,e.vel).length();
 if(e.interact==='dock'){
  if(rs>12){toast('DOCKING FAILED — RELATIVE SPEED '+rs.toFixed(0)+' m/s (MAX 12)','bad');AUD.alarm();return}
  S.fuel=100;S.hfuel=100;S.hull=100;S.vel.copy(e.vel);AUD.clunk();chimeToast('DOCKED · '+e.name.toUpperCase()+' · FUEL & HULL RESTORED');
  if(!S.docked[e.id]){S.docked[e.id]=true;S.score+=75}evt('dock:'+e.id);return}
 if(e.interact==='collect'){
  if(S.collected[e.id]){toast('ALREADY RECOVERED','warn');return}
  if(rs>25+4*((S.upg&&S.upg.arm)||0)){toast('TOO FAST TO GRAB — MATCH VELOCITY (< 25 m/s)','bad');AUD.alarm();return}
  S.collected[e.id]=true;S.found[e.id]=true;S.score+=250;S.bayT=3.6;archiveOn(e);buzz([30,40,30]);AUD.clunk();chimeToast(e.verb==='HONOR'?e.name.toUpperCase()+' — HONORED':e.name.toUpperCase()+' RECOVERED  +250');
  const f=$('fxFlash');f.style.transition='none';f.style.opacity=.55;requestAnimationFrame(()=>{f.style.transition='opacity 1s';f.style.opacity=0});
  if(e.id==='beagle2'){toast('NEW TARGET: EARTH — land with Beagle 2 aboard','warn');S.target='earth';subs([['HOUSTON','Beagle 2 is in your cargo bay. Whatever happened to it — it\'s coming home. Set course for Earth.']])}
  evt('collect:'+e.id);saveGame();return}
 if(e.interact==='scan'){if(S.found['s_'+e.id]){toast('ALREADY SCANNED','warn');return}S.found['s_'+e.id]=true;S.score+=200;AUD.blip();chimeToast(e.name.toUpperCase()+' — SCAN COMPLETE  +200');S.discovered[e.id]=true;evt('scan:'+e.id);saveGame();return}
 if(e.interact==='deploy'){if(S.found.memorial){toast('BEACON ALREADY LIT','warn');return}if(!V12.beaconReady())return;S.found.memorial=true;S.score+=500;AUD.fanfare();chimeToast('MEMORIAL BEACON DEPLOYED  +500');deployArchive();evt('deploy:'+e.id);saveGame()}
}
function chimeToast(msg,cls){toast(msg,cls||'good');AUD.chime()}

