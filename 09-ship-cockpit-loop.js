/* ---------- SHUTTLE MODEL ---------- */
let shuttle=null,flames=[],engLight=null,engGlow=null;
function buildShuttle(){
 const g=new THREE.Group(),W=new THREE.MeshStandardMaterial({color:0xf0f0ee,roughness:.5,metalness:.1}),K=new THREE.MeshStandardMaterial({color:0x15161a,roughness:.7,metalness:.2}),G=new THREE.MeshStandardMaterial({color:0x0a121c,roughness:.1,metalness:.8,emissive:0x0a1626});
 const body=new THREE.Group();g.add(body);
 const fus=new THREE.Mesh(new THREE.CylinderGeometry(2.6,2.6,28,24),W);fus.rotation.x=PI/2;fus.position.z=1;body.add(fus);
 const nose=new THREE.Mesh(new THREE.SphereGeometry(2.6,24,16),K);nose.scale.set(1,.95,2.4);nose.position.z=-12;body.add(nose);
 const nw=new THREE.Mesh(new THREE.SphereGeometry(2.6,24,16),W);nw.scale.set(1,.95,2.2);nw.position.set(0,.18,-11.2);body.add(nw);
 box(5.0,.35,27,K,0,-2.45,1.5,body);
 box(2.4,.35,2.4,G,-1.1,1.9,-12.9,body).rotation.set(-.5,.15,0);box(2.4,.35,2.4,G,1.1,1.9,-12.9,body).rotation.set(-.5,-.15,0);box(1.6,.3,1.4,G,0,2.2,-11.2,body).rotation.x=-.2;
 box(4.0,.4,17,LM(0xe6e6e4),0,2.55,3,body);box(.12,.1,17,K,0,2.78,3,body);box(3.9,.1,.18,K,0,2.8,-3,body);box(3.9,.1,.18,K,0,2.8,9,body);
 for(const x of[-1.9,1.9])cyl(1.1,1.2,6,W,x,2.1,11.8,body,12).rotation.x=PI/2;
 // wings
 const ws=new THREE.Shape();ws.moveTo(2.4,-9);ws.lineTo(4.8,-4);ws.lineTo(12,9);ws.lineTo(12,11.4);ws.lineTo(2.4,14.8);ws.lineTo(2.4,-9);
 const wg=new THREE.ExtrudeGeometry(ws,{depth:.55,bevelEnabled:false});wg.rotateX(PI/2);wg.translate(0,.25,0);
 for(const sx of[1,-1]){const w=new THREE.Mesh(wg,W);w.scale.x=sx;body.add(w);const k=new THREE.Mesh(wg,K);k.scale.set(sx*.98,.55,.98);k.position.set(0,-.34,.1);body.add(k)}
 // tail
 const ts=new THREE.Shape();ts.moveTo(-5.5,2.3);ts.lineTo(-12.8,11.6);ts.lineTo(-15,11.6);ts.lineTo(-15,2.3);ts.lineTo(-5.5,2.3);
 const tg=new THREE.ExtrudeGeometry(ts,{depth:.55,bevelEnabled:false});tg.rotateY(PI/2);tg.translate(-.28,0,0);body.add(new THREE.Mesh(tg,W));
 box(.7,1.4,2.6,K,0,11.7,13.4,body);
 // engines
 flames=[];for(const[x,y]of[[0,1.3],[-1.55,-.45],[1.55,-.45]]){cyl(.6,1.35,3.2,LM(0x5a5d63),x,y,16.6,body,16).rotation.x=PI/2;
  const fl=new THREE.Mesh(new THREE.ConeGeometry(.95,1,16,1,true).rotateX(PI/2).translate(0,0,.5),new THREE.MeshBasicMaterial({color:new THREE.Color(1.2,.7,2.2),transparent:true,opacity:.0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));fl.position.set(x,y,18.1);body.add(fl);flames.push(fl)}
 engGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xff9a50,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));engGlow.position.set(0,.3,19);engGlow.scale.set(14,14,1);body.add(engGlow);
 engLight=new THREE.PointLight(0xff9040,0,60,1.2);engLight.position.set(0,.3,22);body.add(engLight);
 body.scale.setScalar(.72);shuttleExtras(body);g.visible=false;scene.add(g);shuttle=g}

/* ---------- COCKPIT ---------- */
const cockpit={g:null,scr:[],stick:[],lever:null,btnM:[],t:0};
function screenTex(){const cv=document.createElement('canvas');cv.width=320;cv.height=240;const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;return{cv,t,c:cv.getContext('2d')}}
function buildCockpit(){
 const g=new THREE.Group(),dark=new THREE.MeshStandardMaterial({color:0x1b1d21,roughness:.75,metalness:.35}),panel=new THREE.MeshStandardMaterial({color:0x2a2d32,roughness:.6,metalness:.5}),blk=new THREE.MeshStandardMaterial({color:0x0b0c0e,roughness:.9}),
  mc=(c)=>new THREE.MeshBasicMaterial({color:c});cockScene.add(g);
 const dash=box(3.6,.34,1.2,dark,0,-.78,-1.05,g);dash.rotation.x=-.2;
 const shield=box(3.6,.1,.7,blk,0,-.5,-1.5,g);shield.rotation.x=.25;
 for(const sx of[-1,1]){const p=box(.12,2.0,.16,blk,sx*1.28,.3,-1.4,g);p.rotation.z=-sx*.26;const q=box(.7,2.2,1.6,dark,sx*1.9,0,-.8,g);q.rotation.y=-sx*.3}
 box(3.4,.3,1.2,dark,0,.95,-1.1,g).rotation.x=.18;box(.1,1.4,.1,blk,0,.2,-1.55,g).visible=false;
 // overhead switches
 for(let i=0;i<14;i++){box(.05,.03,.05,mc(i%3?0x555555:0xd9822b),-.9+i*.14,.8,-1.05,g)}
 // screens
 for(let i=0;i<3;i++){const s=screenTex();cockpit.scr.push(s);const x=[-.78,0,.78][i];
  const bz=box(.58,.44,.04,blk,x,-.58,-1.0,g);bz.rotation.x=-.45;const pl=new THREE.Mesh(new THREE.PlaneGeometry(.52,.39),new THREE.MeshBasicMaterial({map:s.t,toneMapped:false}));pl.position.set(x,-.575,-.98);pl.rotation.x=-.45;g.add(pl)}
 // buttons
 const bm=[new THREE.MeshBasicMaterial({color:0xff9a2a}),new THREE.MeshBasicMaterial({color:0x4dd88a}),new THREE.MeshBasicMaterial({color:0xff4a3a}),new THREE.MeshBasicMaterial({color:0xcfe6ff})];cockpit.btnM=bm;
 for(let i=0;i<26;i++){const x=-1.5+i*.116;const b=box(.055,.03,.055,bm[(i*7)%4],x,-.79,-.72,g);b.rotation.x=-.2}
 for(let i=0;i<10;i++)box(.07,.04,.07,panel,-1.5+i*.08,-.76,-.55-.05*(i%2),g);
 // joysticks
 for(const sx of[-1,1]){const base=cyl(.07,.09,.04,panel,sx*.95,-.74,-.62,g,16);const piv=new THREE.Group();piv.position.set(sx*.95,-.72,-.62);g.add(piv);cyl(.022,.022,.2,blk,0,.1,0,piv,8);sph(.05,dark,0,.22,0,piv);cockpit.stick.push(piv)}
 // throttle lever
 box(.04,.03,.34,blk,1.24,-.7,-.7,g);const lv=new THREE.Group();lv.position.set(1.24,-.69,-.7);g.add(lv);cyl(.02,.02,.14,panel,0,.07,0,lv,6);sph(.035,new THREE.MeshStandardMaterial({color:0xd9822b}),0,.15,0,lv);cockpit.lever=lv;
 // glass sheen
 const gl=new THREE.Mesh(new THREE.PlaneGeometry(3.2,2.0),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.025,depthWrite:false}));gl.position.set(0,.2,-1.2);g.add(gl);
 cockScene.add(new THREE.AmbientLight(0x6a6256,.9));
 cockpit.sun=new THREE.DirectionalLight(0xfff0dc,2.2);cockScene.add(cockpit.sun,cockpit.sun.target);
 const pl=new THREE.PointLight(0xffa850,1.4,4,1.5);pl.position.set(0,-.2,-.6);cockScene.add(pl);cockpit.g=g}
function drawScreens(t){
 const [a,b,c]=cockpit.scr;
 const base=(s,title)=>{const x=s.c;x.fillStyle='#050805';x.fillRect(0,0,320,240);x.fillStyle='rgba(255,176,74,.12)';for(let y=0;y<240;y+=4)x.fillRect(0,y,320,1);x.fillStyle='#ffb04a';x.font='bold 18px monospace';x.fillText(title,12,24);x.fillRect(12,30,296,1);return x};
 let x=base(a,'NAV');x.fillStyle='#d8cfba';x.font='17px monospace';const spd=_v.subVectors(S.vel,S.refVel).length(),tg=S.target?byId[S.target]:null;
 const rows=[['VEL',spd.toFixed(1)+' m/s'],['REF',S.refName.slice(0,14)],['ESC',S.ref&&S.ref.GM?Math.sqrt(2*S.ref.GM/Math.max(1,S.pos.distanceTo(S.ref.pos))).toFixed(0)+' m/s':'—'],['ALT',S.ref&&S.ref.R?fmt(S.pos.distanceTo(S.ref.pos)-S.ref.R)+' u':'—'],['TGT',tg?tg.name.slice(0,14):'NONE'],['DST',tg&&tg.loc===S.loc?fmt(S.pos.distanceTo(tg.pos))+' u':'—']];
 rows.forEach((r,i)=>{x.fillStyle='#8a7a5a';x.fillText(r[0],12,58+i*28);x.fillStyle='#ffe2b0';x.fillText(r[1],90,58+i*28)});
 const x2=base(b,'RADAR');x2.drawImage(mm,0,0,150,150,30,34,200,200);x2.fillStyle='#8a7a5a';x2.font='13px monospace';x2.fillText('RNG '+fmt(S.radar),236,60);x2.fillText(S.refuel?'REFUEL':'',236,80);
 // restore minimap draw (hud one is re-drawn in hudUpdate)
 x=base(c,'SYSTEMS');const bar=(y,l,v,col)=>{x.fillStyle='#8a7a5a';x.font='14px monospace';x.fillText(l,12,y);x.fillStyle='#1c1a14';x.fillRect(80,y-12,220,14);x.fillStyle=col;x.fillRect(80,y-12,220*clamp(v/100,0,1),14)};
 bar(58,'HULL',S.hull,S.hull<30?'#ff4a3a':'#6fd88a');bar(86,'FUEL',S.fuel,S.fuel<15?'#ff4a3a':'#ffb04a');bar(114,'THR',S.throttle*100,'#7fd4e8');
 x.fillStyle='#ffe2b0';x.font='15px monospace';x.fillText('G  '+(S.gAcc.length()).toFixed(2)+' m/s²',12,150);x.fillText('F  '+fmt(S.thrustN)+' N',12,174);x.fillText(settings.physics.toUpperCase(),12,198);
 x.fillStyle=S.alertT>0||S.hull<30?'#ff6a4a':'#6fd88a';x.fillText(S.alertT>0?S.alertMsg.slice(0,26):S.hull<30?'HULL CRITICAL':S.fuel<15?'LOW FUEL':'ALL SYSTEMS NOMINAL',12,226);
 cockpit.scr.forEach(s=>s.t.needsUpdate=true)}
function updateCockpit(dt,t){
 const vis=S.camOff.length()<1.5&&!S.photo&&S.ui!=='intro'&&!EVA.on;cockpit.g.visible=vis;if(cockPass)cockPass.enabled=vis||EVA.cabin();if(!vis){if(EVA.cabin())EVA.cockUpdate(dt,t);return}
 cockpit.t-=dt;if(cockpit.t<=0){cockpit.t=.12;drawScreens(t)}
 const yaw=S.thr.x,pit=S.thr.y,fwd=S.thr.z;
 cockpit.stick[0].rotation.set(fwd*.35,0,-yaw*.35);cockpit.stick[1].rotation.set(clamp(S.pendPitch*30,-.4,.4),0,clamp(S.pendYaw*30,-.4,.4));
 cockpit.lever.position.z=-.7+(.5-S.throttle)*.28;
 cockpit.btnM.forEach((m,i)=>{const k=.55+.45*Math.sin(t*(1.5+i)+i);m.color.setScalar(1).multiplyScalar(k)});
 cockpit.btnM[0].color.setRGB(1,.6,.17).multiplyScalar(.55+.45*Math.sin(t*2));cockpit.btnM[1].color.setRGB(.3,.85,.54).multiplyScalar(.7);cockpit.btnM[2].color.setRGB(1,.29,.23).multiplyScalar(S.hull<30?(Math.sin(t*10)>0?1:.1):.25);
 // sway with acceleration
 cockpit.g.position.lerp(_v.copy(S.acc).applyQuaternion(_q2.copy(S.quat).invert()).multiplyScalar(-.0006).clampLength(0,.05),.1);cockpit.g.rotation.z=lerp(cockpit.g.rotation.z,-S.thr.x*.012,.1);
 // sunlight direction in cabin
 if(S.loc==='sol'){toSun(_v).applyQuaternion(_q2.copy(S.quat).invert());cockpit.sun.position.copy(_v).multiplyScalar(6);cockpit.sun.intensity=2.4*(S.ref&&S.ref.R&&S.landed&&S.sunElev<0?.1:1)*(S.shadowF??1)}else cockpit.sun.intensity=.5;
 cockCam.fov=camera.fov;cockCam.updateProjectionMatrix();cockCam.quaternion.identity();cockCam.position.set(0,0,0)}

/* ---------- MOBILE ---------- */
const mobCtl=$('mobCtl'),mobJoyZone=$('mobJoyZone'),mobJoyStick=$('mobJoyStick'),mobLookZone=$('mobLookZone'),mobState={joyId:null,lookId:null,lx:0,ly:0,sx:0,sy:0,moved:false};
function updateMobileVisibility(){if(!isTouch)return;const show=S.ui==='play'&&!S.tabletEnt&&!S.side&&!S.photo;mobCtl.classList.toggle('gone',!show);S.cursor=true}
if(isTouch){
 S.cursor=true;$('btns').style.display='none';$('stats').classList.add('open');toggleStats(false);
 const mobBase=$('mobJoyBase');let jc={x:0,y:0};const joy=t=>{const cx=jc.x,cy=jc.y,maxR=55*tc().joy;let dx=t.clientX-cx,dy=t.clientY-cy;const dist=Math.hypot(dx,dy);if(dist>maxR){dx=dx/dist*maxR;dy=dy/dist*maxR}
  mobJoyStick.style.transform=`translate(${dx}px,${dy}px)`;const v=AXIS.t=stickShape(dx/maxR,dy/maxR);S.keys.KeyW=v.y<-.01;S.keys.KeyS=v.y>.01;S.keys.KeyA=v.x<-.01;S.keys.KeyD=v.x>.01};
 mobJoyZone.addEventListener('touchstart',e=>{(e.cancelable&&e.preventDefault());if(mobState.joyId!==null)return;const t=e.changedTouches[0];mobState.joyId=t.identifier;const r=mobJoyZone.getBoundingClientRect();const px=Math.min(Math.max(t.clientX,r.left+75),r.right-75),py=Math.min(Math.max(t.clientY,r.top+75),r.bottom-40);jc={x:px,y:py};mobBase.style.left=(px-r.left)+'px';mobBase.style.bottom=(r.bottom-py)+'px';mobBase.classList.add('act');buzz(8);joy(t)},{passive:false});
 mobJoyZone.addEventListener('touchmove',e=>{(e.cancelable&&e.preventDefault());for(const t of e.changedTouches)if(t.identifier===mobState.joyId)joy(t)},{passive:false});
 const endJoy=e=>{for(const t of e.changedTouches)if(t.identifier===mobState.joyId){mobState.joyId=null;mobJoyStick.style.transform='translate(0,0)';mobBase.classList.remove('act');AXIS.t={x:0,y:0};S.keys.KeyW=S.keys.KeyS=S.keys.KeyA=S.keys.KeyD=false}};
 mobJoyZone.addEventListener('touchend',endJoy);mobJoyZone.addEventListener('touchcancel',endJoy);
 mobLookZone.addEventListener('touchstart',e=>{(e.cancelable&&e.preventDefault());if(mobState.lookId!==null)return;const t=e.changedTouches[0];mobState.lookId=t.identifier;mobState.lx=mobState.sx=t.clientX;mobState.ly=mobState.sy=t.clientY;mobState.moved=false},{passive:false});
 mobLookZone.addEventListener('touchmove',e=>{(e.cancelable&&e.preventDefault());for(const t of e.changedTouches)if(t.identifier===mobState.lookId){const dx=t.clientX-mobState.lx,dy=t.clientY-mobState.ly;if(Math.hypot(t.clientX-mobState.sx,t.clientY-mobState.sy)>10)mobState.moved=true;const s=.0042*settings.sens;S.pendYaw-=dx*s;S.pendPitch-=dy*s;mobState.lx=t.clientX;mobState.ly=t.clientY}},{passive:false});
 const endLook=e=>{for(const t of e.changedTouches)if(t.identifier===mobState.lookId){if(!mobState.moved){S.cx=t.clientX;S.cy=t.clientY;_n.set(t.clientX/innerWidth*2-1,-(t.clientY/innerHeight)*2+1);raycaster.setFromCamera(_n,camera);const h=raycaster.intersectObjects(locProxies(),false);if(h.length)openTablet(h[0].object.userData.ent);else inspectClick()}mobState.lookId=null}};
 mobLookZone.addEventListener('touchend',endLook);mobLookZone.addEventListener('touchcancel',endLook);
 const hold=(id,code)=>{const el=$(id);el.addEventListener('touchstart',e=>{(e.cancelable&&e.preventDefault());S.keys[code]=true;el.classList.add('held');buzz(8)},{passive:false});const rel=e=>{(e.cancelable&&e.preventDefault());S.keys[code]=false;el.classList.remove('held')};el.addEventListener('touchend',rel);el.addEventListener('touchcancel',rel)};
 hold('mbUp','Space');hold('mbDown','KeyF');hold('mbBoost','ShiftLeft');hold('mbStop','KeyX');hold('mbRoll','KeyQ');hold('mbRollR','KeyZ');
 const tap=(id,fn)=>$(id).addEventListener('touchstart',e=>{(e.cancelable&&e.preventDefault());fn()},{passive:false});
 tap('mbAct',()=>{buzz(15);interact()});tap('mbEva',()=>EVA.toggle());tap('mbCam',cycleCam);tap('mbAuto',()=>apToggle('goto'));tap('mbLbl',toggleLabels);tap('mbMap',()=>{if(S.ui==='play')openMap()});tap('mbPause',openPause);
 // bottom buttons visible on touch too
 $('btns').style.display='flex';$('bWarp').style.display='none';
 let mT={id:null,x:0,y:0,a:0,b:0,moved:false,pd:0};
 mapCv.addEventListener('touchstart',e=>{(e.cancelable&&e.preventDefault());$('mapPop').classList.add('gone');const v=MAP.mode==='local'?MAP.view:MAP.gview;if(e.touches.length===1){const t=e.touches[0];mT={id:t.identifier,x:t.clientX,y:t.clientY,a:v.cx,b:MAP.mode==='local'?v.cz:v.cy,moved:false,pd:0}}else if(e.touches.length===2){mT.pd=Math.hypot(e.touches[1].clientX-e.touches[0].clientX,e.touches[1].clientY-e.touches[0].clientY);mT.moved=true}},{passive:false});
 mapCv.addEventListener('touchmove',e=>{(e.cancelable&&e.preventDefault());const v=MAP.mode==='local'?MAP.view:MAP.gview;if(e.touches.length===1&&mT.id!==null){const t=e.touches[0],dx=t.clientX-mT.x,dy=t.clientY-mT.y;if(Math.hypot(dx,dy)>6)mT.moved=true;if(mT.moved){v.cx=mT.a-dx/v.zoom;if(MAP.mode==='local')v.cz=mT.b-dy/v.zoom;else v.cy=mT.b-dy/v.zoom}}
  else if(e.touches.length===2&&mT.pd>0){const d=Math.hypot(e.touches[1].clientX-e.touches[0].clientX,e.touches[1].clientY-e.touches[0].clientY);v.zoom=clamp(v.zoom*d/mT.pd,MAP.mode==='local'?(TS?2e-9:.00002):.0005,MAP.mode==='local'?3:.05);mT.pd=d}},{passive:false});
 mapCv.addEventListener('touchend',e=>{if(e.touches.length===0&&!mT.moved&&S.ui==='map')mapPick(mT.x,mT.y);if(e.touches.length===0)mT.id=null})}

/* ---------- DEVICE HELPERS (mobile + Linux) ---------- */
function toggleFullscreen(){try{const d=document,el=d.documentElement;if(d.fullscreenElement||d.webkitFullscreenElement){(d.exitFullscreen||d.webkitExitFullscreen).call(d)}else{const f=el.requestFullscreen||el.webkitRequestFullscreen;if(f){const p=f.call(el);if(p&&p.catch)p.catch(()=>{});if(isTouch&&screen.orientation&&screen.orientation.lock)screen.orientation.lock('landscape').catch(()=>{})}else toast('FULLSCREEN NOT SUPPORTED HERE — ADD TO HOME SCREEN INSTEAD','warn')}}catch(e){logErr(e)}}
let _wl=null;async function keepAwake(){try{if('wakeLock' in navigator&&!_wl){_wl=await navigator.wakeLock.request('screen');_wl.addEventListener('release',()=>{_wl=null})}}catch(e){_wl=null}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&S.started)keepAwake()});
if(isTouch){['gesturestart','gesturechange','gestureend'].forEach(n=>document.addEventListener(n,e=>e.preventDefault()));document.addEventListener('contextmenu',e=>e.preventDefault());}
addEventListener('keydown',e=>{if(e.code==='F11'||(e.code==='KeyF'&&e.altKey&&e.shiftKey)){/* browser handles F11 itself */}if(e.code==='KeyU'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&S.ui==='play'&&e.target.tagName!=='INPUT')toggleFullscreen()});

/* ---------- MAIN LOOP ---------- */
let last=performance.now(),fpsA=0,fpsN=0,fpsT=0,fpsV=60;const clockStart=performance.now();
function begin(){AUD.init();keepAwake();S.started=true;S.over=false;applyGraphics();refreshMissions();$('throttle').value=S.throttle*100;buildDbList();buildInventory();syncSettingsUI();setUI('play');
 toast('NASA RECOVERY PILOT — HOLD W TO LIFT OFF','warn');
 setTimeout(()=>{if(S.ui==='play')toast(isTouch?'JOYSTICK MOVE · DRAG TO LOOK · ACT TO INTERACT':'HOLD W OR SPACE TO LIFT OFF · DRAG TO LOOK · X STOP','cyan')},2600);
 setTimeout(()=>{if(S.ui==='play')toast(isTouch?'MAP BUTTON OPENS NAVIGATION':'M MAP · B MENU · L LABELS · P CAMERA · E INTERACT','cyan')},4200);
 if(!S.mseen[S.track]&&!S.mdone[S.track]&&S.simTime<2)startCine();else tutMaybeStart();
 updateMobileVisibility()}
function goFull(){if(!isTouch)return;try{const d=document.documentElement,f=d.requestFullscreen||d.webkitRequestFullscreen;if(f&&!document.fullscreenElement&&!document.webkitFullscreenElement){const r=f.call(d,{navigationUI:'hide'});if(r&&r.catch)r.catch(()=>{});}
 if(screen.orientation&&screen.orientation.lock)screen.orientation.lock('landscape').catch(()=>{})}catch(e){logErr(e)}}
document.addEventListener('touchmove',e=>{if(!e.target.closest||!e.target.closest('.scrollable,#tablet,#side,.panel'))e.preventDefault()},{passive:false});
window.addEventListener('orientationchange',()=>setTimeout(()=>{scrollTo(0,0);dispatchEvent(new Event('resize'))},300));
let _armT=0,_armId=0;
function disarmStart(){_armT=0;clearTimeout(_armId);const b=$('btnStart');b.textContent='Begin mission';b.classList.remove('danger')}
$('btnStart').onclick=()=>{if(!worldReady||V9.gate)return;if(readSave()&&!(performance.now()<_armT)){_armT=performance.now()+5000;const b=$('btnStart');b.textContent='Erase slot '+(S.slot||1)+'? Click again';b.classList.add('danger');clearTimeout(_armId);_armId=setTimeout(disarmStart,5000);return}disarmStart();goFull();deleteSave();newGame();begin()};
$('btnContinue').onclick=()=>{if(!worldReady||V9.gate)return;goFull();const sv=readSave();if(!sv)newGame();else loadGame(sv);begin()};
addEventListener('beforeunload',()=>{if(S.started&&!S.over)saveGame()});
const isPaused=()=>['intro','pause','dead','epi','brief','dest'].includes(S.ui)||(S.ui==='map'&&!S.mapLive)||!!S.tabletEnt||(S.side&&settings.pauseMenu)||!!S.cine||!!S.touchEdit;
function frame(now){
 requestAnimationFrame(frame);
 {const cap=settings.batt?30:(settings.fpsCap||0);if(cap&&now-last<1000/cap-2)return}
 runTimers();
 const dtR0=Math.min((now-last)/1000,.1);last=now;const t=now/1000;let dtR=dtR0;if(S.slowT>0){S.slowT-=dtR0;dtR=dtR0*.4}
 fpsA+=dtR;fpsN++;if(fpsA>.5){fpsV=Math.round(fpsN/fpsA);fpsA=0;fpsN=0;$('fps').textContent=settings.fps?fpsV+' FPS':'';adaptTick(fpsV)}
 if(!worldReady){renderer.clear();return}
 runTexJobs(S.ui==='intro'?16:(fpsV>55?6:2.5));
 if(subT>0){subT-=dtR;if(subT<=0)nextSub()}
 safe('pad',()=>padPoll(dtR));
 const paused=isPaused();
 if(S.ui!=='intro'&&!paused)physics10(dtR);else if(S.ui!=='intro'&&S.photo){physics(dtR)}
 if(!paused)safe('surf',()=>SURF.tick(dtR));
 if(!paused)safe('f7',()=>F7.tick(dtR,t));
 safe('mp',()=>MP.tick(dtR));
 if(!paused)safe('f8',()=>F8.tick(dtR,t));
 if(S.started&&!S.over&&t-S.lastSave>15&&S.ui==='play'){S.lastSave=t;saveGame()}
 // ----- camera -----
 const tgtCam=[[0,0,0,0],[3.4,3.8,22,-.07],[0,15,82,-.13]][S.cam];
 _v.set(tgtCam[0],tgtCam[1],tgtCam[2]);S.camOff.lerp(_v,1-Math.exp(-dtR*4));S.camPitch=lerp(S.camPitch,tgtCam[3],1-Math.exp(-dtR*4));
 if(S.ui==='intro'){updateEnts(S.simTime+=dtR);syncNodes();const a=t*.05;camera.position.copy(earth.pos).add(_v.set(Math.cos(a)*520,120,Math.sin(a)*520));camera.lookAt(earth.pos);camera.updateMatrix();shuttle.visible=false}
 else if(S.cine){cineCamera(dtR)}
 else if(S.photo){
  const k=S.keys,sp=(k.ShiftLeft?600:80)*dtR;_q.copy(S.pcam.quat);const yaw=S.pendYaw,pit=S.pendPitch;S.pendYaw=S.pendPitch=0;_e.set(pit,yaw,0,'YXZ');_q2.setFromEuler(_e);S.pcam.quat.multiply(_q2).normalize();
  _v.set((k.KeyD?1:0)-(k.KeyA?1:0),(k.Space?1:0)-(k.KeyF?1:0),(k.KeyS?1:0)-(k.KeyW?1:0)).multiplyScalar(sp).applyQuaternion(S.pcam.quat);S.pcam.pos.add(_v);
  camera.position.copy(S.pcam.pos);camera.quaternion.copy(S.pcam.quat);shuttle.visible=true;updateEnts(S.simTime);syncNodes()}
 else{
  _v.copy(S.camOff).applyQuaternion(S.quat);camera.position.copy(S.pos).add(_v);camera.quaternion.copy(S.quat);
  if(Math.abs(S.camPitch)>.001){_q2.setFromAxisAngle(new V3(1,0,0),S.camPitch);camera.quaternion.multiply(_q2)}
  if(settings.reduce)S.shake=0;
  if(S.shake>.01){camera.position.addScaledVector(_v.set(Math.random()-.5,Math.random()-.5,Math.random()-.5),S.shake*2*(settings.shk??1));_q.setFromEuler(_e.set((Math.random()-.5)*.05*S.shake*(settings.shk??1),(Math.random()-.5)*.05*S.shake*(settings.shk??1),(Math.random()-.5)*.06*S.shake*(settings.shk??1)));camera.quaternion.multiply(_q);S.shake*=Math.exp(-dtR*3.2)}
  shuttle.visible=S.camOff.length()>8}
 if(S.ui!=='intro'){shuttle.position.copy(S.pos);shuttle.quaternion.copy(S.quat);
  const tl=clamp(S.thr.length()*S.throttle*(S.ab?1.6:1)+(S.brake?.3:0),0,1.4);flames.forEach(f=>{f.scale.set(1,1,tl*7.5+.01);f.material.opacity=tl>.02?.85:0});engGlow.material.opacity=tl*.9;engLight.intensity=tl*30}
 safe('eva',()=>EVA.frame(dtR,t));
 // ----- FOV / warp fx -----
 const bhd=S.bhDist,near=1-smooth(BH_RS*3,BH_RS*15,bhd),ext=1-smooth(BH_RS,BH_RS*3.3,bhd);
 let wT=S.warp?(S.warp.t<1.3?smooth(0,1.2,S.warp.t):1-smooth(1.3,2.8,S.warp.t)):0;if(S.hyper)wT=S.hyper.amt||0;
 S.fovW=lerp(S.fovW||0,wT,1-Math.exp(-dtR*(S.hyper?6:10)));
 const fov=(settings.fov||70)+(settings.kick===false?0:S.fovW*(S.hyper?(S.hyper.phase==='spool'?-8:50):40)+(S.ab&&S.ui==='play'?6:0))+ext*40;
 if(Math.abs(camera.fov-fov)>.05){camera.fov=fov;camera.updateProjectionMatrix()}
 updateWarpFx(S.fovW,t);
 $('fxHeat').style.opacity=S.heat>.05?S.heat*.8:0;
 // ----- scene updates -----
 safe('render',()=>featuresRender(dtR,t));
 {let md=1e9;for(const e of act){const d=camera.position.distanceTo(e.pos)-(e.R||0);if(d<md)md=d}
  let nn=S.photo?1:clamp(md*.12,.4,60);if(EVA.on)nn=EVA.mode==='out'?.2:.4;if(!S.photo&&S.camOff.length()>1)nn=Math.min(nn,Math.max(.5,S.camOff.length()*.3));
  if(Math.abs(nn-camera.near)/camera.near>.15){camera.near=nn;camera.updateProjectionMatrix()}}
 skyG.position.copy(camera.position);
 if(SURF.b)SURF.light(t);
 if(S.loc==='sol'){if(!SURF.b)sunLight.position.copy(sunE.pos);const fl=1+.03*Math.sin(t*2.3);sunE.corona.scale.set(7000*fl,7000*fl,1)}
 for(const e of act)if(e.tick)e.tick(S.simTime,dtR);
 if(earth.clouds)earth.clouds.rotation.y+=dtR*.004;
 for(const f of rockFields){f.node.visible=f.loc===S.loc&&!SURF.b;if(f.loc===S.loc)f.node.rotation.y=f.w*S.simTime}
 if(S.loc==='sgra')updateBH(dtR,t);
 // sun-facing uniforms for atmospheres / city lights
 if(S.loc==='sol'){for(const e of act){if(!e.atmoMat&&!e.lightMat)continue;_v.copy(sunE.pos).sub(e.pos).normalize().transformDirection(camera.matrixWorldInverse);if(e.atmoMat)e.atmoMat.uniforms.uSun.value.copy(_v);if(e.lightMat)e.lightMat.uniforms.uSun.value.copy(_v)}}
 updateDust();
 camera.updateMatrixWorld(true);camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
 syncNodes();scaleProxies();if(window.v10umw)window.v10umw();else scene.updateMatrixWorld();
 // lensing
 if(lensPass){const on=S.loc==='sgra'&&S.ui!=='intro';lensPass.enabled=on;
  if(on){_v.copy(bhE.pos).project(camera);const d=camera.position.length(),front=_p.copy(bhE.pos).sub(camera.position).applyQuaternion(_q2.copy(camera.quaternion).invert()).z<0;
   lensPass.enabled=front;const th=Math.tan(fov*D2R/2);lensPass.uniforms.uC.value.set(_v.x*.5+.5,_v.y*.5+.5);lensPass.uniforms.uAsp.value=camera.aspect;
   lensPass.uniforms.uRs.value=clamp(BH_RS*2.1/Math.max(d,BH_RS*1.2)/(2*th),.002,.5);lensPass.uniforms.uAmt.value=.9*smooth(220000,12000,d)+.12}}
 if(warpPass){const sp=_v.subVectors(S.vel,S.refVel).length(),bl=S.hyper||S.ui!=='play'?0:smooth(120,900,sp)*(S.ab?.3:.1)*(settings.reduce?0:1)*(settings.blur??.25);const bk=settings.blur??.25;warpPass.uniforms.uAmt.value=Math.max(bl,S.hyper?(S.hyper.phase==='spool'?S.fovW*.7:.9*S.fovW+.1)*(settings.reduce?.4:1)*(.35+.65*Math.min(1,bk*2)):S.fovW*.45*(settings.reduce?.4:1)*bk*1.6)}
 // ----- HUD -----
 if(S.ui!=='intro'){
  if(S.ui==='play')hoverUpdate();
  if(!S.photo)hudUpdate(dtR);
  drawLabels();safe('v9',()=>V9.tick(dtR,t));safe('tick',()=>featuresTick(isPaused()?0:dtR,t,dtR));
  if(S.alertT>0)S.alertT-=dtR;
  let al='';if(S.over)al='';else if(S.hyper)al='';else if(S.bhDist<BH_RS*1.5)al='EVENT HORIZON — TURN AWAY';else if(S.alertT>0)al=S.alertMsg;else if(S.bhDist<BH_RS*8)al='GRAVITATIONAL ANOMALY — STRONG PULL';else if(S.heat>.35)al='ATMOSPHERIC HEATING';else if(S.hull<30)al='HULL CRITICAL';else if(S.fuel<=0)al='OUT OF FUEL';else if(S.fuel<15)al='LOW FUEL';
  $('alertBox').textContent=al;
  if(S.tabletEnt&&(S.tick=(S.tick||0)+1)%10===0)tabDist();
  if(S.ui==='map')drawMap(t);
  updateCockpit(dtR,t);
  const thrLvl=clamp(S.thr.length()*S.throttle*(S.ab?1.8:1)+(S.brake?.5:0),0,1.2);
  let nearD=1e9;for(const e of act){if(e.isBody)continue;const d=S.pos.distanceTo(e.pos);if(d<nearD)nearD=d}
  let sk=null,sv=0;if(S.ref&&S.ref.scape&&S.loc==='sol'){const b=S.ref,d=S.pos.distanceTo(b.pos)-b.R;const rng=b.gas?b.R*6:b.atmoH?b.atmoH*2.5:b.R;sk=b.scape;sv=clamp(1-d/rng,0,1)}
  if(S.loc==='sol'&&S.pos.length()<sunE.R*10){sk='sun';sv=clamp(1-(S.pos.length()-sunE.R)/(sunE.R*9),0,1)}
  const deep=S.loc==='sol'&&!sv&&nearD>2500;
  AUD.update(isPaused()?0:dtR,{thrust:isPaused()||S.hyper?(S.hyper?.6:0):thrLvl,bh:S.loc==='sgra'?1-smooth(BH_RS,BH_RS*14,S.bhDist):0,near:nearD<2500?1:0,nearD,scape:sk,scapeVol:sv,fp:S.cam===0,deep})}
 // ----- render -----
 renderNow();
 if(S.capture){S.capture=false;const a=document.createElement('a');a.href=canvas.toDataURL('image/png');a.download='lost-but-not-forgotten-'+Date.now()+'.png';a.click();toast('PHOTO SAVED','good');try{F8.gallery(canvas)}catch(x){logErr(x)}}
}
function renderNow(){
 camera.aspect=innerWidth/innerHeight;
 if(composer){composer.render()}
 else{renderer.clear();renderer.render(scene,camera);if(cockpit.g&&(cockpit.g.visible||EVA.cabin())){renderer.clearDepth();renderer.render(cockScene,cockCam)}}
}
/* warp streaks + tunnel */
let wlines,wlPos,wlBase,tunnel,tunnelGlow;
function buildWarpFx(){
 const N=420;wlPos=new Float32Array(N*6);wlBase=[];for(let i=0;i<N;i++){const a=rnd()*TAU,r=4+Math.pow(rnd(),.7)*160;wlBase.push({x:Math.cos(a)*r,y:Math.sin(a)*r,z:rnd()*600})}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(wlPos,3));
 wlines=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0xcfe4ff,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false}));wlines.frustumCulled=false;wlines.renderOrder=8;camera.add(wlines);
 tunnel=new THREE.Mesh(new THREE.CylinderGeometry(46,46,700,64,1,true).rotateX(PI/2).translate(0,0,-340),new THREE.ShaderMaterial({uniforms:{uT:{value:0},uA:{value:0}},side:THREE.BackSide,transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,
  vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform float uT,uA;varying vec2 vUv;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){float d=vUv.y;float s=n(vec2(vUv.x*34.,d*5.-uT*7.));float s2=n(vec2(vUv.x*90.,d*2.-uT*13.));float streak=pow(s,5.)*2.2+pow(s2,8.)*1.4;
   float rings=pow(.5+.5*sin(d*60.-uT*30.),6.)*.55;vec3 col=mix(vec3(1.,.55,.16),vec3(.55,.8,1.),smoothstep(.0,.8,d));
   float fade=smoothstep(0.,.25,d)*(1.-smoothstep(.9,1.,d));gl_FragColor=vec4(col*(streak+rings+.1)*uA*fade*1.6,1.);}`}));
 tunnel.renderOrder=7;tunnel.frustumCulled=false;tunnel.visible=false;camera.add(tunnel);
 tunnelGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture('rgba(255,250,235,1)','rgba(160,200,255,.5)'),transparent:true,depthTest:false,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}));tunnelGlow.position.set(0,0,-600);tunnelGlow.scale.set(240,240,1);tunnelGlow.renderOrder=9;camera.add(tunnelGlow)}
function updateWarpFx(w,t){
 wlines.material.opacity=w*.95;wlines.visible=w>.01;
 if(wlines.visible){const k=S.hyper?3:1;for(let i=0;i<wlBase.length;i++){const b=wlBase[i],z=((b.z+t*(300+w*1200*k))%600)-600;wlPos[i*6]=b.x;wlPos[i*6+1]=b.y;wlPos[i*6+2]=z;wlPos[i*6+3]=b.x;wlPos[i*6+4]=b.y;wlPos[i*6+5]=z-(12+w*260*k)}wlines.geometry.attributes.position.needsUpdate=true}
 const ta=S.hyper?(S.hyper.phase==='transit'?1:S.hyper.phase==='exit'?S.hyper.amt:smooth(1.1,2.2,S.hyper.t)):0;
 tunnel.visible=ta>.01;tunnel.material.uniforms.uA.value=ta;tunnel.material.uniforms.uT.value=t;tunnelGlow.material.opacity=ta*.9;tunnelGlow.scale.setScalar(240+ta*200);
 $('fxWarp').style.opacity=S.hyper?Math.min(1,w*.7):w*.5}

/* ---------- NAV LABELS (L) ---------- */
const lblCv=$('lbl'),lc=lblCv.getContext('2d');let labelsOn=false,lblDirty=false;
function toggleLabels(){labelsOn=!labelsOn;S.tutLbl=(S.tutLbl||0)+1;toast('OBJECT LABELS '+(labelsOn?'ON':'OFF'),'cyan');AUD.click()}
function drawLabels(){
 const W=innerWidth,H=innerHeight,dpr=Math.min(devicePixelRatio||1,2);
 if(lblCv.width!==Math.round(W*dpr)||lblCv.height!==Math.round(H*dpr)){lblCv.width=Math.round(W*dpr);lblCv.height=Math.round(H*dpr)}
 if(!labelsOn||S.ui!=='play'||S.photo||S.hyper||S.warp){if(lblDirty){lc.setTransform(1,0,0,1,0,0);lc.clearRect(0,0,lblCv.width,lblCv.height);lblDirty=false}return}
 lc.setTransform(dpr,0,0,dpr,0,0);lc.clearRect(0,0,W,H);lblDirty=true;lc.font='600 12px "Barlow Condensed",sans-serif';lc.textBaseline='middle';
 const arrow=F7.cmp&&F7.cmp.style.display==='block';
 for(const e of act){
  if(arrow&&e.id===S.target)continue;
  const d=S.pos.distanceTo(e.pos);
  if(e.surface&&d>2500)continue;if(!e.isBody&&d>30000)continue;if(e.isBody&&e.orbit&&e.orbit.parent&&d>20000)continue;if(e.id==='sgra'&&S.bhDist<1500)continue;
  _p.copy(e.pos).project(camera);if(_p.z>1||Math.abs(_p.x)>1.02||Math.abs(_p.y)>1.02)continue;
  const x=(_p.x*.5+.5)*W,y=(-_p.y*.5+.5)*H,lost=e.cat==='lost';
  lc.strokeStyle=lost?(S.collected[e.id]?'rgba(143,227,166,.8)':'rgba(255,176,74,.85)'):'rgba(239,230,210,.55)';lc.lineWidth=1;
  lc.beginPath();lc.moveTo(x-5,y);lc.lineTo(x,y-5);lc.lineTo(x+5,y);lc.lineTo(x,y+5);lc.closePath();lc.stroke();
  lc.fillStyle=lost?'#ffcf8a':'#e9e0cc';lc.shadowColor='#000';lc.shadowBlur=4;lc.fillText(e.name.toUpperCase()+'  '+fmt(Math.max(0,d-(e.R||0)))+' u',x+11,y);lc.shadowBlur=0}
}

