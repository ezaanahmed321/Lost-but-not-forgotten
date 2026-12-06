/* ===== v10 pack ===== */
const V10=()=>settings.v10||(settings.v10={});
const v10css=document.createElement('style');v10css.textContent=`
:focus-visible{outline:2px solid #ffb347!important;outline-offset:2px}
#btnV10{position:absolute;right:18px;top:178px;letter-spacing:1.5px}
#v10p{position:fixed;inset:0;z-index:60;background:#000b;display:none;align-items:center;justify-content:center}
#v10p.open{display:flex}
#v10p .box{background:#0a1018;border:1px solid #2a4560;border-radius:8px;max-width:620px;width:92vw;max-height:86vh;overflow:auto;padding:16px 18px;color:#cfe;font:13px/1.5 system-ui,sans-serif}
#v10p h3{margin:0 0 8px;letter-spacing:.2em;font:700 14px monospace;color:#8fe8ff}
#v10p .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:6px;margin:8px 0}
#v10p pre{white-space:pre-wrap;font:12px/1.5 monospace;color:#bde}
#v10tg,#v10cap,#v10tm,#v10mk{position:fixed;z-index:11;pointer-events:none;font:700 12px monospace;color:#8fe8ff;text-shadow:0 0 6px #000}
#v10tg{left:14px;top:72px;display:none;white-space:pre}
#v10cap{left:50%;bottom:90px;transform:translateX(-50%);display:none;background:#000a;padding:3px 10px;border-radius:4px;color:#fff}
#v10tm{right:10px;bottom:6px;display:none}
.v10mk{position:fixed;z-index:9;pointer-events:none;font:700 16px monospace;transform:translate(-50%,-50%);display:none;text-shadow:0 0 6px #000}
body.quiet #hud,body.quiet #rail,body.quiet #stats,body.quiet #alertBox,body.quiet #crosshair,body.quiet #mobCtl,body.quiet #v10tg,body.quiet .v10mk,body.quiet #toasts{display:none!important}
body.gfxlow #grain{display:none}
body.subbg #subs .ln{background:#000b;padding:4px 10px;border-radius:4px}
body.subbg #subs .who{color:#ffd27a}
`;document.head.appendChild(v10css);

safe('v10gfx',()=>{ // cap pixel ratio by screen area (A24)
  const px=innerWidth*innerHeight;for(const k in GFX){const lim=Math.sqrt(9e6/Math.max(1,px));GFX[k].pr=Math.max(.75,Math.min(GFX[k].pr,lim))}});
safe('v10binds',()=>{ // more rebindable actions (A9)
  for(const a of [['KeyN','Leave seat (EVA)'],['KeyO','Orbit lock'],['KeyV','Stats panel'],['KeyK','Photo mode'],['KeyI','Plant flag']])if(!BIND_ACT.some(x=>x[0]===a[0]))BIND_ACT.push(a);rebuildKeymap()});
safe('v10aria',()=>{for(const id of ['toasts','subs','alertBox']){const e=$(id);if(e){e.setAttribute('aria-live','polite');e.setAttribute('role','status')}}});

/* error log (J175) */
const V10ERR=[];addEventListener('error',e=>V10ERR.push(new Date().toISOString()+' '+e.message+' '+(e.filename||'')+':'+(e.lineno||'')));addEventListener('unhandledrejection',e=>V10ERR.push(new Date().toISOString()+' promise '+(e.reason&&e.reason.message||e.reason)));
function v10dl(name,text,type){const b=new Blob([text],{type:type||'text/plain'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{a.remove();URL.revokeObjectURL(a.href)},500)}

/* subtitle log (H131) */
const V10SUB=[];
safe('v10subs',()=>{const o=subs;subs=function(lines){try{for(const l of lines)V10SUB.push(Math.floor(S.playTime/60)+'m  '+l[0]+': '+String(l[1]).replace(/<[^>]*>/g,''));if(V10SUB.length>200)V10SUB.splice(0,50)}catch(e){logErr(e)}return o(lines)}});

/* sound captions (H132) + beep fallback voice (H126) */
const v10cap=mk('div','',null,document.body);v10cap.id='v10cap';let capT=0;
safe('v10aud',()=>{
  const cap={thud:'[impact]',alarm:'[alarm]',chime:'[chime]',fanfare:'[fanfare]',clunk:'[clunk]',whoosh:'[whoosh]',thump:'[thump]'};
  for(const k in cap){const o=AUD[k];if(typeof o!=='function')continue;AUD[k]=function(...a){if(V10().caps){v10cap.textContent=cap[k];v10cap.style.display='block';capT=1.4}return o.apply(this,a)}}
  const ov=VO.say;VO.say=function(t,w,d,f){if(!('speechSynthesis' in window)&&settings.vo){try{AUD.beep(520);setTimeout(()=>AUD.beep(440),160)}catch(e){logErr(e)}}return ov.call(this,t,w,d,f)};
  // ducking (H124): lower master while Houston speaks
  let base=null;every(250,()=>{try{const g=AUD.master&&AUD.master.gain;if(!g||!('speechSynthesis' in window))return;const sp=speechSynthesis.speaking;
    if(sp&&base==null){base=g.value;g.setTargetAtTime(base*.5,AUD.ctx.currentTime,.1)}else if(!sp&&base!=null){g.setTargetAtTime(base,AUD.ctx.currentTime,.3);base=null}}catch(e){logErr(e)}},true)});

/* next-step hint (F105/I135) */
function v10hint(){
  if(!S.started)return 'Start a mission from the title screen.';
  const m=MBY[S.track];
  if(S.fuel<15)return 'Fuel is low. Slow down, then head for Earth or any station marked REFUEL.';
  if(S.hull<30)return 'Hull is badly damaged. Avoid rocks and steep entries. Earth repairs your ship.';
  if(m&&!S.mdone[m.id]){const st=S.mobj[m.id]||{},o=m.obj.find(x=>!st[x.id]);if(o)return 'Objective for "'+m.title+'": '+String(o.t).replace(/<[^>]*>/g,'')+(o.tgt?'  Open the map (M) and set it as your target.':'')}
  return 'Open the side menu (B) and choose a mission to track next.'}
const V10RANKS=['ROOKIE','SPOTTER','TRACKER','RECOVERER','CURATOR','ARCHIVIST'];
function v10rank(){const n=LOSTIDS.filter(i=>S.collected[i]).length,f=n/LOSTIDS.length;const i=n===0?0:f>=1?5:f>=.7?4:f>=.45?3:f>=.2?2:1;return{n,name:V10RANKS[i]}}
function v10summary(){const r=v10rank();return 'LOST BUT NOT FORGOTTEN · Recovery Pilot\nRank: '+r.name+'\nMachines recovered: '+r.n+'/'+LOSTIDS.length+'\nScore: '+fmt(S.score)+'\nTime: '+Math.floor(S.playTime/60)+'m'}

/* speedrun splits (F101) */
safe('v10split',()=>{every(2000,()=>{if(!S.started)return;const sp=S.stat.splits||(S.stat.splits={});for(const id in S.mdone)if(S.mdone[id]&&sp[id]==null)sp[id]=Math.floor(S.playTime)})});
const v10tm=mk('div','',null,document.body);v10tm.id='v10tm';

/* HUD overlays: target panel (I141), prograde markers (I140) */
const v10tg=mk('div','',null,document.body);v10tg.id='v10tg';
const mkPro=mk('div','v10mk','◎',document.body),mkRet=mk('div','v10mk','⊗',document.body);mkPro.style.color='#7dff7d';mkRet.style.color='#ff8a5a';
const _pv=new THREE.Vector3(),_pd=new THREE.Vector3();
function v10mark(el,dir){_pv.copy(camera.position).addScaledVector(dir,1000).project(camera);if(_pv.z>1||Math.abs(_pv.x)>1||Math.abs(_pv.y)>1){el.style.display='none';return}el.style.display='block';el.style.left=((_pv.x+1)/2*innerWidth)+'px';el.style.top=((1-_pv.y)/2*innerHeight)+'px'}
let v10fpsN=0,v10fpsT=performance.now(),v10lowT=0,v10fpsEl=null;
function v10tick(){
  requestAnimationFrame(v10tick);
  try{
    if(capT>0){capT-=.016;if(capT<=0)v10cap.style.display='none'}
    const on=S.started&&S.ui==='play'&&!S.photo&&!document.body.classList.contains('quiet');
    // target panel
    const e=on&&V10().tg!==false&&S.target?byId[S.target]:null;
    if(e&&e.pos){const d=S.pos.distanceTo(e.pos);_rv.copy(S.vel);if(e.vel)_rv.sub(e.vel);const rv=_rv.length();_pd.subVectors(e.pos,S.pos).normalize();const cl=_pd.dot(_rv);
      v10tg.textContent='TARGET  '+(e.name||S.target).toUpperCase()+'\nRANGE   '+fmt(Math.round(d))+' u\nREL VEL '+rv.toFixed(1)+' u/s\nCLOSING '+cl.toFixed(1)+' u/s\nETA     '+(cl>1?Math.round(d/cl)+' s':'—')+(TS?'\nSUN     '+(S.pos.length()/AU_U).toFixed(2)+' AU':'');v10tg.style.display='block'}else v10tg.style.display='none';
    // prograde / retrograde
    if(on&&V10().pro!==false&&!S.landed&&S.vel.length()>2){_pd.copy(S.vel);if(S.refVel)_pd.sub(S.refVel);if(_pd.length()>2){_pd.normalize();v10mark(mkPro,_pd);_pd.negate();v10mark(mkRet,_pd)}else{mkPro.style.display=mkRet.style.display='none'}}else{mkPro.style.display=mkRet.style.display='none'}
    // timer
    if(V10().timer&&S.started){const t=Math.floor(S.playTime),sp=S.stat.splits||{},last=Object.values(sp).sort((a,b)=>b-a)[0];v10tm.textContent=String(Math.floor(t/3600)).padStart(2,'0')+':'+String(Math.floor(t/60)%60).padStart(2,'0')+':'+String(t%60).padStart(2,'0')+(last!=null?'  last split '+Math.floor(last/60)+'m':'');v10tm.style.display='block'}else v10tm.style.display='none';
    // fps + auto quality fallback (B23/B28)
    v10fpsN++;const now=performance.now();if(now-v10fpsT>=500){const f=v10fpsN*1000/(now-v10fpsT);v10fpsN=0;v10fpsT=now;
    }
  }catch(e){logErr(e)}}
requestAnimationFrame(v10tick);
addEventListener('keydown',e=>{if(e.code==='F3'){e.preventDefault();settings.fps=!settings.fps;saveSettings()}});

/* autosave on hide (kept from first pass) */
safe('v10auto',()=>{const auto=()=>{try{if(S.started&&S.ui==='play')saveGame(true)}catch(e){logErr(e)}};document.addEventListener('visibilitychange',()=>{if(document.hidden)auto()});addEventListener('pagehide',auto)});

/* IndexedDB mirror of saves (J153) */
const V10IDB=(()=>{const open=()=>new Promise((res,rej)=>{try{const r=indexedDB.open('lbnf10',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}});
  return{put:async(k,v)=>{const d=await open();d.transaction('kv','readwrite').objectStore('kv').put(v,k)},del:async k=>{const d=await open();d.transaction('kv','readwrite').objectStore('kv').delete(k)},
   all:async()=>{const d=await open();return new Promise(res=>{const o={},rq=d.transaction('kv').objectStore('kv').openCursor();rq.onsuccess=()=>{const c=rq.result;if(c){o[c.key]=c.value;c.continue()}else res(o)};rq.onerror=()=>res(o)})}}})();
const v10keys=()=>{const o=[];try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^lbnf_/.test(k))o.push(k)}}catch(e){logErr(e)}return o};
safe('v10idb',()=>{
  const mirror=()=>{try{for(const k of v10keys())if(/^lbnf_recovery/.test(k))V10IDB.put(k,localStorage.getItem(k)).catch(()=>{})}catch(e){logErr(e)}};
  every(20000,mirror,true);addEventListener('pagehide',mirror);
  V10IDB.all().then(o=>{let n=0;for(const k in o){try{if(localStorage.getItem(k)==null&&!v10keys().some(x=>/^lbnf_recovery/.test(x))){localStorage.setItem(k,o[k]);n++}}catch(e){logErr(e)}}if(n){try{refreshSlots()}catch(e){logErr(e)}toast('SAVES RESTORED FROM BACKUP COPY','good')}}).catch(()=>{})});

/* backup export / import (J154/J155) */
async function v10export(){const o={v:1,t:Date.now(),data:{}};for(const k of v10keys())o.data[k]=localStorage.getItem(k);const txt=JSON.stringify(o),name='lbnf-backup-'+new Date().toISOString().slice(0,10)+'.json';
  try{if(window.showSaveFilePicker){const h=await showSaveFilePicker({suggestedName:name,types:[{description:'JSON',accept:{'application/json':['.json']}}]});const w=await h.createWritable();await w.write(txt);await w.close()}else v10dl(name,txt,'application/json')}catch(e){if(e&&e.name==='AbortError')return;v10dl(name,txt,'application/json')}
  V10().lastBackup=Date.now();saveSettings();toast('BACKUP SAVED','good')}
function v10import(){const i=document.createElement('input');i.type='file';i.accept='.json,application/json';i.onchange=async()=>{try{const o=JSON.parse(await i.files[0].text());if(!o||!o.data||typeof o.data!=='object')throw 0;uiConfirm('Restore this backup?\nIt replaces saves with the same names.',()=>{for(const k in o.data)if(/^lbnf_/.test(k)&&typeof o.data[k]==='string')localStorage.setItem(k,o.data[k]);toast('BACKUP RESTORED · RELOADING','good');setTimeout(()=>location.reload(),800)})}catch(e){toast('NOT A VALID BACKUP FILE','warn')}};i.click()}
safe('v10remind',()=>{every(60000,()=>{if(S.started&&S.ui==='play'&&Date.now()-(V10().lastBackup||V10().first||(V10().first=Date.now()))>2*3600e3){V10().lastBackup=Date.now();saveSettings();toast('TIP: DOWNLOAD A BACKUP · F2 → EXPORT SAVES','cyan')}})});

/* debug console (K170), behind a flag */
function v10debug(){
  const q=prompt('DEBUG  commands: fuel N · hull N · score N · target ID · tp ID · complete MID · timescale N · hyper','');if(!q)return;const[a,b]=q.trim().split(/\s+/);const n=parseFloat(b);
  try{
    if(a==='fuel')S.fuel=S.hfuel=n;else if(a==='hull')S.hull=n;else if(a==='score')S.score=n;
    else if(a==='target'){if(!byId[b])throw'no such id';S.target=b}
    else if(a==='tp'){const e=byId[b];if(!e)throw'no such id';S.pos.copy(e.pos).add(new THREE.Vector3(1,0,0).multiplyScalar((e.R||50)*3+200));S.vel.copy(e.vel||new THREE.Vector3())}
    else if(a==='complete'){const m=MBY[b];if(!m)throw'no such mission';missionDone(m)}
    else if(a==='timescale')S.timeScale=n||1;
    else throw'unknown command';
    toast('DEBUG OK','good')}catch(e){toast('DEBUG: '+e,'warn')}}

/* data audit (K168) */
safe('v10audit',()=>{setTimeout(()=>{const bad=[];for(const id of LOSTIDS){if(!byId[id])bad.push('no entity '+id);if(!LASTSIG[id])bad.push('no LASTSIG '+id)}
  for(const m of MISSIONS)for(const o of m.obj)if(typeof o.tgt==='string'&&!byId[o.tgt])bad.push(m.id+' target '+o.tgt);
  if(bad.length)console.warn('[v10 audit]',bad);else console.info('[v10 audit] ok')},5000)});

/* panel */
const v10p=mk('div','','<div class="box"><h3 id="v10h"></h3><div id="v10b"></div><div style="margin-top:10px"><button class="key sm" id="v10x">CLOSE</button></div></div>',document.body);v10p.id='v10p';
function v10show(title,html){$('v10h').textContent=title;$('v10b').innerHTML=html;v10p.classList.add('open');try{unlockMouse()}catch(e){logErr(e)}$('v10x').focus()}
function v10close(){v10p.classList.remove('open')}
$('v10x').onclick=v10close;v10p.addEventListener('mousedown',e=>{if(e.target===v10p)v10close()});
function v10menu(){
  const r=v10rank(),o=V10();
  v10show('PILOT TOOLS','<div>Rank: <b>'+r.name+'</b> · '+r.n+'/'+LOSTIDS.length+' machines recovered</div><div class="grid" id="v10g"></div>');
  const g=$('v10g');
  const B=(t,f,tt)=>{const b=mk('button','key sm',t,g);if(tt)b.title=tt;b.onclick=()=>{try{AUD.click()}catch(e){logErr(e)}f(b)};return b};
  const T=(label,key,def,cb)=>{const cur=()=>(o[key]==null?def:o[key]);B(label+': '+(cur()?'ON':'OFF'),b=>{o[key]=!cur();saveSettings();b.textContent=label+': '+(cur()?'ON':'OFF');cb&&cb(cur())})};
  B('NEXT-STEP HINT',()=>{v10close();subs([['HOUSTON',v10hint()]])});
  B('HOW TO PLAY',v10how);
  B('SUBTITLE LOG',()=>v10show('SUBTITLE LOG','<pre>'+(V10SUB.slice(-60).join('\n')||'Nothing yet.').replace(/</g,'&lt;')+'</pre>'));
  B('MISSION SPLITS',()=>{const sp=S.stat.splits||{};v10show('MISSION SPLITS','<pre>'+(Object.keys(sp).map(id=>(MBY[id]?MBY[id].title:id)+'  '+Math.floor(sp[id]/60)+'m '+(sp[id]%60)+'s').join('\n')||'No missions finished yet.')+'</pre>')});
  B('COPY SUMMARY',()=>{const t=v10summary();try{navigator.clipboard.writeText(t).then(()=>toast('SUMMARY COPIED','good'))}catch(e){v10show('SUMMARY','<pre>'+t+'</pre>')}});
  B('EXPORT SAVES',v10export);B('IMPORT SAVES',v10import);
  B('DOWNLOAD ERROR LOG',()=>v10dl('lbnf-log.txt',(V10ERR.join('\n')||'No errors recorded.')+'\n\nUA: '+navigator.userAgent));
  T('TARGET PANEL','tg',true);T('PROGRADE MARKERS','pro',true);T('SPEEDRUN TIMER','timer',false);T('SOUND CAPTIONS','caps',false);
  T('SUBTITLE BACKGROUND','subbg',false,v=>document.body.classList.toggle('subbg',v));
  T('AUTO LOWER GRAPHICS','auto',true);
  T('NIGHT VISION','nv',false,v=>{canvas.style.filter=v?'grayscale(1) sepia(1) hue-rotate(55deg) saturate(3) brightness(1.5)':''});
  T('LARGE TOUCH BUTTONS','big',false,v=>{const t=tc();t.btn=v?1.3:1;applyTouch()});
  B('SCALE LADDER',v10scale);B('DAILY CHALLENGE',v10dailyUI);T('RADIO PING','ping',false);T('CO-PILOT CHATTER','chat',true);T('PAUSE ON FOCUS LOSS','blur',true);
  T('DEBUG CONSOLE','debug',false);
  if(o.debug)B('RUN DEBUG COMMAND',()=>{v10close();v10debug()});
  B('QUIET MODE (F4)',()=>{v10close();document.body.classList.toggle('quiet')});
}
function v10how(){v10show('HOW TO PLAY',`<pre>GOAL   Find and recover the machines we lost, then bring them home.
FLY    W/S thrust · A/D strafe · Space up · F down · Shift boost · X full stop · Q roll
LOOK   Drag with the mouse · Tab frees the cursor
TARGET Open the map (M), pick a world or machine, set it as target. G engages the autopilot.
HUD    Green ◎ = prograde (where you are going). Orange ⊗ = retrograde (burn here to slow down).
       The target panel shows range, relative speed, closing speed and ETA.
ORBIT  O locks a circular orbit around the nearest world at your current distance.
LAND   Slow down, point the nose away from the surface, touch down gently.
EVA    N leaves the seat on large worlds. E interacts. I plants a flag.
SAVES  The game saves to your browser, and mirrors saves to a second store. F2 → EXPORT SAVES for a file.
KEYS   F2 pilot tools · F3 FPS · F4 quiet mode · Shift+R new game · B side menu

PRIVACY No data leaves your device unless you turn on multiplayer.
Facts come from NASA and ESA mission pages. Please verify anything you plan to quote.</pre>`)}
safe('v10ui',()=>{const hud=$('hud');if(hud){const b=mk('button','key sm','TOOLS',hud);b.id='btnV10';b.title='Pilot tools [F2]';b.onclick=v10menu}
  addEventListener('keydown',e=>{if(e.code==='F2'){e.preventDefault();v10p.classList.contains('open')?v10close():v10menu()}else if(e.code==='F4'){e.preventDefault();document.body.classList.toggle('quiet')}else if(e.code==='Escape'&&v10p.classList.contains('open')){v10close();e.stopImmediatePropagation()}},true);
  const o=V10();if(o.subbg)document.body.classList.add('subbg');if(o.nv)canvas.style.filter='grayscale(1) sepia(1) hue-rotate(55deg) saturate(3) brightness(1.5)'});


/* ===== v10 pack 2: smoothness and extras ===== */
const _rv=new THREE.Vector3(),_pq=new THREE.Quaternion(),_pv2=new THREE.Vector3();
safe('v10umw',()=>{ // skip matrix updates for hidden location groups (B13)
  let lgSet=null,lgN=-1;
  window.v10umw=function(){const ch=scene.children;if(lgN!==Object.keys(LG).length){lgSet=new Set(Object.values(LG));lgN=lgSet.size}
    for(let i=0;i<ch.length;i++){const c=ch[i];if(c.visible===false&&lgSet.has(c))continue;c.updateMatrixWorld()}}});
safe('v10terr',()=>{ // per-frame cache for terrain height lookups (B18)
  const og=TERR.gh;let cb=null,cx=NaN,cy=NaN,cz=NaN,qx=NaN,qy=NaN,qz=NaN,qw=NaN,cv=0;
  TERR.gh=function(b,P){const q=b&&b.rotQ;if(q&&b===cb&&P.x===cx&&P.y===cy&&P.z===cz&&q.x===qx&&q.y===qy&&q.z===qz&&q.w===qw)return cv;
    const v=og.call(this,b,P);if(q){cb=b;cx=P.x;cy=P.y;cz=P.z;qx=q.x;qy=q.y;qz=q.z;qw=q.w;cv=v}return v}});
safe('v10gfxlow',()=>{const og=applyGraphics;applyGraphics=function(){og.apply(this,arguments);document.body.classList.toggle('gfxlow',settings.gfx==='low'||settings.gfx==='med')}});
safe('v10small',()=>{if(settings.minHud===undefined&&innerHeight<430)document.body.classList.add('minhud');if(isTouch)document.body.classList.add('touchdev')});

/* radio ping that follows a lost machine you have targeted (F85) */
let pingT=0,pingLast=performance.now();
function v10ping(){
  const now=performance.now(),dt=Math.min(.1,(now-pingLast)/1000);pingLast=now;
  if(!V10().ping||!S.started||S.ui!=='play'||!AUD.ctx||!AUD.master||!S.target||!LOSTIDS.includes(S.target))return;
  const e=byId[S.target];if(!e||!e.pos||e.loc!==S.loc)return;pingT-=dt;if(pingT>0)return;
  const d=Math.max(20,S.pos.distanceTo(e.pos)),L=Math.log10(d);pingT=clamp(.15+(L-1.3)*.55,.15,3.5);
  _pv2.subVectors(e.pos,S.pos).applyQuaternion(_pq.copy(camera.quaternion).invert());const pan=clamp(_pv2.x/(_pv2.length()||1),-1,1);
  const ctx=AUD.ctx,t=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain(),p=ctx.createStereoPanner?ctx.createStereoPanner():null;
  o.type='sine';o.frequency.value=420+Math.max(0,320-L*60);const vol=.04+.12*clamp(1-L/5,0,1);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+.18);o.connect(g);
  if(p){p.pan.value=pan;g.connect(p);p.connect(AUD.master)}else g.connect(AUD.master);o.start(t);o.stop(t+.2)}
every(50,()=>{try{v10ping()}catch(e){logErr(e)}});

/* daily challenge (F100) */
function v10daily(){const bodies=ents.filter(e=>e.isBody&&e.loc==='sol'&&e.R>0&&e.name&&e!==earth&&e!==sunE),d=new Date(),k=d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();
  return{k,e:bodies.length?bodies[(Math.imul(k,2654435761)>>>0)%bodies.length]:null}}
let v10scan=0;
safe('v10dc',()=>{every(1000,()=>{if(!S.started||S.ui!=='play'||S.loc!=='sol'||S.hyper||S.warp){v10scan=0;return}const c=v10daily();if(!c.e||S.flags['dc'+c.k])return;
  if(S.pos.distanceTo(c.e.pos)<c.e.R*4+300){v10scan++;if(v10scan===1)toast('DAILY SURVEY STARTED · HOLD NEAR '+c.e.name.toUpperCase()+' FOR 15 s','cyan');if(v10scan>=15){S.flags['dc'+c.k]=true;S.score+=300;toast('DAILY CHALLENGE DONE · +300','good');try{AUD.chime()}catch(e){logErr(e)}}}else{if(v10scan)toast('SURVEY LOST · MOVE BACK INTO RANGE','warn');v10scan=0}})});

/* real-date sky events (F109/F110) */
safe('v10dates',()=>{every(15000,()=>{if(!S.started||S.ui!=='play')return;const d=new Date(),k=(d.getMonth()+1)+'-'+d.getDate(),y=d.getFullYear();
  const E={'8-12':'Tonight the Perseid meteor shower peaks.','12-14':'Tonight the Geminid meteor shower peaks, the strongest of the year.','11-17':'Tonight the Leonid meteor shower peaks.','1-3':'The Quadrantids peak tonight.','12-21':'Today is the December solstice.','6-21':'Today is the June solstice.','3-20':'Today is the March equinox.','9-22':'Today is the September equinox.'};
  if(E[k]&&S.flags['sky'+k]!==y){S.flags['sky'+k]=y;subs([['HOUSTON',E[k]+' Look up if you can.']])}})});

/* co-pilot chatter (F96) */
safe('v10chat',()=>{let last=Date.now();every(30000,()=>{if(V10().chat===false||!S.started||S.ui!=='play'||subT>0||Date.now()-last<240000+Math.random()*120000)return;last=Date.now();
  let near=null,nd=1e18;for(const b of colBodies){if(!b.name)continue;const d=S.pos.distanceTo(b.pos)-b.R;if(d<nd){nd=d;near=b}}
  const L=[];if(S.fuel<40)L.push('Fuel at '+Math.round(S.fuel)+' percent. Plan your burns.');if(S.hull<60)L.push('Hull integrity '+Math.round(S.hull)+' percent. Take it easy.');if(near)L.push('Nearest world is '+near.name+', '+fmt(Math.max(0,Math.round(nd)))+' units off the hull.');L.push('All systems steady. Quiet out here.');
  subs([['PILOT',L[Math.floor(Math.random()*L.length)]]])})});

/* pause when the tab loses focus (I) */
safe('v10blur',()=>{const bl=()=>{if(V10().blur!==false&&S.started&&S.ui==='play'&&!MP.on&&!S.cine)try{openPause()}catch(e){logErr(e)}};addEventListener('blur',bl);document.addEventListener('visibilitychange',()=>{if(document.hidden)bl()})});

/* scale ladder (D66) */
function v10scale(){const W=[['Moon',3474],['Mars',6779],['Earth',12742],['Jupiter',139820],['Sun',1391400]];
  v10show('SCALE LADDER','<div>Real diameters. Bar length is logarithmic.</div>'+W.map(([n,d])=>{const w=Math.round((Math.log10(d)-3)/(6.2-3)*100);return '<div style="margin:6px 0"><b>'+n+'</b> · '+d.toLocaleString()+' km · '+(d/12742).toFixed(2)+'× Earth<div style="height:8px;background:#2a8cff;width:'+Math.max(3,w)+'%;border-radius:4px"></div></div>'}).join(''))}
function v10dailyUI(){const c=v10daily();v10show('DAILY CHALLENGE',c.e?'<div>Today: survey <b>'+c.e.name+'</b>. Hold within a few radii for 15 seconds.</div><div>'+(S.flags['dc'+c.k]?'Done. +300 earned.':'Reward: +300 score. Resets each day.')+'</div>':'No challenge available.')}

/* sub-stepped physics for slow frames (E74) */
function physics10(dt){const n=dt>.05?Math.min(3,Math.ceil(dt/.04)):1;for(let i=0;i<n;i++)physics(dt/n)}

/* touch: only show EVA when it can be used */
every(250,()=>{if(!isTouch)return;const el=$('mbEva');if(el)el.classList.toggle('ctxoff',!(S.landed||EVA.on))},true);
/* first launch: pick a graphics preset from measured frame rate */
if(FIRST_RUN){let n=0,t0=0;const probe=now=>{if(S.ui!=='intro')return;if(!worldReady||texJobs.length||V9.gate){n=0;t0=0;return requestAnimationFrame(probe)}if(!t0)t0=now;n++;if(now-t0<3000)return requestAnimationFrame(probe);const fps=(n-1)*1000/(now-t0),want=fps<28?'low':fps<48?'med':null,rank=['low','med','high','ultra'];if(want&&rank.indexOf(want)<rank.indexOf(settings.gfx)){settings.gfx=want;S._texGfx=want;saveSettings();applyGraphics();toast('GRAPHICS SET TO '+want.toUpperCase()+' FOR THIS DEVICE','cyan')}};setTimeout(()=>requestAnimationFrame(probe),500)}
window.__lbnf={ERRLOG,AXIS,S,get TERR(){return TERR},get camera(){return camera},get V9E(){return V9E},get F8(){return F8},get V9(){return V9},openSec,toggleSide,SURF,EVA,F7,MP,ents,byId,get act(){return act},physics,saveGame,readSave,settings};
requestAnimationFrame(frame);
setTimeout(boot,60);
