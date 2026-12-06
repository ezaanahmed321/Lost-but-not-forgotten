/* ====================================================================
   LOST BUT NOT FORGOTTEN — Recovery Pilot (single-file, Three.js r160)
   Data: NASA Solar System Exploration / Planetary Fact Sheets, hard-coded.
   ==================================================================== */
const V3=THREE.Vector3,TAU=Math.PI*2,PI=Math.PI,D2R=PI/180;
const $=id=>document.getElementById(id);
const esc=x=>String(x==null?'':x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let TS=false; /* TRUE-SCALE (1:1) mode flag — set from settings before the world is built */
/* ---------- stage 1 core: error log, timers, analog sticks ---------- */
window.LBNF_ASSETS=new Set();
const ASSETS_READY=fetch('assets/manifest.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(m=>{if(m&&Array.isArray(m.files))for(const f of m.files)window.LBNF_ASSETS.add(f)}).catch(()=>{});
const FIRST_RUN=(()=>{try{return !localStorage.getItem('lbnf_settings')}catch(x){return false}})();
const ERRLOG=new Map();
function logErr(e){const k=String(e&&e.message||e).slice(0,200),n=(ERRLOG.get(k)||0)+1;if(ERRLOG.size<100||n>1)ERRLOG.set(k,n);if(n===1)console.debug('[lbnf]',e)}
const TIMERS=[];
function every(ms,fn,always){TIMERS.push({ms,fn,always,at:performance.now()+ms})}
function runTimers(){const now=performance.now(),p=isPaused();for(const t of TIMERS){if(now<t.at)continue;t.at=now+t.ms;if(!t.always&&p)continue;try{t.fn()}catch(e){logErr(e)}}}
const AXIS={t:{x:0,y:0},p:{x:0,y:0}};
function stickShape(x,y){const m=Math.hypot(x,y),dz=settings.deadzone??.15;if(m<=dz)return{x:0,y:0};const k=Math.pow(Math.min(1,(m-dz)/(1-dz)),settings.curve??1.5)/m;return{x:x*k,y:y*k}}
function analogMove(){const a=(AXIS.t.x||AXIS.t.y)?AXIS.t:AXIS.p;return(a.x||a.y)?a:null}
function deleteSave(reloading){const k=slotKey();if(reloading)S.noSave=true;try{localStorage.removeItem(k)}catch(e){logErr(e)}try{V10IDB.del(k).catch(logErr)}catch(e){logErr(e)}}
let FUEL_USE_K=.075; /* engines burn 25% less on a 10x tank */
let HULL_K=.25;      /* hull is 4x the original; was 10x */
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const ZERO=new V3(),Y=new V3(0,1,0),Z=new V3(0,0,1);
const fmt=n=>Math.round(n).toLocaleString('en-US');
const pad2=n=>String(n).padStart(2,'0');
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const rnd=mulberry32(20261127);
function h3(x,y,z){let h=(Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(z,1274126177))|0;h=Math.imul(h^(h>>>13),1103515245);h^=h>>>16;return (h>>>0)/4294967295}
function n3(x,y,z){const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z),xf=x-xi,yf=y-yi,zf=z-zi;
  const u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf),w=zf*zf*(3-2*zf);
  const a=lerp(lerp(h3(xi,yi,zi),h3(xi+1,yi,zi),u),lerp(h3(xi,yi+1,zi),h3(xi+1,yi+1,zi),u),v);
  const b=lerp(lerp(h3(xi,yi,zi+1),h3(xi+1,yi,zi+1),u),lerp(h3(xi,yi+1,zi+1),h3(xi+1,yi+1,zi+1),u),v);
  return lerp(a,b,w)}
function fbm(x,y,z,o){let a=.5,f=1,s=0,t=0;for(let i=0;i<o;i++){s+=a*n3(x*f,y*f,z*f);t+=a;f*=2.03;a*=.5}return s/t}

/* ---------- CONSTANTS ---------- */
const GM_SUN=2.4e8,SHIP_MASS=5000,SHIP_R=6,MAX_ACC=60,AB_MULT=4,DAY=37.8; // DAY = game seconds per Earth day
const BH_GM=1.7e9,BH_RS=1100;
const SAVE_KEY='lbnf_recovery_pilot_v2';
function slotKey(){if(!S.slot){try{S.slot=+localStorage.getItem('lbnf_slot')||1}catch(e){S.slot=1}}return SAVE_KEY+'_s'+S.slot}
const isTouch=(()=>{try{if(window.matchMedia)return matchMedia('(pointer:coarse)').matches&&!matchMedia('(any-pointer:fine) and (hover:hover)').matches||/Android|iPhone|iPad|iPod|Mobi/i.test(navigator.userAgent||'')||(navigator.maxTouchPoints>1&&/Macintosh/.test(navigator.userAgent||''))}catch(e){logErr(e)}return /Android|iPhone|iPad|iPod|Mobi/i.test(navigator.userAgent||'')})();
const settings={sharp:.6,rscale:1,vol:.7,sound:true,gfx:isTouch?'med':'high',sens:1,physics:'realistic',fps:true,pauseMenu:true,vo:true,voice:null,music:true,invertY:false,fov:70,ui:1,cb:false,reduce:false,sub:19,rot:'damped',haptics:true,orbitLine:false,blur:.25};
const _dpr=devicePixelRatio||1;
const GFX={low:{pr:Math.min(_dpr,1),bloom:0,tex:512,stars:2500,rocks:.35,msaa:0},med:{pr:Math.min(_dpr,1.5),bloom:.3,tex:1024,stars:6000,rocks:.7,msaa:2},high:{pr:Math.min(_dpr,2),bloom:.45,tex:2048,stars:10000,rocks:1,msaa:4},ultra:{pr:Math.min(_dpr,2.5),bloom:.55,tex:2048,stars:14000,rocks:1,msaa:4}};
const gal=(d,l)=>{const r=l*D2R;return[26670-d*Math.cos(r),d*Math.sin(r)]};
const LOC={
 sol:{name:'SOLAR SYSTEM',gx:26670,gy:0,half:300000,amb:.05,sub:'Orion Spur · 26,670 ly from Sagittarius A*'},
 sgra:{name:'SAGITTARIUS A*',gx:0,gy:0,half:150000,amb:.13,arrive:[-38000,3500,-29000],sub:'Galactic centre · 4.3 million solar masses'},
 orion:{name:'ORION NEBULA · M42',gx:gal(1344,209)[0],gy:gal(1344,209)[1],half:120000,amb:.28,arrive:[0,2500,-42000],sub:'1,344 ly · stellar nursery'},
 carina:{name:'CARINA NEBULA',gx:gal(7500,287.6)[0],gy:gal(7500,287.6)[1],half:120000,amb:.28,arrive:[0,2500,-42000],sub:'7,500 ly · home of Eta Carinae'},
 eagle:{name:'EAGLE NEBULA · M16',gx:gal(7000,17)[0],gy:gal(7000,17)[1],half:120000,amb:.28,arrive:[0,2500,-42000],sub:'7,000 ly · Pillars of Creation'}
};

/* ---------- STATE ---------- */
const S={
 w:new V3(),ap:null,hfuel:100,ach:{},mstart:{},mstars:{},stat:{},tutLook:0,tutCam:0,tutMap:0,tutMenu:0,tutLbl:0,tutBoost:0,tutBrake:0,cine:null,prScale:1,shadowF:1,bayT:0,slot:0,
 ui:'intro',loc:'sol',pos:new V3(),vel:new V3(),quat:new THREE.Quaternion(),acc:new V3(),gAcc:new V3(),thr:new V3(),thrustN:0,
 hull:100,fuel:100,throttle:.5,score:0,simTime:0,playTime:0,landed:null,landOff:new V3(),prevRot:new THREE.Quaternion(),
 flags:{launched:false},found:{},collected:{},discovered:{},docked:{},mobj:{},mdone:{},mseen:{},perks:{},track:'m1',
 target:null,orbit:false,orbitR:0,orbitBody:null,warp:null,warpCd:0,hyper:null,hyperCd:0,timeScale:1,lapse:1,shake:0,hitCd:0,over:false,
 keys:{},cursor:false,locked:false,suppress:false,lastUnlock:0,hover:null,near:null,focus:null,radar:3000,mapLive:false,
 ref:null,refName:'Sun',refVel:new V3(),inAtmo:false,heat:0,refuel:'',alertMsg:'',alertT:0,bhDist:1e9,
 pendYaw:0,pendPitch:0,cx:0,cy:0,tabletEnt:null,side:false,photo:false,pcam:{pos:new V3(),quat:new THREE.Quaternion()},cam:0,camOff:new V3(0,0,0),camPitch:0,
 gpos:[26670,0],started:false,lastSave:0,fovW:0,ab:false,brake:false,capture:false,sunElev:0,tut:0,openSec:'mis',openMis:'m1'
};
function rotateBackups(){try{const k=slotKey(),prev=localStorage.getItem(k),nw=Date.now();if(prev&&nw-(+localStorage.getItem(k+'_bakT')||0)>300000){const o1=localStorage.getItem(k+'_bak');if(o1)localStorage.setItem(k+'_bak2',o1);localStorage.setItem(k+'_bak',prev);localStorage.setItem(k+'_bakT',String(nw))}}catch(e){logErr(e)}}
let _saveWarned=false;
function saveGame(){if(S.noSave)return false;rotateBackups();const ok=writeSave();if(ok){if(F7.ind){F7.ind.style.opacity=1;setTimeout(()=>F7.ind.style.opacity=0,1100)}}else if(!_saveWarned){_saveWarned=true;toast('SAVING FAILED — STORAGE BLOCKED OR FULL','bad')}return ok}
function writeSave(){try{localStorage.setItem(slotKey(),JSON.stringify({v:3,schema:12,hfuel:S.hfuel,ach:S.ach,mstart:S.mstart,mstars:S.mstars,stat:S.stat,loc:S.loc,pos:SURF.sp().toArray(),vel:S.vel.toArray(),quat:S.quat.toArray(),hull:S.hull,fuel:S.fuel,throttle:S.throttle,score:S.score,simTime:S.simTime,playTime:S.playTime,flags:S.flags,found:S.found,collected:S.collected,discovered:S.discovered,docked:S.docked,mobj:S.mobj,mdone:S.mdone,mseen:S.mseen,perks:S.perks,track:S.track,target:S.target,landed:S.landed?S.landed.id:null,landOff:SURF.lo().toArray(),gpos:S.gpos,upg:S.upg,jr:S.jr,quizDone:S.quizDone,ls:[S.lastSafe,S.lsDir],spent:S.spent||0,dayOff:dayNow(),ver:7,sc:TS?'true':'compact'}));return true}catch(e){return false}}
function readSave(){try{const s=localStorage.getItem(slotKey());if(!s)return null;try{return JSON.parse(s)}catch(e){logErr(e);for(const b of['_bak','_bak2']){try{const t=localStorage.getItem(slotKey()+b);if(t){const j=JSON.parse(t);setTimeout(()=>toast('SAVE WAS DAMAGED · RESTORED AN EARLIER BACKUP','warn'),1500);return j}}catch(x){logErr(x)}}return null}}catch(e){return null}}

