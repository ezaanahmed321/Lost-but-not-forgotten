/* ---------- WARP (local) & HYPERDRIVE (interstellar) ---------- */
const warpCost=e=>e.id==='sgra'?5:2;
function arrivalFor(e){const out=new V3();
 if(e===bhE)return out.copy(e.pos).add(_v.set(-.707,.1,-.707).multiplyScalar(36000));
 if(e.isBody){_v.subVectors(S.pos,e.pos);if(_v.lengthSq()<1)_v.set(1,.2,0);_v.normalize();return out.copy(e.pos).addScaledVector(_v,e.R*1.8+260)}
 if(e.surface){_v.copy(e.attach.off).applyQuaternion(e.attach.body.rotQ).normalize();return out.copy(e.pos).addScaledVector(_v,140)}
 const par=e.orbit&&e.orbit.parent;_v.copy(e.pos);if(par)_v.sub(par.pos);else if(e.fixed&&e.fixed.lengthSq()>1)_v.copy(e.pos);else _v.set(1,.3,.5);_v.normalize();return out.copy(e.pos).addScaledVector(_v,Math.max(110,(e.pickR||10)*3))}
function startWarp(e){
 if(S.warp||S.hyper||S.over)return;if(e.loc!==S.loc){startHyper(e.loc);return}
 if(S.warpCd>0){toast('WARP DRIVE COOLING DOWN '+S.warpCd.toFixed(1)+'s','warn');return}
 const c=warpCost(e);if(S.fuel<c){toast('INSUFFICIENT FUEL FOR WARP ('+c+'% REQUIRED)','bad');AUD.alarm();return}
 S.fuel-=c;S.warp={t:0,e,done:false};S.landed=null;S.orbit=false;
 if(S.ui!=='play')setUI('play');if(S.tabletEnt)closeTablet(false);AUD.whoosh(2.8);toast('SHORT-RANGE WARP · '+e.name.toUpperCase()+' · −'+c+'% FUEL','warn')}
function warpStep(dtR){const w=S.warp;w.t+=dtR;
 if(!w.done&&w.t>=1.3){w.done=true;const e=w.e;updateEnts(S.simTime);const a=arrivalFor(e);S.pos.copy(a);S.vel.copy(e.vel);S.quat.setFromRotationMatrix(new THREE.Matrix4().lookAt(ZERO,_v.subVectors(e.pos,a).normalize(),Y));
  const f=$('fxFlash');if(f){f.style.transition='none';f.style.opacity=.8;requestAnimationFrame(()=>{f.style.transition='opacity .9s';f.style.opacity=0})}}
 if(w.t>=2.8){S.warp=null;S.warpCd=3;if(!safeSetDown(w.e))toast('WARP COMPLETE','good')}}
/* Finish a trip to a probe that sits on a world: scale the world to full size first, then park beside the probe.
   (Parking before the world grows would leave the ship thousands of units away.) */
function safeSetDown(e){try{return setDownBeside(e)}catch(err){logErr(err);return false}}
function setDownBeside(e){const b=e.surface&&e.attach&&e.attach.body;if(!b||S.over)return false;
 if(SURF.b&&SURF.b!==b)SURF.exit(true);
 if(!SURF.b){if(!SURF.eligible(b))return false;S.landed=b;S.landOff.set(0,b.R,0);S.prevRot.copy(b.rotQ);SURF.enter(b)}
 else if(SURF.k<SURF.kT*.9995)SURF.ramp(SURF.kT/SURF.k);
 SURF.down=false;S.landed=null;S.ap=null;S.orbit=false;updateEnts(S.simTime);
 const up=new V3().subVectors(e.pos,b.pos).normalize();S.pos.copy(e.pos).addScaledVector(up,60);S.vel.copy(b.vel);TERR.update();updateEnts(S.simTime);
 up.subVectors(e.pos,b.pos).normalize();
 const side=new V3().crossVectors(up,Math.abs(up.y)<.9?Y:X1).normalize(),at=up.clone().applyAxisAngle(side,42/b.R),probe=new V3().copy(b.pos).addScaledVector(at,b.R);
 const lm=b.R+SHIP_R*.7+(TERR.on&&TERR.b===b?TERR.gh(b,probe):0);
 S.pos.copy(b.pos).addScaledVector(at,lm);S.vel.copy(b.vel);S.landed=b;S.landOff.copy(at).multiplyScalar(lm).applyQuaternion(b.rotQ.clone().invert());S.prevRot.copy(b.rotQ);
 const fwd=new V3().subVectors(e.pos,S.pos);fwd.addScaledVector(at,-fwd.dot(at)).normalize();S.quat.setFromRotationMatrix(new THREE.Matrix4().lookAt(ZERO,fwd,at));
 TERR.update();toast('SET DOWN BESIDE '+e.name.toUpperCase()+(e.interact==='collect'?' · PRESS '+(isTouch?'ACT':'E')+' TO '+(e.verb||'RECOVER'):''),'good');AUD.chime();return true}
const X1=new V3(1,0,0);
const lyDist=(a,b)=>Math.hypot(LOC[a].gx-LOC[b].gx,LOC[a].gy-LOC[b].gy);
const hyperCost=(to)=>Math.round(clamp(12+lyDist(S.loc,to)/700,12,40));
function startHyper(to){
 if(S.hyper||S.warp||S.over||to===S.loc)return;
 if(S.hyperCd>0){toast('HYPERDRIVE COOLING — '+Math.ceil(S.hyperCd)+'s','warn');return}
 const c=hyperCost(to);if(S.hfuel<c){toast('HYPERDRIVE NEEDS '+c+'% CHARGE (HAVE '+Math.round(S.hfuel)+'%)','bad');AUD.alarm();return}
 if(S.landed){toast('LIFT OFF BEFORE ENGAGING HYPERDRIVE','warn');return}
 if(S.loc==='sgra'&&S.bhDist<BH_RS*5){toast('TOO CLOSE TO THE HORIZON — HYPERDRIVE UNSAFE','bad');return}
 if(S.ui!=='play')setUI('play');if(S.tabletEnt)closeTablet(false);
 const ly=lyDist(S.loc,to);S.hfuel-=c;S.orbit=false;
 S.hyper={t:0,to,ly,from:[LOC[S.loc].gx,LOC[S.loc].gy],dest:[LOC[to].gx,LOC[to].gy],spool:2.2,transit:Math.max(3.2,ly/50000+2.8),exit:1.6,phase:'spool',swapped:false};
 AUD.whoosh(3.5);toast('HYPERDRIVE SPOOLING → '+LOC[to].name,'warn');const hh=$('hyperHud');if(hh)hh.classList.remove('gone')}
function hyperStep(dtR){
 const h=S.hyper;h.t+=dtR;S.thr.set(0,0,0);
 if(h.t<h.spool){h.phase='spool';h.amt=smooth(0,h.spool,h.t)*.75;S.shake=Math.max(S.shake,h.amt*.5);const a=$('hvSpd');if(a)a.textContent='SPOOLING';const b=$('hvSub');if(b)b.textContent='CHARGING HYPERDRIVE COILS · '+Math.round(h.amt/.75*100)+'%'}
 else if(h.t<h.spool+h.transit){h.phase='transit';const u=(h.t-h.spool)/h.transit,e=u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;h.amt=1;
  S.gpos=[lerp(h.from[0],h.dest[0],e),lerp(h.from[1],h.dest[1],e)];
  const sp=Math.sin(u*PI)*Math.max(50000,h.ly/h.transit*1.6);const a=$('hvSpd');if(a)a.textContent=fmt(Math.max(sp,3000))+' ly/s';const b=$('hvSub');if(b)b.textContent=`TRANSIT TO ${LOC[h.to].name} · ${fmt(h.ly*(1-e))} LY REMAINING`;
  if(!h.swapped&&u>=.96){h.swapped=true;setLocation(h.to,true);S.hyper=h;const f=$('fxFlash');if(f){f.style.transition='none';f.style.opacity=1;requestAnimationFrame(()=>{f.style.transition='opacity 1.4s';f.style.opacity=0})}}}
 else if(h.t<h.spool+h.transit+h.exit){h.phase='exit';const u=(h.t-h.spool-h.transit)/h.exit;h.amt=1-smooth(0,1,u);const a=$('hvSpd');if(a)a.textContent='DROPPING OUT';const b=$('hvSub');if(b)b.textContent='ARRIVING · '+LOC[h.to].name}
 else{S.hyper=null;S.hyperCd=25*(S.perks.hyper?.65:1)*(S.upg&&S.upg.cool?1-.1*S.upg.cool:1);const hh=$('hyperHud');if(hh)hh.classList.add('gone');chimeToast('ARRIVED · '+LOC[S.loc].name+' · '+LOC[S.loc].sub,'cyan');refBody();S.vel.copy(S.refVel);saveGame()}
}

/* ---------- HUD / UI ---------- */
function toast(msg,cls){try{V9.nlog.push(new Date().toLocaleTimeString()+'  '+msg);if(V9.nlog.length>120)V9.nlog.shift()}catch(x){logErr(x)}msg=({good:'✔ ',warn:'⚠ ',bad:'✖ ',cyan:'◆ '}[cls]||'')+msg;const d=document.createElement('div');d.className='toast '+(cls||'');d.textContent=msg;const t=$('toasts');if(t)t.appendChild(d);if(t)while(t.children.length>4)t.firstChild.remove();setTimeout(()=>d.remove(),4400)}
function flashDmg(){const d=$('fxDmg');if(!d)return;d.style.transition='none';d.style.opacity=.9;requestAnimationFrame(()=>{d.style.transition='opacity 1.2s';d.style.opacity=0})}
function alertFor(msg,sec){S.alertMsg=msg;S.alertT=sec}
const fmtT=s=>s<60?Math.round(s)+'s':s<3600?Math.floor(s/60)+'m '+Math.round(s%60)+'s':Math.floor(s/3600)+'h '+Math.floor(s%3600/60)+'m';
const dName=e=>e.name;
function buildMissionList(){
 const el=$('misList');if(!el)return;let h='';
 for(const m of MISSIONS){const st=S.mobj[m.id]||{},done=!!S.mdone[m.id],open=S.openMis===m.id,tr=S.track===m.id;
  h+=`<div class="mis ${done?'done':''} ${tr?'tracked':''} ${open?'open':''}" data-m="${m.id}"><div class="mh" data-act="mopen" data-m="${m.id}"><div>${pad2(m.n)} · ${m.title}<small>${m.tag}</small></div><span class="st">${done?'✔ '+'★'.repeat(S.mstars[m.id]||1):tr?'TRACKED':''}</span></div>
  <div class="mb"><div><div class="mi">${m.brief.slice(0,230)}…<div style="margin:8px 0 4px">${m.obj.map(o=>`<div class="ob ${st[o.id]?'ok':''}"><i>${st[o.id]?'✔':'○'}</i><span>${o.t}</span></div>`).join('')}</div>
  <div style="margin-top:8px;display:flex;gap:6px"><button class="key sm" data-act="brief" data-m="${m.id}">Briefing</button>${done?'':`<button class="key sm amb" data-act="track" data-m="${m.id}">Track</button>`}</div></div></div></div></div>`}
 el.innerHTML=h}
function buildDbList(q){
 q=(q||'').toLowerCase();const list=ents.filter(e=>DB[e.id]&&(!q||e.name.toLowerCase().includes(q)||e.id.includes(q))).sort((a,b)=>a.name.localeCompare(b.name));
 const el=$('dbList');if(el)el.innerHTML=list.map(e=>`<div class="dbi" data-act="db" data-id="${e.id}">${e.name}<span>${DB[e.id].type.split('·')[0].slice(0,18)}</span></div>`).join('')}
function buildControls(){
 const rows=isTouch?[['Joystick','Move / strafe'],['Drag right','Look'],['UP / DOWN','Vertical thrust'],['BOOST','Afterburner'],['STOP','Full stop'],['AUTO','Autopilot to target'],['LABELS','Object labels'],['FULL','Fullscreen'],['ACT','Collect / dock / scan'],['ROLL','Roll'],['CAMERA','Cycle 1st/2nd/3rd'],['MAP','Chart'],['≡','Menu']]
 :[['W / S','Thrust / brake'],['A / D','Strafe'],['Space / F','Up / down'],['Shift','Boost'],['Q / Z','Roll'],['Mouse','Look'],['X','Full stop'],['E','Collect · dock · scan'],['P','Camera 1st/2nd/3rd'],['M','Map'],['H','Hyperdrive'],['J','Short warp'],['O','Orbit autopilot'],['B','Sidebar'],['V','Ship status'],['T','Time-lapse'],['K','Photo mode'],['L','Object labels'],['G','Autopilot: go to target'],['C','Match target velocity'],['`','Orbit path line'],['Y','Cruise drive (1:1 scale)'],['N','Leave pilot seat'],['I','Plant flag'],['\\','Where am I?'],['\'','Hangar shop'],[';','Earth atlas (fly to a city)'],[']','Toggle 1:1 / compact scale'],['F5 / F9','Quick save / load'],['R','New game'],['U','Fullscreen'],['Mouse drag','Look / steer'],['Tab','Capture / free mouse'],['1–0','Throttle'],['Scroll','Radar range'],['Esc','Pause']];
 const cl=$('ctlList');if(cl)cl.innerHTML=rows.map(r=>`<b>${r[0]}</b><span>${r[1]}</span>`).join('');const dt=$('devTxt');if(dt)dt.textContent=isTouch?'TOUCH':'KEYBOARD + MOUSE'}
function syncSettingsUI(){
 const a=$('setVol');if(a)a.value=settings.vol;const b=$('setSens');if(b)b.value=settings.sens;const c=$('setSound');if(c){c.textContent=settings.sound?'ON':'OFF';c.classList.toggle('on',settings.sound)}
 const d=$('setFps');if(d){d.textContent=settings.fps?'ON':'OFF';d.classList.toggle('on',settings.fps)}const e=$('setPause');if(e){e.textContent=settings.pauseMenu?'ON':'OFF';e.classList.toggle('on',settings.pauseMenu)}
 document.querySelectorAll('[data-g]').forEach(b=>b.classList.toggle('on',b.dataset.g===settings.gfx));document.querySelectorAll('[data-p]').forEach(b=>b.classList.toggle('on',b.dataset.p===settings.physics))}
function openSec(sec){S.openSec=S.openSec===sec?'':sec;document.querySelectorAll('.acc').forEach(a=>a.classList.toggle('open',a.dataset.sec===S.openSec))}
const _sideEl=$('side');if(_sideEl)_sideEl.addEventListener('click',e=>{
 const hd=e.target.closest('.acc>.hd');if(hd){if(!hd.onclick)openSec(hd.parentElement.dataset.sec);AUD.click();return}
 const t=e.target.closest('[data-act]');if(!t)return;AUD.click();const a=t.dataset.act;
 if(a==='mopen'){S.openMis=S.openMis===t.dataset.m?'':t.dataset.m;buildMissionList()}
 else if(a==='track'){S.track=t.dataset.m;autoTarget();startMissionTimer(MBY[S.track]);buildMissionList();toast('TRACKING · '+MBY[S.track].title,'cyan');if(!S.mseen[S.track]){toggleSide(false);openBrief(MBY[S.track])}}
 else if(a==='brief'){toggleSide(false);openBrief(MBY[t.dataset.m])}
 else if(a==='db'){openTablet(byId[t.dataset.id])}
});
const _dbSearch=$('dbSearch');if(_dbSearch)_dbSearch.addEventListener('input',e=>buildDbList(e.target.value));
const _sMapLocal=$('sMapLocal');if(_sMapLocal)_sMapLocal.onclick=()=>{toggleSide(false);openMap(null,'local')};const _sMapGal=$('sMapGal');if(_sMapGal)_sMapGal.onclick=()=>{toggleSide(false);openMap(null,'gal')};
const _btnSide=$('btnSide');if(_btnSide)_btnSide.onclick=()=>{toggleSide();};const _btnStats=$('btnStats');if(_btnStats)_btnStats.onclick=()=>toggleStats();
const _setVol=$('setVol');if(_setVol)_setVol.oninput=e=>{settings.vol=+e.target.value;AUD.setVol()};const _setSens=$('setSens');if(_setSens)_setSens.oninput=e=>{settings.sens=+e.target.value};
const _setSound=$('setSound');if(_setSound)_setSound.onclick=()=>{settings.sound=!settings.sound;AUD.setVol();syncSettingsUI()};const _setFps=$('setFps');if(_setFps)_setFps.onclick=()=>{settings.fps=!settings.fps;syncSettingsUI()};const _setPause=$('setPause');if(_setPause)_setPause.onclick=()=>{settings.pauseMenu=!settings.pauseMenu;syncSettingsUI()};
document.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{settings.gfx=b.dataset.g;applyGraphics();syncSettingsUI();toast('GRAPHICS: '+settings.gfx.toUpperCase(),'cyan')});
document.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{settings.physics=b.dataset.p;syncSettingsUI();toast('PHYSICS: '+settings.physics.toUpperCase(),'cyan')});
const _sSave=$('sSave');if(_sSave)_sSave.onclick=()=>toast(saveGame()?'GAME SAVED':'SAVE FAILED','good');const _sNew=$('sNew');if(_sNew)_sNew.onclick=()=>newGameConfirm();
const _sPhoto=$('sPhoto');if(_sPhoto)_sPhoto.onclick=()=>{toggleSide(false);enterPhoto()};
function uiConfirm(msg,yes,no,lab){
 let el=$('uiConfirm');if(!el){el=document.createElement('div');el.id='uiConfirm';el.style.cssText='position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:rgba(2,4,8,.72);font-family:var(--ui)';el.innerHTML='<div style="background:#12161c;border:1px solid #3a4452;border-radius:6px;padding:26px 30px;max-width:420px;text-align:center;color:var(--cream,#efe6d2);box-shadow:0 20px 60px #000"><div id="ucMsg" style="font-size:17px;line-height:1.5;margin-bottom:20px;white-space:pre-line"></div><div style="display:flex;gap:12px;justify-content:center"><button class="key amb" id="ucYes">Yes</button><button class="key" id="ucNo">Cancel</button></div></div>';document.body.appendChild(el)}
 const m1=$('ucMsg');if(m1)m1.textContent=msg;const y1=$('ucYes');if(y1)y1.textContent=(lab&&lab[0])||'Yes';const n1=$('ucNo');if(n1){n1.textContent=(lab&&lab[1])||'Cancel';n1.style.display=(lab&&lab[1]===null)?'none':''}el.style.display='flex';const done=f=>{el.style.display='none';try{f&&f()}catch(e){console.error(e)}};
 const y2=$('ucYes');if(y2)y2.onclick=()=>done(yes);const n2=$('ucNo');if(n2){n2.onclick=()=>done(no);n2.focus()}}
function newGameConfirm(){uiConfirm('Erase save and restart?',()=>{deleteSave(true);S.suppress=true;location.reload()})}
const UIOV={map:'map',dest:'dest',pause:'pause',dead:'gameover',epi:'epi',intro:'intro',brief:'brief',play:null};
function setUI(n){S.ui=n;['map','dest','pause','gameover','epi','intro','brief'].forEach(id=>{const e=$(id);if(e)e.classList.toggle('gone',id!==UIOV[n])});
 const inGame=n!=='intro';const hud=$('hud');if(hud)hud.classList.toggle('gone',!inGame||S.photo);const bs=$('btnSide');if(bs)bs.classList.toggle('gone',!inGame||S.photo);
 if(n==='play'){if(!S.cursor&&!S.side&&!S.tabletEnt&&!S.photo)lockMouse()}else unlockMouse();updateMobileVisibility()}
function openPause(){if(S.ui!=='play')return;setUI('pause');AUD.open()}
function closePause(){setUI('play')}
function closeBrief(accept){clearInterval(openBrief.iv);VO.stop();const m=S.briefM;setUI('play');if(accept&&m){S.track=m.id;autoTarget();startMissionTimer(m);subs(m.intro);refreshMissions()}tutMaybeStart()}
const _pResume=$('pResume');if(_pResume)_pResume.onclick=closePause;const _pSide=$('pSide');if(_pSide)_pSide.onclick=()=>{closePause();toggleSide(true)};const _pSave=$('pSave');if(_pSave)_pSave.onclick=()=>toast(saveGame()?'GAME SAVED':'SAVE FAILED','good');const _pPhoto=$('pPhoto');if(_pPhoto)_pPhoto.onclick=()=>{closePause();enterPhoto()};const _pNew=$('pNew');if(_pNew)_pNew.onclick=newGameConfirm;
const _goRespawn=$('goRespawn');if(_goRespawn)_goRespawn.onclick=respawn;const _epiGo=$('epiGo');if(_epiGo)_epiGo.onclick=()=>setUI('play');
const _bkGo=$('bkGo');if(_bkGo)_bkGo.onclick=()=>closeBrief(true);const _bkSkip=$('bkSkip');if(_bkSkip)_bkSkip.onclick=()=>closeBrief(false);
/* hover / waypoint */
const _p=new V3();
function hoverUpdate(){
 S.hover=null;S.near=null;S.focus=null;
 const ht=$('hoverTip');
 if(S.ui!=='play'||S.tabletEnt||S.photo||S.side||S.hyper){hlSprite.visible=false;if(ht)ht.textContent='';return}
 let ndc=null;if(S.locked)ndc=_n.set(0,0);else if(S.cursor||isTouch)ndc=_n.set(S.cx/innerWidth*2-1,-(S.cy/innerHeight)*2+1);
 if(ndc){raycaster.setFromCamera(ndc,camera);const h=raycaster.intersectObjects(locProxies(),false);if(h.length)S.hover=h[0].object.userData.ent}
 let nearE=null,nd=300;for(const e of act){if(e.isBody)continue;const d=S.pos.distanceTo(e.pos);if(d<nd){nd=d;nearE=e}}S.near=nearE;
 let focus=null;if(S.hover){S.hoverD=S.pos.distanceTo(S.hover.pos)-(S.hover.R||0);focus=S.hover}else if(nearE){focus=nearE;S.hoverD=nd}S.focus=focus;
 const tip=$('hoverTip');if(!tip)return;
 if(focus){const ia=focus.interact&&S.pos.distanceTo(focus.pos)<focus.iD+(focus.pickR||0)*.3;tip.innerHTML=`${isTouch?'TAP TO INSPECT':'CLICK TO INSPECT'}<br><span style="color:var(--amber)">${dName(focus)}</span> · ${fmt(S.hoverD)} u`+(ia?`<br><span style="color:var(--ok)">E — ${focus.verb||'INTERACT'}</span>`:'');
  if(!focus.isBody&&S.hoverD<300){hlSprite.visible=true;hlSprite.position.copy(focus.pos);const s=Math.max(focus.pickR*2.6,14);hlSprite.scale.set(s,s,1);hlSprite.material.opacity=.6+.4*Math.sin(performance.now()*.008)}else hlSprite.visible=false}
 else{tip.innerHTML='';hlSprite.visible=false}}
let _pxL=null,_pxK='';function locProxies(){const k=S.loc+proxies.length;if(k!==_pxK){_pxK=k;_pxL=proxies.filter(p=>p.userData.ent.loc===S.loc)}return _pxL}
function scaleProxies(){for(const e of act){const d=Math.max(1,S.pos.distanceTo(e.pos));for(const p of e.proxies){let r;
  if(e===bhE)r=Math.max(BH_RS*3,d*.015);else if(e.isBody)r=Math.max(e.R,d*.008);else if(e.surface)r=d<2500?clamp(d*.012,e.pickR,40):.01;else r=Math.max(e.pickR,d*.012);p.scale.setScalar(e===SURF.b?r/SURF.k:r/(e.trueF||1))}}}
function updateWaypoint(){
 const wp=$('wp');if(!wp)return;const tg=S.target?byId[S.target]:null;
 if(!tg||tg.loc!==S.loc||S.ui!=='play'||S.hyper){wp.classList.add('gone');return}
 _p.copy(tg.pos).project(camera);const behind=_p.z>1;let x=_p.x,y=_p.y;if(behind){x=-x;y=-y}
 const W=innerWidth,H=innerHeight,m=60;let sx=(x*.5+.5)*W,sy=(-y*.5+.5)*H;const off=behind||sx<m||sx>W-m||sy<m||sy>H-m;let rot=0;
 if(off){const cx=W/2,cy=H/2;let dx=sx-cx,dy=sy-cy;if(behind){dx=-dx;dy=-dy;if(Math.abs(dx)<1&&Math.abs(dy)<1)dy=1}const sc=Math.min((W/2-m)/Math.max(Math.abs(dx),1e-3),(H/2-m)/Math.max(Math.abs(dy),1e-3));sx=cx+dx*sc;sy=cy+dy*sc;rot=Math.atan2(dy,dx)+PI/2}
 wp.classList.remove('gone');wp.innerHTML=(off?`<div class="arr" style="transform:rotate(${rot}rad)"></div>`:'<div class="dia"></div>')+`<div>${dName(tg)}<br>${fmt(S.pos.distanceTo(tg.pos))} u</div>`;wp.style.transform=`translate(${sx}px,${sy}px) translate(-50%,-30px)`}
function updateMarkers(){const pm=$('progMark'),rm=$('retroMark');if(!pm||!rm)return;_v3.subVectors(S.vel,S.refVel);const sp=_v3.length();
 if(sp<2||S.ui!=='play'||S.hyper||S.cam!==0){pm.classList.add('gone');rm.classList.add('gone');return}_v3.normalize();
 [[pm,1],[rm,-1]].forEach(([el,sg])=>{_p.copy(S.pos).addScaledVector(_v3,1000*sg).project(camera);if(_p.z>1||Math.abs(_p.x)>1||Math.abs(_p.y)>1)el.classList.add('gone');else{el.classList.remove('gone');el.style.left=((_p.x*.5+.5)*innerWidth)+'px';el.style.top=((-_p.y*.5+.5)*innerHeight)+'px'}})}
let hudT=0;
function hudUpdate(dtR){
 updateWaypoint();updateMarkers();hudT-=dtR;if(hudT>0)return;hudT=.1;
 const setW=(id,v)=>{const e=$(id);if(e)e.style.width=v};
 const setH=(id,v)=>{const e=$(id);if(e)e.style.height=v};
 const setT=(id,v)=>{const e=$(id);if(e)e.textContent=v};
 const setHtm=(id,v)=>{const e=$(id);if(e)e.innerHTML=v};
 setW('hfBar',S.hfuel+'%');setT('hfTxt',Math.round(S.hfuel)+'%');
 setH('rHull',S.hull+'%');setH('rfuel',S.fuel+'%');
 setW('hullBar',S.hull+'%');setW('fuelBar',S.fuel+'%');
 setT('hullTxt',Math.round(S.hull)+'%');setT('fuelTxt',Math.round(S.fuel)+'%'+(S.refuel?' ▲':''));
 const spd=_v.subVectors(S.vel,S.refVel).length();
 setHtm('spdBig',fmt(spd)+'<small> m/s</small>');setT('refN',S.refName.toUpperCase());setT('thrTxt',Math.round(S.throttle*100)+'%'+(S.ab?' · BOOST':''));
 const st=S.hyper?'HYPERDRIVE':S.warp?'WARP':S.landed?'LANDED'+(S.loc==='sol'?(S.sunElev>0?' · DAYLIGHT':' · NIGHT'):''):S.orbit?'ORBIT LOCK':S.inAtmo?'ATMOSPHERE':S.refuel?S.refuel:'COASTING';
 setT('stateTxt',st);const stEl=$('stateTxt');if(stEl)stEl.style.color=S.inAtmo&&!S.landed?'var(--amber)':'var(--ok)';
 const rb=S.ref;if(rb&&rb.GM){const d=Math.max(S.pos.distanceTo(rb.pos),1);setT('stEsc',Math.sqrt(2*rb.GM/d).toFixed(0)+' m/s');setT('stAlt',fmt(Math.max(0,d-rb.R-(TERR.on&&rb===TERR.b?TERR.gh(rb,S.pos):0)))+' u');setT('stG',(rb.GM/(d*d)).toFixed(2)+' m/s²')}else{setT('stEsc','—');setT('stAlt','—');setT('stG','—')}
 setT('stSun',S.loc==='sol'&&S.landed?(S.sunElev>0?'DAY '+S.sunElev.toFixed(0)+'°':'NIGHT'):S.bhDist<1e8?'DILATION '+S.timeScale.toFixed(2)+'×':'—');
 const tg=S.target?byId[S.target]:null;
 if(tg&&tg.loc===S.loc){const d=S.pos.distanceTo(tg.pos),cl=_v.subVectors(S.vel,tg.vel).dot(_v2.subVectors(tg.pos,S.pos).normalize());setT('stTgt',tg.name.slice(0,18));setT('stDist',fmt(d)+' u'+(cl>1?' · '+fmtT(d/cl):''))}
 else if(tg){setT('stTgt',tg.name.slice(0,18));setT('stDist','IN '+LOC[tg.loc].name)}else{setT('stTgt','NONE');setT('stDist','—')}
 setT('radarRange','RANGE '+fmt(S.radar)+' u');
 const o=currentObj();setT('objTxt',o?o.t+missionTimerTxt():(Object.keys(S.mdone).length===MISSIONS.length?'ALL MISSIONS COMPLETE':'Open the menu (B) to choose a mission'));const ot=$('objTick');if(ot)ot.style.opacity=o?'.92':'.55';
 setT('locName',LOC[S.loc].name);
 if(mmc)drawMinimap(mmc,150,performance.now()/1000)}
const mm=$('minimap'),mmc=mm?mm.getContext('2d'):null;
const _inv=new THREE.Quaternion(),_r=new V3();
function drawMinimap(c,W,t){
 if(!c)return;
 const cx=W/2,R=W/2-6;c.clearRect(0,0,W,W);
 const g=c.createRadialGradient(cx,cx,0,cx,cx,R);g.addColorStop(0,'rgba(30,24,12,.85)');g.addColorStop(1,'rgba(8,8,6,.92)');c.fillStyle=g;c.beginPath();c.arc(cx,cx,R+3,0,TAU);c.fill();
 c.strokeStyle='rgba(255,176,74,.28)';c.lineWidth=1;[R/3,R*2/3,R].forEach(r=>{c.beginPath();c.arc(cx,cx,r,0,TAU);c.stroke()});c.beginPath();c.moveTo(cx-R,cx);c.lineTo(cx+R,cx);c.moveTo(cx,cx-R);c.lineTo(cx,cx+R);c.stroke();
 const sw=t*2;c.strokeStyle='rgba(255,200,120,.35)';c.beginPath();c.moveTo(cx,cx);c.lineTo(cx+Math.cos(sw)*R,cx+Math.sin(sw)*R);c.stroke();
 _inv.copy(S.quat).invert();const tg=S.target?byId[S.target]:null;
 for(const e of localEnts()){
  _r.subVectors(e.pos,S.pos).applyQuaternion(_inv);let px=_r.x/S.radar*R,py=_r.z/S.radar*R;const l=Math.hypot(px,py),inR=l<=R;
  if(!inR){if(e!==tg)continue;px*=R/l;py*=R/l}const x=cx+px,y=cx+py;
  c.fillStyle=e.cat==='lost'?(S.collected[e.id]?'#8fe3a6':'#ffb04a'):(e.color||'#8cf');
  if(e===tg){c.strokeStyle='#ffd27a';c.beginPath();c.moveTo(x,y-6);c.lineTo(x+6,y);c.lineTo(x,y+6);c.lineTo(x-6,y);c.closePath();c.stroke()}
  const rad=e.isBody?clamp(e.R/S.radar*R,2.2,7):3;c.globalAlpha=inR?1:.5;c.beginPath();c.arc(x,y,rad,0,TAU);c.fill();c.globalAlpha=1}
 c.fillStyle='#ffb04a';c.beginPath();c.moveTo(cx,cx-7);c.lineTo(cx+5,cx+6);c.lineTo(cx-5,cx+6);c.closePath();c.fill();c.strokeStyle='rgba(255,176,74,.5)';c.lineWidth=2;c.beginPath();c.arc(cx,cx,R+2,0,TAU);c.stroke();c.lineWidth=1}

/* ---------- MAP (local + Milky Way) ---------- */
const mapCv=$('mapCv'),mctx=mapCv?mapCv.getContext('2d'):null;
const MAP={mode:'local',view:{cx:0,cz:0,zoom:.01},gview:{cx:0,cy:0,zoom:.008},filter:'ALL',drag:null,sel:null,hit:[],stars:null,match:[]};
function mapResize(){if(!mapCv)return;mapCv.width=mapCv.clientWidth*devicePixelRatio;mapCv.height=mapCv.clientHeight*devicePixelRatio}
function mapFit(){if(!mapCv)return;const m=Math.min(mapCv.clientWidth,mapCv.clientHeight)/2;if(MAP.mode==='local'){const R=S.loc==='sol'?(TS?2.4e8:80000):S.loc==='sgra'?45000:35000;MAP.view={cx:0,cz:0,zoom:m/R}}else MAP.gview={cx:13000,cy:0,zoom:m/36000}}
function galStars(){if(MAP.stars)return;const arms=[['NORMA',11900,.6,2.4,[255,190,140]],['SCUTUM–CENTAURUS',16700,.2,2.6,[255,200,150]],['SAGITTARIUS',23400,-.45,2.4,[200,220,255]],['PERSEUS',32700,-.5,2.5,[200,215,255]]];
 const n=24000,p=new Float32Array(n*3),tan=Math.tan(12*D2R);let k=0;MAP.arms=arms;
 for(let i=0;i<n;i++){let x,y,b=.5+rnd()*.5;const r=rnd();
  if(r<.12){const a=rnd()*TAU,d=Math.pow(rnd(),2)*3500;x=Math.cos(a)*d;y=Math.sin(a)*d*.6;b=.9}
  else if(r<.2){const a=27*D2R,d=(rnd()-.5)*27000,w=(rnd()-.5)*2500;x=Math.cos(a)*d-Math.sin(a)*w;y=Math.sin(a)*d+Math.cos(a)*w;b=.8}
  else if(r<.78){const ar=arms[Math.floor(rnd()*4)],th=lerp(-PI*1.1,PI*1.3,rnd()),rr=ar[1]*Math.exp(th*tan)*(1+(rnd()-.5)*.16),a=th+ar[3]*0;x=Math.cos(th)*rr+(rnd()-.5)*1800;y=Math.sin(th)*rr+(rnd()-.5)*1800;if(Math.hypot(x,y)>52000)continue}
  else{const a=rnd()*TAU,d=Math.sqrt(rnd())*50000;x=Math.cos(a)*d;y=Math.sin(a)*d;b=.35}
  p[k*3]=x;p[k*3+1]=y;p[k*3+2]=b;k++}
 MAP.stars=p.slice(0,k*3)}
function mapVisible(e){if(e.cat==='blackhole'||e.id==='sun')return true;const f=MAP.filter;if(f==='ALL')return true;if(f==='PLANETS')return e.cat==='planet'||e.cat==='star';if(f==='LOST')return e.cat==='lost';if(f==='CRAFT')return e.cat==='craft';return true}
const w2s=(x,z)=>[mapCv.clientWidth/2+(x-MAP.view.cx)*MAP.view.zoom,mapCv.clientHeight/2+(z-MAP.view.cz)*MAP.view.zoom];
const g2s=(x,y)=>[mapCv.clientWidth/2+(x-MAP.gview.cx)*MAP.gview.zoom,mapCv.clientHeight/2+(y-MAP.gview.cy)*MAP.gview.zoom];
function drawMap(t){
 if(!mapCv||!mctx)return;
 const W=mapCv.clientWidth,H=mapCv.clientHeight;if(!W)return;mctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);const c=mctx;c.fillStyle='#010206';c.fillRect(0,0,W,H);MAP.hit=[];
 if(MAP.mode==='gal'){drawGalaxy(c,W,H,t);return}
 const z=MAP.view.zoom,[sx0,sy0]=w2s(0,0);
 if(S.loc==='sol'){c.strokeStyle='rgba(255,190,120,.2)';(TS?TRUE_RINGS:[4000,7000,10500,15000,20000,28000,38000,48000,58000,70000]).forEach(r=>{c.beginPath();c.arc(sx0,sy0,r*z,0,TAU);c.stroke()});
  c.fillStyle='rgba(180,150,110,.08)';c.beginPath();c.arc(sx0,sy0,(TS?3.3*AU_U:24000)*z,0,TAU);c.arc(sx0,sy0,(TS?2.1*AU_U:17000)*z,0,TAU,true);c.fill();c.beginPath();c.arc(sx0,sy0,(TS?50*AU_U:92000)*z,0,TAU);c.arc(sx0,sy0,(TS?30*AU_U:62000)*z,0,TAU,true);c.fill();
  c.fillStyle='#7d745f';c.font='10px "IBM Plex Mono"';c.textAlign='left';c.fillText('MAIN ASTEROID BELT',sx0+20000*z*.7,sy0-20000*z*.7);c.fillText('KUIPER BELT',sx0+70000*z*.7,sy0-70000*z*.7);c.fillText('OORT CLOUD ›  180,000+ u',sx0+130000*z*.7,sy0-130000*z*.7)}
 for(const e of localEnts()){if(!mapVisible(e))continue;const[x,y]=w2s(e.pos.x,e.pos.z);if(x<20||x>W-20||y<20||y>H-20)continue;
  const rad=e.isBody&&e!==bhE?clamp(e.R*z,3,16):4.5;
  if(e===bhE){c.fillStyle='#000';c.beginPath();c.arc(x,y,9,0,TAU);c.fill();c.strokeStyle='#ff9a3a';c.lineWidth=2;c.beginPath();c.ellipse(x,y,16,5,.3,0,TAU);c.stroke();c.lineWidth=1}
  else{c.fillStyle=e.cat==='lost'?(S.collected[e.id]?'#8fe3a6':'#ffb04a'):(e.color||'#8cf');c.beginPath();c.arc(x,y,rad,0,TAU);c.fill();
   if(e.id===S.target){c.strokeStyle='#ffd27a';c.lineWidth=2;c.strokeRect(x-rad-5,y-rad-5,rad*2+10,rad*2+10);c.lineWidth=1}}
  if(e.cat==='planet'&&!e.orbit?.parent||e.cat==='star'||e===bhE||MAP.sel===e||z>.02||MAP.match.includes(e)){c.fillStyle=MAP.match.includes(e)?'#ffd27a':'#d8cfba';c.font='11px "Barlow Condensed"';c.textAlign='left';c.textBaseline='middle';c.fillText(e.name.toUpperCase(),x+rad+7,y)}
  MAP.hit.push([e,x,y])}
 const[px,py]=w2s(S.pos.x,S.pos.z);c.fillStyle='#fff';c.beginPath();c.arc(px,py,3.5,0,TAU);c.fill();c.strokeStyle='#ffb04a';c.beginPath();c.arc(px,py,8+Math.sin(t*4)*2,0,TAU);c.stroke();
 c.fillStyle='#8a826e';c.font='11px "IBM Plex Mono"';c.textAlign='right';c.fillText(`SCALE: 100 px = ${fmt(100/z)} u`,W-14,H-12)}
function drawGalaxy(c,W,H,t){
 galStars();const z=MAP.gview.zoom,st=MAP.stars;c.globalCompositeOperation='lighter';
 const[cx,cy]=g2s(0,0);const gr=c.createRadialGradient(cx,cy,0,cx,cy,5000*z);gr.addColorStop(0,'rgba(255,200,120,.5)');gr.addColorStop(1,'rgba(255,160,60,0)');c.fillStyle=gr;c.fillRect(cx-5000*z,cy-5000*z,10000*z,10000*z);
 for(let i=0;i<st.length;i+=3){const[x,y]=g2s(st[i],st[i+1]);if(x<0||y<0||x>W||y>H)continue;const b=st[i+2];c.fillStyle=`rgba(${b>.85?255:200},${b>.85?220:210},${b>.85?170:255},${b*.55})`;c.fillRect(x,y,1.4,1.4)}
 c.globalCompositeOperation='source-over';
 const tan=Math.tan(12*D2R);c.font='11px "Barlow Condensed"';c.textAlign='left';
 (MAP.arms||[]).forEach((a,i)=>{const th=[.9,-.55,-1.0,-1.25][i]||0,rr=a[1]*Math.exp(th*tan),[x,y]=g2s(Math.cos(th)*rr,Math.sin(th)*rr);c.fillStyle='rgba(255,190,120,.55)';c.fillText(a[0]+' ARM',x+6,y)});
 {const[x,y]=g2s(26670*.97,0);c.fillStyle='rgba(255,190,120,.45)';c.fillText('ORION SPUR',x-20,y+22)}
 c.strokeStyle='rgba(255,190,120,.12)';c.beginPath();c.arc(cx,cy,52000*z,0,TAU);c.stroke();c.fillStyle='#6d6552';c.font='10px "IBM Plex Mono"';c.fillText('~100,000 LY ACROSS · ~200 BILLION STARS · SCHEMATIC',14,H-14);
 c.fillText('1 ly ≈ 9.46 trillion km · Hyperdrive: thousands of ly/s',14,H-30);
 for(const k in LOC){const L=LOC[k],[x,y]=g2s(L.gx,L.gy);const here=k===S.loc;
  c.fillStyle=k==='sgra'?'#000':here?'#fff':'#ffb04a';c.beginPath();c.arc(x,y,k==='sgra'?8:5,0,TAU);c.fill();c.strokeStyle=k==='sgra'?'#ff9a3a':'#ffb04a';c.lineWidth=here?2:1;c.beginPath();c.arc(x,y,k==='sgra'?14:9+(here?Math.sin(t*4)*2:0),0,TAU);c.stroke();c.lineWidth=1;
  c.fillStyle='#efe6d2';c.font='12px "Barlow Condensed"';c.textAlign='left';c.fillText(L.name,x+16,y+4);if(k!==S.loc){c.fillStyle='#8a826e';c.font='10px "IBM Plex Mono"';c.fillText(fmt(lyDist(S.loc,k))+' ly · '+hyperCost(k)+'% fuel',x+16,y+17)}
  MAP.hit.push([{id:k,name:L.name,gal:true},x,y])}
 if(S.hyper){const[x,y]=g2s(S.gpos[0],S.gpos[1]);c.fillStyle='#fff';c.beginPath();c.arc(x,y,4,0,TAU);c.fill();c.strokeStyle='#7fd4e8';c.setLineDash([5,5]);const[fx,fy]=g2s(S.hyper.from[0],S.hyper.from[1]),[tx,ty]=g2s(S.hyper.dest[0],S.hyper.dest[1]);c.beginPath();c.moveTo(fx,fy);c.lineTo(tx,ty);c.stroke();c.setLineDash([])}
}
if(mapCv)mapCv.addEventListener('mousedown',e=>{const v=MAP.mode==='local'?MAP.view:MAP.gview;MAP.drag={x:e.clientX,y:e.clientY,a:v.cx,b:MAP.mode==='local'?v.cz:v.cy,moved:false};const pp=$('mapPop');if(pp)pp.classList.add('gone')});
addEventListener('mousemove',e=>{const d=MAP.drag;if(!d)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;if(Math.hypot(dx,dy)>4)d.moved=true;if(d.moved){const v=MAP.mode==='local'?MAP.view:MAP.gview;v.cx=d.a-dx/v.zoom;if(MAP.mode==='local')v.cz=d.b-dy/v.zoom;else v.cy=d.b-dy/v.zoom}});
addEventListener('mouseup',e=>{const d=MAP.drag;MAP.drag=null;if(!d||d.moved||S.ui!=='map')return;mapPick(e.clientX,e.clientY)});
function mapPick(cx,cy){if(!mapCv)return;const r=mapCv.getBoundingClientRect(),mx=cx-r.left,my=cy-r.top;let best=null,bd=18;for(const[en,x,y]of MAP.hit){const dd=Math.hypot(x-mx,y-my);if(dd<bd){bd=dd;best=en}}if(best)mapPopup(best,cx,cy)}
if(mapCv)mapCv.addEventListener('wheel',e=>{e.preventDefault();const v=MAP.mode==='local'?MAP.view:MAP.gview,r=mapCv.getBoundingClientRect(),mx=e.clientX-r.left-r.width/2,my=e.clientY-r.top-r.height/2,old=v.zoom,nz=clamp(old*(e.deltaY>0?.85:1.18),MAP.mode==='local'?(TS?2e-9:.00002):.0005,MAP.mode==='local'?3:.05);
 v.cx+=mx/old-mx/nz;if(MAP.mode==='local')v.cz+=my/old-my/nz;else v.cy+=my/old-my/nz;v.zoom=nz},{passive:false});
function mapPopup(e,x,y){
 const p=$('mapPop');if(!p)return;MAP.sel=e;
 if(e.gal){const here=e.id===S.loc;p.innerHTML=`<div class="pt">${e.name}</div><small>${here?'YOU ARE HERE':fmt(lyDist(S.loc,e.id))+' LIGHT-YEARS · '+hyperCost(e.id)+'% FUEL'}</small>${here?'':'<button class="key sm amb" id="mpH">Hyperdrive</button>'}<button class="key sm" id="mpI">Info</button>`;
  setTimeout(()=>{const h=$('mpH');if(h)h.onclick=()=>{p.classList.add('gone');startHyper(e.id)};const ii=$('mpI');if(ii)ii.onclick=()=>{p.classList.add('gone');const id={sol:'sun',sgra:'sgra',orion:'m42',carina:'carina',eagle:'eagle'}[e.id];if(byId[id])openTablet(byId[id])}},0)}
 else{const here=e.loc===S.loc;p.innerHTML=`<div class="pt">${dName(e)}</div><small>DIST ${fmt(S.pos.distanceTo(e.pos))} u</small><button class="key sm" id="mpT">Set target</button><button class="key sm amb" id="mpW">Warp (${warpCost(e)}%)</button><button class="key sm" id="mpI">Show info</button>`;
  setTimeout(()=>{const t1=$('mpT');if(t1)t1.onclick=()=>{setTarget(e);p.classList.add('gone')};const w1=$('mpW');if(w1)w1.onclick=()=>{p.classList.add('gone');startWarp(e)};const i1=$('mpI');if(i1)i1.onclick=()=>{p.classList.add('gone');openTablet(e)}},0)}
 p.style.left=Math.min(x+8,innerWidth-230)+'px';p.style.top=Math.min(y+8,innerHeight-190)+'px';p.classList.remove('gone');AUD.blip()}
document.querySelectorAll('#mapFilters [data-f]').forEach(b=>b.onclick=()=>{MAP.filter=b.dataset.f;document.querySelectorAll('#mapFilters [data-f]').forEach(x=>x.classList.toggle('on',x===b));AUD.click()});
const _mapSearch=$('mapSearch');if(_mapSearch)_mapSearch.addEventListener('input',()=>{const q=$('mapSearch').value.trim().toLowerCase();MAP.match=q?localEnts().filter(e=>e.name.toLowerCase().includes(q)||e.id.includes(q)):[];if(MAP.match.length===1){const e=MAP.match[0];MAP.view.cx=e.pos.x;MAP.view.cz=e.pos.z;MAP.view.zoom=Math.max(MAP.view.zoom,.03)}});
const _mapFit=$('mapFit');if(_mapFit)_mapFit.onclick=mapFit;const _mapClose=$('mapClose');if(_mapClose)_mapClose.onclick=closeMap;const _mapModeL=$('mapModeL');if(_mapModeL)_mapModeL.onclick=()=>setMapMode('local');const _mapModeG=$('mapModeG');if(_mapModeG)_mapModeG.onclick=()=>setMapMode('gal');
const _mapLive=$('mapLive');if(_mapLive)_mapLive.onclick=()=>{S.mapLive=!S.mapLive;$('mapLive').textContent='Live: '+(S.mapLive?'on':'off');$('mapLive').classList.toggle('on',S.mapLive)};
function setMapMode(m){MAP.mode=m;const a=$('mapModeL');if(a)a.classList.toggle('on',m==='local');const b=$('mapModeG');if(b)b.classList.toggle('on',m==='gal');const c=$('mapFilters');if(c)c.style.display=m==='local'?'':'none';const d=$('mapSearch');if(d)d.style.display=m==='local'?'':'none';
 const h=$('mapHint');if(h)h.textContent=m==='local'?'Drag = pan · Wheel = zoom · Click a dot for options · Paused unless LIVE':'Click a destination to hyperdrive · Drag = pan · Wheel = zoom · Positions are real, spiral arms schematic';mapFit();const pp=$('mapPop');if(pp)pp.classList.add('gone')}
function openMap(ent,mode){S.tutMap=1;setUI('map');mapResize();setMapMode(mode||(S.loc==='sol'?'local':'local'));if(ent&&ent.pos){MAP.view.cx=ent.pos.x;MAP.view.cz=ent.pos.z;MAP.view.zoom=ent.surface?.6:.04}AUD.open()}
function closeMap(){setUI('play');const pp=$('mapPop');if(pp)pp.classList.add('gone')}
const _bMap=$('bMap');if(_bMap)_bMap.onclick=()=>{if(S.ui==='play')openMap()};const _bWarp=$('bWarp');if(_bWarp)_bWarp.onclick=()=>{if(S.ui==='play')openDest('warp')};const _bHyper=$('bHyper');if(_bHyper)_bHyper.onclick=()=>{if(S.ui==='play')openDest('hyper')};const _bCam=$('bCam');if(_bCam)_bCam.onclick=cycleCam;

/* ---------- TABLET / DESTINATIONS ---------- */
function openTablet(e){
 if(!e)return;S.tabletEnt=e;const inf=DB[e.id]||{type:'Object',status:'—',what:'No data on file.'},rows=[];
 for(const[k,f]of ROWS){if(inf[f])rows.push(`<div class="row"><b>${k}</b><span>${f==='status'&&e.cat==='lost'?(S.collected[e.id]?'<span style="color:var(--ok)">RECOVERED ✔</span> — ':'')+inf.status:inf[f]}</span></div>`)}
 rows.push(`<div class="row"><b>DISTANCE</b><span id="tbDist"></span></div>`);
 const sec=(t,v)=>v?`<h4>${t}</h4><p>${v}</p>`:'';
 const tt=$('tabTitle');if(tt)tt.textContent=dName(e);const tb=$('tabBody');if(tb){tb.innerHTML=rows.join('')+sec('WHAT HAPPENED',inf.what)+sec('WHY IT MATTERS',inf.why)+sec('FUN FACT',inf.fun)+'<div class="src">SOURCE · NASA SOLAR SYSTEM EXPLORATION · NASA PLANETARY FACT SHEETS · ESA · ESO · EHT</div>';tb.scrollTop=0}tabDist();const t1=$('tbTarget');if(t1)t1.textContent=S.target===e.id?'Target set ✔':'Set target';
 const t2=$('tbGo');if(t2)t2.textContent=e.loc!==S.loc?'Hyperdrive ('+hyperCost(e.loc)+'%)':'Warp ('+warpCost(e)+'%)';
 const tab=$('tablet');if(tab)tab.classList.remove('gone');AUD.open();unlockMouse();updateMobileVisibility()}
function tabDist(){const e=S.tabletEnt,el=$('tbDist');if(e&&el)el.textContent=e.loc===S.loc?fmt(S.pos.distanceTo(e.pos))+' u':'In '+LOC[e.loc].name+' · '+fmt(lyDist(S.loc,e.loc))+' ly'}
function closeTablet(relock){if(!S.tabletEnt)return;const t=$('tablet');if(t)t.classList.add('gone');S.tabletEnt=null;AUD.shut();updateMobileVisibility();if(relock!==false&&S.ui==='play'&&!S.cursor&&!S.side&&!isTouch){}}
function setTarget(e){S.target=e.id;toast('TARGET SET: '+dName(e).toUpperCase());AUD.blip()}
const _tbClose=$('tbClose');if(_tbClose)_tbClose.onclick=()=>closeTablet();const _tbTarget=$('tbTarget');if(_tbTarget)_tbTarget.onclick=()=>{if(S.tabletEnt){setTarget(S.tabletEnt);$('tbTarget').textContent='Target set ✔'}};
const _tbGo=$('tbGo');if(_tbGo)_tbGo.onclick=()=>{const e=S.tabletEnt;if(e){closeTablet(false);if(S.ui==='map')closeMap();startWarp(e)}};
const _tbMap=$('tbMap');if(_tbMap)_tbMap.onclick=()=>{const e=S.tabletEnt;if(!e)return;closeTablet(false);if(e.loc===S.loc)openMap(e,'local');else openMap(null,'gal')};
function openDest(kind){
 setUI('dest');const dt=$('destT');if(dt)dt.textContent=kind==='warp'?'SHORT-RANGE WARP':'INTERSTELLAR HYPERDRIVE';
 const ds=$('destSub');if(ds)ds.textContent=kind==='warp'?`COST ${warpCost({})}% FUEL · 3s COOLDOWN · FUEL ${Math.round(S.fuel)}%${S.warpCd>0?' · COOLING '+S.warpCd.toFixed(1)+'s':''}`:`HYPERDRIVE · HYPER CHARGE ${Math.round(S.hfuel)}%${S.hyperCd>0?' · COOLING '+Math.ceil(S.hyperCd)+'s':' · READY'}`;
 let h='';
 if(kind==='warp'){const gr=[['PLANETS & MOONS',e=>e.isBody&&e.cat==='planet'],['CRAFT & STATIONS',e=>e.cat==='craft'],['LOST MACHINES',e=>e.cat==='lost']];
  gr.forEach(([t,fn])=>{const l=localEnts().filter(e=>fn(e)&&e.id!=='sun');if(l.length)h+=`<h3>${t}</h3><div class="dgrid">`+l.map(e=>`<button class="key" data-w="${e.id}">${e.name}<span>${warpCost(e)}%</span></button>`).join('')+'</div>'});
  if(S.loc==='sgra')h+=`<h3>DEEP</h3><div class="dgrid"><button class="key" data-w="sgra">Sagittarius A*<span>50%</span></button></div>`;
  h+=`<p style="margin-top:14px;color:var(--dim);letter-spacing:1px">Need to leave this region? Use the hyperdrive (H).</p>`}
 else{h+='<h3>DESTINATIONS</h3><div class="dgrid">'+Object.keys(LOC).filter(k=>k!==S.loc).map(k=>`<button class="key" data-h="${k}">${LOC[k].name}<span>${fmt(lyDist(S.loc,k))} ly · ${hyperCost(k)}%</span></button>`).join('')+'</div><p style="margin-top:14px;color:var(--dim);letter-spacing:1px">The hyperdrive cannot be used while landed, or within 2,500 u of the event horizon. Nebulae are rich in hydrogen: your ramscoop refuels you there.</p>'}
 const db=$('destBody');if(db){db.innerHTML=h;db.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>startWarp(byId[b.dataset.w]));db.querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>startHyper(b.dataset.h))}AUD.open()}
function closeDest(){setUI('play')}const _destClose=$('destClose');if(_destClose)_destClose.onclick=closeDest;

/* ---------- PHOTO MODE ---------- */
function enterPhoto(){if(S.ui!=='play'||S.hyper)return;S.photo=true;S.pcam.pos.copy(camera.position);S.pcam.quat.copy(camera.quaternion);const h=$('hud');if(h)h.classList.add('gone');const b=$('btnSide');if(b)b.classList.add('gone');toggleSide(false);toast('PHOTO MODE · WASD fly · Shift fast · C capture · T time-lapse · K exit','cyan');updateMobileVisibility()}
function exitPhoto(){S.photo=false;S.lapse=1;const h=$('hud');if(h)h.classList.remove('gone');const b=$('btnSide');if(b)b.classList.remove('gone');updateMobileVisibility()}
