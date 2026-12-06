import * as THREE from 'three';
/* ====================================================================
   LOST BUT NOT FORGOTTEN — Recovery Pilot (single-file, Three.js r160)
   Data: NASA Solar System Exploration / Planetary Fact Sheets, hard-coded.
   ==================================================================== */
const V3=THREE.Vector3,TAU=Math.PI*2,PI=Math.PI,D2R=PI/180;
const $=id=>document.getElementById(id)||{style:{},textContent:'',innerHTML:'',value:'',checked:false,disabled:false,classList:{add(){},remove(){},toggle(){},contains(){return false}},addEventListener(){},removeEventListener(){},appendChild(){},querySelector(){return null},querySelectorAll(){return[]},setAttribute(){},getAttribute(){return null},click(){},focus(){},remove(){},getContext(){return null},getBoundingClientRect(){return{left:0,top:0,width:0,height:0}}}};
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
function writeSave(){try{localStorage.setItem(slotKey(),JSON.stringify({v:3,hfuel:S.hfuel,ach:S.ach,mstart:S.mstart,mstars:S.mstars,stat:S.stat,loc:S.loc,pos:SURF.sp().toArray(),vel:S.vel.toArray(),quat:S.quat.toArray(),hull:S.hull,fuel:S.fuel,throttle:S.throttle,score:S.score,simTime:S.simTime,playTime:S.playTime,flags:S.flags,found:S.found,collected:S.collected,discovered:S.discovered,docked:S.docked,mobj:S.mobj,mdone:S.mdone,mseen:S.mseen,perks:S.perks,track:S.track,target:S.target,landed:S.landed?S.landed.id:null,landOff:SURF.lo().toArray(),gpos:S.gpos,upg:S.upg,jr:S.jr,quizDone:S.quizDone,ls:[S.lastSafe,S.lsDir],spent:S.spent||0,dayOff:dayNow(),ver:7,sc:TS?'true':'compact'}));return true}catch(e){return false}}
function readSave(){try{const s=localStorage.getItem(slotKey());return s?JSON.parse(s):null}catch(e){return null}}

/* ---------- AUDIO (procedural; optional real NASA files) ---------- */
// To use real NASA plasma-wave / atmosphere recordings, paste direct audio URLs here (CORS-enabled). Empty = synthesized stand-in.
const SOUND_FILES={earth:'',jupiter:'',saturn:'',uranus:'',neptune:'',mars:'',sun:'',venus:''};
const SCAPES={earth:{f:1800,g:.05,ev:'chirp'},mars:{f:520,g:.13,ev:'gust'},venus:{f:130,g:.22,ev:'rumble'},jupiter:{f:320,g:.09,ev:'whistle'},saturn:{f:700,g:.06,ev:'saturn'},uranus:{f:900,g:.05,ev:'whistle'},neptune:{f:150,g:.13,ev:'warble'},sun:{f:90,g:.22,ev:'crackle'},titan:{f:260,g:.07,ev:'gust'}};
const AUD={ctx:null,hbT:0,radT:0,evT:0,crT:0,scape:null,files:{},
 init(){
  if(this.ctx){if(this.ctx.state==='suspended')this.ctx.resume();return}
  try{
   const ctx=this.ctx=new (window.AudioContext||window.webkitAudioContext)();
   this.master=ctx.createGain();try{const lim=ctx.createDynamicsCompressor();lim.threshold.value=-10;lim.knee.value=12;lim.ratio.value=8;lim.attack.value=.003;lim.release.value=.2;this.master.connect(lim);lim.connect(ctx.destination)}catch(e){this.master.connect(ctx.destination)}this.setVol();
   const len=ctx.sampleRate*2,buf=ctx.createBuffer(1,len,ctx.sampleRate),d=buf.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;this.nbuf=buf;
   const loop=(type,freq,q)=>{const s=ctx.createBufferSource();s.buffer=buf;s.loop=true;const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q||.7;const g=ctx.createGain();g.gain.value=0;s.connect(f);f.connect(g);g.connect(this.master);s.start();return{g,f}};
   const osc=(type,freq,vol)=>{const o=ctx.createOscillator();o.type=type;o.frequency.value=freq;const g=ctx.createGain();g.gain.value=vol;o.connect(g);g.connect(this.master);o.start();return{o,g}};
   this.hum=osc('sine',55,0);this.hum2=osc('triangle',55.8,0);
   this.eng=loop('lowpass',250,1);this.engO=osc('sawtooth',48,0);
   this.bh=loop('lowpass',110,2);this.bhO=osc('sine',34,0);
   this.amb=loop('bandpass',500,.8);this.breath=loop('bandpass',420,1.2);
   this.lfo=ctx.createOscillator();this.lfo.frequency.value=.24;const lg=ctx.createGain();lg.gain.value=1;this.lfo.connect(lg);this.lfoG=lg;this.lfo.start();
   for(const k in SOUND_FILES){if(!SOUND_FILES[k])continue;fetch(SOUND_FILES[k]).then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(ab=>{const s=ctx.createBufferSource();s.buffer=ab;s.loop=true;const g=ctx.createGain();g.gain.value=0;s.connect(g);g.connect(this.master);s.start();this.files[k]={g}}).catch(()=>{})}
  }catch(e){this.ctx=null}
 },
 setVol(){if(this.master)this.master.gain.value=settings.sound?settings.vol:0},
 tone(f,dur,type,vol,slide,delay){if(!this.ctx||!settings.sound)return;const c=this.ctx,t=c.currentTime+(delay||0),o=c.createOscillator(),g=c.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,slide),t+dur);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol||.2,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(this.master);o.start(t);o.stop(t+dur+.05)},
 noise(dur,f0,f1,vol,type){if(!this.ctx||!settings.sound)return;const c=this.ctx,t=c.currentTime,s=c.createBufferSource();s.buffer=this.nbuf;const fl=c.createBiquadFilter();fl.type=type||'lowpass';fl.frequency.setValueAtTime(f0,t);fl.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+dur);const g=c.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(fl);fl.connect(g);g.connect(this.master);s.start(t);s.stop(t+dur+.05)},
 chime(){this.tone(660,.7,'sine',.2);this.tone(990,.8,'sine',.16,0,.14);this.tone(1320,1.1,'sine',.12,0,.28)},
 fanfare(){[523,659,784,1047].forEach((f,i)=>this.tone(f,1.2,'triangle',.16,0,i*.18))},
 blip(){this.tone(1400,.07,'square',.04);this.tone(2100,.07,'square',.035,0,.05)},
 click(){this.noise(.05,3000,800,.12,'highpass')},
 open(){this.tone(300,.3,'triangle',.1,700)},shut(){this.tone(700,.25,'triangle',.09,260)},
 thud(){this.tone(90,.5,'sine',.7,28);this.noise(.4,900,60,.5)},
 clunk(){this.tone(120,.18,'square',.2,50);this.noise(.12,1500,200,.25)},
 whoosh(d){this.noise(d||2.6,200,7000,.5,'bandpass');this.tone(60,d||2.6,'sawtooth',.2,1200)},
 alarm(){this.tone(700,.16,'square',.06);this.tone(520,.16,'square',.06,0,.2)},
 thump(v){this.tone(60,.18,'sine',.5*(v||1),30)},
 beep(f){this.tone(f||1200,.06,'sine',.06)},
 ev(kind,v){ // sonified plasma-wave-style events
  const r=Math.random();
  if(kind==='chirp')this.tone(1500+r*1500,.35,'sine',.1*v,500+r*500);
  else if(kind==='whistle'){this.tone(2200+r*1500,.9,'sine',.07*v,180);this.noise(.6,2500,300,.05*v,'bandpass')}
  else if(kind==='saturn'){this.tone(300+r*200,1.8,'sine',.07*v,700+r*300);this.tone(305+r*200,1.8,'sine',.05*v,720+r*300)}
  else if(kind==='warble'){this.tone(90+r*50,1.2,'sawtooth',.06*v,140+r*40);this.noise(.8,300,80,.08*v)}
  else if(kind==='gust')this.noise(2.2,300+r*400,900+r*500,.18*v,'bandpass');
  else if(kind==='rumble'){this.noise(1.8,200,50,.5*v);this.tone(48,1.8,'sine',.25*v,30)}
  else if(kind==='crackle')for(let i=0;i<4;i++)this.noise(.08,3500,300,.12*v,'bandpass')
 },
 update(dt,i){
  if(!this.ctx)return;const t=this.ctx.currentTime,on=settings.sound?1:0,fp=i.fp?1:.35;
  this.hum.g.gain.setTargetAtTime(.05*on*fp,t,.3);this.hum2.g.gain.setTargetAtTime(.025*on*fp,t,.3);
  this.eng.g.gain.setTargetAtTime(i.thrust*.26*on*fp,t,.1);this.eng.f.frequency.setTargetAtTime(180+i.thrust*1000,t,.1);this.engO.g.gain.setTargetAtTime(i.thrust*.04*on*fp,t,.1);
  const br=.5+.5*Math.sin(t*1.4);this.breath.g.gain.setTargetAtTime((i.fp?.035*br:0)*on,t,.4);
  this.bh.g.gain.setTargetAtTime(i.bh*.9*on,t,.25);this.bhO.g.gain.setTargetAtTime(i.bh*.5*on,t,.25);
  if(i.bh>.25&&on){this.hbT-=dt;if(this.hbT<=0){this.hbT=1.1-i.bh*.7;this.thump(i.bh);setTimeout(()=>this.thump(i.bh*.7),190)}}
  this.radT-=dt;if(this.radT<=0&&i.near>0){this.radT=lerp(.35,2.2,clamp(i.nearD/2500,0,1));this.beep(1100+Math.random()*60)}
  const sc=i.scape,sv=i.scapeVol;
  if(sc&&SCAPES[sc]&&sv>.01){const c=SCAPES[sc];this.amb.f.frequency.setTargetAtTime(c.f,t,.3);this.amb.g.gain.setTargetAtTime(c.g*sv*on*(i.fp?1:.8),t,.3);
   if(this.files[sc])this.files[sc].g.gain.setTargetAtTime(.5*sv*on,t,.3);
   this.evT-=dt;if(this.evT<=0&&!this.files[sc]){this.evT=1+Math.random()*3;this.ev(c.ev,sv)}}
  else this.amb.g.gain.setTargetAtTime(0,t,.5);
  for(const k in this.files)if(k!==sc)this.files[k].g.gain.setTargetAtTime(0,t,.5);
  // deep space: mostly silence + faint radio crackle
  if(i.deep&&on){this.crT-=dt;if(this.crT<=0){this.crT=.4+Math.random()*3.5;this.noise(.05+Math.random()*.1,4000,1200,.022*settings.vol,'bandpass')}}
 }
};

/* ---------- RENDERER / SCENE ---------- */
const canvas=$('c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.autoClear=false;
const scene=new THREE.Scene();scene.matrixWorldAutoUpdate=false;
const camera=new THREE.PerspectiveCamera(70,innerWidth/innerHeight,1,7e5);scene.add(camera);
const cockScene=new THREE.Scene(),cockCam=new THREE.PerspectiveCamera(70,innerWidth/innerHeight,.02,60);
const raycaster=new THREE.Raycaster();
const ambient=new THREE.AmbientLight(0x6f7a90,.05);scene.add(ambient);
const sunLight=new THREE.PointLight(0xfff0dc,3.6,0,0);scene.add(sunLight);
const locLight=new THREE.PointLight(0xffffff,0,0,0);scene.add(locLight);
let composer=null,bloomPass=null,lensPass=null,warpPass=null,cockPass=null;
const LensShader={uniforms:{tDiffuse:{value:null},uC:{value:new THREE.Vector2(.5,.5)},uAsp:{value:1},uRs:{value:.1},uAmt:{value:0}},
 vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform sampler2D tDiffuse;uniform vec2 uC;uniform float uAsp,uRs,uAmt;varying vec2 vUv;
 void main(){vec2 d=vUv-uC;d.x*=uAsp;float r=length(d);float k=min(uAmt*uRs*uRs/(r*r+1e-6),.93);vec2 s=uC+vec2(d.x/uAsp,d.y)*(1.-k);gl_FragColor=texture2D(tDiffuse,s);}`};
const WarpShader={uniforms:{tDiffuse:{value:null},uAmt:{value:0}},
 vertexShader:LensShader.vertexShader,
 fragmentShader:`uniform sampler2D tDiffuse;uniform float uAmt;varying vec2 vUv;
 void main(){if(uAmt<.003){gl_FragColor=texture2D(tDiffuse,vUv);return;}vec2 c=vec2(.5),d=vUv-c;float r=length(d);vec3 col=vec3(0.);float tot=0.;
 for(int i=0;i<14;i++){float f=float(i)/13.;float s=1.-uAmt*.38*f;float w=1.-f*.55;
  col+=vec3(texture2D(tDiffuse,c+d*(s-uAmt*.014)).r,texture2D(tDiffuse,c+d*s).g,texture2D(tDiffuse,c+d*(s+uAmt*.014)).b)*w;tot+=w;}
 col/=tot;col*=1.+uAmt*.5*smoothstep(.9,.0,r);gl_FragColor=vec4(col,1.);}`};
async function initComposer(){
 try{
  const [A,B,C,D,E]=await Promise.all([import('three/addons/postprocessing/EffectComposer.js'),import('three/addons/postprocessing/RenderPass.js'),import('three/addons/postprocessing/UnrealBloomPass.js'),import('three/addons/postprocessing/ShaderPass.js'),import('three/addons/postprocessing/OutputPass.js')]);
  const _g0=GFX[settings.gfx]||GFX.high;composer=new A.EffectComposer(renderer,new THREE.WebGLRenderTarget(innerWidth,innerHeight,{type:THREE.HalfFloatType,samples:_g0.msaa}));
  composer.addPass(new B.RenderPass(scene,camera));
  lensPass=new D.ShaderPass(LensShader);warpPass=new D.ShaderPass(WarpShader);composer.addPass(lensPass);composer.addPass(warpPass);
  cockPass=new B.RenderPass(cockScene,cockCam);cockPass.clear=false;cockPass.clearDepth=true;composer.addPass(cockPass);
  bloomPass=new C.UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.5,.4,.9);composer.addPass(bloomPass);
  composer.addPass(new E.OutputPass());
  sharpPass=new D.ShaderPass({uniforms:{tDiffuse:{value:null},uPx:{value:new THREE.Vector2(1/innerWidth,1/innerHeight)},uAmt:{value:settings.sharp==null?.6:settings.sharp}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'uniform sampler2D tDiffuse;uniform vec2 uPx;uniform float uAmt;varying vec2 vUv;void main(){vec3 c=texture2D(tDiffuse,vUv).rgb;vec3 n=texture2D(tDiffuse,vUv+vec2(0.,uPx.y)).rgb+texture2D(tDiffuse,vUv-vec2(0.,uPx.y)).rgb+texture2D(tDiffuse,vUv+vec2(uPx.x,0.)).rgb+texture2D(tDiffuse,vUv-vec2(uPx.x,0.)).rgb;vec3 s=c+(c*4.-n)*uAmt*.3;gl_FragColor=vec4(clamp(s,0.,1.),1.);}'});
  composer.addPass(sharpPass);applyGraphics();
 }catch(e){console.warn('Post-processing unavailable, using direct render',e);composer=null}
}
let sharpPass=null;
function applyGraphics(){
 const g=GFX[settings.gfx]||GFX.high,pr=g.pr*(S.prScale||1)*(settings.rscale||1);renderer.setPixelRatio(pr);renderer.setSize(innerWidth,innerHeight,false);
 if(composer){composer.setPixelRatio(pr);composer.setSize(innerWidth,innerHeight)}
 if(sharpPass){sharpPass.uniforms.uPx.value.set(1/(innerWidth*pr),1/(innerHeight*pr));sharpPass.uniforms.uAmt.value=settings.sharp==null?.6:settings.sharp}
 if(bloomPass){bloomPass.enabled=g.bloom>0&&!settings.batt;bloomPass.strength=g.bloom}
 if(starsPts)starsPts.geometry.setDrawRange(0,g.stars);
 for(const f of rockFields)f.mesh.count=Math.floor(f.n*g.rocks);
 if(typeof queueAllTextures==='function'&&worldReady&&S._texGfx!==settings.gfx){S._texGfx=settings.gfx;queueAllTextures()}
}
addEventListener('resize',()=>{camera.aspect=cockCam.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();cockCam.updateProjectionMatrix();applyGraphics();if(S.ui==='map')mapResize()});

/* ---------- PROCEDURAL TEXTURES ---------- */
const O=[0,0,0];let CA=255;
const lerpC=(o,a,b,t)=>{o[0]=a[0]+(b[0]-a[0])*t;o[1]=a[1]+(b[1]-a[1])*t;o[2]=a[2]+(b[2]-a[2])*t;return o};
const gasFn=(c1,c2,c3,bands,turb,spot)=>(x,y,z,lat,s)=>{
 const w=fbm(x*3+s,y*1.6,z*3,4),b=Math.sin(y*bands+w*turb)*.5+.5,b2=fbm(x*1.5,y*bands*.5+s,z*1.5,3),t=clamp(b*.7+b2*.5,0,1);
 if(t<.5)lerpC(O,c1,c2,t*2);else lerpC(O,c2,c3,(t-.5)*2);
 if(spot){const lon=Math.atan2(z,x),dl=Math.atan2(Math.sin(lon-spot.lon),Math.cos(lon-spot.lon)),dy=lat-spot.lat,q=(dl*dl)/(.07*.07*1.6)+(dy*dy)/(.05*.05);if(q<1)lerpC(O,O,spot.c,(1-q)*.9)}
 return O};
const rockFn=(c,rough,mareDark)=>(x,y,z,lat,s)=>{const n=fbm(x*2+s,y*2,z*2,4),r=1-Math.abs(fbm(x*7+s,y*7,z*7,3)*2-1),mar=mareDark&&fbm(x*1.3+3,y*1.3,z*1.3,3)>.55?.62:1,v=(.5+n*.55+r*rough)*mar;O[0]=c[0]*v;O[1]=c[1]*v;O[2]=c[2]*v;return O};
const TEXFN={
 earth:(x,y,z,lat,s)=>{const n=fbm(x*2.3+s,y*2.3,z*2.3,5);
  if(Math.abs(lat)>1.2+(fbm(x*4,y*4,z*4,2)-.5)*.25)return lerpC(O,[225,235,245],[252,254,255],n);
  if(n<.52)return lerpC(O,[30,105,190],[6,26,90],Math.min(1,(.52-n)*3.4));
  const m=fbm(x*4+9,y*4,z*4,4),t=(n-.52)*2.2;
  if(Math.abs(lat)<.6&&m>.52)lerpC(O,[210,178,118],[165,125,75],m);else lerpC(O,[48,120,52],[88,108,56],m);
  if(t>.5)lerpC(O,O,[125,100,76],Math.min(1,(t-.5)*1.8));if(Math.abs(lat)>.95)lerpC(O,O,[190,198,180],.6);return O},
 cities:(x,y,z,lat,s)=>{const n=fbm(x*2.3+s,y*2.3,z*2.3,5);O[0]=O[1]=O[2]=0;if(n>.53&&Math.abs(lat)<1.1){const c=fbm(x*34,y*34,z*34,2),b=fbm(x*7,y*7,z*7,2);if(c>.6&&b>.45){const v=(c-.6)*8*(b-.4)*3;O[0]=255*Math.min(1,v);O[1]=190*Math.min(1,v);O[2]=110*Math.min(1,v)}}return O},
 cloud:(x,y,z,lat,s)=>{const n=fbm(x*2.6+5,y*3.1,z*2.6,5);CA=smooth(.5,.72,n)*215;O[0]=O[1]=O[2]=255;return O},
 moon:rockFn([205,203,198],.5,true),mercury:rockFn([160,148,135],.55,false),ceres:rockFn([140,135,128],.45,false),vesta:rockFn([170,160,150],.5,false),callisto:rockFn([110,98,88],.7,false),rock:rockFn([120,112,104],.5,false),
 venus:(x,y,z,lat,s)=>{const n=fbm(x*2+s,y*3,z*2,4);return lerpC(O,[248,228,175],[208,152,72],clamp(n*1.3-.1,0,1))},
 mars:(x,y,z,lat,s)=>{const n=fbm(x*2+s,y*2,z*2,4),d=fbm(x*2+7,y*2,z*2+7,4);
  if(Math.abs(lat)>1.4)return lerpC(O,[230,230,235],[255,255,255],n);
  lerpC(O,[205,102,56],[138,62,38],n);if(d>.56)lerpC(O,O,[72,44,40],clamp((d-.56)*4,0,.8));
  const r=1-Math.abs(fbm(x*8,y*8,z*8,3)*2-1);O[0]*=.9+r*.15;O[1]*=.9+r*.15;O[2]*=.9+r*.15;return O},
 jupiter:gasFn([236,212,172],[196,136,86],[128,78,50],11,2.4,{lon:3.0,lat:-.38,c:[190,70,45]}),
 saturn:gasFn([240,222,168],[206,182,128],[152,132,94],8,1.3),
 uranus:gasFn([166,232,238],[128,210,228],[114,194,216],4,.5),
 neptune:gasFn([58,98,218],[42,72,192],[28,48,150],5,1.6,{lon:1.2,lat:-.3,c:[14,24,90]}),
 pluto:(x,y,z,lat,s)=>{const n=fbm(x*3+s,y*3,z*3,4);lerpC(O,[176,140,110],[110,80,64],n);const lon=Math.atan2(z,x),dl=Math.atan2(Math.sin(lon-3.0),Math.cos(lon-3.0)),dy=lat-.35,q=dl*dl/.35+dy*dy/.25;if(q<1)lerpC(O,O,[240,225,205],(1-q));return O},
 io:(x,y,z,lat,s)=>{const n=fbm(x*3+s,y*3,z*3,4);lerpC(O,[245,225,120],[220,150,60],n);if(fbm(x*7,y*7,z*7,2)>.66)lerpC(O,O,[50,30,25],.85);return O},
 europa:(x,y,z,lat,s)=>{const n=fbm(x*3+s,y*3,z*3,3),l=Math.abs(fbm(x*9+s,y*9,z*9,2)-.5);lerpC(O,[225,215,200],[200,185,165],n);if(l<.025)lerpC(O,O,[140,90,60],.9);return O},
 ganymede:(x,y,z,lat,s)=>{const n=fbm(x*2.6+s,y*2.6,z*2.6,4);return lerpC(O,[150,140,128],[96,86,78],n)},
 titan:(x,y,z,lat,s)=>{const n=fbm(x*2+s,y*3,z*2,3);return lerpC(O,[225,170,70],[190,130,45],n)},
 triton:(x,y,z,lat,s)=>{const n=fbm(x*3+s,y*3,z*3,3);return lerpC(O,[238,215,205],[205,170,165],n)},
 sun:(x,y,z)=>{const n=fbm(x*4,y*4,z*4,4),g=fbm(x*14,y*14,z*14,2);lerpC(O,[255,205,100],[255,120,30],n);const k=.85+g*.3;O[0]*=k;O[1]*=k;O[2]*=k;return O},
 star:(x,y,z)=>{const n=fbm(x*4,y*4,z*4,3);return lerpC(O,[240,245,255],[170,200,255],n)}
};
function fillRow(fn,d,w,h,y,s){const lat=(.5-(y+.5)/h)*PI,cl=Math.cos(lat),sl=Math.sin(lat);
 for(let x=0;x<w;x++){const lon=((x+.5)/w)*TAU;CA=255;const c=fn(cl*Math.cos(lon),sl,cl*Math.sin(lon),lat,s),i=(y*w+x)*4;d[i]=c[0];d[i+1]=c[1];d[i+2]=c[2];d[i+3]=CA}}
function planetTexture(kind,w,h,seed){const cv=document.createElement('canvas');cv.width=w;cv.height=h;const cx=cv.getContext('2d'),img=cx.createImageData(w,h),fn=TEXFN[kind]||TEXFN.rock,s=(seed||1)*17.13;
 for(let y=0;y<h;y++)fillRow(fn,img.data,w,h,y,s);cx.putImageData(img,0,0);const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
const texJobs=[];let texTotal=0,texDone=0;
function queueTex(mat,kind,w,h,seed,field){
 for(let i=texJobs.length-1;i>=0;i--)if(texJobs[i].mat===mat&&texJobs[i].field===field)texJobs.splice(i,1);
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;const cx=cv.getContext('2d');
 texJobs.push({skip:()=>!!(mat.userData&&mat.userData.v9real&&mat.userData.v9real[(field==='uniforms')?'uniforms':'map']),mat,field:field||'map',kind,w,h,s:(seed||1)*17.13,cv,cx,img:cx.createImageData(w,h),y:0,fn:TEXFN[kind]||TEXFN.rock});texTotal++;
}
function runTexJobs(ms){
 const t0=performance.now();
 while(texJobs.length&&performance.now()-t0<ms){
  const j=texJobs[0];if(j.skip&&j.skip()){texJobs.shift();texDone++;continue}
  for(let r=0;r<1&&j.y<j.h;r++,j.y++)fillRow(j.fn,j.img.data,j.w,j.h,j.y,j.s);
  if(j.y>=j.h){j.cx.putImageData(j.img,0,0);const t=new THREE.CanvasTexture(j.cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
   if(j.field==='uniforms'){const o2=j.mat.uniforms.map.value;j.mat.uniforms.map.value=t;if(o2&&o2.dispose)o2.dispose()}else{const old=j.mat[j.field];j.mat[j.field]=t;if(j.mat.bumpScale>0&&j.field==='map')j.mat.bumpMap=t;if(old&&old.dispose)old.dispose()}j.mat.needsUpdate=true;texJobs.shift();texDone++}
 }
 if(S.ui==='intro'){const m=$('loadmsg');if(texJobs.length){m.textContent=`REFINING PLANET TEXTURES ${texDone}/${texTotal}`;$('loadBar').firstChild.style.width=(texDone/Math.max(1,texTotal)*100)+'%'}else if(worldReady){m.textContent='ALL SYSTEMS READY · TEXTURES AT '+settings.gfx.toUpperCase();$('loadBar').firstChild.style.width='100%'}}
}
const PACK={mercury:'2k_mercury',venus:'2k_venus_atmosphere',mars:'2k_mars',jupiter:'2k_jupiter',saturn:'2k_saturn',uranus:'2k_uranus',neptune:'2k_neptune',moon:'2k_moon'};
function texCredit(){if($('texCredit'))return;const d=document.createElement('div');d.id='texCredit';d.style.cssText='font-size:11px;opacity:.6;margin-top:6px';d.textContent='Planet textures: Solar System Scope (CC BY 4.0)';$('intro').querySelector('.box').appendChild(d)}
function applyTexturePack(){for(const id in PACK){const url='assets/textures/'+PACK[id]+'.jpg',e=byId[id];if(!window.LBNF_ASSETS.has(url)||!e||!e.texJob)continue;const mat=e.texJob.mat;new THREE.TextureLoader().load(url,t=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());(mat.userData.v9real||(mat.userData.v9real={})).map=true;const old=mat.map;mat.map=t;if(mat.bumpScale>0)mat.bumpMap=t;mat.needsUpdate=true;if(old&&old!==t)old.dispose();texCredit()},undefined,logErr)}}
function queueAllTextures(){texJobs.length=0;texTotal=texDone=0;const w=(GFX[settings.gfx]||GFX.high).tex;const pri=e=>{const i=['earth','moon','mars','jupiter','saturn'].indexOf(e.id);return i<0?9:i};for(const e of [...ents].sort((a,b)=>pri(a)-pri(b))){if(!e.texJob)continue;const tj=e.texJob,ww=tj.big?w:Math.max(256,w/4);queueTex(tj.mat,tj.kind,ww,ww/2,tj.seed,'map');if(tj.cloudMat)queueTex(tj.cloudMat,'cloud',w,w/2,1,'map');if(tj.lightMat)queueTex(tj.lightMat,'cities',Math.min(w,1024),Math.min(w,1024)/2,1,'uniforms')}}
function ringTex(kind){const w=512,cv=document.createElement('canvas');cv.width=w;cv.height=2;const c=cv.getContext('2d');
 for(let i=0;i<w;i++){const t=i/w;let a=0;
  if(kind==='saturn'){a=t<.2?.12:t<.55?.55+.4*n3(i*.05,3,3):t<.6?.04:t<.95?.45+.3*n3(i*.08,9,1):0;if(t>.83&&t<.84)a=.05}
  else if(kind==='uranus'){a=[.18,.3,.42,.55,.66,.82].some(p=>Math.abs(t-p)<.012)?.55:0}
  else a=(t>.25&&t<.3)?.18:(t>.7&&t<.78)?.12+.15*n3(i*.2,1,1):0;
  c.fillStyle=`rgba(${215-t*40|0},${190-t*45|0},${145-t*40|0},${clamp(a,0,.95)})`;c.fillRect(i,0,1,2)}
 const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;return tx}
function glowTexture(inner,outer){const cv=document.createElement('canvas');cv.width=cv.height=64;const c=cv.getContext('2d'),g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,inner||'rgba(255,255,255,1)');g.addColorStop(.25,outer||'rgba(255,220,170,.5)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,64,64);const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;return t}
function ringIconTexture(){const cv=document.createElement('canvas');cv.width=cv.height=64;const c=cv.getContext('2d');c.strokeStyle='#fff';c.lineWidth=4;c.beginPath();c.arc(32,32,26,0,TAU);c.stroke();return new THREE.CanvasTexture(cv)}
function puffTexture(){const cv=document.createElement('canvas');cv.width=cv.height=128;const c=cv.getContext('2d'),img=c.createImageData(128,128);
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){const dx=(x-64)/64,dy=(y-64)/64,r=Math.sqrt(dx*dx+dy*dy),n=fbm(x*.05,y*.05,3,4),a=clamp((1-r)*1.4,0,1)*(.35+n*1.1),i=(y*128+x)*4;img.data[i]=img.data[i+1]=img.data[i+2]=255;img.data[i+3]=clamp(a*a*255,0,255)}
 c.putImageData(img,0,0);const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;return t}
function milkyTexture(){const w=768,h=384,cv=document.createElement('canvas');cv.width=w;cv.height=h;const cx=cv.getContext('2d'),img=cx.createImageData(w,h),d=img.data;
 for(let y=0;y<h;y++){const b=(.5-(y+.5)/h)*PI;for(let x=0;x<w;x++){const l=(x/w)*TAU,cl=Math.cos(l),sl=Math.sin(l),dl=Math.min(l,TAU-l),
  bulge=Math.exp(-(dl/.85)*(dl/.85)),band=Math.exp(-Math.pow(b/(.13+.13*bulge),2)),
  dust=smooth(.47,.66,fbm(cl*3,b*13,sl*3,4)),cloud=fbm(cl*5+3,b*22,sl*5,4),
  v=band*(.3+1.0*bulge+.55*cloud)*(1-.8*dust*Math.exp(-Math.pow(b/.11,2)))+.035*Math.exp(-Math.pow(b/.5,2)),i=(y*w+x)*4;
  d[i]=clamp(v*255*1.0,0,255);d[i+1]=clamp(v*255*(.88+.1*(1-bulge)),0,255);d[i+2]=clamp(v*255*(.72+.28*(1-bulge)),0,255);d[i+3]=255}}
 cx.putImageData(img,0,0);const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;return t}

/* ---------- SKY, STARS, DUST ---------- */
let skyG=null,starsPts=null,dust=null,dustBase=null;
const glowTex=glowTexture(),puffTex=puffTexture();
function buildSky(){
 skyG=new THREE.Group();scene.add(skyG);skyG.rotation.set(-1.05,.5,0);
 const band=new THREE.Mesh(new THREE.SphereGeometry(9e4,48,24),new THREE.MeshBasicMaterial({map:milkyTexture(),side:THREE.BackSide,depthWrite:false,depthTest:false,color:0xb8b0a0}));band.renderOrder=-12;band.frustumCulled=false;skyG.add(band);
 const N=14000,pos=new Float32Array(N*3),col=new Float32Array(N*3);
 for(let i=0;i<N;i++){const uni=rnd()<.4;let b=uni?Math.asin(rnd()*2-1):(rnd()+rnd()+rnd()-1.5)*.5,l=rnd()*TAU;
  // denser toward galactic centre direction
  if(!uni&&rnd()<.35)l=(rnd()-.5)*1.6;
  const cb=Math.cos(b);pos[i*3]=cb*Math.cos(l)*1e5;pos[i*3+1]=Math.sin(b)*1e5;pos[i*3+2]=cb*Math.sin(l)*1e5;
  const r=rnd();let c;if(r<.07)c=[.62,.75,1];else if(r<.27)c=[.95,.97,1];else if(r<.52)c=[1,.95,.78];else if(r<.78)c=[1,.78,.55];else c=[1,.55,.42];
  const k=.3+Math.pow(rnd(),3)*.9;col[i*3]=c[0]*k;col[i*3+1]=c[1]*k;col[i*3+2]=c[2]*k}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));
 starsPts=new THREE.Points(g,new THREE.PointsMaterial({size:1.7,sizeAttenuation:false,vertexColors:true,depthTest:true,depthWrite:false,transparent:true}));starsPts.renderOrder=-10;starsPts.frustumCulled=false;skyG.add(starsPts);
 const dn=450;dustBase=new Float32Array(dn*3);for(let i=0;i<dn*3;i++)dustBase[i]=rnd()*2400;
 const dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(dn*3),3));
 dust=new THREE.Points(dg,new THREE.PointsMaterial({color:0xcfd8e8,size:1.6,sizeAttenuation:false,transparent:true,opacity:.0,depthWrite:false}));dust.frustumCulled=false;camera.add(dust);
}
function updateDust(){
 if(!dust)return;const L=2400,p=dust.geometry.attributes.position.array,c=camera.position,sp=S.vel.length();
 dust.material.opacity=S.photo?0:clamp(sp/200,0,.65)*(S.loc==='sol'&&S.bhDist>1e8?1:.8);
 for(let i=0;i<dustBase.length;i+=3){for(let k=0;k<3;k++){let v=((dustBase[i+k]-c.getComponent(k))%L+L)%L-L/2;p[i+k]=v}}
 // camera-local coordinates (dust is child of camera → rotate world offsets into camera space)
 const q=_q2.copy(camera.quaternion).invert();for(let i=0;i<p.length;i+=3){_v.set(p[i],p[i+1],p[i+2]).applyQuaternion(q);p[i]=_v.x;p[i+1]=_v.y;p[i+2]=_v.z}
 dust.geometry.attributes.position.needsUpdate=true;
}

/* ---------- ENTITIES ---------- */
const ents=[],byId={},proxies=[],rockFields=[];let act=[],gravBodies=[],colBodies=[],hillBodies=[],worldReady=false;
let sunE=null,earth=null,mars=null,moonE=null,bhE=null,hlSprite=null,bhDisk=null,bhP=null,bhRingA=null,bhRingB=null,bhGlowS=null;
const LG={};
const LM=(c,e)=>new THREE.MeshStandardMaterial({color:c,emissive:e||0,roughness:.55,metalness:.45});
const BM=(c,o)=>new THREE.MeshBasicMaterial(Object.assign({color:c},o||{}));
const mesh=(geo,mat,x,y,z,p)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x||0,y||0,z||0);if(p)p.add(m);return m};
const box=(w,h,d,mat,x,y,z,p)=>mesh(new THREE.BoxGeometry(w,h,d),mat,x,y,z,p);
const cyl=(rt,rb,h,mat,x,y,z,p,seg)=>mesh(new THREE.CylinderGeometry(rt,rb,h,seg||12),mat,x,y,z,p);
const sph=(r,mat,x,y,z,p)=>mesh(new THREE.SphereGeometry(r,14,10),mat,x,y,z,p);
function beacon(color,size,parent,x,y,z){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:false}));s.scale.set(size,size,1);s.position.set(x||0,y||0,z||0);parent.add(s);return s}
function atmoMat(color,p){return new THREE.ShaderMaterial({uniforms:{c:{value:new THREE.Color(color)},p:{value:p||3},uSun:{value:new V3(1,0,0)}},
 vertexShader:`varying vec3 vN;void main(){vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform vec3 c;uniform float p;uniform vec3 uSun;varying vec3 vN;void main(){float i=pow(max(0.,.72-dot(vN,vec3(0.,0.,1.))),p);float lit=smoothstep(-.35,.45,dot(normalize(vN),uSun));gl_FragColor=vec4(c*1.7*(.12+.88*lit),clamp(i*(.1+.9*lit),0.,1.));}`,
 side:THREE.BackSide,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false})}
const proxyGeo=new THREE.SphereGeometry(1,8,6),proxyMat=new THREE.MeshBasicMaterial({visible:false});
function addProxy(e,r,parent){const p=new THREE.Mesh(proxyGeo,proxyMat);p.scale.setScalar(r);p.userData.ent=e;(parent||e.node).add(p);e.proxies.push(p);proxies.push(p);return p}
function lumpyGeo(R,seed,det){const g=new THREE.IcosahedronGeometry(R,det||3),p=g.attributes.position,v=new V3();
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();const n=fbm(v.x*1.6+seed,v.y*1.6,v.z*1.6,3),c=fbm(v.x*5+seed,v.y*5,v.z*5,2);v.multiplyScalar(R*(.72+.5*n-.1*c));p.setXYZ(i,v.x,v.y,v.z)}
 g.computeVertexNormals();return g}
const orbOf=(parent,r,ph,inc,e)=>{if(TS)r=parent?r*(parent.trueF||1):r*HK_DIST;return{parent:parent||null,center:parent?null:ZERO,r,w:Math.sqrt((parent?parent.GM:GM_SUN)/r)/r,phase:ph,incl:inc||0,e:e||0}};
const _PA=[new V3(),new V3(),new V3(),new V3()];
function posAt(e,t,out,dep){dep=dep||0;
 if(e.orbit){const o=e.orbit;let x,z;
  if(o.e){const M=o.phase+o.w*t;let E=M;for(let i=0;i<6;i++)E=M+o.e*Math.sin(E);x=o.r*(Math.cos(E)-o.e);z=o.r*Math.sqrt(1-o.e*o.e)*Math.sin(E)}else{const a=o.phase+o.w*t;x=Math.cos(a)*o.r;z=Math.sin(a)*o.r}
  const ci=Math.cos(o.incl||0),si=Math.sin(o.incl||0);out.set(x,z*si,z*ci);
  if(o.parent){const p=_PA[dep]||(_PA[dep]=new V3());posAt(o.parent,t,p,dep+1);out.add(p)}else if(o.center)out.add(o.center);
 }else if(e.follow){const p=e.follow.body.pos;_pa2.copy(p).sub(sunE.pos);if(_pa2.lengthSq()<1)_pa2.set(1,0,0);_pa2.normalize();out.copy(p).addScaledVector(_pa2,e.follow.dist)}
 else if(e.attach){out.copy(e.attach.off);if(e._lift)out.setLength(out.length()+e._lift);out.applyQuaternion(e.attach.body.rotQ).add(e.attach.body.pos)}
 else out.copy(e.fixed||ZERO);return out}
const _pa=new V3(),_pa2=new V3(),_v=new V3(),_v2=new V3(),_v3=new V3(),_q=new THREE.Quaternion(),_q2=new THREE.Quaternion(),_e=new THREE.Euler(),_n=new THREE.Vector2(),_aT=new V3(),_ab=new V3(),_tq=new THREE.Quaternion(),_sq=new THREE.Quaternion();
function updateEnts(t){
 for(const e of act){
  if(e.attach){posAt(e,t,e.pos);e.vel.copy(e.attach.body.vel);if(e.node&&e.node.parent)e.node.updateMatrix&&0;continue}
  if(!e.static){posAt(e,t,e.pos);posAt(e,t+.05,_pa);e.vel.subVectors(_pa,e.pos).multiplyScalar(20)}
  if(e.isBody&&e.spinW){_tq.setFromAxisAngle(Z,e.tilt);_sq.setFromAxisAngle(Y,e.spin0+e.spinW*t);e.rotQ.copy(_tq).multiply(_sq);e.node.quaternion.copy(e.rotQ)}
 }
}
/* near a planet only that planet is simulated, but the map and warp list must still offer the whole sector */
function localEnts(){return SURF.b?ents.filter(e=>e.loc===S.loc):act}
function syncNodes(){for(const e of act)if(!e.attach)e.node.position.copy(e.pos)}
function registerEnt(e){ents.push(e);byId[e.id]=e;return e}
function makeBody(o){
 const R=o.R,g=o.g,e={id:o.id,name:o.name,cat:o.cat||'planet',loc:o.loc||'sol',R,g,GM:o.GM||g*R*R,pos:new V3(),vel:new V3(),isBody:true,deadly:o.deadly||null,atmoH:o.atmoH||0,orbit:o.orbit||null,fixed:o.fixed||null,
  proxies:[],pickR:R,hill:!!o.hill,lumpy:o.lumpy?{seed:o.seed||1,scale:o.scale||[1,1,1]}:null,color:o.color||'#8cf',spinW:o.spinW||0,spin0:o.spin0||0,tilt:(o.tilt||0)*D2R,rotQ:new THREE.Quaternion(),ice:!!o.ice,gas:!!o.gas,scape:o.scape||null};
 if(o.fixed){e.static=true;e.pos.copy(o.fixed)}
 const grp=new THREE.Group();e.node=grp;
 const seg=o.seg||(R>100?64:32);
 let mat;
 if(o.emissive){mat=new THREE.MeshBasicMaterial({color:new THREE.Color(2.5,2.15,1.7)});mat.map=planetTexture(o.tex,128,64,o.seed)}
 else{mat=new THREE.MeshStandardMaterial({roughness:.94,metalness:0,bumpScale:o.bump||0});mat.map=planetTexture(o.tex,o.lowTex||128,(o.lowTex||128)/2,o.seed);if(o.bump)mat.bumpMap=mat.map}
 const geo=o.lumpy?lumpyGeo(R,o.seed||1,3):new THREE.SphereGeometry(R,seg,seg/2);
 const m=new THREE.Mesh(geo,mat);if(o.scale)m.scale.set(...o.scale);grp.add(m);e.mesh=m;
 e.texJob={mat,kind:o.tex,seed:o.seed,big:!!o.big};
 if(o.emissive||!o.big&&!o.hi)e.texJob=o.hi?e.texJob:null;
 if(o.atmo){e.atmoMat=atmoMat(o.atmo.c,o.atmo.p);grp.add(new THREE.Mesh(new THREE.SphereGeometry(R*(1+o.atmo.s),48,24),e.atmoMat))}
 if(o.clouds){const cm=new THREE.MeshStandardMaterial({transparent:true,depthWrite:false,roughness:1,metalness:0});cm.map=planetTexture('cloud',128,64,1);const cl=new THREE.Mesh(new THREE.SphereGeometry(R*1.02,64,32),cm);grp.add(cl);e.clouds=cl;e.texJob.cloudMat=cm}
 if(o.lights){const lm=new THREE.ShaderMaterial({uniforms:{map:{value:planetTexture('cities',128,64,1)},uSun:{value:new V3(1,0,0)}},transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,
  vertexShader:`varying vec2 vUv;varying vec3 vN;void main(){vUv=uv;vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D map;uniform vec3 uSun;varying vec2 vUv;varying vec3 vN;void main(){float night=smoothstep(.08,-.22,dot(normalize(vN),uSun));vec4 t=texture2D(map,vUv);gl_FragColor=vec4(t.rgb*night*1.4,1.);}`});
  grp.add(new THREE.Mesh(new THREE.SphereGeometry(R*1.003,64,32),lm));e.lightMat=lm;e.texJob.lightMat=lm}
 if(o.rings){const inn=R*o.rings.i,out=R*o.rings.o,rg=new THREE.RingGeometry(inn,out,96,1),uv=rg.attributes.uv,pp=rg.attributes.position;
  for(let i=0;i<uv.count;i++){uv.setXY(i,(Math.hypot(pp.getX(i),pp.getY(i))-inn)/(out-inn),.5)}
  const rm=new THREE.Mesh(rg,ringShaderMat(ringTex(o.rings.k),R));e.ringMat=rm.material;rm.rotation.x=-PI/2;grp.add(rm)}
 if(o.tick)e.tick=o.tick;
 LG[e.loc].add(grp);addProxy(e,R);{const _r=registerEnt(e);if(TS&&e.loc==='sol')TRUE_SIZE(_r);return _r}}
function makeThing(o){
 const e={id:o.id,name:o.name,cat:o.cat,loc:o.loc||'sol',node:o.node,pos:new V3(),vel:new V3(),R:0,GM:0,proxies:[],pickR:o.pickR||8,orbit:o.orbit||null,attach:o.attach||null,fixed:o.fixed||null,follow:o.follow||null,
  interact:o.interact||null,verb:o.verb||null,iD:o.iD||100,tick:o.tick||null,dock:!!o.dock,refuel:!!o.refuel,surface:!!o.attach,color:o.color||'#6fd8ff'};
 if(o.fixed){e.static=true;e.pos.copy(o.fixed);o.node.position.copy(o.fixed)}
 if(o.attach){o.attach.body.node.add(o.node);o.node.position.copy(o.attach.off);o.node.quaternion.setFromUnitVectors(Y,o.attach.off.clone().normalize())}else LG[e.loc].add(o.node);
 addProxy(e,e.pickR);return registerEnt(e)}
function surf(body,lat,lon,h){const la=lat*D2R,lo=lon*D2R,n=new V3(Math.cos(la)*Math.cos(lo),Math.sin(la),Math.cos(la)*Math.sin(lo)*(body.id==='earth'?-1:1));
 if(body.lumpy){const L=body.lumpy,r=body.R*(.72+.5*fbm(n.x*1.6+L.seed,n.y*1.6,n.z*1.6,3)-.1*fbm(n.x*5+L.seed,n.y*5,n.z*5,2));return{body,off:n.multiplyScalar(r+(h||0)).multiply(new V3(L.scale[0],L.scale[1],L.scale[2]))}}
 return{body,off:n.multiplyScalar(body.R+(h||0))}}

/* ---------- NASA DATABASE (hard-coded, NASA fact sheets) ---------- */
const DB={};const db=(id,type,o)=>{DB[id]=Object.assign({type},o)};
db('sun','G2V Main-Sequence Star',{status:'Active — watched by SDO, SOHO and Parker Solar Probe',launch:'Formed ~4.6 billion years ago',agency:'NASA Heliophysics',location:'Centre of the Solar System',diam:'1,392,700 km',mass:'1.989 × 10³⁰ kg',grav:'274 m/s²',rot:'25 days (equator) to 35 days (poles)',orbit:'~230 million years around the galaxy',temp:'5,500 °C surface · 15 million °C core',moons:'8 planets',what:'The Sun holds 99.86% of all the mass in the Solar System, and its gravity keeps every world in orbit.',why:'Every watt of sunlight on Earth began as fusion in that core. Parker Solar Probe now flies through its corona.',fun:'About 1.3 million Earths would fit inside it.'});
db('mercury','Terrestrial Planet',{status:'Mapped by Mariner 10 and MESSENGER; BepiColombo en route/arriving',launch:'MESSENGER: Aug 3, 2004',agency:'NASA / ESA-JAXA',location:'1st planet from the Sun',diam:'4,879 km',mass:'3.30 × 10²³ kg',grav:'3.7 m/s²',rot:'58.6 Earth days',orbit:'88 Earth days',dist:'57.9 million km (0.39 AU)',temp:'−173 to 427 °C',moons:'0',what:'A cratered, airless world that swings close to the Sun.',why:'It shows how rocky planets form next to a star.',fun:'One Mercury day (sunrise to sunrise) lasts about 176 Earth days.'});
db('venus','Terrestrial Planet',{status:'Visited by Magellan, Venera, Akatsuki and more',launch:'Magellan: May 4, 1989',agency:'NASA / Roscosmos / JAXA',location:'2nd planet from the Sun',diam:'12,104 km',mass:'4.87 × 10²⁴ kg',grav:'8.87 m/s²',rot:'243 Earth days (retrograde)',orbit:'224.7 Earth days',dist:'108.2 million km (0.72 AU)',temp:'464 °C at the surface',moons:'0',what:'A runaway greenhouse effect made Venus the hottest planet, under crushing pressure.',why:'A planetary-scale lesson in climate.',fun:'A day on Venus is longer than its year.'});
db('earth','Terrestrial Planet · HOME',{status:'Inhabited — your launch pad and landing site',launch:'Formed ~4.5 billion years ago',agency:'Everyone',location:'3rd planet from the Sun',diam:'12,742 km',mass:'5.97 × 10²⁴ kg',grav:'9.8 m/s²',rot:'23 h 56 min',orbit:'365.25 days',dist:'149.6 million km (1 AU)',temp:'15 °C average',moons:'1',what:'The only world known to host life.',why:'Everything we send into space is ultimately in service of understanding this planet.',fun:'Earth is the densest planet in the Solar System.'});
db('moon','Natural Satellite',{status:'Visited by 12 Apollo astronauts and many robots',launch:'Apollo 11 landing: Jul 20, 1969',agency:'NASA · Roscosmos · CNSA · ISRO · ESA',location:'384,400 km from Earth',diam:'3,475 km',mass:'7.35 × 10²² kg',grav:'1.62 m/s²',rot:'27.3 Earth days (tidally locked)',orbit:'27.3 Earth days',dist:'384,400 km from Earth',temp:'−173 to 127 °C',moons:'0',what:'Formed when a Mars-sized body struck the young Earth.',why:'The stepping stone for Artemis and future Mars missions.',fun:'It drifts about 3.8 cm farther from Earth every year.'});
db('mars','Terrestrial Planet',{status:'Active — Perseverance, Curiosity, Mars Express, MAVEN and more',launch:'First flyby success: Mariner 4 (1964)',agency:'NASA · ESA · UAE · CNSA · ISRO',location:'4th planet from the Sun',diam:'6,779 km',mass:'6.42 × 10²³ kg',grav:'3.71 m/s²',rot:'24 h 37 min',orbit:'687 Earth days',dist:'227.9 million km (1.52 AU)',temp:'−65 °C average',moons:'2',what:'A cold desert with ancient river valleys. Many robots rest here — some silent.',why:'Our best chance of finding evidence of past life, and the first target for human explorers.',fun:'Olympus Mons is the tallest volcano known: about 22 km high.'});
db('phobos','Moon of Mars',{status:'Studied by Mars Express and MRO',launch:'—',agency:'NASA / ESA',location:'Orbits Mars every 7 h 39 min',diam:'22 km (mean)',mass:'1.07 × 10¹⁶ kg',grav:'~0.006 m/s²',rot:'Tidally locked',orbit:'0.32 days',dist:'9,376 km from Mars centre',temp:'−4 to −112 °C',moons:'0',what:'A lumpy captured-looking rock that orbits closer to its planet than any other moon.',why:'It is slowly spiralling inward and may break apart in tens of millions of years.',fun:'From Phobos, Mars fills a huge part of the sky.'});
db('deimos','Moon of Mars',{status:'Studied by Viking and Mars Express',launch:'—',agency:'NASA / ESA',location:'Orbits Mars every 30 hours',diam:'12 km (mean)',mass:'1.48 × 10¹⁵ kg',grav:'~0.003 m/s²',rot:'Tidally locked',orbit:'1.26 days',dist:'23,460 km from Mars centre',temp:'about −40 °C',moons:'0',what:'The smaller, smoother moon of Mars.',why:'Together with Phobos it hints at Mars\' violent early history.',fun:'You could almost jump off it into orbit.'});
db('ceres','Dwarf Planet',{status:'Orbited by NASA\'s Dawn (2015–2018)',launch:'Dawn: Sep 27, 2007',agency:'NASA / JPL',location:'Main Asteroid Belt',diam:'~940 km',mass:'9.38 × 10²⁰ kg',grav:'0.28 m/s²',rot:'9.07 hours',orbit:'4.6 Earth years',dist:'413.7 million km (2.77 AU)',temp:'about −105 °C',moons:'0',what:'The largest object in the asteroid belt, with bright salt deposits in Occator Crater.',why:'Ice and briny water may lie below the crust — a candidate for fuel and life.',fun:'It holds about a quarter of the belt\'s total mass.'});
db('vesta','Asteroid · Protoplanet',{status:'Orbited by Dawn (2011–2012)',launch:'Dawn: Sep 27, 2007',agency:'NASA / JPL',location:'Main Asteroid Belt',diam:'~525 km',mass:'2.59 × 10²⁰ kg',grav:'0.25 m/s²',rot:'5.34 hours',orbit:'3.63 Earth years',dist:'353 million km (2.36 AU)',temp:'−188 to −18 °C',moons:'0',what:'A differentiated rocky body with a huge south-pole impact basin.',why:'Meteorites found on Earth came from Vesta — free samples of a protoplanet.',fun:'It is the brightest asteroid seen from Earth.'});
db('pallas','Asteroid',{status:'Observed by Hubble and ground telescopes',launch:'—',agency:'—',location:'Main Asteroid Belt',diam:'~512 km',mass:'2.04 × 10²⁰ kg',grav:'0.21 m/s²',rot:'7.8 hours',orbit:'4.6 Earth years',dist:'~414 million km (2.77 AU)',temp:'about −110 °C',moons:'0',what:'The third-largest object in the belt, on a steeply tilted orbit.',why:'Its tilt keeps it away from most spacecraft routes.',fun:'It was found in 1802, the second asteroid ever discovered.'});
db('eros','Near-Earth Asteroid',{status:'NEAR Shoemaker landed on it, Feb 12, 2001',launch:'NEAR: Feb 17, 1996',agency:'NASA / JHU APL',location:'Inner Solar System',diam:'34 × 11 × 11 km',mass:'6.7 × 10¹⁵ kg',grav:'~0.0059 m/s²',rot:'5.27 hours',orbit:'1.76 Earth years',dist:'~218 million km (1.46 AU)',temp:'−150 to 100 °C',moons:'0',what:'The first asteroid ever orbited and landed on by a spacecraft.',why:'NEAR was not designed to land — it did, and kept transmitting.',fun:'It is shaped like a peanut.'});
db('bennu','Near-Earth Asteroid',{status:'OSIRIS-REx sample returned to Earth, Sep 24, 2023',launch:'OSIRIS-REx: Sep 8, 2016',agency:'NASA / University of Arizona',location:'Near Earth\'s orbit',diam:'~490 m',mass:'7.3 × 10¹⁰ kg',grav:'~0.00001 m/s²',rot:'4.3 hours',orbit:'1.2 Earth years',dist:'~168 million km (1.1 AU)',temp:'about 100 °C by day',moons:'0',what:'A rubble-pile asteroid rich in carbon and water-bearing minerals.',why:'Its samples are a time capsule from the birth of the Solar System.',fun:'Its surface was far rockier than predicted — a bigger challenge for OSIRIS-REx.'});
db('jupiter','Gas Giant',{status:'Studied by Juno, Galileo, Voyager; Europa Clipper en route',launch:'Juno: Aug 5, 2011',agency:'NASA',location:'5th planet from the Sun',diam:'139,820 km',mass:'1.898 × 10²⁷ kg',grav:'24.8 m/s²',rot:'9 h 56 min',orbit:'11.86 Earth years',dist:'778.5 million km (5.2 AU)',temp:'−110 °C (1 bar level)',moons:'95+',what:'The largest planet, with the Great Red Spot — a storm that has raged for centuries.',why:'Its moons hide oceans, and its gravity shaped the whole Solar System.',fun:'More than 1,300 Earths could fit inside it.'});
db('io','Moon of Jupiter',{status:'Observed by Galileo and Juno',launch:'Galileo: Oct 18, 1989',agency:'NASA',location:'Orbits Jupiter every 1.77 days',diam:'3,643 km',mass:'8.93 × 10²² kg',grav:'1.80 m/s²',rot:'1.77 days (tidally locked)',orbit:'1.77 days',dist:'421,700 km from Jupiter',temp:'−130 °C (surface), volcanoes much hotter',moons:'0',what:'The most volcanically active body in the Solar System.',why:'Tides from Jupiter flex it and melt its interior.',fun:'Some eruptions throw material 300 km high.'});
db('europa','Moon of Jupiter',{status:'Europa Clipper en route (launched Oct 2024)',launch:'Europa Clipper: Oct 14, 2024',agency:'NASA',location:'Orbits Jupiter every 3.55 days',diam:'3,122 km',mass:'4.80 × 10²² kg',grav:'1.31 m/s²',rot:'3.55 days',orbit:'3.55 days',dist:'671,000 km from Jupiter',temp:'about −160 °C',moons:'0',what:'An ice shell covers a global salty ocean with more water than all Earth\'s oceans.',why:'One of the best places to look for life beyond Earth.',fun:'Fuel can be made from its ice — you can refuel when landed here.'});
db('ganymede','Moon of Jupiter',{status:'Visited by Galileo and Juno; JUICE en route',launch:'JUICE (ESA): Apr 14, 2023',agency:'NASA / ESA',location:'Orbits Jupiter every 7.15 days',diam:'5,268 km',mass:'1.48 × 10²³ kg',grav:'1.43 m/s²',rot:'7.15 days',orbit:'7.15 days',dist:'1.07 million km from Jupiter',temp:'about −160 °C',moons:'0',what:'The largest moon in the Solar System — bigger than Mercury.',why:'It is the only moon with its own magnetic field.',fun:'It likely hides an ocean beneath its ice.'});
db('callisto','Moon of Jupiter',{status:'Studied by Galileo',launch:'Galileo: Oct 18, 1989',agency:'NASA',location:'Orbits Jupiter every 16.7 days',diam:'4,821 km',mass:'1.08 × 10²³ kg',grav:'1.24 m/s²',rot:'16.7 days',orbit:'16.7 days',dist:'1.88 million km from Jupiter',temp:'about −139 °C',moons:'0',what:'The most heavily cratered object known.',why:'Its surface preserves billions of years of history.',fun:'Possible ocean beneath its crust.'});
db('saturn','Gas Giant',{status:'Studied by Cassini–Huygens (ended Sep 15, 2017)',launch:'Cassini: Oct 15, 1997',agency:'NASA / ESA / ASI',location:'6th planet from the Sun',diam:'116,460 km',mass:'5.68 × 10²⁶ kg',grav:'10.4 m/s²',rot:'10 h 33 min',orbit:'29.4 Earth years',dist:'1.434 billion km (9.58 AU)',temp:'−140 °C (cloud tops)',moons:'270+',what:'Famous for its bright rings of ice and rock.',why:'Its moons Titan and Enceladus are prime targets in the search for life.',fun:'Saturn is less dense than water — it would float.'});
db('titan','Moon of Saturn',{status:'Landed on by ESA\'s Huygens probe, Jan 14, 2005; Dragonfly planned',launch:'Cassini–Huygens: Oct 15, 1997',agency:'NASA / ESA',location:'Orbits Saturn every 15.9 days',diam:'5,150 km',mass:'1.35 × 10²³ kg',grav:'1.35 m/s²',rot:'15.9 days',orbit:'15.9 days',dist:'1.22 million km from Saturn',temp:'−179 °C',moons:'0',what:'The only moon with a thick atmosphere — and lakes of liquid methane.',why:'A natural laboratory for the chemistry that preceded life.',fun:'Its thick air is so dense you could fly by flapping wings.'});
db('uranus','Ice Giant',{status:'Visited only by Voyager 2 (1986)',launch:'Voyager 2: Aug 20, 1977',agency:'NASA',location:'7th planet from the Sun',diam:'50,724 km',mass:'8.68 × 10²⁵ kg',grav:'8.87 m/s²',rot:'17 h 14 min (retrograde)',orbit:'84 Earth years',dist:'2.871 billion km (19.2 AU)',temp:'−195 °C',moons:'28+',what:'An ice giant tipped on its side, rolling around the Sun.',why:'Ice giants may be the most common planet type in the galaxy.',fun:'Its seasons last about 21 years each.'});
db('neptune','Ice Giant',{status:'Visited only by Voyager 2 (1989)',launch:'Voyager 2: Aug 20, 1977',agency:'NASA',location:'8th planet from the Sun',diam:'49,244 km',mass:'1.02 × 10²⁶ kg',grav:'11.15 m/s²',rot:'16 h 6 min',orbit:'164.8 Earth years',dist:'4.495 billion km (30.1 AU)',temp:'−200 °C',moons:'16+',what:'The windiest planet — storms exceed 2,000 km/h.',why:'Its existence was predicted with mathematics before anyone saw it (1846).',fun:'It has completed just one orbit since its discovery.'});
db('triton','Moon of Neptune',{status:'Visited by Voyager 2 (1989)',launch:'Voyager 2: Aug 20, 1977',agency:'NASA',location:'Orbits Neptune every 5.88 days (retrograde)',diam:'2,707 km',mass:'2.14 × 10²² kg',grav:'0.78 m/s²',rot:'5.88 days',orbit:'5.88 days (backwards)',dist:'354,760 km from Neptune',temp:'−235 °C',moons:'0',what:'A captured Kuiper Belt object with active nitrogen geysers.',why:'Likely a cousin of Pluto, pulled into orbit around Neptune.',fun:'It is one of the coldest places ever measured by a spacecraft.'});
db('pluto','Dwarf Planet',{status:'Flown past by New Horizons, Jul 14, 2015',launch:'New Horizons: Jan 19, 2006',agency:'NASA / JHU APL',location:'Kuiper Belt',diam:'2,377 km',mass:'1.30 × 10²² kg',grav:'0.62 m/s²',rot:'6.4 Earth days (retrograde)',orbit:'248 Earth years',dist:'5.9 billion km (39.5 AU)',temp:'−229 °C',moons:'5',what:'A complex world with mountains of water ice, nitrogen glaciers and a heart-shaped plain.',why:'New Horizons showed that small, distant worlds can still be geologically alive.',fun:'Sunlight at Pluto is about 1/1,000 as bright as at Earth.'});
db('comet67p','Comet 67P/Churyumov–Gerasimenko',{status:'Orbited and landed on by ESA\'s Rosetta mission (2014–2016)',launch:'Rosetta: Mar 2, 2004',agency:'ESA (with NASA instruments)',location:'Jupiter-family comet',diam:'~4 km (two-lobed)',mass:'~1 × 10¹³ kg',grav:'~0.0002 m/s²',rot:'12.4 hours',orbit:'6.4 Earth years',dist:'1.2–5.7 AU',temp:'about −70 °C',moons:'0',what:'A rubber-duck-shaped comet that Rosetta followed for two years.',why:'Rosetta found the first complete evidence that comets carry organic molecules.',fun:'The comet "sings" — Rosetta recorded a strange 40–50 mHz magnetic oscillation.'});
db('beagle2','Mars Lander (lost, then found)',{status:'Landed Dec 25, 2003 · found Jan 2015 · silent but intact',launch:'Jun 2, 2003 — on ESA\'s Mars Express',agency:'UK-led, ESA Mars Express',location:'Isidis Planitia, Mars',what:'Beagle 2 separated from Mars Express and was never heard from. In 2015 NASA\'s HiRISE camera on MRO imaged it: it had landed safely, but only some of its solar panels had opened — probably blocking its antenna.',why:'It was never lost; it was waiting. Its lead scientist, Colin Pillinger, died in 2014 — before the world learned it had made it.',fun:'Its wake-up tune was written by Blur; its cameras were calibrated against a Damien Hirst spot painting.'});
db('mpl','Mars Lander (lost)',{status:'Contact lost on landing, Dec 3, 1999',launch:'Jan 3, 1999',agency:'NASA / JPL',location:'South polar region of Mars',what:'Signals stopped during descent. The probable cause: landing-leg vibration was misread as touchdown, so the engines shut off too early.',why:'The failure changed how NASA tests landing software.',fun:'It carried two small Deep Space 2 penetrator probes that also went silent.'});
db('mco','Mars Orbiter (lost)',{status:'Lost on arrival, Sep 23, 1999',launch:'Dec 11, 1998',agency:'NASA / JPL',location:'Mars orbit insertion',what:'One team used metric units and another used pound-force; the spacecraft passed far too low into Mars\'s atmosphere.',why:'The most famous unit-conversion error in space history.',fun:'The mistake cost about $125 million.'});
db('schiaparelli','Mars Landing Demonstrator (lost)',{status:'Crashed Oct 19, 2016',launch:'Mar 14, 2016 — ExoMars Trace Gas Orbiter',agency:'ESA / Roscosmos',location:'Meridiani Planum, Mars',what:'Its inertial sensor misjudged altitude, so its parachute was released and engines cut early. MRO photographed the crater and parachute.',why:'The lessons were applied to the Rosalind Franklin rover\'s landing system.',fun:'The data it sent in its last minutes were still useful.'});
db('marsobs','Mars Orbiter (lost)',{status:'Contact lost Aug 21, 1993',launch:'Sep 25, 1992',agency:'NASA / JPL',location:'Approach to Mars',what:'Three days before Mars orbit insertion, communication stopped — probably after a fuel-line rupture.',why:'It was the first US Mars mission since the Viking era; its failure led to the "faster, cheaper" Mars Global Surveyor.',fun:'Its instruments were later rebuilt for other missions.'});
db('marsexpress','Mars Orbiter (active)',{status:'Operational since Dec 25, 2003',launch:'Jun 2, 2003',agency:'ESA',location:'Mars orbit',what:'ESA\'s first Mars mission. It carried Beagle 2 and has mapped the planet for over two decades.',why:'It found evidence of water ice and past liquid water.',fun:'In-game: dock to refuel and repair hull.'});
db('perseverance','Mars Rover (active)',{status:'Operating in Jezero Crater since Feb 18, 2021',launch:'Jul 30, 2020',agency:'NASA / JPL',location:'Jezero Crater, Mars',what:'Collecting rock cores for future return to Earth, and flew the Ingenuity helicopter.',why:'Part of the first Mars sample return campaign.',fun:'It recorded the first sounds ever heard from another planet\'s surface.'});
db('apollo11','Lunar Module Descent Stage',{status:'Preserved at Tranquility Base since Jul 20, 1969',launch:'Jul 16, 1969',agency:'NASA',location:'Sea of Tranquility, Moon',what:'The base of Eagle still stands on the Moon. The top half carried Armstrong and Aldrin back to orbit.',why:'A monument to the first footsteps of humans on another world.',fun:'The footprints are still there — there is no wind to erase them.'});
db('lunokhod1','Lunar Rover (silent, then found)',{status:'Silent since Sep 1971 · located by LRO in 2010',launch:'Nov 10, 1970 (Luna 17)',agency:'Soviet Union',location:'Sea of Rains, Moon',what:'The first remote-controlled robot to roam another world. It drove 10.5 km over 11 months.',why:'In 2010 NASA\'s LRO spotted it and scientists bounced a laser off its reflector — 39 years after it fell silent.',fun:'It was on the Moon before most people had a computer.'});
db('genesis','Sample Return Capsule (crashed)',{status:'Crashed Sep 8, 2004 — samples salvaged',launch:'Aug 8, 2001',agency:'NASA / JPL',location:'Utah Test and Training Range',what:'Genesis collected solar-wind particles. Its parachutes failed and it hit the desert at ~300 km/h.',why:'Scientists still recovered shards and measured the Sun\'s composition.',fun:'Teams cleaned collector fragments piece by piece.'});
db('vanguard1','Satellite (oldest in orbit)',{status:'Silent since 1964 — still orbiting',launch:'Mar 17, 1958',agency:'US Naval Research Laboratory',location:'Earth orbit',what:'Its transmitter died in 1964, but the 1.5 kg sphere is still circling Earth.',why:'It revealed that Earth is slightly pear-shaped.',fun:'It was nicknamed the "grapefruit satellite" and will orbit for hundreds more years.'});
db('skylab','Space Station Debris',{status:'Re-entered Jul 11, 1979',launch:'May 14, 1973',agency:'NASA',location:'Earth orbit (debris)',what:'America\'s first space station fell back to Earth, scattering fragments over Western Australia.',why:'It taught us how to plan controlled re-entries.',fun:'Esperance, Australia fined NASA $400 for littering.'});
db('iss','Space Station',{status:'Operational — dock with E to refuel and repair',launch:'First module: Nov 20, 1998',agency:'NASA · Roscosmos · ESA · JAXA · CSA',location:'Low Earth orbit',what:'A science laboratory continuously crewed since Nov 2, 2000.',why:'Our test bed for living in space long-term — essential for Mars.',fun:'Crews see 16 sunrises and sunsets every day.'});
db('hubble','Space Telescope',{status:'Operational',launch:'Apr 24, 1990',agency:'NASA / ESA',location:'Low Earth orbit, ~540 km',what:'Hubble changed astronomy with deep fields, exoplanet atmospheres and the Pillars of Creation.',why:'It found that the expansion of the universe is accelerating.',fun:'Its first images were blurred by a mirror flaw; astronauts fixed it in 1993.'});
db('jwst','Space Telescope',{status:'Operational at Sun–Earth L2',launch:'Dec 25, 2021',agency:'NASA / ESA / CSA',location:'Sun–Earth L2, 1.5 million km from Earth',what:'A 6.5 m gold-coated infrared telescope that sees the first galaxies and star-forming dust.',why:'It peers through dust to see nebulae and exoplanets as never before.',fun:'Its sunshield is the size of a tennis court. (Distance compressed in-game.)'});
db('pioneer10','Deep-Space Probe (silent)',{status:'Last signal Jan 23, 2003',launch:'Mar 2, 1972',agency:'NASA Ames',location:'Heading out of the Solar System toward Aldebaran',what:'First spacecraft to cross the asteroid belt and fly by Jupiter. It carries the famous Pioneer plaque.',why:'It opened the road to the outer Solar System.',fun:'The plaque shows a man, a woman, and Earth\'s position among 14 pulsars.'});
db('pioneer11','Deep-Space Probe (silent)',{status:'Contact lost Nov 1995',launch:'Apr 6, 1973',agency:'NASA Ames',location:'Interstellar space, toward Scutum / Aquila',what:'First spacecraft to fly by Saturn (Sep 1979), after passing Jupiter.',why:'It scouted the radiation belts and ring crossings that Voyager used.',fun:'It is heading toward the constellation Scutum.'});
db('voyager1','Interstellar Probe · Golden Record',{status:'Operating in interstellar space — still whispering home',launch:'Sep 5, 1977',agency:'NASA / JPL',location:'Interstellar space (~165+ AU)',what:'Voyager 1 left the heliosphere in Aug 2012 and carries the Golden Record: sounds and images of Earth.',why:'A message in a bottle for anyone who finds it. It also took the "Pale Blue Dot" photo in 1990.',fun:'The record has greetings in 55 languages and 116 images.'});
db('voyager2','Interstellar Probe · Golden Record',{status:'Operating in interstellar space',launch:'Aug 20, 1977',agency:'NASA / JPL',location:'Interstellar space (~140 AU)',what:'The only spacecraft to visit all four giant planets: Jupiter, Saturn, Uranus and Neptune.',why:'Everything we know up close about Uranus and Neptune came from it.',fun:'It crossed into interstellar space in Nov 2018.'});
db('philae','Comet Lander (lost, then found)',{status:'Landed Nov 12, 2014 · last contact Jul 2015 · found Sep 2, 2016',launch:'Rosetta: Mar 2, 2004',agency:'ESA / DLR / CNES',location:'Comet 67P/Churyumov–Gerasimenko',what:'Philae bounced twice and ended up in a shaded crevice, where its solar panels barely worked. It woke up in June 2015 and then fell silent. Rosetta photographed it in 2016, wedged in the dark.',why:'Even a failed landing made the first on-surface measurements ever taken on a comet.',fun:'Rosetta ended its mission by landing on the comet too, on Sep 30, 2016.'});
db('sgra','Supermassive Black Hole',{status:'Imaged by the Event Horizon Telescope · May 12, 2022',launch:'—',agency:'EHT · NASA Chandra, Spitzer, Hubble · ESO GRAVITY',location:'Centre of the Milky Way · ~26,700 light-years',diam:'Horizon ≈ 24 million km across',mass:'≈ 4.3 million Suns',what:'Stars like S2 whip around it at thousands of km/s, and gas swirls toward its horizon. In-game, space is compressed — real size is far smaller than its glow.',why:'Almost every large galaxy appears to host one; they shape how galaxies grow.',fun:'Near the horizon, time runs slow: that is real General Relativity — watch your clock.'});
db('s2','Star near Sagittarius A*',{status:'Tracked for 30+ years',launch:'—',agency:'ESO / UCLA Galactic Center Group',location:'Orbits Sagittarius A*',diam:'~10 × the Sun',mass:'~14 Suns',orbit:'16.05 years',what:'S2 passes within about 120 AU of the black hole at 3% of light speed.',why:'In 2018 its light was stretched by gravity exactly as Einstein predicted.',fun:'It was named after the 1990s survey that found it.'});
db('memorial','Memorial Beacon',{status:'Deployed by you',launch:'—',agency:'Recovery Pilot Program',location:'Near Sagittarius A*',what:'A beacon carrying the names of every mission that was lost, and found, and remembered.',why:'The galaxy keeps what we send it.',fun:'It is transmitting. Quietly.'});
db('m42','Nebula · Star-forming Region',{status:'Imaged by Hubble and JWST (2022)',launch:'—',agency:'NASA / ESA / CSA',location:'~1,344 light-years · Orion',diam:'~24 light-years',what:'The nearest massive star-forming region, visible to the naked eye as the middle "star" of Orion\'s sword.',why:'We watch stars and planets being born here.',fun:'Its Trapezium stars light the whole cloud.'});
db('trapezium','Young Star Cluster',{status:'Observed by Hubble, Chandra and JWST',launch:'—',agency:'NASA / ESA',location:'Heart of the Orion Nebula',what:'Four hot young stars that power the glow of the nebula.',why:'Hubble found dozens of protoplanetary disks here — planetary systems in the making.',fun:'Their light is about 100,000 times the Sun\'s.'});
db('carina','Nebula',{status:'Imaged by Hubble and JWST ("Cosmic Cliffs", Jul 2022)',launch:'—',agency:'NASA / ESA / CSA',location:'~7,500 light-years · Carina',what:'A huge nebula of gas and dust containing some of the most massive stars known.',why:'JWST\'s first-image release showed its Cosmic Cliffs, a star-forming edge.',fun:'It is four times larger than the Orion Nebula.'});
db('etacar','Massive Binary Star',{status:'Watched by Hubble for decades',launch:'—',agency:'NASA / ESA',location:'Carina Nebula',what:'A binary of enormous stars that erupted in the 1840s, blowing out two huge lobes of gas.',why:'It may explode as a supernova — someday.',fun:'It briefly became the second-brightest star in the sky.'});
db('eagle','Nebula',{status:'Imaged by Hubble (1995) and JWST (2022)',launch:'—',agency:'NASA / ESA / CSA',location:'~7,000 light-years · Serpens',what:'A young star cluster embedded in gas, famous for the Pillars of Creation.',why:'Its pillars are columns of gas where new stars are forming.',fun:'The pillars are about 4–5 light-years tall.'});
db('pillars','Pillars of Creation',{status:'Hubble 1995 · JWST 2022',launch:'—',agency:'NASA / ESA / CSA',location:'Eagle Nebula',what:'Towers of cold gas and dust, being eroded by radiation from nearby young stars.',why:'Some tips hold stars still being born.',fun:'The light you see left them roughly 7,000 years ago — and the pillars may already have been destroyed by a supernova.'});
db('mariner4','Mars Flyby Probe (silent)',{status:'Contact ended Dec 1967 · still in solar orbit',launch:'Nov 28, 1964',agency:'NASA / JPL',location:'Heliocentric orbit near Earth–Mars space',what:'On July 14–15, 1965 Mariner 4 passed about 9,800 km from Mars and returned 21 photographs: the first close-ups of another planet. They showed an ancient, cratered surface.',why:'It ended the era of imagined Martian canals and began real Mars science.',fun:'Each picture took hours to send back, one line of dots at a time.'});
db('mars96','Mars Orbiter + Landers (lost at launch)',{status:'Fell back to Earth, Nov 17, 1996',launch:'Nov 16, 1996',agency:'Russian Space Agency (with international instruments)',location:'Debris fell over the Pacific and South America',what:'Mars 96 was Russia\'s largest planetary mission, with an orbiter, two landers and two penetrators. The Block D-2 upper stage failed to fire a second time and it re-entered.',why:'Its scientists and instrument teams from many countries reused their work on later missions.',fun:'Many of its instruments were rebuilt and flew on ESA\'s Mars Express.'});
db('huygens','Titan Landing Probe (found its place)',{status:'Landed Jan 14, 2005 · transmitted ~72 min on the surface',launch:'Cassini–Huygens: Oct 15, 1997',agency:'ESA (with NASA\'s Cassini orbiter relaying data)',location:'Adiri region, Titan',what:'Huygens parachuted through Titan\'s haze for about 2.5 hours and landed on a damp, pebble-strewn plain. Its camera showed drainage channels cut by liquid methane.',why:'It is the farthest landing from Earth ever made, in the outer Solar System.',fun:'Its microphone recorded the first sounds from another moon\'s atmosphere.'});
db('ds2a','Mars Microprobe “Amundsen” (lost)',{status:'No signal after Dec 3, 1999',launch:'Jan 3, 1999 (with Mars Polar Lander)',agency:'NASA / JPL',location:'South polar layered terrain, Mars',what:'One of two Deep Space 2 penetrators. Each was about 2.4 kg and designed to hit the ice at around 190 m/s and burrow in to look for water.',why:'The probes tested a new way to explore planets with cheap, tough, tiny instruments.',fun:'The two probes were named after the polar explorers Roald Amundsen and Robert Scott.'});
db('ds2b','Mars Microprobe “Scott” (lost)',{status:'No signal after Dec 3, 1999',launch:'Jan 3, 1999 (with Mars Polar Lander)',agency:'NASA / JPL',location:'South polar layered terrain, Mars',what:'The second Deep Space 2 microprobe, released from the Mars Polar Lander cruise stage before entry.',why:'It carried the same experiment as its twin, in case one failed.',fun:'The mission cost less than $30 million for two spacecraft.'});
db('opportunity','Mars Rover (silent since 2018)',{status:'Last contact Jun 10, 2018 · mission declared complete Feb 13, 2019',launch:'Jul 7, 2003',agency:'NASA / JPL',location:'Perseverance Valley, Meridiani Planum, Mars',what:'A golf-cart-sized rover built for a 90-day mission. It kept driving for nearly 15 years and covered about 45 km.',why:'A global dust storm blocked the sunlight its solar panels needed. Engineers sent hundreds of commands; it never answered.',fun:'A popular paraphrase of its last data, “My battery is low and it\'s getting dark”, became the rover\'s epitaph.'});
db('spirit','Mars Rover (stuck, then silent)',{status:'Last contact Mar 22, 2010 · mission ended May 25, 2011',launch:'Jun 10, 2003',agency:'NASA / JPL',location:'Gusev Crater, Mars',what:'Opportunity\'s twin. It found evidence that water once shaped the rocks of Gusev Crater.',why:'It became stuck in soft sand in 2009 and could not tilt its panels toward the winter Sun.',fun:'It outlived its planned 90-day mission by more than six years.'});
db('viking2','Mars Lander',{status:'Landed Sep 3, 1976 · last contact Apr 11, 1980',launch:'Sep 9, 1975',agency:'NASA',location:'Utopia Planitia, Mars',what:'Twin of Viking 1. It sent frost-covered rock photos and kept working for more than three years.',why:'Together the two Vikings gave us our first long look at the surface of Mars and carried out the first life-detection experiments on another planet.',fun:'It photographed a thin coating of water frost on the ground in winter.'});
db('mars2','Mars Orbiter and Lander',{status:'Lander crashed Nov 27, 1971 · orbiter worked until 1972',launch:'May 19, 1971',agency:'Soviet Union',location:'Mars (southern hemisphere)',what:'During a global dust storm the descent went wrong and the lander struck the surface at speed. It was the first human-made object to reach Mars.',why:'Its orbiter sibling kept sending data for months, mapping the dust storm and the planet below.',fun:'The lander carried a small walking rover tethered by cables, which never got to move.'});
db('viking1','Mars Lander (Thomas Mutch Memorial Station)',{status:'Landed Jul 20, 1976 · last contact Nov 11, 1982',launch:'Aug 20, 1975',agency:'NASA',location:'Chryse Planitia, Mars',what:'The first US lander to operate on Mars. It sent the first colour pictures from the surface and ran biology experiments.',why:'A faulty software update caused it to lose its antenna pointing, and contact was lost.',fun:'It was renamed in memory of Thomas Mutch, who led its imaging team.'});
db('mars3','Mars Lander (14 seconds)',{status:'Landed Dec 2, 1971 · transmitted for about 15 to 20 seconds',launch:'May 28, 1971',agency:'Soviet Union',location:'Southern Mars, Ptolemaeus region',what:'The first spacecraft to make a soft landing on Mars.',why:'Transmission stopped after roughly 15 seconds, possibly because of the huge dust storm raging at the time.',fun:'Its tiny rover never left the lander.'});
db('luna9','Moon Lander (first soft landing)',{status:'Landed Feb 3, 1966 · batteries ran out after about three days',launch:'Jan 31, 1966',agency:'Soviet Union',location:'Oceanus Procellarum, Moon',what:'The first spacecraft to make a controlled soft landing on another world and to send back pictures from its surface.',why:'It proved the lunar surface was firm enough to land on.',fun:'Its panoramas were published by a British radio observatory before the Soviet release.'});
db('venera7','Venus Lander (first from another planet)',{status:'Landed Dec 15, 1970 · signal for about 23 minutes',launch:'Aug 17, 1970',agency:'Soviet Union',location:'Surface of Venus',what:'The first spacecraft to transmit data from the surface of another planet.',why:'The surface is about 475 °C with crushing pressure, and nothing electronic lasts long.',fun:'Its first signal was so weak that engineers nearly missed it.'});

db('roadster','Easter egg · Tesla Roadster',{status:'Still in solar orbit, with a spacesuit-clad mannequin named Starman',launch:'Feb 6, 2018 (Falcon Heavy test flight)',agency:'SpaceX',location:'Heliocentric orbit crossing the orbit of Mars',what:'The payload of the first Falcon Heavy launch: an electric car playing “Space Oddity”, with “Don\'t Panic” on the dashboard.',why:'It proved a rocket powerful enough to send serious payloads towards Mars.',fun:'It is the first car in interplanetary space.'});
const ROWS=[['TYPE','type'],['STATUS','status'],['LAUNCHED','launch'],['AGENCY','agency'],['LOCATION','location'],['DIAMETER','diam'],['MASS','mass'],['SURFACE GRAVITY','grav'],['ROTATION','rot'],['ORBITAL PERIOD','orbit'],['FROM THE SUN','dist'],['TEMPERATURE','temp'],['MOONS','moons']];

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

/* ---------- MISSIONS ---------- */
const MISSIONS=[
{id:'m1',n:1,title:'OPERATION BEAGLE',tag:'Mars · 2003 → 2015',seq:true,
 brief:'Christmas Day, 2003. ESA\'s little lander Beagle 2 dropped toward Isidis Planitia — and was never heard from again. In January 2015, NASA\'s HiRISE camera found it sitting on the surface, intact, with panels only partly open. It was never lost. It was waiting. Fly to Mars, recover Beagle 2, and bring it home.',
 intro:[['HOUSTON','Recovery Pilot, you are cleared for launch. Twelve years that little lander sat there, waiting for someone to look.'],['HOUSTON','Hold W to lift off. Get above 500 units, then set course for Mars — Isidis Planitia.']],
 obj:[{id:'launch',t:'Launch from Earth (climb above 500 u)',ev:'launch'},{id:'beagle',t:'Recover Beagle 2 on Mars (press E within 100 u)',ev:'collect:beagle2',tgt:'beagle2'},{id:'home',t:'Land safely on Earth (< 5 m/s) with Beagle 2',ev:'home',tgt:'earth'}],
 done:[['HOUSTON','Beagle 2 is home. The team that built it is on the phone. Professor Pillinger never lived to see this day, pilot — but you brought it back for him.']],reward:{score:2000,perk:'cells',txt:'Efficient fuel cells · fuel use −15%'}},
{id:'m2',n:2,title:'TRANQUILITY',tag:'Moon · 1969 · 1970',
 brief:'July 20, 1969: the Eagle\'s descent stage was left on the Moon, still standing where it landed. A year later the Soviet rover Lunokhod 1 trundled across the Sea of Rains for eleven months, then fell silent — until NASA\'s LRO found it in 2010 and scientists bounced a laser off its reflector. Pay your respects to both.',
 intro:[['HOUSTON','Two machines on the Moon. One whose footprints are still there because there\'s no wind. One that sat silent for thirty-nine years.']],
 obj:[{id:'near',t:'Approach Tranquility Base on the Moon',ev:'near:apollo11:700',tgt:'apollo11'},{id:'a11',t:'Honor Apollo 11\'s descent stage',ev:'collect:apollo11',tgt:'apollo11'},{id:'luno',t:'Recover Lunokhod 1 in the Sea of Rains',ev:'collect:lunokhod1',tgt:'lunokhod1'}],
 done:[['HOUSTON','Two nations. Two machines. One Moon. Thank you for visiting them.']],reward:{score:1500,perk:'armor',txt:'Reinforced hull · impact damage −20%'}},
{id:'m3',n:3,title:'THE GRAVEYARD OF MARS',tag:'Mars · 1993 – 2016',
 brief:'Mars has swallowed more spacecraft than any other planet. Mars Observer (1993), Mars Polar Lander and Mars Climate Orbiter (1999), ESA\'s Schiaparelli (2016) — each one a lesson written in loss. Gather what remains. Each failure taught us how to land the rovers that work today.',
 intro:[['HOUSTON','Each of these failures taught us something. Climate Orbiter: check your units. Polar Lander: check your sensors. They are why Perseverance is alive.']],
 obj:[{id:'mpl',t:'Recover Mars Polar Lander (south pole)',ev:'collect:mpl',tgt:'mpl'},{id:'mco',t:'Recover Mars Climate Orbiter (low Mars orbit)',ev:'collect:mco',tgt:'mco'},{id:'sch',t:'Recover Schiaparelli (Meridiani Planum)',ev:'collect:schiaparelli',tgt:'schiaparelli'},{id:'mob',t:'Recover Mars Observer (high Mars orbit)',ev:'collect:marsobs',tgt:'marsobs'}],
 done:[['HOUSTON','Four failures, and every one made the next landing safer. That is what \'lost\' really means: the price of getting it right later.']],reward:{score:2500,perk:'thrust',txt:'Tuned thrusters · +15% acceleration'}},
{id:'m4',n:4,title:'THE VOYAGERS',tag:'Interstellar space · 1977',
 brief:'Launched in 1977 to take advantage of a once-in-175-years planetary alignment, Voyager 1 and 2 each carry a Golden Record: greetings in 55 languages, whale song, a mother\'s first words to her baby. Both are now beyond the Sun\'s influence, whispering home with less power every year. Go and sit with them.',
 intro:[['HOUSTON','They are further from home than anything humans ever built. Still talking. Still trying.']],
 obj:[{id:'v1',t:'Visit Voyager 1',ev:'collect:voyager1',tgt:'voyager1'},{id:'v2',t:'Visit Voyager 2',ev:'collect:voyager2',tgt:'voyager2'}],
 done:[['HOUSTON','Two little spacecraft, carrying us. We should all try to be that brave.']],reward:{score:2500,perk:'scanner',txt:'Long-range scanner · radar range ×2'}},
{id:'m5',n:5,title:'THE HEART OF THE GALAXY',tag:'Sagittarius A* · 26,670 light-years',
 brief:'Every star in the Milky Way orbits a monster: Sagittarius A*, 4.3 million times the mass of the Sun. Light cannot leave it. Time slows near it. Open the hyperdrive, cross 26,670 light-years, plant the Memorial Beacon, and upload the Archive: the last signal of every machine you have recovered, broadcast from the heart of the galaxy.',
 intro:[['HOUSTON','Hyperdrive core is warm. Fifty thousand light-years a second — that\'s how fast you\'ll move. It will still take a moment to cross the galaxy.'],['HOUSTON','Keep your distance from the horizon. The clock runs slower the closer you get.']],
 obj:[{id:'go',t:'Hyperdrive to Sagittarius A* (press H)',ev:'visit:sgra',tgt:'sgra'},{id:'near',t:'Approach within 40,000 u of the black hole',ev:'near:sgra:40000',tgt:'sgra'},{id:'dep',t:'Deploy the Memorial Beacon (press E)',ev:'deploy:memorial',tgt:'memorial'}],
 done:[['HOUSTON','The beacon is lit. Every name on it will outlast this mission. Come home, pilot.']],reward:{score:4000,perk:'hyper',txt:'Hyperdrive coils tuned · cooldown −35%'}},
{id:'m6',n:6,title:'THE PIONEERS',tag:'Deep space · 1972 · 1973',
 brief:'Pioneer 10 flew through the asteroid belt and past Jupiter; its last faint signal arrived on January 23, 2003. Pioneer 11 followed to Saturn and fell silent in 1995. Each carries a plaque designed by Carl Sagan, Frank Drake and Linda Salzman Sagan: a man, a woman, and a map to home.',
 intro:[['HOUSTON','They went where nothing had gone before. Nobody told them whether it was possible.']],
 obj:[{id:'p10',t:'Recover Pioneer 10',ev:'collect:pioneer10',tgt:'pioneer10'},{id:'p11',t:'Recover Pioneer 11',ev:'collect:pioneer11',tgt:'pioneer11'}],
 done:[['HOUSTON','Pioneers are the ones who go first and don\'t come back. Thank you for going back for them.']],reward:{score:2000,txt:'Pioneer plaque added to the memorial'}},
{id:'m7',n:7,title:'PHILAE\'S LAST LIGHT',tag:'Comet 67P · 2014 – 2016',
 brief:'ESA\'s Rosetta spent two years beside comet 67P. Its lander Philae bounced twice and wedged itself in the shadows, where the Sun could hardly reach its panels. It sent data until July 2015 — and was found, in a crevice, by Rosetta\'s camera in September 2016. Rosetta then joined it on the surface.',
 intro:[['HOUSTON','Mind the gravity. The comet barely has any — one hard thrust and you\'ll leave it behind.']],
 obj:[{id:'near',t:'Fly to comet 67P (main belt, ~21,500 u from the Sun)',ev:'near:comet67p:900',tgt:'comet67p'},{id:'ph',t:'Recover Philae',ev:'collect:philae',tgt:'philae'}],
 done:[['HOUSTON','Rosetta stayed. Philae kept trying. You made sure someone knew.']],reward:{score:2500,txt:'+ ice-mining unlocked: land on icy bodies to refuel'}},
{id:'m8',n:8,title:'SILENT ORBITS',tag:'Earth · 1958 – 2004',
 brief:'Vanguard 1, launched in 1958, is the oldest human-made object still in orbit — silent since 1964. Skylab, America\'s first station, fell in 1979. Genesis brought home the Sun\'s breath in 2004, and its parachute failed. Visit all three before the Earth forgets.',
 intro:[['HOUSTON','Low Earth orbit is crowded with ghosts. Vanguard\'s been up there since before anyone alive today had a smartphone.']],
 obj:[{id:'van',t:'Honor Vanguard 1',ev:'collect:vanguard1',tgt:'vanguard1'},{id:'sky',t:'Honor Skylab',ev:'collect:skylab',tgt:'skylab'},{id:'gen',t:'Recover Genesis capsule (Utah desert)',ev:'collect:genesis',tgt:'genesis'}],
 done:[['HOUSTON','Not everything that fails is wasted. Genesis still taught us what the Sun is made of.']],reward:{score:2000,txt:'Orbital debris catalogued'}},
{id:'m9',n:9,title:'THE EYES THAT NEVER BLINK',tag:'Hubble · Webb · ISS',
 brief:'Hubble launched in 1990 with a flawed mirror and was rescued by astronauts in 1993. James Webb launched on Christmas Day 2021 and now watches the first galaxies from a million miles away. Neither of them was lost. They were saved — which is the other half of the story. Visit them, and dock with the station that keeps people in orbit.',
 intro:[['HOUSTON','Some missions are not rescued by luck. They are rescued by people who refuse to give up.']],
 obj:[{id:'iss',t:'Dock with the ISS (relative speed < 12 m/s)',ev:'dock:iss',tgt:'iss'},{id:'hub',t:'Scan Hubble',ev:'scan:hubble',tgt:'hubble'},{id:'jw',t:'Scan the James Webb Space Telescope',ev:'scan:jwst',tgt:'jwst'}],
 done:[['HOUSTON','Hubble and Webb look backwards in time. And the people who built them looked forward.']],reward:{score:2500,txt:'Observatory data archived'}},
{id:'m10',n:10,title:'THE PILLARS & THE NURSERY',tag:'Orion · Carina · Eagle',
 brief:'Out among the nebulae, new stars are being born from clouds of gas and dust. Hubble photographed the Pillars of Creation in 1995; JWST re-imaged them in 2022. Fly to three stellar nurseries and scan their stars. Nebulae are rich in hydrogen — your ship\'s ramscoop will refuel itself.',
 intro:[['HOUSTON','These aren\'t lost. They\'re beginning. Go and see where the lost things come from.']],
 obj:[{id:'tr',t:'Scan the Trapezium in the Orion Nebula',ev:'scan:trapezium',tgt:'trapezium'},{id:'et',t:'Scan Eta Carinae in the Carina Nebula',ev:'scan:etacar',tgt:'etacar'},{id:'pi',t:'Scan the Pillars of Creation (Eagle Nebula)',ev:'scan:pillars',tgt:'pillars'}],
 done:[['HOUSTON','Pilot — the Archive is filling up. Three files are still open on my desk: Mariner, Huygens, and the little probes of Deep Space 2.']],reward:{score:5000,txt:'Galactic Pilot — Archive almost whole'}},
{id:'m11',n:11,title:'FIRST EYES',tag:'Mariner 4 · Mars 96 · 1965 – 1996',
 brief:'On July 14, 1965, Mariner 4 flew past Mars and sent home 21 photographs: the first close-up pictures of another planet. They showed craters, not canals, and changed what humanity believed about Mars. Mariner 4 fell silent in 1967 and still circles the Sun. Thirty-one years later, Russia\'s ambitious Mars 96 never left Earth\'s grip: its upper stage failed to fire, and it fell back over the Pacific and South America. Honor the first eyes, then the last hope that never got to see.',
 intro:[['HOUSTON','Mariner 4 had less computing power than a pocket calculator. Twenty-one pictures, sent one slow line at a time — and they rewrote a planet.'],['HOUSTON','Find it in orbit around the Sun, between Earth and Mars. Then go and find what is left of Mars 96.']],
 obj:[{id:'m4',t:'Honor Mariner 4 in solar orbit (between Earth and Mars)',ev:'collect:mariner4',tgt:'mariner4'},{id:'m96',t:'Recover Mars 96 debris (Earth, Pacific side of South America)',ev:'collect:mars96',tgt:'mars96'},{id:'sc',t:'Scan Mars (press E near the planet)',ev:'scan:mars',tgt:'mars'}],
 done:[['HOUSTON','Some missions see so much they cannot be forgotten. Others never got to see at all. Both belong in the Archive.']],reward:{score:2500,txt:'Mars atlas added to the Archive'}},
{id:'m12',n:12,title:'HUYGENS',tag:'Titan · January 14, 2005',
 brief:'On January 14, 2005, ESA\'s Huygens probe drifted down through the orange haze of Titan on a parachute and became the first machine ever landed in the outer Solar System. For about 72 minutes it sent home pictures of river channels and a dim, damp plain, until the signal faded. Land softly on Titan, where the air is thick enough to slow you, and sit beside it.',
 intro:[['HOUSTON','Titan\'s atmosphere is thicker than Earth\'s. Use it: let drag do the braking, and keep your descent gentle.'],['PILOT','A river channel, on a moon of Saturn.']],
 obj:[{id:'tt',t:'Land safely on Titan (< 5 m/s)',ev:'land:titan',tgt:'titan'},{id:'hu',t:'Honor the Huygens probe (press E)',ev:'collect:huygens',tgt:'huygens'}],
 done:[['HOUSTON','Seventy-two minutes of data from a world nobody had seen. Huygens did more than anyone dared hope.']],reward:{score:2500,txt:'Titan survey added to the Archive'}},
{id:'m13',n:13,title:'DEEP SPACE 2',tag:'Mars south pole · December 3, 1999',
 brief:'Riding on Mars Polar Lander in 1999 were two tiny probes named Amundsen and Scott, each about the size of a grapefruit, built to slam into the polar ice at 190 metres per second and burrow in. They were called Deep Space 2. Their signals were due hours after landing. Nothing ever came. Find them near the south pole of Mars, and bring their last signals home to the Archive.',
 intro:[['HOUSTON','They were never meant to survive the crash — just to talk afterwards. Nobody ever heard them.'],['PILOT','Then we will listen now.']],
 obj:[{id:'d1',t:'Recover Deep Space 2 “Amundsen”',ev:'collect:ds2a',tgt:'ds2a'},{id:'d2',t:'Recover Deep Space 2 “Scott”',ev:'collect:ds2b',tgt:'ds2b'},{id:'sp',t:'Land safely on Mars (< 5 m/s)',ev:'land:mars',tgt:'mars'}],
 done:[['HOUSTON','Two probes, two names, one last silent leap. You gave them an ending.']],reward:{score:5000,txt:'Galactic Pilot — Deep Space commendation'}},
{id:'m14',n:14,title:'MY BATTERY IS LOW',tag:'Mars · 2004 → 2019',
 brief:'Two rovers, built for ninety days each, landed on Mars in January 2004. Spirit became stuck in sand in 2009 and went quiet in 2010. Opportunity roamed for almost fifteen years until a planet-wide dust storm blotted out the Sun in 2018. The rovers are still out there, resting where they stopped. Go and find them.',
 intro:[['HOUSTON','They outlived their warranty by more than a decade. Be kind to them.'],['PILOT','Always.']],
 obj:[{id:'sp',t:'Recover Spirit in Gusev Crater',ev:'collect:spirit',tgt:'spirit'},{id:'op',t:'Recover Opportunity on Meridiani Planum',ev:'collect:opportunity',tgt:'opportunity'},{id:'ld',t:'Touch down on Mars (< 5 m/s)',ev:'land:mars',tgt:'mars'}],
 done:[['HOUSTON','Rest well, both of you. Thank you for fifteen years of postcards.']],reward:{score:3500,txt:'Rover Keeper commendation'}},
{id:'m15',n:15,title:'FIRST FOOTPRINTS',tag:'Surface firsts · 1966 – 1976',
 brief:'Before humans walked on other worlds, small robots went first. Luna 9 touched the Moon in 1966. Mars 3 spoke for seconds in 1971. Venera 7 whispered up from the furnace of Venus in 1970. Viking 1 sent Mars home in colour in 1976. Find the pioneers of the surface.',
 intro:[['HOUSTON','Every landing you make stands on the shoulders of these.']],
 obj:[{id:'l9',t:'Recover Luna 9 on the Moon',ev:'collect:luna9',tgt:'luna9'},{id:'v7',t:'Recover Venera 7 on Venus',ev:'collect:venera7',tgt:'venera7'},{id:'m3',t:'Recover Mars 3',ev:'collect:mars3',tgt:'mars3'},{id:'vk',t:'Recover Viking 1 at Chryse Planitia',ev:'collect:viking1',tgt:'viking1'}],
 done:[['HOUSTON','Four worlds, four firsts. Quite a family album.']],reward:{score:4000,txt:'Surface Pioneer commendation'}},
{id:'m16',n:16,title:'BOOTS ON THE GROUND',tag:'Moon · on foot',
 brief:'Machines can go first, but the story is better when someone walks it. Land on the Moon, step out of the airlock, collect samples from the regolith and plant a flag. Take your time. Breathe slowly. The suit has air for a while.',
 intro:[['HOUSTON','Land, press N to leave the seat, walk to the airlock at the back and press E. Then step out.']],
 obj:[{id:'ld',t:'Land on the Moon (< 5 m/s)',ev:'land:moon',tgt:'moon'},{id:'ev',t:'Step out of the ship onto the Moon (N, walk to the airlock, E)',ev:'eva:moon'},{id:'sm',t:'Collect 3 samples on foot (E near a glowing rock)',ev:'samples:3'},{id:'fl',t:'Plant a flag (I)',ev:'flag:moon'}],
 done:[['HOUSTON','One small step, pilot. Welcome back inside.']],reward:{score:3000,perk:'suit',txt:'Suit air lasts twice as long'}}
,{id:'m17',n:17,title:'THE OTHER LANDERS',tag:'Mars · twin machines',
 brief:'Mars has more stories than the ones we know best. Viking 2 worked for three years in the cold of Utopia Planitia. Mars 2 never got the chance. Find both, and honour them.',
 intro:[['HOUSTON','Two more names for the archive, pilot. One worked hard, one fell short. Both deserve a visit.']],
 obj:[{id:'v2',t:'Recover Viking 2 at Utopia Planitia',ev:'collect:viking2',tgt:'viking2'},{id:'m2',t:'Recover Mars 2 in the southern highlands',ev:'collect:mars2',tgt:'mars2'}],
 done:[['HOUSTON','Two more voices in the archive. Thank you, pilot.']],reward:{score:2500,perk:'scanner',txt:'Mars Remembered · radar ×2'}}
];
const MBY={};MISSIONS.forEach(m=>MBY[m.id]=m);
const PERK_TXT={cells:'FUEL USE −15%',armor:'IMPACT DAMAGE −20%',thrust:'ACCELERATION +15%',scanner:'RADAR ×2',hyper:'HYPERDRIVE COOLDOWN −35%',suit:'SUIT AIR ×2'};
function evt(name){
 for(const m of MISSIONS){if(S.mdone[m.id])continue;const st=S.mobj[m.id]||(S.mobj[m.id]={});
  for(const o of m.obj){if(st[o.id])continue;if(o.ev===name){st[o.id]=true;objDone(m,o)}if(m.seq)break}
  if(m.obj.every(o=>st[o.id])&&!S.mdone[m.id])missionDone(m)}
 refreshMissions();
}
function objDone(m,o){saveGame();S.score+=100;AUD.chime();toast('OBJECTIVE COMPLETE — '+o.t.split('(')[0].trim(),'good');autoTarget()}
function missionDone(m){
 S.mdone[m.id]=true;S.mstars[m.id]=starsFor(m);S.score+=m.reward.score;if(m.reward.perk)S.perks[m.reward.perk]=true;
 $('mcT').textContent=m.title;$('mcR').textContent='★'.repeat(S.mstars[m.id])+'☆'.repeat(3-S.mstars[m.id])+'  +'+fmt(m.reward.score)+' PTS · '+m.reward.txt.toUpperCase();
 const e=$('mcomp');e.classList.remove('gone','out');const c=e.cloneNode(true);e.replaceWith(c);AUD.fanfare();
 setTimeout(()=>c.classList.add('out'),4600);setTimeout(()=>c.classList.add('gone'),5400);
 setTimeout(()=>subs(m.done),2200);F7.lbPush();setTimeout(()=>F7.quiz(m.id),9500);saveGame();
 const left=MISSIONS.filter(x=>!S.mdone[x.id]);
 if(!left.length)setTimeout(epilogue,9000);else if(S.track===m.id){S.track=left[0].id;autoTarget()}
}
function autoTarget(){const m=MBY[S.track];if(!m)return;const st=S.mobj[m.id]||{};const o=m.obj.find(x=>!st[x.id]);if(o&&o.tgt)S.target=o.tgt}
function currentObj(){const m=MBY[S.track];if(!m||S.mdone[m.id])return null;const st=S.mobj[m.id]||{};return m.obj.find(x=>!st[x.id])||null}
const NEAR=[];MISSIONS.forEach(m=>m.obj.forEach(o=>{if(o.ev.startsWith('near:')){const[,id,d]=o.ev.split(':');NEAR.push({ev:o.ev,id,d:+d})}}));
let nearT=0;
function missionTick(dt){
 nearT-=dt;if(nearT>0)return;nearT=.3;
 for(const n of NEAR){const e=byId[n.id];if(e&&e.loc===S.loc&&S.pos.distanceTo(e.pos)-(e.R||0)<n.d)evt(n.ev)}
 if(!S.flags.launched&&!S.landed&&S.loc==='sol'&&S.pos.distanceTo(earth.pos)-earth.R>500){S.flags.launched=true;evt('launch');subs([['HOUSTON','Tower clear. Great climb, pilot. Mars is a long way — try the throttle slider, or warp with J.']])}
 if(S.landed&&S.landed===earth&&S.collected.beagle2&&!S.mdone.m1)evt('home');
}
function refreshMissions(){buildMissionList();$('misCount').textContent=Object.keys(S.mdone).length+'/'+MISSIONS.length;buildInventory()}
let subQ=[],subT=0;
function subs(lines){subQ.push(...lines);if(subT<=0)nextSub()}
function nextSub(){const l=subQ.shift();if(!l){$('subs').innerHTML='';subT=0;return}$('subs').innerHTML=`<div class="ln"><span class="who">${l[0]==='HOUSTON'?'HOUSTON · DANA':l[0]}</span>${l[1]}</div>`;subT=Math.max(3.6,l[1].length*.055);AUD.click()}
function openBrief(m){
 S.briefM=m;$('bkKick').textContent='MISSION '+pad2(m.n)+' · BRIEFING';$('bkTitle').textContent=m.title;$('bkTag').textContent=m.tag;$('bkObjs').innerHTML=m.obj.map(o=>`<div>${o.t}</div>`).join('');
 const el=$('bkTxt');el.textContent='';let i=0;clearInterval(openBrief.iv);openBrief.iv=setInterval(()=>{i+=2;el.textContent=m.brief.slice(0,i);if(i>=m.brief.length)clearInterval(openBrief.iv)},16);
 S.prevUi=S.ui;setUI('brief');AUD.open();S.mseen[m.id]=true;VO.say(m.brief,'NARRATOR')}
function epilogue(){
 $('epiNames').textContent=LOSTIDS.map(i=>(byId[i]?byId[i].name:i).toUpperCase()).join('  ·  ');
 startCredits();$('epiStats').textContent='FINAL SCORE '+fmt(S.score)+' · TIME '+Math.floor(S.playTime/60)+'m '+Math.floor(S.playTime%60)+'s';setUI('epi');AUD.fanfare()}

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
function respawn(){EVA.end();if(SURF.b)SURF.exit(true);S.hull=100;S.fuel=100;S.hfuel=100;S.over=false;S.vel.set(0,0,0);S.orbit=false;S.timeScale=1;S.thr.set(0,0,0);S.warp=null;S.hyper=null;S.hyperCd=0;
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
 if(e.interact==='deploy'){if(S.found.memorial){toast('BEACON ALREADY LIT','warn');return}S.found.memorial=true;S.score+=500;AUD.fanfare();chimeToast('MEMORIAL BEACON DEPLOYED  +500');deployArchive();evt('deploy:'+e.id);saveGame()}
}
function chimeToast(msg,cls){toast(msg,cls||'good');AUD.chime()}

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
  const f=$('fxFlash');f.style.transition='none';f.style.opacity=.8;requestAnimationFrame(()=>{f.style.transition='opacity .9s';f.style.opacity=0})}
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
 AUD.whoosh(3.5);toast('HYPERDRIVE SPOOLING → '+LOC[to].name,'warn');$('hyperHud').classList.remove('gone')}
function hyperStep(dtR){
 const h=S.hyper;h.t+=dtR;S.thr.set(0,0,0);
 if(h.t<h.spool){h.phase='spool';h.amt=smooth(0,h.spool,h.t)*.75;S.shake=Math.max(S.shake,h.amt*.5);$('hvSpd').textContent='SPOOLING';$('hvSub').textContent='CHARGING HYPERDRIVE COILS · '+Math.round(h.amt/.75*100)+'%'}
 else if(h.t<h.spool+h.transit){h.phase='transit';const u=(h.t-h.spool)/h.transit,e=u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;h.amt=1;
  S.gpos=[lerp(h.from[0],h.dest[0],e),lerp(h.from[1],h.dest[1],e)];
  const sp=Math.sin(u*PI)*Math.max(50000,h.ly/h.transit*1.6);$('hvSpd').textContent=fmt(Math.max(sp,3000))+' ly/s';$('hvSub').textContent=`TRANSIT TO ${LOC[h.to].name} · ${fmt(h.ly*(1-e))} LY REMAINING`;
  if(!h.swapped&&u>=.96){h.swapped=true;setLocation(h.to,true);S.hyper=h;const f=$('fxFlash');f.style.transition='none';f.style.opacity=1;requestAnimationFrame(()=>{f.style.transition='opacity 1.4s';f.style.opacity=0})}}
 else if(h.t<h.spool+h.transit+h.exit){h.phase='exit';const u=(h.t-h.spool-h.transit)/h.exit;h.amt=1-smooth(0,1,u);$('hvSpd').textContent='DROPPING OUT';$('hvSub').textContent='ARRIVING · '+LOC[h.to].name}
 else{S.hyper=null;S.hyperCd=25*(S.perks.hyper?.65:1)*(S.upg&&S.upg.cool?1-.1*S.upg.cool:1);$('hyperHud').classList.add('gone');chimeToast('ARRIVED · '+LOC[S.loc].name+' · '+LOC[S.loc].sub,'cyan');refBody();S.vel.copy(S.refVel);saveGame()}
}

/* ---------- HUD / UI ---------- */
function toast(msg,cls){try{V9.nlog.push(new Date().toLocaleTimeString()+'  '+msg);if(V9.nlog.length>120)V9.nlog.shift()}catch(x){}msg=({good:'✔ ',warn:'⚠ ',bad:'✖ ',cyan:'◆ '}[cls]||'')+msg;const d=document.createElement('div');d.className='toast '+(cls||'');d.textContent=msg;$('toasts').appendChild(d);while($('toasts').children.length>4)$('toasts').firstChild.remove();setTimeout(()=>d.remove(),4400)}
function flashDmg(){const d=$('fxDmg');d.style.transition='none';d.style.opacity=.9;requestAnimationFrame(()=>{d.style.transition='opacity 1.2s';d.style.opacity=0})}
function alertFor(msg,sec){S.alertMsg=msg;S.alertT=sec}
const fmtT=s=>s<60?Math.round(s)+'s':s<3600?Math.floor(s/60)+'m '+Math.round(s%60)+'s':Math.floor(s/3600)+'h '+Math.floor(s%3600/60)+'m';
const dName=e=>e.name;
function buildMissionList(){
 const el=$('misList');let h='';
 for(const m of MISSIONS){const st=S.mobj[m.id]||{},done=!!S.mdone[m.id],open=S.openMis===m.id,tr=S.track===m.id;
  h+=`<div class="mis ${done?'done':''} ${tr?'tracked':''} ${open?'open':''}" data-m="${m.id}"><div class="mh" data-act="mopen" data-m="${m.id}"><div>${pad2(m.n)} · ${m.title}<small>${m.tag}</small></div><span class="st">${done?'✔ '+'★'.repeat(S.mstars[m.id]||1):tr?'TRACKED':''}</span></div>
  <div class="mb"><div><div class="mi">${m.brief.slice(0,230)}…<div style="margin:8px 0 4px">${m.obj.map(o=>`<div class="ob ${st[o.id]?'ok':''}"><i>${st[o.id]?'✔':'○'}</i><span>${o.t}</span></div>`).join('')}</div>
  <div style="margin-top:8px;display:flex;gap:6px"><button class="key sm" data-act="brief" data-m="${m.id}">Briefing</button>${done?'':`<button class="key sm amb" data-act="track" data-m="${m.id}">Track</button>`}</div></div></div></div></div>`}
 el.innerHTML=h}
function buildDbList(q){
 q=(q||'').toLowerCase();const list=ents.filter(e=>DB[e.id]&&(!q||e.name.toLowerCase().includes(q)||e.id.includes(q))).sort((a,b)=>a.name.localeCompare(b.name));
 $('dbList').innerHTML=list.map(e=>`<div class="dbi" data-act="db" data-id="${e.id}">${e.name}<span>${DB[e.id].type.split('·')[0].slice(0,18)}</span></div>`).join('')}
function buildControls(){
 const rows=isTouch?[['Joystick','Move / strafe'],['Drag right','Look'],['UP / DOWN','Vertical thrust'],['BOOST','Afterburner'],['STOP','Full stop'],['AUTO','Autopilot to target'],['LABELS','Object labels'],['FULL','Fullscreen'],['ACT','Collect / dock / scan'],['ROLL','Roll'],['CAMERA','Cycle 1st/2nd/3rd'],['MAP','Chart'],['≡','Menu']]
 :[['W / S','Thrust / brake'],['A / D','Strafe'],['Space / F','Up / down'],['Shift','Boost'],['Q / Z','Roll'],['Mouse','Look'],['X','Full stop'],['E','Collect · dock · scan'],['P','Camera 1st/2nd/3rd'],['M','Map'],['H','Hyperdrive'],['J','Short warp'],['O','Orbit autopilot'],['B','Sidebar'],['V','Ship status'],['T','Time-lapse'],['K','Photo mode'],['L','Object labels'],['G','Autopilot: go to target'],['C','Match target velocity'],['`','Orbit path line'],['Y','Cruise drive (1:1 scale)'],['N','Leave pilot seat'],['I','Plant flag'],['\\','Where am I?'],['\'','Hangar shop'],[';','Earth atlas (fly to a city)'],[']','Toggle 1:1 / compact scale'],['F5 / F9','Quick save / load'],['R','New game'],['U','Fullscreen'],['Mouse drag','Look / steer'],['Tab','Capture / free mouse'],['1–0','Throttle'],['Scroll','Radar range'],['Esc','Pause']];
 $('ctlList').innerHTML=rows.map(r=>`<b>${r[0]}</b><span>${r[1]}</span>`).join('');$('devTxt').textContent=isTouch?'TOUCH':'KEYBOARD + MOUSE'}
function syncSettingsUI(){
 $('setVol').value=settings.vol;$('setSens').value=settings.sens;$('setSound').textContent=settings.sound?'ON':'OFF';$('setSound').classList.toggle('on',settings.sound);
 $('setFps').textContent=settings.fps?'ON':'OFF';$('setFps').classList.toggle('on',settings.fps);$('setPause').textContent=settings.pauseMenu?'ON':'OFF';$('setPause').classList.toggle('on',settings.pauseMenu);
 document.querySelectorAll('[data-g]').forEach(b=>b.classList.toggle('on',b.dataset.g===settings.gfx));document.querySelectorAll('[data-p]').forEach(b=>b.classList.toggle('on',b.dataset.p===settings.physics))}
function openSec(sec){S.openSec=S.openSec===sec?'':sec;document.querySelectorAll('.acc').forEach(a=>a.classList.toggle('open',a.dataset.sec===S.openSec))}
$('side').addEventListener('click',e=>{
 const hd=e.target.closest('.acc>.hd');if(hd){/* sections added later bring their own handler; toggling here too would close them again */if(!hd.onclick)openSec(hd.parentElement.dataset.sec);AUD.click();return}
 const t=e.target.closest('[data-act]');if(!t)return;AUD.click();const a=t.dataset.act;
 if(a==='mopen'){S.openMis=S.openMis===t.dataset.m?'':t.dataset.m;buildMissionList()}
 else if(a==='track'){S.track=t.dataset.m;autoTarget();startMissionTimer(MBY[S.track]);buildMissionList();toast('TRACKING · '+MBY[S.track].title,'cyan');if(!S.mseen[S.track]){toggleSide(false);openBrief(MBY[S.track])}}
 else if(a==='brief'){toggleSide(false);openBrief(MBY[t.dataset.m])}
 else if(a==='db'){openTablet(byId[t.dataset.id])}
});
$('dbSearch').addEventListener('input',e=>buildDbList(e.target.value));
$('sMapLocal').onclick=()=>{toggleSide(false);openMap(null,'local')};$('sMapGal').onclick=()=>{toggleSide(false);openMap(null,'gal')};
$('btnSide').onclick=()=>{toggleSide();};$('btnStats').onclick=()=>toggleStats();
$('setVol').oninput=e=>{settings.vol=+e.target.value;AUD.setVol()};$('setSens').oninput=e=>{settings.sens=+e.target.value};
$('setSound').onclick=()=>{settings.sound=!settings.sound;AUD.setVol();syncSettingsUI()};$('setFps').onclick=()=>{settings.fps=!settings.fps;syncSettingsUI()};$('setPause').onclick=()=>{settings.pauseMenu=!settings.pauseMenu;syncSettingsUI()};
document.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{settings.gfx=b.dataset.g;applyGraphics();syncSettingsUI();toast('GRAPHICS: '+settings.gfx.toUpperCase(),'cyan')});
document.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{settings.physics=b.dataset.p;syncSettingsUI();toast('PHYSICS: '+settings.physics.toUpperCase(),'cyan')});
$('sSave').onclick=()=>toast(saveGame()?'GAME SAVED':'SAVE FAILED','good');$('sNew').onclick=()=>newGameConfirm();
$('sPhoto').onclick=()=>{toggleSide(false);enterPhoto()};
function uiConfirm(msg,yes,no,lab){
 let el=$('uiConfirm');if(!el){el=document.createElement('div');el.id='uiConfirm';el.style.cssText='position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:rgba(2,4,8,.72);font-family:var(--ui)';el.innerHTML='<div style="background:#12161c;border:1px solid #3a4452;border-radius:6px;padding:26px 30px;max-width:420px;text-align:center;color:var(--cream,#efe6d2);box-shadow:0 20px 60px #000"><div id="ucMsg" style="font-size:17px;line-height:1.5;margin-bottom:20px;white-space:pre-line"></div><div style="display:flex;gap:12px;justify-content:center"><button class="key amb" id="ucYes">Yes</button><button class="key" id="ucNo">Cancel</button></div></div>';document.body.appendChild(el)}
 $('ucMsg').textContent=msg;$('ucYes').textContent=(lab&&lab[0])||'Yes';$('ucNo').textContent=(lab&&lab[1])||'Cancel';$('ucNo').style.display=(lab&&lab[1]===null)?'none':'';el.style.display='flex';const done=f=>{el.style.display='none';try{f&&f()}catch(e){console.error(e)}};
 $('ucYes').onclick=()=>done(yes);$('ucNo').onclick=()=>done(no);$('ucNo').focus()}
function newGameConfirm(){uiConfirm('Erase save and restart?',()=>{deleteSave(true);S.suppress=true;location.reload()})}
const UIOV={map:'map',dest:'dest',pause:'pause',dead:'gameover',epi:'epi',intro:'intro',brief:'brief',play:null};
function setUI(n){S.ui=n;['map','dest','pause','gameover','epi','intro','brief'].forEach(id=>$(id).classList.toggle('gone',id!==UIOV[n]));
 const inGame=n!=='intro';$('hud').classList.toggle('gone',!inGame||S.photo);$('btnSide').classList.toggle('gone',!inGame||S.photo);
 if(n==='play'){if(!S.cursor&&!S.side&&!S.tabletEnt&&!S.photo)lockMouse()}else unlockMouse();updateMobileVisibility()}
function openPause(){if(S.ui!=='play')return;setUI('pause');AUD.open()}
function closePause(){setUI('play')}
function closeBrief(accept){clearInterval(openBrief.iv);VO.stop();const m=S.briefM;setUI('play');if(accept&&m){S.track=m.id;autoTarget();startMissionTimer(m);subs(m.intro);refreshMissions()}if(isTouch&&!settings.camInit){settings.camInit=1;for(let i=0;i<3&&S.cam!==1;i++)S.cam=(S.cam+1)%3;saveSettings()}tutMaybeStart()}
$('pResume').onclick=closePause;$('pSide').onclick=()=>{closePause();toggleSide(true)};$('pSave').onclick=()=>toast(saveGame()?'GAME SAVED':'SAVE FAILED','good');$('pPhoto').onclick=()=>{closePause();enterPhoto()};$('pNew').onclick=newGameConfirm;
$('goRespawn').onclick=respawn;$('epiGo').onclick=()=>setUI('play');
$('bkGo').onclick=()=>closeBrief(true);$('bkSkip').onclick=()=>closeBrief(false);
/* hover / waypoint */
const _p=new V3();
function hoverUpdate(){
 S.hover=null;S.near=null;S.focus=null;
 if(S.ui!=='play'||S.tabletEnt||S.photo||S.side||S.hyper){hlSprite.visible=false;$('hoverTip').textContent='';return}
 let ndc=null;if(S.locked)ndc=_n.set(0,0);else if(S.cursor||isTouch)ndc=_n.set(S.cx/innerWidth*2-1,-(S.cy/innerHeight)*2+1);
 if(ndc){raycaster.setFromCamera(ndc,camera);const h=raycaster.intersectObjects(locProxies(),false);if(h.length)S.hover=h[0].object.userData.ent}
 let nearE=null,nd=300;for(const e of act){if(e.isBody)continue;const d=S.pos.distanceTo(e.pos);if(d<nd){nd=d;nearE=e}}S.near=nearE;
 let focus=null;if(S.hover){S.hoverD=S.pos.distanceTo(S.hover.pos)-(S.hover.R||0);focus=S.hover}else if(nearE){focus=nearE;S.hoverD=nd}S.focus=focus;
 const tip=$('hoverTip');
 if(focus){const ia=focus.interact&&S.pos.distanceTo(focus.pos)<focus.iD+(focus.pickR||0)*.3;tip.innerHTML=`${isTouch?'TAP TO INSPECT':'CLICK TO INSPECT'}<br><span style="color:var(--amber)">${dName(focus)}</span> · ${fmt(S.hoverD)} u`+(ia?`<br><span style="color:var(--ok)">E — ${focus.verb||'INTERACT'}</span>`:'');
  if(!focus.isBody&&S.hoverD<300){hlSprite.visible=true;hlSprite.position.copy(focus.pos);const s=Math.max(focus.pickR*2.6,14);hlSprite.scale.set(s,s,1);hlSprite.material.opacity=.6+.4*Math.sin(performance.now()*.008)}else hlSprite.visible=false}
 else{tip.innerHTML='';hlSprite.visible=false}}
let _pxL=null,_pxK='';function locProxies(){const k=S.loc+proxies.length;if(k!==_pxK){_pxK=k;_pxL=proxies.filter(p=>p.userData.ent.loc===S.loc)}return _pxL}
function scaleProxies(){for(const e of act){const d=Math.max(1,S.pos.distanceTo(e.pos));for(const p of e.proxies){let r;
  if(e===bhE)r=Math.max(BH_RS*3,d*.015);else if(e.isBody)r=Math.max(e.R,d*.008);else if(e.surface)r=d<2500?clamp(d*.012,e.pickR,40):.01;else r=Math.max(e.pickR,d*.012);p.scale.setScalar(e===SURF.b?r/SURF.k:r/(e.trueF||1))}}}
function updateWaypoint(){
 const wp=$('wp'),tg=S.target?byId[S.target]:null;
 if(!tg||tg.loc!==S.loc||S.ui!=='play'||S.hyper){wp.classList.add('gone');return}
 _p.copy(tg.pos).project(camera);const behind=_p.z>1;let x=_p.x,y=_p.y;if(behind){x=-x;y=-y}
 const W=innerWidth,H=innerHeight,m=60;let sx=(x*.5+.5)*W,sy=(-y*.5+.5)*H;const off=behind||sx<m||sx>W-m||sy<m||sy>H-m;let rot=0;
 if(off){const cx=W/2,cy=H/2;let dx=sx-cx,dy=sy-cy;if(behind){dx=-dx;dy=-dy;if(Math.abs(dx)<1&&Math.abs(dy)<1)dy=1}const sc=Math.min((W/2-m)/Math.max(Math.abs(dx),1e-3),(H/2-m)/Math.max(Math.abs(dy),1e-3));sx=cx+dx*sc;sy=cy+dy*sc;rot=Math.atan2(dy,dx)+PI/2}
 wp.classList.remove('gone');wp.innerHTML=(off?`<div class="arr" style="transform:rotate(${rot}rad)"></div>`:'<div class="dia"></div>')+`<div>${dName(tg)}<br>${fmt(S.pos.distanceTo(tg.pos))} u</div>`;wp.style.transform=`translate(${sx}px,${sy}px) translate(-50%,-30px)`}
function updateMarkers(){const pm=$('progMark'),rm=$('retroMark');_v3.subVectors(S.vel,S.refVel);const sp=_v3.length();
 if(sp<2||S.ui!=='play'||S.hyper||S.cam!==0){pm.classList.add('gone');rm.classList.add('gone');return}_v3.normalize();
 [[pm,1],[rm,-1]].forEach(([el,sg])=>{_p.copy(S.pos).addScaledVector(_v3,1000*sg).project(camera);if(_p.z>1||Math.abs(_p.x)>1||Math.abs(_p.y)>1)el.classList.add('gone');else{el.classList.remove('gone');el.style.left=((_p.x*.5+.5)*innerWidth)+'px';el.style.top=((-_p.y*.5+.5)*innerHeight)+'px'}})}
let hudT=0;
function hudUpdate(dtR){
 updateWaypoint();updateMarkers();hudT-=dtR;if(hudT>0)return;hudT=.1;
$('hfBar')?.style.width=S.hFuel+'%';$('hfTxt')&&( $('hfTxt').textContent=Math.round(S.hFuel)+'%' );$('rHull')?.style.height=S.hull+'%';$('rFuel')?.style.height=S.fuel+'%';$('hullBar')?.style.width=S.hull+'%';$('fuelBar')?.style.width=S.fuel+'%';
 $('hullTxt').textContent=Math.round(S.hull)+'%';$('fuelTxt').textContent=Math.round(S.fuel)+'%'+(S.refuel?' ▲':'');
 const spd=_v.subVectors(S.vel,S.refVel).length();
 $('spdBig').innerHTML=fmt(spd)+'<small> m/s</small>';$('refN').textContent=S.refName.toUpperCase();$('thrTxt').textContent=Math.round(S.throttle*100)+'%'+(S.ab?' · BOOST':'');
 const st=S.hyper?'HYPERDRIVE':S.warp?'WARP':S.landed?'LANDED'+(S.loc==='sol'?(S.sunElev>0?' · DAYLIGHT':' · NIGHT'):''):S.orbit?'ORBIT LOCK':S.inAtmo?'ATMOSPHERE':S.refuel?S.refuel:'COASTING';
 $('stateTxt').textContent=st;$('stateTxt').style.color=S.inAtmo&&!S.landed?'var(--amber)':'var(--ok)';
 const rb=S.ref;if(rb&&rb.GM){const d=Math.max(S.pos.distanceTo(rb.pos),1);$('stEsc').textContent=Math.sqrt(2*rb.GM/d).toFixed(0)+' m/s';$('stAlt').textContent=fmt(Math.max(0,d-rb.R-(TERR.on&&rb===TERR.b?TERR.gh(rb,S.pos):0)))+' u';$('stG').textContent=(rb.GM/(d*d)).toFixed(2)+' m/s²'}else{$('stEsc').textContent='—';$('stAlt').textContent='—';$('stG').textContent='—'}
 $('stSun').textContent=S.loc==='sol'&&S.landed?(S.sunElev>0?'DAY '+S.sunElev.toFixed(0)+'°':'NIGHT'):S.bhDist<1e8?'DILATION '+S.timeScale.toFixed(2)+'×':'—';
 const tg=S.target?byId[S.target]:null;
 if(tg&&tg.loc===S.loc){const d=S.pos.distanceTo(tg.pos),cl=_v.subVectors(S.vel,tg.vel).dot(_v2.subVectors(tg.pos,S.pos).normalize());$('stTgt').textContent=tg.name.slice(0,18);$('stDist').textContent=fmt(d)+' u'+(cl>1?' · '+fmtT(d/cl):'')}
 else if(tg){$('stTgt').textContent=tg.name.slice(0,18);$('stDist').textContent='IN '+LOC[tg.loc].name}else{$('stTgt').textContent='NONE';$('stDist').textContent='—'}
 $('radarRange').textContent='RANGE '+fmt(S.radar)+' u';
 const o=currentObj();$('objTxt').textContent=o?o.t+missionTimerTxt():(Object.keys(S.mdone).length===MISSIONS.length?'ALL MISSIONS COMPLETE':'Open the menu (B) to choose a mission');$('objTick').style.opacity=o?'.92':'.55';
 $('locName').textContent=LOC[S.loc].name;
 drawMinimap(mmc,150,performance.now()/1000)}
const mm=$('minimap'),mmc=mm.getContext('2d');
const _inv=new THREE.Quaternion(),_r=new V3();
function drawMinimap(c,W,t){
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
const mapCv=$('mapCv'),mctx=mapCv.getContext('2d');
const MAP={mode:'local',view:{cx:0,cz:0,zoom:.01},gview:{cx:0,cy:0,zoom:.008},filter:'ALL',drag:null,sel:null,hit:[],stars:null,match:[]};
function mapResize(){mapCv.width=mapCv.clientWidth*devicePixelRatio;mapCv.height=mapCv.clientHeight*devicePixelRatio}
function mapFit(){const m=Math.min(mapCv.clientWidth,mapCv.clientHeight)/2;if(MAP.mode==='local'){const R=S.loc==='sol'?(TS?2.4e8:80000):S.loc==='sgra'?45000:35000;MAP.view={cx:0,cz:0,zoom:m/R}}else MAP.gview={cx:13000,cy:0,zoom:m/36000}}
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
 // arm labels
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
mapCv.addEventListener('mousedown',e=>{const v=MAP.mode==='local'?MAP.view:MAP.gview;MAP.drag={x:e.clientX,y:e.clientY,a:v.cx,b:MAP.mode==='local'?v.cz:v.cy,moved:false};$('mapPop').classList.add('gone')});
addEventListener('mousemove',e=>{const d=MAP.drag;if(!d)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;if(Math.hypot(dx,dy)>4)d.moved=true;if(d.moved){const v=MAP.mode==='local'?MAP.view:MAP.gview;v.cx=d.a-dx/v.zoom;if(MAP.mode==='local')v.cz=d.b-dy/v.zoom;else v.cy=d.b-dy/v.zoom}});
addEventListener('mouseup',e=>{const d=MAP.drag;MAP.drag=null;if(!d||d.moved||S.ui!=='map')return;mapPick(e.clientX,e.clientY)});
function mapPick(cx,cy){const r=mapCv.getBoundingClientRect(),mx=cx-r.left,my=cy-r.top;let best=null,bd=18;for(const[en,x,y]of MAP.hit){const dd=Math.hypot(x-mx,y-my);if(dd<bd){bd=dd;best=en}}if(best)mapPopup(best,cx,cy)}
mapCv.addEventListener('wheel',e=>{e.preventDefault();const v=MAP.mode==='local'?MAP.view:MAP.gview,r=mapCv.getBoundingClientRect(),mx=e.clientX-r.left-r.width/2,my=e.clientY-r.top-r.height/2,old=v.zoom,nz=clamp(old*(e.deltaY>0?.85:1.18),MAP.mode==='local'?(TS?2e-9:.00002):.0005,MAP.mode==='local'?3:.05);
 v.cx+=mx/old-mx/nz;if(MAP.mode==='local')v.cz+=my/old-my/nz;else v.cy+=my/old-my/nz;v.zoom=nz},{passive:false});
function mapPopup(e,x,y){
 const p=$('mapPop');MAP.sel=e;
 if(e.gal){const here=e.id===S.loc;p.innerHTML=`<div class="pt">${e.name}</div><small>${here?'YOU ARE HERE':fmt(lyDist(S.loc,e.id))+' LIGHT-YEARS · '+hyperCost(e.id)+'% FUEL'}</small>${here?'':'<button class="key sm amb" id="mpH">Hyperdrive</button>'}<button class="key sm" id="mpI">Info</button>`;
  setTimeout(()=>{const h=$('mpH');if(h)h.onclick=()=>{p.classList.add('gone');startHyper(e.id)};$('mpI').onclick=()=>{p.classList.add('gone');const id={sol:'sun',sgra:'sgra',orion:'m42',carina:'carina',eagle:'eagle'}[e.id];if(byId[id])openTablet(byId[id])}},0)}
 else{const here=e.loc===S.loc;p.innerHTML=`<div class="pt">${dName(e)}</div><small>DIST ${fmt(S.pos.distanceTo(e.pos))} u</small><button class="key sm" id="mpT">Set target</button><button class="key sm amb" id="mpW">Warp (${warpCost(e)}%)</button><button class="key sm" id="mpI">Show info</button>`;
  setTimeout(()=>{$('mpT').onclick=()=>{setTarget(e);p.classList.add('gone')};$('mpW').onclick=()=>{p.classList.add('gone');startWarp(e)};$('mpI').onclick=()=>{p.classList.add('gone');openTablet(e)}},0)}
 p.style.left=Math.min(x+8,innerWidth-230)+'px';p.style.top=Math.min(y+8,innerHeight-190)+'px';p.classList.remove('gone');AUD.blip()}
document.querySelectorAll('#mapFilters [data-f]').forEach(b=>b.onclick=()=>{MAP.filter=b.dataset.f;document.querySelectorAll('#mapFilters [data-f]').forEach(x=>x.classList.toggle('on',x===b));AUD.click()});
$('mapSearch').addEventListener('input',()=>{const q=$('mapSearch').value.trim().toLowerCase();MAP.match=q?localEnts().filter(e=>e.name.toLowerCase().includes(q)||e.id.includes(q)):[];if(MAP.match.length===1){const e=MAP.match[0];MAP.view.cx=e.pos.x;MAP.view.cz=e.pos.z;MAP.view.zoom=Math.max(MAP.view.zoom,.03)}});
$('mapFit').onclick=mapFit;$('mapClose').onclick=closeMap;$('mapModeL').onclick=()=>setMapMode('local');$('mapModeG').onclick=()=>setMapMode('gal');
$('mapLive').onclick=()=>{S.mapLive=!S.mapLive;$('mapLive').textContent='Live: '+(S.mapLive?'on':'off');$('mapLive').classList.toggle('on',S.mapLive)};
function setMapMode(m){MAP.mode=m;$('mapModeL').classList.toggle('on',m==='local');$('mapModeG').classList.toggle('on',m==='gal');$('mapFilters').style.display=m==='local'?'':'none';$('mapSearch').style.display=m==='local'?'':'none';
 $('mapHint').textContent=m==='local'?'Drag = pan · Wheel = zoom · Click a dot for options · Paused unless LIVE':'Click a destination to hyperdrive · Drag = pan · Wheel = zoom · Positions are real, spiral arms schematic';mapFit();$('mapPop').classList.add('gone')}
function openMap(ent,mode){S.tutMap=1;setUI('map');mapResize();setMapMode(mode||(S.loc==='sol'?'local':'local'));if(ent&&ent.pos){MAP.view.cx=ent.pos.x;MAP.view.cz=ent.pos.z;MAP.view.zoom=ent.surface?.6:.04}AUD.open()}
function closeMap(){setUI('play');$('mapPop').classList.add('gone')}
$('bMap').onclick=()=>{if(S.ui==='play')openMap()};$('bWarp').onclick=()=>{if(S.ui==='play')openDest('warp')};$('bHyper').onclick=()=>{if(S.ui==='play')openDest('hyper')};$('bCam').onclick=cycleCam;

/* ---------- TABLET / DESTINATIONS ---------- */
function openTablet(e){
 if(!e)return;S.tabletEnt=e;const inf=DB[e.id]||{type:'Object',status:'—',what:'No data on file.'},rows=[];
 for(const[k,f]of ROWS){if(inf[f])rows.push(`<div class="row"><b>${k}</b><span>${f==='status'&&e.cat==='lost'?(S.collected[e.id]?'<span style="color:var(--ok)">RECOVERED ✔</span> — ':'')+inf.status:inf[f]}</span></div>`)}
 rows.push(`<div class="row"><b>DISTANCE</b><span id="tbDist"></span></div>`);
 const sec=(t,v)=>v?`<h4>${t}</h4><p>${v}</p>`:'';
 $('tabTitle').textContent=dName(e);$('tabBody').innerHTML=rows.join('')+sec('WHAT HAPPENED',inf.what)+sec('WHY IT MATTERS',inf.why)+sec('FUN FACT',inf.fun)+'<div class="src">SOURCE · NASA SOLAR SYSTEM EXPLORATION · NASA PLANETARY FACT SHEETS · ESA · ESO · EHT</div>';
 $('tabBody').scrollTop=0;tabDist();$('tbTarget').textContent=S.target===e.id?'Target set ✔':'Set target';
 $('tbGo').textContent=e.loc!==S.loc?'Hyperdrive ('+hyperCost(e.loc)+'%)':'Warp ('+warpCost(e)+'%)';
 $('tablet').classList.remove('gone');AUD.open();unlockMouse();updateMobileVisibility()}
function tabDist(){const e=S.tabletEnt,el=$('tbDist');if(e&&el)el.textContent=e.loc===S.loc?fmt(S.pos.distanceTo(e.pos))+' u':'In '+LOC[e.loc].name+' · '+fmt(lyDist(S.loc,e.loc))+' ly'}
function closeTablet(relock){if(!S.tabletEnt)return;$('tablet').classList.add('gone');S.tabletEnt=null;AUD.shut();updateMobileVisibility();if(relock!==false&&S.ui==='play'&&!S.cursor&&!S.side&&!isTouch){/* user clicks to recapture */}}
function setTarget(e){S.target=e.id;toast('TARGET SET: '+dName(e).toUpperCase());AUD.blip()}
$('tbClose').onclick=()=>closeTablet();$('tbTarget').onclick=()=>{if(S.tabletEnt){setTarget(S.tabletEnt);$('tbTarget').textContent='Target set ✔'}};
$('tbGo').onclick=()=>{const e=S.tabletEnt;if(e){closeTablet(false);if(S.ui==='map')closeMap();startWarp(e)}};
$('tbMap').onclick=()=>{const e=S.tabletEnt;if(!e)return;closeTablet(false);if(e.loc===S.loc)openMap(e,'local');else openMap(null,'gal')};
function openDest(kind){
 setUI('dest');$('destT').textContent=kind==='warp'?'SHORT-RANGE WARP':'INTERSTELLAR HYPERDRIVE';
 $('destSub').textContent=kind==='warp'?`COST ${warpCost({})}% FUEL · 3s COOLDOWN · FUEL ${Math.round(S.fuel)}%${S.warpCd>0?' · COOLING '+S.warpCd.toFixed(1)+'s':''}`:`HYPERDRIVE · HYPER CHARGE ${Math.round(S.hfuel)}%${S.hyperCd>0?' · COOLING '+Math.ceil(S.hyperCd)+'s':' · READY'}`;
 let h='';
 if(kind==='warp'){const gr=[['PLANETS & MOONS',e=>e.isBody&&e.cat==='planet'],['CRAFT & STATIONS',e=>e.cat==='craft'],['LOST MACHINES',e=>e.cat==='lost']];
  gr.forEach(([t,fn])=>{const l=localEnts().filter(e=>fn(e)&&e.id!=='sun');if(l.length)h+=`<h3>${t}</h3><div class="dgrid">`+l.map(e=>`<button class="key" data-w="${e.id}">${e.name}<span>${warpCost(e)}%</span></button>`).join('')+'</div>'});
  if(S.loc==='sgra')h+=`<h3>DEEP</h3><div class="dgrid"><button class="key" data-w="sgra">Sagittarius A*<span>50%</span></button></div>`;
  h+=`<p style="margin-top:14px;color:var(--dim);letter-spacing:1px">Need to leave this region? Use the hyperdrive (H).</p>`}
 else{h+='<h3>DESTINATIONS</h3><div class="dgrid">'+Object.keys(LOC).filter(k=>k!==S.loc).map(k=>`<button class="key" data-h="${k}">${LOC[k].name}<span>${fmt(lyDist(S.loc,k))} ly · ${hyperCost(k)}%</span></button>`).join('')+'</div><p style="margin-top:14px;color:var(--dim);letter-spacing:1px">The hyperdrive cannot be used while landed, or within 2,500 u of the event horizon. Nebulae are rich in hydrogen: your ramscoop refuels you there.</p>'}
 $('destBody').innerHTML=h;$('destBody').querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>startWarp(byId[b.dataset.w]));$('destBody').querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>startHyper(b.dataset.h));AUD.open()}
function closeDest(){setUI('play')}$('destClose').onclick=closeDest;

/* ---------- PHOTO MODE ---------- */
function enterPhoto(){if(S.ui!=='play'||S.hyper)return;S.photo=true;S.pcam.pos.copy(camera.position);S.pcam.quat.copy(camera.quaternion);$('hud').classList.add('gone');$('btnSide').classList.add('gone');toggleSide(false);toast('PHOTO MODE · WASD fly · Shift fast · C capture · T time-lapse · K exit','cyan');updateMobileVisibility()}
function exitPhoto(){S.photo=false;S.lapse=1;$('hud').classList.remove('gone');$('btnSide').classList.remove('gone');updateMobileVisibility()}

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
 mobJoyZone.addEventListener('touchstart',e=>{e.preventDefault();if(mobState.joyId!==null)return;const t=e.changedTouches[0];mobState.joyId=t.identifier;const r=mobJoyZone.getBoundingClientRect();const px=Math.min(Math.max(t.clientX,r.left+75),r.right-75),py=Math.min(Math.max(t.clientY,r.top+75),r.bottom-40);jc={x:px,y:py};mobBase.style.left=(px-r.left)+'px';mobBase.style.bottom=(r.bottom-py)+'px';mobBase.classList.add('act');buzz(8);joy(t)},{passive:false});
 mobJoyZone.addEventListener('touchmove',e=>{e.preventDefault();for(const t of e.changedTouches)if(t.identifier===mobState.joyId)joy(t)},{passive:false});
 const endJoy=e=>{for(const t of e.changedTouches)if(t.identifier===mobState.joyId){mobState.joyId=null;mobJoyStick.style.transform='translate(0,0)';mobBase.classList.remove('act');AXIS.t={x:0,y:0};S.keys.KeyW=S.keys.KeyS=S.keys.KeyA=S.keys.KeyD=false}};
 mobJoyZone.addEventListener('touchend',endJoy);mobJoyZone.addEventListener('touchcancel',endJoy);
 mobLookZone.addEventListener('touchstart',e=>{e.preventDefault();if(mobState.lookId!==null)return;const t=e.changedTouches[0];mobState.lookId=t.identifier;mobState.lx=mobState.sx=t.clientX;mobState.ly=mobState.sy=t.clientY;mobState.moved=false},{passive:false});
 mobLookZone.addEventListener('touchmove',e=>{e.preventDefault();for(const t of e.changedTouches)if(t.identifier===mobState.lookId){const dx=t.clientX-mobState.lx,dy=t.clientY-mobState.ly;if(Math.hypot(t.clientX-mobState.sx,t.clientY-mobState.sy)>10)mobState.moved=true;const s=.0042*settings.sens;S.pendYaw-=dx*s;S.pendPitch-=dy*s;mobState.lx=t.clientX;mobState.ly=t.clientY}},{passive:false});
 const endLook=e=>{for(const t of e.changedTouches)if(t.identifier===mobState.lookId){if(!mobState.moved){S.cx=t.clientX;S.cy=t.clientY;_n.set(t.clientX/innerWidth*2-1,-(t.clientY/innerHeight)*2+1);raycaster.setFromCamera(_n,camera);const h=raycaster.intersectObjects(locProxies(),false);if(h.length)openTablet(h[0].object.userData.ent);else inspectClick()}mobState.lookId=null}};
 mobLookZone.addEventListener('touchend',endLook);mobLookZone.addEventListener('touchcancel',endLook);
 const hold=(id,code)=>{const el=$(id);el.addEventListener('touchstart',e=>{e.preventDefault();S.keys[code]=true;el.classList.add('held');buzz(8)},{passive:false});const rel=e=>{e.preventDefault();S.keys[code]=false;el.classList.remove('held')};el.addEventListener('touchend',rel);el.addEventListener('touchcancel',rel)};
 hold('mbUp','Space');hold('mbDown','KeyF');hold('mbBoost','ShiftLeft');hold('mbStop','KeyX');hold('mbRoll','KeyQ');hold('mbRollR','KeyZ');
 const tap=(id,fn)=>$(id).addEventListener('touchstart',e=>{e.preventDefault();fn()},{passive:false});
 tap('mbAct',()=>{buzz(15);interact()});tap('mbEva',()=>EVA.toggle());tap('mbCam',cycleCam);tap('mbAuto',()=>apToggle('goto'));tap('mbLbl',toggleLabels);tap('mbMap',()=>{if(S.ui==='play')openMap()});tap('mbPause',openPause);
 tap('mbMore',()=>{mobCtl.classList.toggle('more');buzz(8)});tap('mbWarp',()=>{if(S.ui==='play')openDest('warp')});
 for(const[i,o]of[['mbHG','btnHG'],['mbAT','btnAT'],['mbV10','btnV10'],['mbFS','btnFS']])tap(i,()=>{const b=$(o);if(b)b.click()});
 document.querySelectorAll('#mobMore .mbtn').forEach(b=>b.addEventListener('touchstart',()=>{if(!S.touchEdit)setTimeout(()=>mobCtl.classList.remove('more'),0)}));
 // bottom buttons visible on touch too
 $('btns').style.display='flex';$('bWarp').style.display='none';
 let mT={id:null,x:0,y:0,a:0,b:0,moved:false,pd:0};
 mapCv.addEventListener('touchstart',e=>{e.preventDefault();$('mapPop').classList.add('gone');const v=MAP.mode==='local'?MAP.view:MAP.gview;if(e.touches.length===1){const t=e.touches[0];mT={id:t.identifier,x:t.clientX,y:t.clientY,a:v.cx,b:MAP.mode==='local'?v.cz:v.cy,moved:false,pd:0}}else if(e.touches.length===2){mT.pd=Math.hypot(e.touches[1].clientX-e.touches[0].clientX,e.touches[1].clientY-e.touches[0].clientY);mT.moved=true}},{passive:false});
 mapCv.addEventListener('touchmove',e=>{e.preventDefault();const v=MAP.mode==='local'?MAP.view:MAP.gview;if(e.touches.length===1&&mT.id!==null){const t=e.touches[0],dx=t.clientX-mT.x,dy=t.clientY-mT.y;if(Math.hypot(dx,dy)>6)mT.moved=true;if(mT.moved){v.cx=mT.a-dx/v.zoom;if(MAP.mode==='local')v.cz=mT.b-dy/v.zoom;else v.cy=mT.b-dy/v.zoom}}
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
 if(settings.batt&&now-last<30)return;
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
 if(S.capture){S.capture=false;const a=document.createElement('a');a.href=canvas.toDataURL('image/png');a.download='lost-but-not-forgotten-'+Date.now()+'.png';a.click();toast('PHOTO SAVED','good');try{F8.gallery(canvas)}catch(x){}}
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

/* ======================================================================
   v3 FEATURES — part A: safety, voiceover, FX, archive/story, tutorial,
   achievements, cinematic intro, credits, save slots
   ====================================================================== */
const FEAT_ERR={};
function safe(name,fn){if(FEAT_ERR[name]>=5)return;try{fn()}catch(e){FEAT_ERR[name]=(FEAT_ERR[name]||0)+1;console.error('[feature '+name+']',e);if(FEAT_ERR[name]===1&&window.__lbnfShow)window.__lbnfShow('Feature "'+name+'" hit a problem: '+e.message,true);if(FEAT_ERR[name]>=5)try{toast('FEATURE DISABLED · '+name.toUpperCase()+' (see Error log)','warn')}catch(x){}}}
try{Object.assign(settings,JSON.parse(localStorage.getItem('lbnf_settings')||'{}'))}catch(e){logErr(e)}
function saveSettings(){try{localStorage.setItem('lbnf_settings',JSON.stringify(settings))}catch(e){logErr(e)}}
every(4000,()=>saveSettings(),true);
addEventListener('visibilitychange',()=>{if(document.hidden)saveSettings()});
const getPads=()=>{if(window.__noPads)return[];try{return navigator.getGamepads?navigator.getGamepads():[]}catch(e){window.__noPads=true;return[]}};
function buzz(p){if(settings.haptics&&isTouch&&navigator.vibrate){try{navigator.vibrate(p)}catch(e){logErr(e)}}try{const gp=getPads();for(const g of gp){if(g&&g.vibrationActuator&&g.vibrationActuator.playEffect)g.vibrationActuator.playEffect('dual-rumble',{duration:Math.min(300,(Array.isArray(p)?p[0]:p)*3||80),strongMagnitude:.7,weakMagnitude:.4})}}catch(e){logErr(e)}}
const _o1=new V3(),_o2=new V3(),_o3=new V3(),_o4=new V3(),_s1=new V3(),_s2=new V3(),_c1=new V3(),_c2=new V3(),_c3=new V3();
TEXFN.streak=(x,y,z,lat,s)=>{const n=fbm(x*.8+s,y*11,z*.8,4);CA=smooth(.5,.8,n)*150;return lerpC(O,[255,240,215],[205,170,130],fbm(x,y*6,z,2))};
TEXFN.granule=(x,y,z,lat,s)=>{CA=smooth(.52,.86,fbm(x*10+s,y*10,z*10,3))*210;O[0]=255;O[1]=225;O[2]=150;return O};
AUD.radio=function(){this.noise(.16,6000,1800,.05,'bandpass');this.tone(1900,.05,'sine',.03,0,.14)};

/* ---------- voiceover (Web Speech API; falls back to subtitles only) ---------- */
const VO={voices:[],tok:0,
 init(){if(!('speechSynthesis' in window))return;const f=()=>{try{this.voices=speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang))}catch(e){logErr(e)}};f();speechSynthesis.onvoiceschanged=f},
 rank(v){const n=v.name;let r=0;if(/natural|neural|online/i.test(n))r+=50;if(/premium|enhanced|siri/i.test(n))r+=35;if(/google/i.test(n))r+=20;if(/microsoft.*(aria|jenny|guy|davis|jane|ryan|sonia|libby)/i.test(n))r+=45;if(/espeak|compact|novelty|robot/i.test(n))r-=60;if(/en-US|en-GB/i.test(v.lang))r+=8;if(v.localService===false)r+=5;return r},
 pick(who){const v=this.voices;if(!v.length)return null;if(settings.voice!=null&&v[settings.voice])return v[settings.voice];
  const fem=/female|zira|samantha|susan|hazel|aria|jenny|sonia|libby|jane|karen|moira|tessa|serena|victoria|google uk english female/i,mal=/(?<!fe)male|david|daniel|alex|george|guy|ryan|davis|aaron|fred|oliver|arthur|google uk english male/i;
  const want=who==='PILOT'||who==='SUIT'?fem:mal,key='_pk'+(want===fem?'f':'m');if(this[key]&&v.includes(this[key]))return this[key];
  const pool=v.filter(x=>want.test(x.name)),use=(pool.length?pool:v).slice().sort((a,b)=>this.rank(b)-this.rank(a));return this[key]=use[0]},
 prep(t){return t.replace(/[◇✔◆⚠✖]/g,'').replace(/Sagittarius A\*/g,'Sagittarius A star').replace(/\bm\/s\b/g,'metres per second').replace(/\bkm\b/g,'kilometres').replace(/(\d)\s*u\b/g,'$1 units').replace(/\bu\b(?=[\s.,]|$)/g,'units').replace(/\bISS\b/g,'the I S S').replace(/\bNASA\b/g,'NASA').replace(/\bESA\b/g,'E S A').replace(/\bJAXA\b/g,'Jaxa').replace(/\bHST\b/g,'Hubble').replace(/\bJWST\b/g,'Webb').replace(/\bAU\b/g,'astronomical units').replace(/—|–/g,', ').replace(/\s*\(([^)]*)\)/g,', $1,').replace(/&/g,' and ').replace(/\s+/g,' ').trim()},
 chunk(t){const out=[];for(const sen of (t.match(/[^.!?;…]+[.!?;…]*/g)||[t])){const x=sen.trim();if(!x)continue;if(x.length>110){const cl=x.split(/(?<=,)\s+/);let cur='';for(const c of cl){if((cur+' '+c).length>85&&cur){out.push(cur.trim());cur=c}else cur+=' '+c}if(cur.trim())out.push(cur.trim())}else out.push(x)}return out},
 say(text,who,done,fail){this.stop();if(!settings.vo||!('speechSynthesis' in window))return false;
  const tok=++this.tok,parts=this.chunk(this.prep(text));if(!parts.length)return false;
  const base={PILOT:[.97,1.06],HOUSTON:[.98,.94],ARCHIVE:[.88,.82],NARRATOR:[.9,.84],SUIT:[1,1.1]}[who]||[.96,.96];
  try{parts.forEach((pt,i)=>{const u=new SpeechSynthesisUtterance(pt),v=this.pick(who);if(v){u.voice=v;u.lang=v.lang}
   const q=/\?$/.test(pt),ex=/!$/.test(pt),last=i===parts.length-1,short=pt.length<30;
   u.rate=clamp(base[0]*(.95+Math.random()*.1)*(ex?1.06:1)*(last?.95:1),.7,1.25);u.pitch=clamp(base[1]*(.97+Math.random()*.06)+(q?.07:0)-(last&&!q?.04:0)-(short?.0:0),.5,1.6);
   u.volume=clamp(settings.vol*1.2*(settings.vvol??1),0,1);
   if(last)u.onend=()=>{if(tok===this.tok&&done)done()};
   u.onerror=ev=>{if(tok===this.tok&&ev&&ev.error!=='interrupted'&&ev.error!=='canceled'&&fail)fail()};speechSynthesis.speak(u)})}catch(e){return false}
  return true},
 stop(){this.tok++;try{speechSynthesis.cancel()}catch(e){logErr(e)}}};
VO.init();

/* ---------- particles (debris, dust, sparks) ---------- */
const FX={n:320,i:0,
 init(){const n=this.n;this.pos=new Float32Array(n*3);this.col=new Float32Array(n*3);this.vel=new Float32Array(n*3);this.life=new Float32Array(n);this.max=new Float32Array(n).fill(1);this.c0=new Float32Array(n*3);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(this.pos,3));g.setAttribute('color',new THREE.BufferAttribute(this.col,3));
  this.pts=new THREE.Points(g,new THREE.PointsMaterial({size:3.2,sizeAttenuation:false,vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));this.pts.frustumCulled=false;scene.add(this.pts);this.ready=true},
 burst(p,v,n,c,spd,life){if(!this.ready)return;for(let k=0;k<n;k++){const i=this.i=(this.i+1)%this.n,a=Math.random()*TAU,b=Math.acos(2*Math.random()-1),s=spd*(.25+Math.random()*.75);
  this.pos[i*3]=p.x;this.pos[i*3+1]=p.y;this.pos[i*3+2]=p.z;this.vel[i*3]=v.x+Math.sin(b)*Math.cos(a)*s;this.vel[i*3+1]=v.y+Math.cos(b)*s;this.vel[i*3+2]=v.z+Math.sin(b)*Math.sin(a)*s;
  this.life[i]=this.max[i]=life*(.5+Math.random()*.5);this.c0[i*3]=c[0];this.c0[i*3+1]=c[1];this.c0[i*3+2]=c[2]}},
 update(dt){if(!this.ready)return;for(let i=0;i<this.n;i++){if(this.life[i]<=0){this.col[i*3]=this.col[i*3+1]=this.col[i*3+2]=0;continue}
  this.life[i]-=dt;const k=Math.max(0,this.life[i]/this.max[i]);this.pos[i*3]+=this.vel[i*3]*dt;this.pos[i*3+1]+=this.vel[i*3+1]*dt;this.pos[i*3+2]+=this.vel[i*3+2]*dt;
  this.col[i*3]=this.c0[i*3]*k;this.col[i*3+1]=this.c0[i*3+1]*k;this.col[i*3+2]=this.c0[i*3+2]*k}
  this.pts.geometry.attributes.position.needsUpdate=true;this.pts.geometry.attributes.color.needsUpdate=true}};
function dustPuff(){const b=S.landed||S._pl;if(!b||S.playTime<4)return;_s2.copy(S.pos).sub(b.pos).normalize();_s1.copy(S.pos).addScaledVector(_s2,-SHIP_R*.6);FX.burst(_s1,b.vel,28,[.75,.7,.6],16,2.4)}

/* ---------- story: the Archive ---------- */
const LOSTIDS=['beagle2','apollo11','lunokhod1','mpl','mco','schiaparelli','marsobs','voyager1','voyager2','pioneer10','pioneer11','philae','vanguard1','skylab','genesis','mariner4','mars96','huygens','ds2a','ds2b','opportunity','spirit','viking1','viking2','mars2','mars3','luna9','venera7'];
const LASTSIG={
 beagle2:'No signal. The wake-up tune composed for it by the band Blur was never heard on Earth.',
 apollo11:'“Houston, Tranquility Base here. The Eagle has landed.” — Jul 20, 1969.',
 lunokhod1:'Last contact Sep 14, 1971, when its heater ran out. Found by LRO in 2010 and its reflector answered a laser.',
 mpl:'Last signal Dec 3, 1999, just before atmospheric entry. Nothing after.',
 mco:'Last signal Sep 23, 1999, as it passed behind Mars. It never came out the other side.',
 schiaparelli:'Heard during its descent by Mars Express and a radio telescope in India, right up to the end, Oct 19, 2016.',
 marsobs:'Last contact Aug 21, 1993, three days before it was due to enter Mars orbit.',
 voyager1:'Still sending, about 160 bits per second, from interstellar space. It took the Pale Blue Dot in 1990.',
 voyager2:'Still sending from interstellar space, the only craft to have visited all four giant planets.',
 pioneer10:'A last, faint signal on Jan 23, 2003, from over 12 billion km. Carries the Pioneer plaque.',
 pioneer11:'Last good data Sep 1995. Contact ended Nov 1995, pointed toward the Scutum–Aquila region.',
 philae:'Last signal Jul 9, 2015. Found wedged in a dark crevice by Rosetta on Sep 2, 2016.',
 vanguard1:'Silent since 1964. Still circling the Earth: the oldest human-made object in orbit.',
 skylab:'America\'s first space station. Fell back over Western Australia on Jul 11, 1979.',
 genesis:'Its parachute never opened. It struck the Utah desert on Sep 8, 2004 carrying pieces of the Sun.',
 mariner4:'Contact ended Dec 1967. Twenty-one photographs of Mars were its whole message — and enough.',
 mars96:'It never left Earth\'s grip. Its instruments were rebuilt and flew on later missions.',
 huygens:'About 72 minutes of data from the surface of Titan, Jan 14, 2005. The first landing in the outer Solar System.',
 ds2a:'“Amundsen” — expected to call home hours after impact, Dec 3, 1999. No call ever came.',
 ds2b:'“Scott” — the second microprobe. Same silence. Same hope.',
 opportunity:'Built for 90 days, it worked for nearly 15 years. Last contact Jun 10, 2018, in a global dust storm.',
 spirit:'Stuck in soft sand in 2009, it kept science going as a stationary platform. Last contact Mar 22, 2010.',
 viking2:'Winter frost on Utopia Planitia. Last heard Apr 11, 1980.',
 mars2:'The descent went wrong in a global dust storm. The orbiter kept sending data.',
 viking1:'The first colour pictures from the surface of Mars. Last heard Nov 11, 1982.',
 mars3:'The first soft landing on Mars, Dec 2, 1971. It spoke for about fifteen seconds.',
 luna9:'The first soft landing on the Moon, Feb 3, 1966. It sent pictures for about three days.',
 venera7:'The first signal from the surface of another planet. About 23 minutes of data from Venus, Dec 15, 1970.'};
const PURPOSE_TXT='PURPOSE · Recover every lost machine, copy its last signal into the Archive, and broadcast it from the beacon beside Sagittarius A* so it is never lost again.';
const archiveCount=()=>LOSTIDS.filter(k=>S.collected[k]).length;
function archiveOn(e){const t=LASTSIG[e.id];if(!t)return;toast('LAST SIGNAL ARCHIVED · '+e.name.toUpperCase()+' · '+archiveCount()+'/'+LOSTIDS.length,'cyan');
 const L=[['ARCHIVE',t]];if(e.id==='voyager1')L.push(['PILOT','On Valentine\'s Day 1990 it turned around and photographed us from six billion kilometres. A pale blue dot. Everyone we have ever known.']);
 if(S.found.memorial)L.push(['HOUSTON','Beacon uplink confirmed. It is being broadcast from the heart of the galaxy.']);subs(L);buildInventory();try{F8.recoverFx(e)}catch(x){}try{F7.lesson(e.id);if(e.id==='beagle2')setTimeout(()=>F7.tune(),2500)}catch(x){}}
function deployArchive(){const n=archiveCount(),have=LOSTIDS.filter(id=>S.collected[id]).map(id=>byId[id].name);S.found.archiveUp=true;
 subs([['HOUSTON','The Beacon is live. Uploading the Archive: '+n+' of '+LOSTIDS.length+' last signals.'],['ARCHIVE',(have.length?have.slice(0,8).join(', ')+(have.length>8?' and '+(have.length-8)+' more':''):'No signals yet — recover machines and they will be added automatically')+'. Received. Stored. Remembered.'],['PILOT','Lost, but not forgotten.']])}
function startMissionTimer(m){if(m&&S.mstart[m.id]==null)S.mstart[m.id]=S.playTime}
function missionTimerTxt(){const m=MBY[S.track];if(!m||S.mdone[m.id]||S.mstart[m.id]==null)return'';return'  ·  '+fmtT(S.playTime-S.mstart[m.id])}
function starsFor(m){const t=S.playTime-(S.mstart[m.id]??S.playTime);return 1+(S.hull>=90?1:0)+(S.fuel>=60&&t<1200?1:0)}

/* ---------- achievements ---------- */
const ACH=[
 {id:'first',n:'FIRST LIGHT',d:'Launch from Earth.',ok:()=>S.flags.launched},
 {id:'school',n:'GRADUATE',d:'Finish flight school.',ok:()=>S.stat.school},
 {id:'home',n:'HOMECOMING',d:'Bring Beagle 2 home.',ok:()=>S.mdone.m1},
 {id:'soft',n:'FEATHER TOUCH',d:'Land at under 1.5 m/s.',ok:()=>S.stat.soft},
 {id:'light',n:'LIGHTSPEED',d:'Use the hyperdrive.',ok:()=>S.stat.hyper},
 {id:'edge',n:'EDGE OF NIGHT',d:'Fly within four horizon radii of Sagittarius A* and live.',ok:()=>S.stat.edge},
 {id:'tour',n:'GRAND TOUR',d:'Scan all eight planets.',ok:()=>['mercury','venus','earth','mars','jupiter','saturn','uranus','neptune'].every(i=>S.found['s_'+i])},
 {id:'dock',n:'DOCKING MASTER',d:'Dock with the ISS and Mars Express.',ok:()=>S.docked.iss&&S.docked.marsexpress},
 {id:'rock',n:'PROSPECTOR',d:'Scan Eros, Bennu, Vesta and Pallas.',ok:()=>['eros','bennu','vesta','pallas'].every(i=>S.found['s_'+i])},
 {id:'star',n:'STARMAN',d:'Find the Tesla Roadster in solar orbit.',ok:()=>S.found.s_roadster},
 {id:'night',n:'NIGHT OWL',d:'Land on the night side of a world.',ok:()=>S.stat.night},
 {id:'iron',n:'IRON HULL',d:'Be alive with under 10% hull.',ok:()=>S.stat.iron},
 {id:'assist',n:'SLINGSHOT',d:'Gain 40 m/s from a gravity assist.',ok:()=>S.stat.assist},
 {id:'photo',n:'SHUTTERBUG',d:'Take a picture in photo mode.',ok:()=>S.stat.photo},
 {id:'ap',n:'HANDS OFF',d:'Complete an autopilot manoeuvre.',ok:()=>S.stat.ap},
 {id:'three',n:'FLAWLESS',d:'Earn three stars on a mission.',ok:()=>Object.values(S.mstars).some(v=>v>=3)},
 {id:'beacon',n:'LIGHTHOUSE',d:'Deploy the Memorial Beacon.',ok:()=>S.found.memorial},
 {id:'arch',n:'ARCHIVIST',d:'Recover every lost machine.',ok:()=>LOSTIDS.every(i=>S.collected[i])}];
function buildAch(){const n=ACH.filter(a=>S.ach[a.id]).length;$('achCount').textContent=n+'/'+ACH.length;$('achList').innerHTML=ACH.map(a=>`<div class="achI ${S.ach[a.id]?'on':''}"><i></i><div>${a.n}<small>${a.d}</small></div></div>`).join('')}
function achCheck(){let any=false;for(const a of ACH){if(!S.ach[a.id]&&a.ok()){S.ach[a.id]=true;any=true;S.score+=100;toast('ACHIEVEMENT · '+a.n,'good');AUD.chime()}}if(any)buildAch()}
function buildInventory(){
 const have=LOSTIDS.filter(k=>S.collected[k]);$('invCount').textContent=have.length+'/'+LOSTIDS.length;
 let h=`<div class="cap" style="margin-bottom:6px">THE ARCHIVE · ${have.length} of ${LOSTIDS.length} last signals${S.found.memorial?' · BROADCASTING':''}</div>`;
 h+=have.length?have.map(k=>`<div class="codex"><b>${byId[k].name.toUpperCase()}</b><br>${LASTSIG[k]||''}</div>`).join(''):'<div style="color:var(--dim)">Nothing recovered yet. Collect lost machines with E.</div>';
 h+=`<div style="margin-top:10px;color:var(--dim);font-size:12px;letter-spacing:2px">PERKS</div>`+(Object.keys(S.perks).filter(k=>S.perks[k]).map(k=>`<div class="inv" style="color:var(--amber)">${PERK_TXT[k]}</div>`).join('')||'<div style="color:var(--dim)">None yet.</div>')+`<div style="margin-top:10px;color:var(--dim);font-size:12px;letter-spacing:2px">SCORE <span class="mono" style="color:var(--cream)">${fmt(S.score)}</span></div>`;
 $('invList').innerHTML=h}

/* ---------- flight school ---------- */
const TUT=[
 {t:'LOOK AROUND',d:()=>isTouch?'Drag on the right side of the screen to turn the ship.':settings.mouse==='capture'?'Move the mouse to look around. If the cursor is visible, click the game once to capture it.':'Hold the left mouse button on the view and drag to turn.',ok:()=>S.tutLook>1.2},
 {t:'LIFT OFF',d:()=>(isTouch?'Push the joystick up':'Hold W (or Space)')+' to lift off. Climb 80 units above the launch pad.',ok:()=>!S.landed&&S.loc==='sol'&&S.pos.distanceTo(earth.pos)-earth.R>80},
 {t:'GET MOVING',d:()=>'Keep thrusting until you reach 60 m/s. The throttle slider'+(isTouch?'':' (keys 1–0)')+' sets how hard the engines push.',ok:()=>_v.subVectors(S.vel,S.refVel).length()>60},
 {t:'BOOST',d:()=>'Hold '+(isTouch?'BOOST':'SHIFT')+' for afterburners for about a second.',ok:()=>S.tutBoost>1},
 {t:'FULL STOP',d:()=>'Hold '+(isTouch?'STOP':'X')+' to kill your speed relative to the nearest body.',ok:()=>S.tutBrake>1.4},
 {t:'CAMERA',d:()=>'Press '+(isTouch?'CAMERA':'P')+' to cycle cockpit, chase and external views.',ok:()=>S.tutCam>=1},
 {t:'OPEN THE MAP',d:()=>'Press '+(isTouch?'MAP':'M')+' to open the chart. Click a dot to set a target, then close the map.',ok:()=>S.tutMap&&S.ui==='play'},
 {t:'OPEN THE MENU',d:()=>'Open the sidebar ('+(isTouch?'the ≡ button':'B')+') for missions, the NASA database and settings, then close it.',ok:()=>S.tutMenu&&!S.side},
 {t:'LABELS',d:()=>isTouch?'Tap any object to open its NASA data tablet.':'Press L to toggle object labels. Click any object to open its NASA data tablet.',ok:()=>isTouch||S.tutLbl>=1},
 {t:'AUTOPILOT',d:()=>(isTouch?'Use the Go button in the status panel':'Set a target on the map, then press G')+' to fly to it automatically. '+(isTouch?'':'C matches its velocity, Y shows your orbit path.'),ok:()=>S.stat.apUsed}];
function tutMaybeStart(){if(S.flags.tutDone||S.tutOff)return;if(!S.tutOn){S.tutOn=true;S.tutI=S.tutI||0}tutRender()}
function tutRender(){const el=$('tut');if(!S.tutOn||S.ui!=='play'||S.cine){el.classList.add('gone');return}const i=S.tutI,st=TUT[i];if(!st){el.classList.add('gone');return}
 el.classList.remove('gone');$('tutK').textContent='FLIGHT SCHOOL · STEP '+(i+1)+' OF '+TUT.length;$('tutT').textContent=st.t;$('tutD').textContent=st.d();
 $('tutL').innerHTML=TUT.map((x,k)=>`<i class="${k<i?'ok':k===i?'cur':''}"></i>`).join('')}
function tutTick(dt){
 if(!S.tutOn){return}if(S.ui!=='play'){$('tut').classList.add('gone');return}
 if(S.tutI===3&&S.ab)S.tutBoost+=dt;if(S.tutI===4&&S.brake)S.tutBrake+=dt;
 const st=TUT[S.tutI];if(!st){return}
 if(!S._tutShown||S._tutShown!==S.tutI){S._tutShown=S.tutI;tutRender()}else if($('tut').classList.contains('gone'))tutRender();
 if(st.ok()){S.score+=25;AUD.blip();S.tutI++;if(S.tutI>=TUT.length){S.tutOn=false;S.flags.tutDone=true;S.stat.school=1;S.score+=300;chimeToast('FLIGHT SCHOOL COMPLETE  +300');$('tut').classList.add('gone');subs([['HOUSTON','Nice flying, pilot. That is everything I can teach you. The rest is out there.']])}else{S._tutShown=-1}}}
$('tutSkip').onclick=()=>{S.tutOn=false;S.tutOff=true;S.flags.tutDone=true;$('tut').classList.add('gone');toast('TUTORIAL SKIPPED — RESTART IT IN SETTINGS','cyan')};
function tutRestart(){S.flags.tutDone=false;S.tutOff=false;S.tutOn=true;S.tutI=0;S.tutLook=S.tutBoost=S.tutBrake=S.tutCam=S.tutMap=S.tutMenu=S.tutLbl=0;S.stat.apUsed=0;S._tutShown=-1;tutRender();toast('FLIGHT SCHOOL RESTARTED','cyan')}

/* ---------- cinematic intro ---------- */
function startCine(){S.cine={t:0,dur:12};document.body.classList.add('cine');$('cineTitle').textContent='';$('tut').classList.add('gone');
 subs([['NARRATOR','Somewhere out there, machines we built are still waiting.'],['NARRATOR','Some fell silent. Some were never heard from again. None of them are forgotten.']]);
 setTimeout(()=>{if(S.cine)$('cineTitle').textContent='LOST, BUT NOT FORGOTTEN'},6500)}
function endCine(){if(!S.cine)return;S.cine=null;document.body.classList.remove('cine');$('cineTitle').textContent='';VO.stop();subQ.length=0;subT=0;$('subs').innerHTML='';const m=MBY[S.track];if(m&&!S.mseen[m.id])openBrief(m);else tutMaybeStart()}
function cineCamera(dt){const c=S.cine;c.t+=dt;if(c.t>=c.dur){endCine();return}const u=c.t/c.dur;
 _c1.copy(S.pos).sub(earth.pos).normalize();_c2.crossVectors(_c1,Y);if(_c2.lengthSq()<.01)_c2.set(1,0,0);_c2.normalize();_c3.crossVectors(_c1,_c2);
 const a=-.9+u*1.5,r=lerp(190,32,smooth(0,1,u)),h=lerp(120,9,smooth(0,.92,u));
 camera.position.copy(S.pos).addScaledVector(_c1,h).addScaledVector(_c2,Math.cos(a)*r).addScaledVector(_c3,Math.sin(a)*r);
 _o1.copy(S.pos).addScaledVector(_c1,5);_q.setFromRotationMatrix(new THREE.Matrix4().lookAt(camera.position,_o1,_c1));camera.quaternion.copy(_q);shuttle.visible=true}
document.addEventListener('touchstart',()=>{if(S.cine)endCine()},{passive:true});

/* ---------- credits, new game, slots ---------- */
function startCredits(){$('creditsIn').innerHTML='<b>THE ARCHIVE</b>'+LOSTIDS.map(i=>byId[i].name.toUpperCase()).join('<br>')+'<b>FLOWN BY</b>THE LAST RECOVERY PILOT<b>WITH THANKS TO</b>NASA · JPL · ESA · JAXA · ISRO<br>ROSCOSMOS · CNSA · SPACEX<br>AND EVERY ENGINEER WHO STAYED UP LATE<b>DATA</b>NASA SOLAR SYSTEM EXPLORATION<br>NASA PLANETARY FACT SHEETS<br>ESO · EVENT HORIZON TELESCOPE<b>LOST, BUT NOT FORGOTTEN</b>'}
function askNewGame(){unlockMouse();uiConfirm('Start a NEW GAME?\nThis erases the save in the current slot (slot '+(S.slot||1)+').',()=>{deleteSave(true);S.suppress=true;location.reload()},()=>{if(S.ui==='play'&&!S.cursor&&!S.side&&!S.tabletEnt&&!isTouch)setTimeout(lockMouse,300)})}
function refreshSlots(){
 try{if(!localStorage.getItem(SAVE_KEY+'_s1')&&localStorage.getItem(SAVE_KEY))localStorage.setItem(SAVE_KEY+'_s1',localStorage.getItem(SAVE_KEY))}catch(e){logErr(e)}
 slotKey();document.querySelectorAll('[data-slot]').forEach(b=>{b.classList.toggle('on',+b.dataset.slot===S.slot);let t='';try{const j=JSON.parse(localStorage.getItem(SAVE_KEY+'_s'+b.dataset.slot)||'null');if(j)t=Object.keys(j.mdone||{}).length+'/'+MISSIONS.length+' missions · '+fmt(j.score||0)+' pts'}catch(e){logErr(e)}b.dataset.info=t||'empty';b.title=t||'empty'});
 const cur=document.querySelector('[data-slot].on');$('slotInfo').textContent=cur?cur.dataset.info.toUpperCase():'';$('btnContinue').disabled=!readSave();const has=!!readSave();$('btnContinue').classList.toggle('amb',has);$('btnStart').classList.toggle('amb',!has)}
document.querySelectorAll('[data-slot]').forEach(b=>b.onclick=()=>{disarmStart();S.slot=+b.dataset.slot;try{localStorage.setItem('lbnf_slot',S.slot)}catch(e){logErr(e)}refreshSlots()});
function adaptTick(f){if(V10().auto===false||S.ui!=='play'||S.cine||S.photo||S.hyper)return;if(f<20){S._hiN=0;S._lowN=(S._lowN||0)+1;if(S._lowN>=8&&S.prScale>.6){S.prScale=Math.max(.6,S.prScale-.1);S._lowN=0;applyGraphics();toast('FRAME RATE LOW — RENDER RESOLUTION LOWERED','warn')}else if(S._lowN>=20&&!S._stepped){const next={ultra:'high',high:'med'}[settings.gfx];if(next){S._stepped=true;S._lowN=0;settings.gfx=next;S._texGfx=next;saveSettings();applyGraphics();toast('GRAPHICS SET TO '+next.toUpperCase()+' FOR SMOOTHER FLIGHT · CHANGE IT IN SETTINGS','warn')}}}else{S._lowN=0;if(f>=56&&S.prScale<1){S._hiN=(S._hiN||0)+1;if(S._hiN>=20){S.prScale=Math.min(1,S.prScale+.1);S._hiN=0;applyGraphics()}}else S._hiN=0}}

/* ======================================================================
   v3 FEATURES — part B: autopilot, orbit path, shuttle extras, eclipses,
   rings, extra world objects, flare, gamepad, music, settings UI
   ====================================================================== */
const _ap1=new V3(),_ap2=new V3(),_ap3=new V3(),_apQ=new THREE.Quaternion(),_apQ2=new THREE.Quaternion();
function apToggle(mode){
 if(S.ui!=='play'||S.cine)return;const t=S.target?byId[S.target]:null;
 if(!t||t.loc!==S.loc){toast('AUTOPILOT: SET A TARGET IN THIS REGION FIRST (MAP)','warn');return}
 if(S.landed&&mode!=='match'){toast('AUTOPILOT: LIFT OFF FIRST','warn');return}
 if(S.ap&&S.ap.id===t.id){
  if(mode==='goto'&&S.ap.mode==='goto'&&t.isBody&&t.R>0&&!t.deadly){S.ap.mode='land';toast('AUTOPILOT · LANDING BURN ON '+t.name.toUpperCase(),'cyan');return}
  if(S.ap.mode===mode||mode==='goto'){S.ap=null;toast('AUTOPILOT OFF');return}}
 if(S.fuel<=0){toast('AUTOPILOT: OUT OF FUEL','bad');return}
 S.ap={mode,id:t.id};S.orbit=false;S.stat.apUsed=1;AUD.blip();
 if(mode==='goto'&&SURF.b&&t.surface&&S.pos.distanceTo(t.pos)>5000)toast('LONG SURFACE FLIGHT · WARP (J) IS MUCH FASTER','cyan');
 toast('AUTOPILOT · '+(mode==='goto'?'FLYING TO ':'MATCHING VELOCITY WITH ')+t.name.toUpperCase()+(mode==='goto'&&t.isBody&&!t.deadly?'  (G AGAIN TO LAND)':''),'cyan')}
const _s0=new V3(),_s9=new V3(),_s8=new V3();
function apStep(dt){
 const ap=S.ap,t=byId[ap.id];if(!t||t.loc!==S.loc){S.ap=null;return 0}
 if(S.fuel<=0){S.ap=null;toast('AUTOPILOT: OUT OF FUEL','bad');return 0}
 const amax=MAX_ACC*(S.perks.thrust?1.15:1)*Math.max(.4,S.throttle)*(S.ab?AB_MULT:1)*(TS?CR.k():1);
 const rel=_ap1.subVectors(S.vel,t.vel);let v=rel.length();_ap2.subVectors(t.pos,S.pos);const dist=_ap2.length(),dir=_ap2.multiplyScalar(1/Math.max(dist,1e-6));
 if(ap.mode==='goto'&&SURF.b&&t.surface&&t.attach&&t.attach.body===SURF.b){const b=SURF.b,up=_s0.subVectors(S.pos,b.pos),r=up.length();up.divideScalar(r);
  const to=_s9.subVectors(t.pos,b.pos).normalize(),arc=Math.acos(clamp(up.dot(to),-1,1))*b.R;
  if(arc<140){S.ap=null;S.stat.ap=1;safeSetDown(t);return 0}
  to.addScaledVector(up,-up.dot(to)).normalize();
  let gh=0,ahead=0;if(TERR.on&&TERR.b===b){gh=TERR.gh(b,S.pos);ahead=gh;for(const k of[.6,1.4,2.6])ahead=Math.max(ahead,TERR.gh(b,_s8.copy(S.pos).addScaledVector(rel,k)))}
  const alt=r-b.R-gh,aim=clamp(arc*.12,110,600)+(ahead-gh),vu=clamp((aim-alt)*.9,-70,120);
  const dens=b.atmoH&&r-b.R<b.atmoH?Math.pow(1-(r-b.R)/b.atmoH,2):0;
  let w=Math.min(Math.sqrt(2*.4*amax*arc),900,dens>.01?Math.cbrt(.34/(dens*2e-7*(settings.physics==='arcade'?.4:1))):900);if(alt<aim*.5)w*=.35;
  const want=_s8.copy(to).multiplyScalar(w).addScaledVector(up,vu).sub(rel).multiplyScalar(1.8).sub(S.gAcc),m=want.length();if(m>amax)want.multiplyScalar(amax/m);S.acc.add(want);
  if(dens>0)S.acc.addScaledVector(rel,(.35+.004*rel.length())*dens); /* the autopilot trims out air drag */
  if(m>1){_ap3.copy(to);_ap1.set(0,0,-1).applyQuaternion(S.quat);_apQ.setFromUnitVectors(_ap1,_ap3);_apQ2.identity().slerp(_apQ,1-Math.exp(-dt*2.2));S.quat.premultiply(_apQ2).normalize()}
  return .5*(Math.min(m,amax)/amax)*Math.max(.3,S.throttle)*(S.perks.cells?.85:1)}
 const stand=ap.mode==='land'?(t.R||0)+SHIP_R*.7-.8+(TERR.on&&t===TERR.b?TERR.gh(t,S.pos):0):(t.isBody?(t.R||0)*1.4+90:70);
 let air=0,airCap=1e9;
 if(SURF.b){const b=SURF.b,up=_s0.subVectors(S.pos,b.pos),r=up.length();up.divideScalar(r);
  if(b.atmoH&&r-b.R<b.atmoH){air=Math.pow(1-(r-b.R)/b.atmoH,2);if(air>.01)airCap=Math.cbrt(.34/(air*2e-7*(settings.physics==='arcade'?.4:1)))}
  /* leaving this world for somewhere else: climb out first, never aim down through the ground */
  if(t!==b&&!(t.attach&&t.attach.body===b)){const d=dir.dot(up);if(d<.5)dir.addScaledVector(up,-d).normalize().multiplyScalar(.5).addScaledVector(up,.866).normalize();rel.subVectors(S.vel,b.vel)} /* still near this world: measure speed against it, not against the far target */
  v=rel.length()}
 if(ap.mode==='match')_ap3.set(0,0,0);else{const gap=Math.max(0,dist-stand);let w=Math.min(Math.sqrt(2*.5*amax*gap),Math.max(1250,TS?CR.cap():0),airCap);if(ap.mode==='land'){w=Math.max(1.8,Math.min(w,3+gap*.06));}_ap3.copy(dir).multiplyScalar(w)}
 const a=_ap3.sub(rel).multiplyScalar(1.8);if(ap.mode==='land'||t.isBody||SURF.b)a.addScaledVector(S.gAcc,-1);
 const mag=a.length();if(mag>amax)a.multiplyScalar(amax/mag);S.acc.add(a);
 if(air>0)S.acc.addScaledVector(rel,(.35+.004*rel.length())*air);
 if(mag>1){_ap3.copy(a).normalize();_ap1.set(0,0,-1).applyQuaternion(S.quat);_apQ.setFromUnitVectors(_ap1,_ap3);_apQ2.identity().slerp(_apQ,1-Math.exp(-dt*2.2));S.quat.premultiply(_apQ2).normalize()}
 if(ap.mode==='match'&&v<.8){S.ap=null;S.stat.ap=1;toast('VELOCITY MATCHED','good')}
 else if(ap.mode==='goto'&&dist<stand*1.1+15&&v<5){S.ap=null;S.stat.ap=1;toast('ARRIVED · '+t.name.toUpperCase(),'good');AUD.chime()}
 return .6*(Math.min(mag,amax)/amax)*Math.max(.3,S.throttle)*(S.perks.cells?.85:1)}

/* ---------- orbital elements + predicted path ---------- */
const ORB={line:null,t:0};
function toggleOrbitLine(){settings.orbitLine=!settings.orbitLine;toast('ORBIT PATH '+(settings.orbitLine?'ON':'OFF'),'cyan');AUD.click()}
function orbitTick(dt){
 if(!ORB.line){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(200*3),3));ORB.line=new THREE.Line(g,new THREE.LineBasicMaterial({color:0x7fd4e8,transparent:true,opacity:.7,depthWrite:false}));ORB.line.frustumCulled=false;scene.add(ORB.line)}
 const b=S.ref,ln=ORB.line;
 if(!b||!b.GM||S.landed||S.hyper||S.warp){ln.visible=false;return}
 const mu=b.GM,r=_o1.subVectors(S.pos,b.pos),v=_o2.subVectors(S.vel,b.vel),rl=r.length();if(rl<1){ln.visible=false;return}
 const h=_o3.crossVectors(r,v),hl=h.length();if(hl<1e-6){ln.visible=false;return}
 const ev=_o4.crossVectors(v,h).multiplyScalar(1/mu).addScaledVector(r,-1/rl),e=ev.length(),pp=hl*hl/mu,Pe=pp/(1+e),Ap=e<1?pp/(1-e):Infinity,en=v.lengthSq()/2-mu/rl,a=-mu/(2*en),T=e<1?TAU*Math.sqrt(a*a*a/mu):Infinity;
 ORB.t-=dt;if(ORB.t<=0){ORB.t=.2;const alt=x=>fmt(x-(b.R||0))+' u';
  $('stPe').textContent=alt(Pe)+(Pe<b.R?' ⚠':'');$('stAp').textContent=e<1?alt(Ap):'ESCAPE';$('stT').textContent=e<1?fmtT(T):'—';$('stEcc').textContent=e.toFixed(3);
  $('stAP').textContent=S.ap?S.ap.mode.toUpperCase():'OFF'}
 if(!settings.orbitLine||S.ui!=='play'){ln.visible=false;return}
 const ph=_s1.copy(e>1e-4?ev:r).normalize(),hh=_s2.copy(h).normalize(),qq=_c1.crossVectors(hh,ph),pos=ln.geometry.attributes.position.array,N=200;
 let n0=0,n1=TAU;if(e>=1){n1=Math.acos(-1/e)*.985;n0=-n1}
 for(let i=0;i<N;i++){const nu=n0+(n1-n0)*i/(N-1),rr=Math.min(pp/(1+e*Math.cos(nu)),2e5);pos[i*3]=b.pos.x+rr*(Math.cos(nu)*ph.x+Math.sin(nu)*qq.x);pos[i*3+1]=b.pos.y+rr*(Math.cos(nu)*ph.y+Math.sin(nu)*qq.y);pos[i*3+2]=b.pos.z+rr*(Math.cos(nu)*ph.z+Math.sin(nu)*qq.z)}
 ln.geometry.attributes.position.needsUpdate=true;ln.material.color.set(Pe<(b.R||0)?0xff6a4a:0x7fd4e8);ln.visible=true}
function assistTick(){const r=S.ref;if(r!==S._aRef){const old=S._aRef;if(old&&old!==sunE&&old!==bhE&&S._aV!=null&&S.loc==='sol'&&!S.landed){const d=S.vel.length()-S._aV;if(Math.abs(d)>25){toast('GRAVITY ASSIST  '+(d>0?'+':'−')+fmt(Math.abs(d))+' m/s','cyan');if(d>40)S.stat.assist=1}}S._aRef=r;S._aV=S.vel.length()}}

/* ---------- ship extras: landing gear, plasma, RCS, payload bay, arm ---------- */
const SX={open:0};
function shuttleExtras(body){
 const K=new THREE.MeshStandardMaterial({color:0x2a2c31,roughness:.7,metalness:.4});
 SX.gear=new THREE.Group();SX.gear.position.y=-2.5;body.add(SX.gear);
 for(const[x,z]of[[0,-9],[-3,5],[3,5]]){const leg=new THREE.Group();leg.position.set(x,0,z);cyl(.18,.18,3,K,0,-1.5,0,leg,8);cyl(.55,.55,.4,K,0,-3.1,0,leg,10).rotation.z=PI/2;SX.gear.add(leg)}SX.gear.scale.y=.001;
 SX.plasma=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xff7a30,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));SX.plasma.position.set(0,-1,-14);SX.plasma.scale.set(26,26,1);body.add(SX.plasma);
 SX.rcs=[];for(const[x,y,z,ax,sg]of[[0,2.6,-11.5,'y',1],[0,-2.4,-11.5,'y',-1],[-2.5,0,-11.5,'x',-1],[2.5,0,-11.5,'x',1],[0,2.8,13,'y',1],[0,-2.5,13,'y',-1]]){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xcfe4ff,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));sp.position.set(x,y,z);sp.scale.set(1.8,1.8,1);body.add(sp);SX.rcs.push({sp,ax,sg})}
 SX.doorL=new THREE.Group();SX.doorR=new THREE.Group();SX.doorL.position.set(-.1,2.75,3);SX.doorR.position.set(.1,2.75,3);
 box(1.9,.1,13,LM(0xdedede),-.95,0,0,SX.doorL);box(1.9,.1,13,LM(0xdedede),.95,0,0,SX.doorR);body.add(SX.doorL,SX.doorR);
 SX.arm=new THREE.Group();SX.arm.position.set(0,2.8,2);body.add(SX.arm);const a1=new THREE.Group();SX.arm.add(a1);cyl(.18,.18,6,K,0,3,0,a1,8);const a2=new THREE.Group();a2.position.y=6;a1.add(a2);cyl(.15,.15,6,K,0,3,0,a2,8);sph(.3,K,0,6,0,a2);SX.a1=a1;SX.a2=a2;SX.arm.visible=false}
function shuttleAnim(dt,t){
 if(!SX.gear)return;const alt=S.ref&&S.ref.R?S.pos.distanceTo(S.ref.pos)-S.ref.R:1e9,wantGear=S.landed||(alt<70&&_v.subVectors(S.vel,S.refVel).length()<60)?1:0;
 SX.gear.scale.y=lerp(SX.gear.scale.y,Math.max(.001,wantGear),1-Math.exp(-dt*2.5));
 SX.plasma.material.opacity=S.cam===0?0:clamp(S.heat*1.1,0,.95);
 for(const r of SX.rcs){const c=-r.sg*S.thr[r.ax];r.sp.material.opacity=clamp(c*1.5,0,.9)}
 if(S.bayT>0)S.bayT-=dt;SX.open=lerp(SX.open,S.bayT>0?1:0,1-Math.exp(-dt*2.2));
 SX.doorL.rotation.z=-SX.open*1.9;SX.doorR.rotation.z=SX.open*1.9;SX.arm.visible=SX.open>.35;
 SX.a1.rotation.x=-.5+Math.sin(t*1.1)*.5*SX.open;SX.a2.rotation.x=.9+Math.sin(t*1.6)*.4*SX.open}

/* ---------- eclipses, ring shadows, flare, extras: per-frame ---------- */
function ringShaderMat(map,R){return new THREE.ShaderMaterial({uniforms:{map:{value:map},uSun:{value:new V3(1,0,0)},uR:{value:R}},transparent:true,depthWrite:false,side:THREE.DoubleSide,
 vertexShader:`varying vec2 vUv;varying vec3 vP;void main(){vUv=uv;vP=vec3(position.x,0.,-position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform sampler2D map;uniform vec3 uSun;uniform float uR;varying vec2 vUv;varying vec3 vP;void main(){vec4 t=texture2D(map,vUv);float b=dot(vP,uSun),c=dot(vP,vP)-uR*uR,disc=b*b-c;float sh=(b<0.&&disc>0.)?.1:1.;float lit=.18+.82*pow(abs(uSun.y),.45);gl_FragColor=vec4(t.rgb*sh*lit*1.15,t.a);}`})}
function shadowAt(p,ex){if(S.loc!=='sol')return 1;let f=1;for(const b of colBodies){if(b===sunE||b===ex||b.R<30)continue;_s1.subVectors(sunE.pos,b.pos);_s1.multiplyScalar(1/Math.max(_s1.length(),1));_s2.subVectors(p,b.pos);const al=_s2.dot(_s1);if(al>=0)continue;const perp=_s2.addScaledVector(_s1,al*-1).length(),k=smooth(b.R*.9,b.R*1.08,perp);if(k<f)f=k}return f}
const XT={};const flC=$('flareCv'),flX=flC.getContext('2d');
const gcEl=document.createElement('div');gcEl.style.cssText='position:fixed;z-index:9;pointer-events:none;font:600 11px "Barlow Condensed",sans-serif;letter-spacing:3px;color:#ffb04a;text-shadow:0 0 8px #000;display:none;transform:translate(-50%,-26px);white-space:nowrap';document.body.appendChild(gcEl);
function featuresRender(dt,t){
 shuttleAnim(dt,t);
 if(S.loc==='sol'){
  for(const b of colBodies){if(b.orbit&&b.orbit.parent&&b.mesh&&!b.emissive){b.mesh.material.color.setScalar(.07+.93*shadowAt(b.pos,b))}
   if(b.ringMat){_o1.copy(sunE.pos).sub(b.pos).normalize().applyQuaternion(_q2.copy(b.rotQ).invert());b.ringMat.uniforms.uSun.value.copy(_o1)}
   if(b.layer)b.layer.rotation.y=t*(b.id==='jupiter'?.012:.008)}
  S.shadowF=shadowAt(S.pos,S.landed);
  if(XT.gran){XT.gran.rotation.y=t*.02;XT.gran.material.opacity=.5+.15*Math.sin(t*.8)}
  for(const p of XT.prom||[]){const k=1+.3*Math.sin(t*.9+p.ph);p.sp.scale.set(p.s*k,p.s*k*.7,1);p.sp.material.opacity=.4+.25*Math.sin(t*1.3+p.ph*2)}
  if(XT.aur)XT.aur.forEach((m,i)=>m.material.opacity=.22+.2*Math.sin(t*1.4+i*2));
  if(XT.dust){const c=byId.comet67p;_o1.copy(c.pos).sub(sunE.pos).normalize();_o2.copy(c.vel).normalize();_o1.addScaledVector(_o2,-.55).normalize();XT.dust.position.copy(c.pos);XT.dust.quaternion.setFromUnitVectors(Z,_o1)}
 }else S.shadowF=1;
 // sun lens flare
 const W=innerWidth,H=innerHeight;if(flC.width!==W||flC.height!==H){flC.width=W;flC.height=H}flX.clearRect(0,0,W,H);
 if(S.loc==='sol'&&S.ui==='play'&&!S.hyper&&!S.photo&&!S.cine&&S.cam===0||S.loc==='sol'&&S.ui==='play'&&!S.hyper&&!S.photo&&!S.cine){
  _p.copy(sunE.pos).project(camera);
  if(_p.z<1){const x=(_p.x*.5+.5)*W,y=(-_p.y*.5+.5)*H,off=Math.hypot((x-W/2)/W,(y-H/2)/H),I=smooth(.95,.05,off)*(S.shadowF>.5?1:S.shadowF*2)*(S.pos.length()<sunE.R*30?1:.8);
   if(I>.02){flX.globalCompositeOperation='lighter';let g=flX.createRadialGradient(x,y,0,x,y,Math.min(W,H)*.45*I);g.addColorStop(0,'rgba(255,240,210,'+.5*I+')');g.addColorStop(.3,'rgba(255,170,80,'+.14*I+')');g.addColorStop(1,'rgba(255,120,40,0)');flX.fillStyle=g;flX.fillRect(0,0,W,H);
    flX.fillStyle='rgba(255,200,140,'+.16*I+')';flX.fillRect(0,y-1.5,W,3);
    for(const[k,r,c]of[[-.5,26,'120,180,255'],[-.9,48,'255,140,80'],[.55,18,'160,255,200'],[1.4,36,'255,200,120']]){const gx=W/2+(x-W/2)*k,gy=H/2+(y-H/2)*k;g=flX.createRadialGradient(gx,gy,0,gx,gy,r);g.addColorStop(0,'rgba('+c+','+.2*I+')');g.addColorStop(1,'rgba('+c+',0)');flX.fillStyle=g;flX.beginPath();flX.arc(gx,gy,r,0,TAU);flX.fill()}
    flX.globalCompositeOperation='source-over'}}}
 // galactic centre marker (Solar System)
 if(S.loc==='sol'&&S.ui==='play'&&!S.photo&&!S.cine&&!S.hyper){_o1.set(1,0,0).applyQuaternion(skyG.quaternion).multiplyScalar(1e5).add(camera.position).project(camera);
  if(_o1.z<1&&Math.abs(_o1.x)<.95&&Math.abs(_o1.y)<.92){gcEl.style.display='block';gcEl.style.left=((_o1.x*.5+.5)*W)+'px';gcEl.style.top=((-_o1.y*.5+.5)*H)+'px';gcEl.textContent='◉ SAGITTARIUS A* · 26,670 LY · PRESS H'}else gcEl.style.display='none'}else gcEl.style.display='none';
 // cabin vibration at high thrust
 if(S.cam===0&&!S.landed&&S.ui==='play'&&!settings.reduce&&!S.cine){const th=S.thr.length()*S.throttle*(S.ab?2.2:1);if(th>.5)camera.position.addScaledVector(_s1.set(Math.random()-.5,Math.random()-.5,Math.random()-.5),th*.03)}}

/* ---------- extra world objects ---------- */
function buildExtras(){
 const gold=LM(0xc9a24a),white=LM(0xdadada),T=makeThing;
 {const g=makeProbe('orbiter',gold,white);beacon(0xffd23f,.025,g,0,0,0);T({id:'mariner4',name:'Mariner 4',cat:'lost',node:g,orbit:orbOf(null,13200,2.1,.03),pickR:14,interact:'collect',verb:'HONOR',iD:150,color:'#ffd23f',tick:(t,dt)=>{g.rotation.y+=dt*.05}})}
 {const g=makeProbe('wreck');beacon(0xff8a1f,.022,g,0,2,0);T({id:'mars96',name:'Mars 96 (debris)',cat:'lost',node:g,attach:surf(earth,-23,-72,-.2),pickR:9,interact:'collect',verb:'RECOVER',iD:130,color:'#ff8a1f'})}
 {const g=makeProbe('lander',gold,white);beacon(0x66e0ff,.022,g,0,2,0);T({id:'huygens',name:'Huygens Probe (ESA)',cat:'lost',node:g,attach:surf(byId.titan,-10.3,192.3,0),pickR:9,interact:'collect',verb:'HONOR',iD:130,color:'#ffb050'})}
 for(const[id,nm,la,lo]of[['ds2a','Deep Space 2 “Amundsen”',-74.6,193.5],['ds2b','Deep Space 2 “Scott”',-73.9,197.7]]){const g=makeProbe('capsule');g.scale.setScalar(.6);beacon(0xffc34d,.02,g,0,2,0);T({id,name:nm,cat:'lost',node:g,attach:surf(mars,la,lo,-.1),pickR:8,interact:'collect',verb:'RECOVER',iD:130,color:'#ffc34d'})}
 {const g=new THREE.Group(),red=LM(0xb01818),blk=LM(0x151515);box(2.8,.7,1.3,red,0,.7,0,g);box(1.2,.5,1.1,LM(0x222a33),-.2,1.2,0,g);for(const x of[-.9,.9])for(const z of[-.7,.7])cyl(.32,.32,.25,blk,x,.35,z,g,10).rotation.x=PI/2;sph(.22,LM(0xd8d8d8),-.2,1.55,0,g);beacon(0xff5a4a,.03,g,0,1,0);
  T({id:'roadster',name:'Tesla Roadster “Starman”',cat:'craft',node:g,orbit:orbOf(null,14700,1.3,.05),pickR:12,interact:'scan',verb:'SCAN',iD:160,color:'#ff5a4a',tick:(t,dt)=>{g.rotation.y+=dt*.15;g.rotation.z+=dt*.05}})}
 for(const id of['mercury','venus','earth','mars','jupiter','saturn','uranus','neptune','pluto','ceres','vesta','pallas','eros','bennu','comet67p','moon']){const e=byId[id];if(!e)continue;e.interact='scan';e.verb='SCAN';e.iD=(e.R||10)*1.8+(e.gas?e.R*1.5:0)+320}
 for(const id of['jupiter','saturn']){const b=byId[id],m=new THREE.MeshStandardMaterial({transparent:true,depthWrite:false,roughness:1,metalness:0});m.map=planetTexture('streak',256,128,id==='jupiter'?5:9);b.layer=new THREE.Mesh(new THREE.SphereGeometry(b.R*1.006,64,32),m);b.node.add(b.layer)}
 {XT.gran=new THREE.Mesh(new THREE.SphereGeometry(sunE.R*1.004,48,24),new THREE.MeshBasicMaterial({map:planetTexture('granule',256,128,3),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,color:new THREE.Color(1.8,1.4,.8)}));sunE.node.add(XT.gran);
  XT.prom=[];for(let i=0;i<7;i++){const a=rnd()*TAU,b=(rnd()-.5)*1.6,s=500+rnd()*500,sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xff7a2a,transparent:true,opacity:.5,depthWrite:false,blending:THREE.AdditiveBlending}));sp.position.set(Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b)).multiplyScalar(sunE.R*1.02);sp.scale.set(s,s*.7,1);sunE.node.add(sp);XT.prom.push({sp,s,ph:rnd()*TAU})}}
 {XT.aur=[];for(const sg of[1,-1]){const la=68*D2R,m=new THREE.Mesh(new THREE.TorusGeometry(earth.R*Math.cos(la)*1.02,earth.R*.012,6,72),new THREE.MeshBasicMaterial({color:0x55ffaa,transparent:true,opacity:.3,blending:THREE.AdditiveBlending,depthWrite:false}));m.rotation.x=PI/2;m.position.y=sg*earth.R*Math.sin(la)*1.02;earth.node.add(m);XT.aur.push(m)}}
 {const c=byId.comet67p,tail=new THREE.Mesh(new THREE.ConeGeometry(30,700,16,1,true).translate(0,350,0).rotateX(PI/2),new THREE.MeshBasicMaterial({color:0xffe9c0,transparent:true,opacity:.1,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));LG.sol.add(tail);XT.dust=tail}
 {const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture('rgba(255,235,200,1)','rgba(255,170,80,.6)'),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));sp.scale.set(.07,.07,1);sp.material.sizeAttenuation=false;sp.position.set(9.4e4,0,0);skyG.add(sp)}
 if(byId.earth)for(const b of colBodies||[]){}
}

/* ---------- music (generative pad) ---------- */
const MUS={ok:false,ci:0,t:0,
 CH:{calm:[[110,164.8,220,277.2],[98,146.8,196,246.9],[87.3,130.8,174.6,220],[98,146.8,196,293.7]],tense:[[55,58.3,87.3,116.5],[49,51.9,73.4,103.8],[55,61.7,82.4,110]],bright:[[130.8,196,261.6,329.6],[110,164.8,220,277.2],[146.8,220,293.7,369.99]]},
 init(){const c=AUD.ctx;if(!c||this.ok)return;this.f=c.createBiquadFilter();this.f.type='lowpass';this.f.frequency.value=700;this.g=c.createGain();this.g.gain.value=0;this.f.connect(this.g);this.g.connect(AUD.master);
  this.os=[0,1,2,3].map(i=>{const o=c.createOscillator();o.type=i%2?'triangle':'sine';o.detune.value=(i-1.5)*7;o.frequency.value=110;const og=c.createGain();og.gain.value=.25;o.connect(og);og.connect(this.f);o.start();return o});this.ok=true},
 update(dt,on){if(!AUD.ctx)return;this.init();if(!this.ok)return;const c=AUD.ctx,mood=(S.loc==='sgra'&&S.bhDist<BH_RS*14)||S.hull<30?'tense':(S.loc!=='sol'&&S.loc!=='sgra'?'bright':'calm');
  this.g.gain.setTargetAtTime(on&&settings.music&&settings.sound?(mood==='tense'?.1:.055):0,c.currentTime,1.2);this.f.frequency.setTargetAtTime(mood==='tense'?380:mood==='bright'?1100:650,c.currentTime,2);
  this.t-=dt;if(this.t<=0||mood!==this.m){this.t=9;this.m=mood;const L=this.CH[mood];this.ci=(this.ci+1)%L.length;const ch=L[this.ci];this.os.forEach((o,i)=>o.frequency.setTargetAtTime(ch[i],c.currentTime,2.5))}}};

/* ---------- gamepad ---------- */
const PAD={k:{},prev:[],on:false};
function padPoll(dt){
 const gps=getPads(),gp=[...gps].find(g=>g&&g.connected);
 if(!gp){if(PAD.on){PAD.on=false;for(const k in PAD.k)if(PAD.k[k]){S.keys[k]=false;PAD.k[k]=false}}return}
 PAD.on=true;let AX=gp.axes,BT=i=>!!(gp.buttons[i]&&gp.buttons[i].pressed);
 if(gp.mapping!=='standard'&&gp.axes.length>=6){/* Linux xpad / generic layout: triggers and d-pad arrive as axes */const g=gp.axes;AX=[g[0],g[1],g[3],g[4]];const raw=BT;BT=i=>{switch(i){case 6:return g[2]>-.5&&g[2]!==0;case 7:return g[5]>-.5&&g[5]!==0;case 8:return raw(6);case 9:return raw(7);case 12:return(g[7]||0)<-.5;case 13:return(g[7]||0)>.5;case 14:return(g[6]||0)<-.5;case 15:return(g[6]||0)>.5;default:return raw(i)}}}
 const ax=i=>Math.abs(AX[i]||0)>.18?AX[i]:0,bt=BT,edge=i=>{const v=bt(i),r=v&&!PAD.prev[i];PAD.prev[i]=v;return r};
 const set=(k,v)=>{if(!!PAD.k[k]!==v){PAD.k[k]=v;S.keys[k]=v}},mvp=AXIS.p=stickShape(AX[0]||0,AX[1]||0);
 set('KeyW',mvp.y<-.01);set('KeyS',mvp.y>.01);set('KeyA',mvp.x<-.01);set('KeyD',mvp.x>.01);set('Space',bt(0));set('KeyF',bt(1));set('KeyQ',bt(4));set('KeyZ',bt(5));set('KeyX',bt(6));set('ShiftLeft',bt(7));
 if(S.ui==='play'&&!isPaused()){S.pendYaw-=ax(2)*dt*2.4*settings.sens;S.pendPitch-=ax(3)*dt*2.4*settings.sens}
 if(edge(2)&&S.ui==='play')interact();if(edge(3)&&S.ui==='play')cycleCam();if(edge(8))(S.ui==='map'?closeMap():(S.ui==='play'&&openMap()));if(edge(9))(S.ui==='pause'?closePause():openPause());
 if(edge(12)&&S.ui==='play'){S.throttle=Math.min(1,S.throttle+.1);$('throttle').value=S.throttle*100}if(edge(13)&&S.ui==='play'){S.throttle=Math.max(.05,S.throttle-.1);$('throttle').value=S.throttle*100}
 if(edge(14)&&S.ui==='play')apToggle('goto');if(edge(15)&&S.ui==='play')toggleLabels()}

/* ---------- per-frame logic ---------- */
function featuresTick(dt,t,dtR){
 if(S.ui==='intro')return;FX.update(dt);
 if(S.capture)S.stat.photo=1;
 MUS.update(dtR,S.ui==='play'&&!S.cine&&!S.over);
 if(S.ui==='play'&&!S.cine){
  tutTick(dtR);const L=S.landed;
  if(L!==S._pl){if(L){evt('land:'+L.id);if((S._prevRel==null?99:S._prevRel)<1.5)S.stat.soft=1;if(S.loc==='sol'&&S.sunElev<-5)S.stat.night=1;dustPuff()}else if(S._pl){dustPuff()}S._pl=L}
  if(!L&&!S.over)S._prevRel=_v.subVectors(S.vel,S.refVel).length();
  if(S.ap&&S.landed&&S.ap.mode!=='match')S.ap=null;
  assistTick();orbitTick(dtR);
  if(S.hyper)S.stat.hyper=1;if(S.loc==='sgra'&&S.bhDist<BH_RS*4&&S.hull>0)S.stat.edge=1;if(S.hull>0&&S.hull<10)S.stat.iron=1;
  S._at=(S._at||0)-dtR;if(S._at<=0){S._at=1;achCheck()}}
 if(!S.ap&&S.ui==='play'&&$('stAP').textContent!=='OFF')$('stAP').textContent='OFF'}

/* ---------- settings UI (extra rows) + init ---------- */
function applySettingsExtra(){if(S._rs!==settings.rscale||S._sh!==settings.sharp){S._rs=settings.rscale;S._sh=settings.sharp;applyGraphics()}
 document.body.classList.toggle('cb',!!settings.cb);document.body.classList.toggle('reduce',!!settings.reduce);
 document.documentElement.style.setProperty('--ui',settings.ui||1);document.documentElement.style.setProperty('--sub',(settings.sub||19)+'px')}
function buildExtraSettings(){
 const el=$('extraSet');if(!el)return;el.innerHTML='';
 const row=(label,node)=>{const r=document.createElement('div');r.className='sideRow';const sp=document.createElement('span');sp.textContent=label;const g=document.createElement('div');g.className='grp';g.appendChild(node);r.append(sp,g);el.appendChild(r)};
 const tog=(label,key)=>{const b=document.createElement('button');b.className='key sm';const set=()=>{b.textContent=settings[key]?'ON':'OFF';b.classList.toggle('on',!!settings[key])};set();b.onclick=()=>{settings[key]=!settings[key];set();applySettingsExtra();saveSettings();AUD.click();if(key==='vo'&&!settings.vo)VO.stop()};row(label,b)};
 const rng=(label,key,min,max,step)=>{const i=document.createElement('input');i.type='range';i.min=min;i.max=max;i.step=step;i.value=settings[key];i.oninput=()=>{settings[key]=+i.value;applySettingsExtra();saveSettings()};row(label,i)};
 tog('Voiceover','vo');
 {const b=document.createElement('button');b.className='key sm';const nm=()=>{const v=VO.voices[settings.voice];b.textContent=v?v.name.replace(/Microsoft |Google /,'').slice(0,14):'Auto voice'};nm();b.onclick=()=>{if(!VO.voices.length){toast('NO VOICES AVAILABLE ON THIS DEVICE','warn');return}settings.voice=settings.voice==null?0:(settings.voice+1>=VO.voices.length?null:settings.voice+1);nm();VO.say('This is Houston. Voice check, pilot.','HOUSTON');saveSettings()};row('Voice',b)}
 tog('Music','music');tog('Haptics (touch)','haptics');tog('Invert Y','invertY');tog('Colour-blind palette','cb');tog('Reduced motion','reduce');
 {const b=document.createElement('button');b.className='key sm';const set=()=>{b.textContent=settings.rot==='inertial'?'Inertial':'Damped'};set();b.onclick=()=>{settings.rot=settings.rot==='inertial'?'damped':'inertial';set();saveSettings();toast('ROTATION: '+settings.rot.toUpperCase(),'cyan')};row('Rotation',b)}
 rng('Sharpness','sharp',0,1,.05);rng('Motion blur','blur',0,1,.05);rng('Render scale','rscale',.6,1.5,.05);rng('Field of view','fov',60,100,1);rng('UI scale','ui',.7,1.4,.05);rng('Subtitle size','sub',14,30,1);
 {const b=document.createElement('button');b.className='key sm';b.textContent='Restart';b.onclick=()=>{toggleSide(false);tutRestart()};row('Flight school',b)}}
function initV3(){
 FX.init();buildAch();rebuildKeymap();buildSettings2();if(isTouch)initTouchEditor();buildExtraSettings();applySettingsExtra();buildInventory();$('purposeTxt').textContent=PURPOSE_TXT;
 $('apGo').onclick=()=>apToggle('goto');$('apMatch').onclick=()=>apToggle('match');$('apOrb').onclick=()=>toggleOrbit();$('apLine').onclick=()=>toggleOrbitLine();
 if(S.flags&&S.flags.tutDone&&!S.stat.school)S.stat.school=1}

/* ---------- v4: key rebinding + touch-layout customiser + quality-of-life ---------- */
const BIND_ACT=[['KeyW','Thrust forward'],['KeyS','Thrust back'],['KeyA','Strafe left'],['KeyD','Strafe right'],['Space','Up'],['KeyF','Down'],['ShiftLeft','Boost'],['KeyX','Full stop'],['KeyQ','Roll'],['KeyE','Interact'],['KeyP','Camera'],['KeyM','Map'],['KeyL','Labels'],['KeyG','Autopilot go']];
const BIND_RESERVED=/^(Escape|Tab|KeyR|Digit\d|F\d+|Enter|ControlLeft|ControlRight|MetaLeft|MetaRight|AltLeft|AltRight)$/;
let KEYMAP={};
function binds(){return settings.binds||(settings.binds={})}
function curKey(l){return binds()[l]||l}
function rebuildKeymap(){KEYMAP={};const b=binds();for(const[l]of BIND_ACT){const k=b[l];if(k&&k!==l)KEYMAP[k]=l}
 for(const[l]of BIND_ACT){const k=b[l];if(k&&k!==l&&!(l in KEYMAP))KEYMAP[l]='Unbound'}}
function rebind(l,phys){const b=binds(),old=curKey(l);for(const[o]of BIND_ACT)if(o!==l&&curKey(o)===phys)b[o]=old;b[l]=phys;for(const k in b)if(b[k]===k)delete b[k];rebuildKeymap();saveSettings()}
function keyLabel(c){return c.replace(/^Key/,'').replace(/^Arrow/,'↕ ').replace('ShiftLeft','Shift').replace('ShiftRight','R-Shift').replace('Semicolon',';').replace('Comma',',').replace('Period','.').replace('Slash','/').replace('Backquote','`')}
function captureKey(btn,l,refresh){btn.textContent='PRESS A KEY…';const h=e=>{e.preventDefault();e.stopImmediatePropagation();removeEventListener('keydown',h,true);if(e.code!=='Escape'){if(BIND_RESERVED.test(e.code))toast('THAT KEY IS RESERVED','warn');else rebind(l,e.code)}refresh()};addEventListener('keydown',h,true)}

/* ----- touch layout ----- */
const MB_IDS=['mbUp','mbBoost','mbAct','mbDown','mbStop','mbMore','mbWarp','mbHG','mbAT','mbV10','mbFS','mbRoll','mbRollR','mbCam','mbMap','mbPause','mbAuto','mbLbl','mbEva'];
function tc(){const t=settings.touch||(settings.touch={});const d={btn:1,op:.88,joy:1,lefty:false};for(const k in d)if(t[k]==null)t[k]=d[k];t.hide=t.hide||{};t.pos=t.pos||{};return t}
function applyTouch(){const t=tc(),st=document.documentElement.style;st.setProperty('--mbs',t.btn);st.setProperty('--mbo',t.op);st.setProperty('--joys',t.joy);
 mobCtl.classList.toggle('lefty',!!t.lefty);
 for(const id of MB_IDS){const el=$(id);if(!el)continue;const p=t.pos[id]||[0,0];el.style.transform=(p[0]||p[1])?`translate(${p[0]*innerWidth/t.btn}px,${p[1]*innerHeight/t.btn}px)`:'';el.classList.toggle('hidn',!!t.hide[id]);el.classList.toggle('sel',!!(S.touchEdit&&S.sel===id))}}
function syncTouchEd(){const t=tc();$('teSize').value=t.btn;$('teOp').value=t.op;$('teJoy').value=t.joy;$('teHide').textContent=S.sel&&tc().hide[S.sel]?'SHOW BUTTON':'HIDE BUTTON';$('teHide').disabled=!S.sel;$('teSel').textContent=S.sel?'SELECTED: '+$(S.sel).textContent:'DRAG ANY BUTTON TO MOVE IT · TAP TO SELECT'}
function touchEditOn(){if(!isTouch){toast('TOUCH LAYOUT EDITING IS FOR PHONES AND TABLETS','warn');return}toggleSide(false);S.touchEdit=true;S.sel=null;mobCtl.classList.remove('gone');mobCtl.classList.add('edit');$('touchEd').classList.remove('gone');applyTouch();syncTouchEd()}
function touchEditOff(){S.touchEdit=false;S.sel=null;mobCtl.classList.remove('edit');$('touchEd').classList.add('gone');applyTouch();saveSettings();updateMobileVisibility();toast('CONTROL LAYOUT SAVED','good')}
function touchReset(){settings.touch=null;tc();applyTouch();syncTouchEd();saveSettings()}
function initTouchEditor(){
 const cap={capture:true,passive:false};let drag=null;
 mobCtl.addEventListener('touchstart',e=>{if(!S.touchEdit)return;e.stopImmediatePropagation();e.preventDefault();const t=e.changedTouches[0],el=document.elementFromPoint(t.clientX,t.clientY),b=el&&el.closest&&el.closest('.mbtn');
  if(b){S.sel=b.id;drag={id:b.id,x:t.clientX,y:t.clientY,p:(tc().pos[b.id]||[0,0]).slice(),tid:t.identifier}}else{S.sel=null;drag=null}applyTouch();syncTouchEd()},cap);
 mobCtl.addEventListener('touchmove',e=>{if(!S.touchEdit)return;e.stopImmediatePropagation();e.preventDefault();if(!drag)return;for(const t of e.changedTouches)if(t.identifier===drag.tid){tc().pos[drag.id]=[drag.p[0]+(t.clientX-drag.x)/innerWidth,drag.p[1]+(t.clientY-drag.y)/innerHeight];applyTouch()}},cap);
 const end=e=>{if(!S.touchEdit)return;e.stopImmediatePropagation();e.preventDefault();drag=null};mobCtl.addEventListener('touchend',end,cap);mobCtl.addEventListener('touchcancel',end,cap);
 $('teSize').oninput=e=>{tc().btn=+e.target.value;applyTouch()};$('teOp').oninput=e=>{tc().op=+e.target.value;applyTouch()};$('teJoy').oninput=e=>{tc().joy=+e.target.value;applyTouch()};
 $('teHide').onclick=()=>{if(!S.sel)return;const h=tc().hide;if(h[S.sel])delete h[S.sel];else h[S.sel]=1;applyTouch();syncTouchEd()};
 $('teSwap').onclick=()=>{const t=tc();t.lefty=!t.lefty;t.pos={};applyTouch()};
 $('teReset').onclick=touchReset;$('teDone').onclick=touchEditOff;
 addEventListener('resize',()=>{if(isTouch)applyTouch()});applyTouch()}
function buildSettings2(){
 const el=$('extraSet2');if(!el)return;el.innerHTML='';
 const row=(label,node)=>{const r=document.createElement('div');r.className='sideRow';const sp=document.createElement('span');sp.textContent=label;const g=document.createElement('div');g.className='grp';g.appendChild(node);r.append(sp,g);el.appendChild(r)};
 if(isTouch){const b=document.createElement('button');b.className='key sm amb';b.textContent='Customise';b.onclick=touchEditOn;row('Touch controls layout',b)}
 else{const h=document.createElement('div');h.className='cap';h.style.cssText='margin:12px 0 4px;letter-spacing:3px';h.textContent='KEY BINDINGS';el.appendChild(h);
  const btns=[];const refresh=()=>btns.forEach(([b,l])=>{b.textContent=keyLabel(curKey(l))});
  for(const[l,name]of BIND_ACT){const b=document.createElement('button');b.className='key sm';b.onclick=()=>{AUD.click();captureKey(b,l,refresh)};btns.push([b,l]);row(name,b)}
  const r=document.createElement('button');r.className='key sm';r.textContent='Reset keys';r.onclick=()=>{settings.binds={};rebuildKeymap();saveSettings();refresh()};row('Defaults',r);refresh()}}
/* quality of life: autosave + auto-pause when the tab is hidden */
/* v9: single autosave (15 s, in frame) */
document.addEventListener('visibilitychange',()=>{if(document.hidden&&S.started&&S.ui==='play'&&!S.cine&&!settings.noPause)openPause()});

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
   $('evaO2').textContent='CABIN · PRESSURISED';$('evaPrompt').textContent=this.hint;this.side();return}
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
  $('evaPrompt').textContent=h||(isTouch?'STICK WALK · DRAG LOOK · USE BUTTON TO COLLECT':'[WASD] WALK · [SPACE] JUMP · [SHIFT] RUN · [I] PLANT FLAG');this.side()},
 side(){ /* spacewalk panel: suit, samples, ship bearing, nearest recoverable, actions */
  let el=$('evaSide');
  if(!el){el=document.createElement('div');el.id='evaSide';el.innerHTML='<div class="hd"><span>SPACE SUIT</span><button id="esMin">–</button></div><div class="body"><div id="esO2" class="r"></div><div class="bar"><i id="esO2b"></i></div><div class="r"><span>Where</span><span id="esWhere"></span></div><div class="r"><span>Ship</span><span id="esShip"></span></div><div class="r"><span>Samples</span><span id="esSmp"></span></div><div class="r"><span>Nearby</span><span id="esNear"></span></div><div class="r"><span>Flags</span><span id="esFlg"></span></div><div class="r"><span>Goal</span><span id="esGoal" style="text-align:right;max-width:110px"></span></div><div class="acts" id="esActs"></div><div class="tip" id="esTip"></div></div>';document.body.appendChild(el);
   const mk=(id,t,fn,w)=>{const b=document.createElement('button');b.id=id;b.textContent=t;if(w)b.className='wide';b.onclick=()=>{try{fn()}catch(e){logErr(e)}};b.addEventListener('touchstart',e=>{e.stopPropagation()},{passive:true});$('esActs').appendChild(b);return b};
   mk('esUse','USE / COLLECT',()=>EVA.interact(),1);mk('esFlag','PLANT FLAG',()=>EVA.flag());mk('esJump','JUMP',()=>{EVA.jump=true;setTimeout(()=>EVA.jump=false,180)});mk('esAir','AIRLOCK',()=>{if(EVA.mode==='cabin')EVA.airlock();else if(S.pos.distanceTo(EVA.pos)<SHIP_R*2.6)EVA.returnShip();else EVA.toast('WALK TO THE SHIP FIRST — FOLLOW THE ARROW','warn')});mk('esRest',' CATCH BREATH',()=>{if(EVA.mode==='out'&&S.pos.distanceTo(EVA.pos)<SHIP_R*2.6)EVA.rest();else EVA.toast('REFILL AT THE SHIP','warn')});mk('esSeat','PILOT SEAT',()=>{if(EVA.mode==='cabin')EVA.toPilot();else EVA.toast('GO BACK INSIDE THE SHIP FIRST','warn')});
   $('esMin').onclick=()=>{el.classList.toggle('min');$('esMin').textContent=el.classList.contains('min')?'+':'–'};if(isTouch)$('esMin').click()}
  if(!EVA.on||(S.frameN=(S.frameN||0)+1)%6)return;
  const out=this.mode==='out',b=this.body;$('esO2').innerHTML='<span>Suit air</span><span>'+(out?Math.round(this.o2)+'%':'CABIN')+'</span>';const bar=$('esO2b');bar.style.width=(out?this.o2:100)+'%';bar.classList.toggle('low',out&&this.o2<25);
  $('esWhere').textContent=out&&b?b.name+' · '+(this.pos.distanceTo(b.pos)-b.R).toFixed(1)+'m':(S.landed?S.landed.name:'in flight');
  let ship='—';if(out){const d=S.pos.distanceTo(this.pos);_v.copy(S.pos).sub(this.pos);_v.addScaledVector(this.up,-_v.dot(this.up));if(_v.lengthSq()>1e-6){_v.normalize();_v2.copy(this.fwd).cross(this.up);const ang=Math.atan2(_v.dot(_v2),_v.dot(this.fwd));ship='<span class="arrow" style="transform:rotate('+ang.toFixed(2)+'rad)">▲</span> '+(d<1000?d.toFixed(0)+' m':(d/1000).toFixed(1)+' km')}else ship='here'}
  $('esShip').innerHTML=ship;$('esSmp').textContent=(S.stat.samples||0)+' total';$('esFlg').textContent=S.stat.flags||0;$('esNear').textContent=out?(this.samplesLeft()+' samples'):'—';
  const l=interactables(),g=currentObj();$('esNear').textContent=out?this.samplesLeft()+' samples'+(l.length?' · '+l[0][0].name+' '+l[0][1].toFixed(0)+'m':''):'—';$('esGoal').textContent=g?(g.t.length>34?g.t.slice(0,32)+'…':g.t):'—';
  $('esUse').disabled=!out&&!this.nearInter();for(const i of['esFlag','esJump','esRest'])$(i).style.display=out?'':'none';$('esSeat').style.display=out?'none':'';$('esAir').textContent=out?'ENTER SHIP':'AIRLOCK';
  $('esTip').textContent=out?(isTouch?'Stick walks · drag looks':'WASD walk · Shift run · Space jump'):'Walk to the airlock and press AIRLOCK to go outside'},
 samplesLeft(){let n=0;for(const s of this.smp)if(!s.got)n++;return n}
};
const _m4=new THREE.Matrix4();
function hashStr(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
/* =====================================================================
   v7 FEATURE PACK — HUD aids, hazards, shop, stats, journal, quiz, save tools, accessibility
   ===================================================================== */
function mpEnabled(){return !!(window.LBNF_CONFIG&&window.LBNF_CONFIG.multiplayerServer)||['localhost','127.0.0.1'].includes(location.hostname)}
const VERSION='11.0';
const DIFF={explorer:{dmg:0,fuel:.6,name:'Explorer'},pilot:{dmg:1,fuel:1,name:'Pilot'},veteran:{dmg:1.6,fuel:1,name:'Veteran'}};
const fuelK=()=>(DIFF[settings.diff]||DIFF.pilot).fuel*(S.upg&&S.upg.tank?1-.08*S.upg.tank:1);
const dmgK=()=>(DIFF[settings.diff]||DIFF.pilot).dmg*(S.upg&&S.upg.hull?1-.1*S.upg.hull:1);
{const DEF={diff:'pilot',batt:false,hudA:1,minHud:false,hc:false,tsize:1,cbm:'off',kick:true,lens:true,shk:1,wheel:false,checkpoint:true,compass:true,mvol:1,vvol:1,svol:1,assist:true,radio:true,noPause:false,autoLevel:true,takeoff:true,deadzone:.15,curve:1.5,mouse:'free'};for(const k in DEF)if(settings[k]===undefined)settings[k]=DEF[k];if(settings.veteran)settings.diff='veteran';delete settings.veteran;S.cursor=settings.mouse!=='capture'}
const mk=(tag,cls,html,parent)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;if(parent)parent.appendChild(e);return e};
const UPG=[['tank','FUEL EFFICIENCY','Fuel use −8% per level'],['eng','ENGINE TUNING','Acceleration +6% per level'],['hull','HULL PLATING','Impact damage −10% per level'],['cool','HYPERDRIVE CAPACITORS','Hyperdrive cooldown −10% per level'],['arm','CARGO ARM','Grab tolerance +4 m/s per level']];
const upgCost=l=>600*(l+1);
const JOURNAL=[
 ['launch','Day 1','The tower fell away faster than I expected. Nobody tells you how quiet it gets once the shaking stops.',()=>S.flags.launched],
 ['land','First touchdown','Set down and the ship ticked as it cooled. It felt like parking a car on the edge of the world.',()=>Object.keys(S.stat.landed||{}).some(k=>k!=='earth')],
 ['m1','Beagle','It was never lost, was it? It just waited for someone to come and look. I keep thinking about that.',()=>S.mdone.m1],
 ['m2','Tranquility','I did not expect to feel small on the Moon. The footprints are still there — there is no wind to erase them — and I stood a long time looking at them.',()=>S.mdone.m2],
 ['eva','Boots','Stepped outside today. My own breathing is the loudest thing in the universe.',()=>(S.stat.eva||0)>=1],
 ['smp','Pocketful of rocks','Ten samples. Houston says I am turning the cargo bay into a rock collection. They are not wrong.',()=>(S.stat.samples||0)>=10],
 ['m3','Graveyard','A mix-up between pounds and newtons lost a whole spacecraft. I check my units twice now.',()=>S.mdone.m3],
 ['m4','Voyagers','Still talking, after nearly fifty years. I hope when I am that old I am still sending postcards.',()=>S.mdone.m4],
 ['hyper','Long way','Jumped across the dark. The stars stretched and then snapped back, and I was somewhere else entirely.',()=>S.stat.hyper],
 ['m5','The middle','At the heart of everything there is something that eats light, and we orbit it quietly every 230 million years. Calm down, pilot.',()=>S.mdone.m5],
 ['arch','Archive','Every one of them is in the Archive now. Not lost. Not forgotten.',()=>LOSTIDS.every(i=>S.collected[i])]];
const QUIZ={m1:['Which space agency\'s Mars Express carried Beagle 2 to Mars?',['ESA','NASA','JAXA','Roscosmos'],0],m2:['In what year did Apollo 11 land on the Moon?',['1965','1969','1972','1957'],1],m3:['What caused the loss of Mars Climate Orbiter?',['A mix of imperial and metric units','A solar flare','A parachute failure','A meteoroid'],0],m4:['In which year were the two Voyager probes launched?',['1969','1977','1985','1961'],1],m5:['What sits at the centre of the Milky Way?',['A neutron star','A supermassive black hole (Sagittarius A*)','A red giant','Nothing at all'],1],m6:['Pioneer 10 was the first spacecraft to fly past which planet?',['Jupiter','Saturn','Venus','Mars'],0],m7:['Philae landed on which comet?',['Halley','Hale-Bopp','67P/Churyumov–Gerasimenko','Tempel 1'],2],m8:['Which tiny 1958 satellite is the oldest still in orbit?',['Sputnik 1','Explorer 1','Vanguard 1','Telstar'],2],m9:['Which space telescope launched in 1990?',['Hubble','James Webb','Kepler','Spitzer'],0],m10:['What is the Orion Nebula best known as?',['A dead star','A stellar nursery','A galaxy','A comet cloud'],1],m11:['Mariner 4 returned the first close-up photos of which planet?',['Venus','Mars','Mercury','Jupiter'],1],m12:['The Huygens probe landed on which moon?',['Titan','Europa','Io','Triton'],0],m13:['The Deep Space 2 probes were built to hit Mars at roughly what speed?',['19 m/s','190 m/s','1,900 m/s','19,000 m/s'],1],m14:['Opportunity was designed for a 90-day mission. About how long did it actually work?',['6 months','2 years','About 14 years','50 years'],2],m15:['Which spacecraft made the first soft landing on the Moon in 1966?',['Luna 9','Apollo 11','Surveyor 7','Ranger 7'],0],m16:['Why must an astronaut wear a suit on the Moon?',['No breathable air and extreme temperatures','Moon dust is toxic to touch','To block moonlight','To stay heavy'],0]};
const LESSON={mco:'LESSON: One team used pound-force seconds, another used newton seconds. Agree on units, and check them twice.',mpl:'LESSON: A sensor read leg-deploy vibration as touchdown. Test the software against the real world, not only the plan.',beagle2:'LESSON: Always make the last unglamorous step a tested one. It may only have needed one more panel to open.',philae:'LESSON: Harpoons did not fire, so it bounced. Build in backups for the part that touches the ground.',marsobs:'LESSON: When contact is lost during a big pressurising burn, simplify the risky step.',schiaparelli:'LESSON: A sensor saturated briefly and the computer believed it was already on the ground. Handle bad data gracefully.',genesis:'LESSON: Two switches were fitted upside-down. Design hardware so it can only be assembled the right way.',voyager1:'LESSON: Build for the long haul. Built for four years, still talking after nearly fifty.'};
const RADIO=['Houston: Telemetry looks clean. Just checking you are still with us.','Houston: Remember to eat something. Space does not run on coffee alone.','Houston: Someone in the control room just asked if you can see the Great Wall from up there. Please say yes.','Houston: Your orbit is looking pretty. Not that I am saying that to be nice.','Houston: Fun fact of the hour: you are travelling much faster than a bullet right now and it still feels like standing still.','Houston: Quiet out there. Good quiet, or lonely quiet?','Houston: Whenever you want to talk, the line is open.','Houston: Check your fuel, check your hull, then check out the view. In that order.'];
const TIPS=['Press X for a gentle full stop. It is nearly free now.','Hold SHIFT for boost, but watch your fuel.','Land softly: under 5 m/s is safe, under 1.5 is a feather touch.','Press N to leave the pilot seat and walk around the ship.','On a surface, collect glowing samples and plant a flag with I.','Press K for photo mode.','Open the sidebar (B) to spend Research Points in the Hangar shop.','Houston hates unit mix-ups. So should you.'];
const F7={t:0,rt:90,fl:null,flT:600,meT:0,dpT:420,radT:0,hintT:0,lastObj:'',stT:0,ref:null,cmp:null,ind:null,qz:null,sasUI(){},
 init(){
  const css=document.createElement('style');css.textContent=`
#landHud{position:fixed;left:50%;top:112px;transform:translateX(-50%);z-index:11;font:600 12px/1.45 monospace;color:#cfeaff;background:rgba(6,10,16,.6);border:1px solid rgba(110,231,255,.35);padding:6px 12px;border-radius:6px;pointer-events:none;display:none;text-align:center;letter-spacing:.05em;white-space:nowrap}#landHud b{color:#59e07a}#landHud.bad b{color:#ff7a4a}
#cPrompt{position:fixed;left:50%;top:40%;transform:translateX(-50%);z-index:11;font:700 17px monospace;letter-spacing:.14em;color:#ffd86a;text-shadow:0 0 10px #000;pointer-events:none;display:none;text-align:center}
#cmpA{position:fixed;z-index:10;pointer-events:none;display:none;color:#ffd86a;font:700 11px monospace;text-shadow:0 0 6px #000;text-align:center}#cmpA i{display:block;width:0;height:0;border-left:9px solid transparent;border-right:9px solid transparent;border-bottom:18px solid #ffd86a;margin:0 auto 2px;filter:drop-shadow(0 0 4px #000)}
#objD{display:block;font:600 11px monospace;color:var(--dim,#99a);margin-top:2px}
#saveInd{position:fixed;right:14px;top:calc(12px + env(safe-area-inset-top));z-index:70;font:700 11px monospace;color:#59e07a;opacity:0;transition:opacity .4s;pointer-events:none;letter-spacing:.1em}
#quizBox{position:fixed;inset:0;z-index:80;background:rgba(0,0,0,.72);display:none;align-items:center;justify-content:center;padding:16px}#quizBox.on{display:flex}#quizBox .qc{max-width:520px;width:100%;background:rgba(14,18,24,.97);border:1px solid rgba(255,190,120,.35);padding:20px;border-radius:10px;max-height:92vh;overflow:auto}#quizBox h3{margin:0 0 6px;font-size:13px;letter-spacing:.25em;color:#ffb04a}#quizBox p{margin:0 0 14px;font-size:17px;line-height:1.4}#quizBox button{display:block;width:100%;margin:6px 0;text-align:left;padding:11px 14px;font-size:15px}#quizBox button.ok{border-color:#59e07a;color:#59e07a}#quizBox button.no{border-color:#ff6a4a;color:#ff6a4a}
.f7list{font-size:13px;line-height:1.5;color:#d8d0bd}.f7list .it{border-bottom:1px solid rgba(255,190,120,.12);padding:8px 0}.f7list .it small{display:block;color:#9aa;font-size:11px}.f7list .it.lk{opacity:.4}.f7list button{margin-top:4px}
body.minhud #stats,body.minhud #minimap,body.minhud #objTick,body.minhud #radarRange{opacity:0!important}
body.hc{--amber:#ffe45a;--cream:#ffffff;--dim:#e0e0e0}body.hc #hud *{text-shadow:0 0 3px #000,0 0 3px #000}
body.glitch #hud{animation:gl7 .25s steps(2) infinite}@keyframes gl7{0%{transform:translate(2px,0);filter:hue-rotate(40deg)}50%{transform:translate(-3px,1px);opacity:.6}100%{transform:none}}
body.batt #grain,body.batt #vig{display:none}
#subs{background:linear-gradient(rgba(0,0,0,0),rgba(0,0,0,.35) 30%,rgba(0,0,0,.35) 70%,rgba(0,0,0,0));padding:4px 18px;border-radius:12px}
body[data-cb=pro] #c{filter:url(#cbP)}body[data-cb=deu] #c{filter:url(#cbD)}body[data-cb=tri] #c{filter:url(#cbT)}`;
  document.head.appendChild(css);
  const b=document.body;
  this.land=mk('div','',null,b);this.land.id='landHud';this.cp=mk('div','',null,b);this.cp.id='cPrompt';
  this.cmp=mk('div','','<i></i><span></span>',b);this.cmp.id='cmpA';this.ind=mk('div','','◆ SAVED',b);this.ind.id='saveInd';
  this.qz=mk('div','','',b);this.qz.id='quizBox';
  mk('span','','',$('objTick')).id='objD';
  // colour-blind filters
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('width','0');svg.setAttribute('height','0');svg.style.position='absolute';
  svg.innerHTML='<defs><filter id="cbP"><feColorMatrix type="matrix" values="0.567 0.433 0 0 0  0.558 0.442 0 0 0  0 0.242 0.758 0 0  0 0 0 1 0"/></filter><filter id="cbD"><feColorMatrix type="matrix" values="0.625 0.375 0 0 0  0.7 0.3 0 0 0  0 0.3 0.7 0 0  0 0 0 1 0"/></filter><filter id="cbT"><feColorMatrix type="matrix" values="0.95 0.05 0 0 0  0 0.433 0.567 0 0  0 0.475 0.525 0 0  0 0 0 1 0"/></filter></defs>';
  b.appendChild(svg);
  // toast icons

  // sidebar sections
  const sb=$('sideBody'),setAcc=sb.querySelector('[data-sec="set"]');
  const sec=(id,title,render)=>{const a=mk('div','acc','<div class="hd">'+title+'</div><div class="bd"><div><div class="in f7list"></div></div></div>');a.dataset.sec=id;sb.insertBefore(a,setAcc);a.querySelector('.hd').onclick=()=>{openSec(id);if(S.openSec===id)render(a.querySelector('.in'))};return a};
  sec('shop','Hangar · Upgrades',el=>this.shop(el));sec('aids','Flight Aids',el=>this.aids(el));sec('stats7','Pilot Stats',el=>this.stats(el));sec('jour','Pilot Journal',el=>this.journal(el));sec('code','Explorer\'s Log',el=>this.explorer(el));sec('cred','Credits & Sources',el=>this.credits(el));
  this.buildSet();
  // hover/click sound
  document.addEventListener('mouseover',e=>{if(e.target.closest&&e.target.closest('button,.hd')&&!this._hv){this._hv=1;setTimeout(()=>this._hv=0,60);try{AUD.tone(1500,.025,'sine',.025)}catch(x){}}});
  // wheel throttle
  addEventListener('wheel',e=>{if(!settings.wheel||e.ctrlKey||S.ui!=='play'||S.side||EVA.on)return;S.throttle=clamp(S.throttle+(e.deltaY<0?.05:-.05),.05,1);$('throttle').value=S.throttle*100},{passive:true});
  // keys
  addEventListener('keydown',e=>{if(e.target&&/INPUT|TEXTAREA/.test(e.target.tagName))return;const c=e.code;
   if(c==='F5'&&S.started&&S.ui==='play'){e.preventDefault();this.qs()}else if(c==='F9'&&S.started&&S.ui==='play'){e.preventDefault();this.ql()}
   if(S.ui!=='play'||EVA.on)return;
   if(c==='Comma')this.setSas('pro');else if(c==='Period')this.setSas('retro');else if(c==='Slash')this.setSas('tgt');else if(c==='BracketRight')this.cycleTgt(1);else if(c==='BracketLeft')this.cycleTgt(-1)});
  // two-finger tap opens map
  if(isTouch){let tt=0;document.addEventListener('touchstart',e=>{if(e.touches.length===2&&S.ui==='play'&&performance.now()-tt>600&&!S.side){tt=performance.now();if(e.target.closest&&e.target.closest('#mobBtns,#mobJoyZone'))return;openMap()}},{passive:true})}
  // WebGL context loss
  renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();toast('GRAPHICS CONTEXT LOST — RESTORING…','bad')});
  renderer.domElement.addEventListener('webglcontextrestored',()=>{toast('GRAPHICS RESTORED — RELOAD IF THE SCREEN STAYS BLANK','warn')});
  // save wrappers: indicator, rolling backup, storage warnings

  // data audit
  try{const miss=ents.filter(e=>e.cat!=='nebula'&&!DB[e.id]).map(e=>e.id);if(miss.length)console.warn('[audit] entities with no DB entry:',miss.join(', '));for(const m of MISSIONS)for(const o of m.obj)if(o.tgt&&!byId[o.tgt])console.warn('[audit] mission target missing',m.id,o.tgt);for(const id of LOSTIDS)if(!byId[id])console.warn('[audit] LOSTID with no entity',id)}catch(e){logErr(e)}
  // loading tips
  try{const lm=$('loadmsg');if(lm){let i=0;const tip=mk('div','','',lm.parentNode);tip.style.cssText='margin-top:10px;font-size:12px;letter-spacing:.12em;color:#aab;opacity:.85';const tick=()=>{tip.textContent='TIP · '+TIPS[i++%TIPS.length];if(!S.started)setTimeout(tick,4200)};tick()}}catch(e){logErr(e)}
  const vs=document.querySelector('#intro .cap,#intro .sub,#intro');if(vs){const v=mk('div','','v'+VERSION,vs);v.style.cssText='position:absolute;right:12px;bottom:8px;font:11px monospace;opacity:.5'}
  try{ // crowded low orbit: a swarm of satellites around Earth
   const n=260,pos=new Float32Array(n*3);for(let i=0;i<n;i++){const r=earth.R*(1.18+Math.random()*.5),a=Math.random()*TAU,i2=(Math.random()-.5)*2.6;pos[i*3]=Math.cos(a)*Math.cos(i2)*r;pos[i*3+1]=Math.sin(i2)*r;pos[i*3+2]=Math.sin(a)*Math.cos(i2)*r}
   const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.BufferAttribute(pos,3));this.swarm=new THREE.Points(gg,new THREE.PointsMaterial({size:2,sizeAttenuation:false,color:0xcfe8ff,transparent:true,opacity:.75,depthWrite:false}));this.swarm.frustumCulled=false;earth.node.add(this.swarm)}catch(e){logErr(e)}
  try{this.strobeR=beacon(0xff3030,.02,shuttle,-2.6,.2,-.5);this.strobeG=beacon(0x30ff60,.02,shuttle,2.6,.2,-.5)}catch(e){logErr(e)}
  this.apply()},
 apply(){const b=document.body;b.classList.toggle('minhud',!!settings.minHud);b.classList.toggle('hc',!!settings.hc);b.classList.toggle('batt',!!settings.batt);
  const h=$('hud');if(h)h.style.opacity=settings.minHud?1:settings.hudA;
  b.dataset.cb=settings.cbm||'off';
  document.documentElement.style.fontSize=(settings.tsize||1)*100+'%';
  if(settings.batt&&settings.gfx!=='low'&&!S._battPrev){S._battPrev=settings.gfx}},
 buildSet(){const host=mk('div','',null,$('extraSet').parentNode);host.id='extraSet7';
  const row=(l,n)=>{const r=mk('div','sideRow','<span>'+l+'</span>',host);const g=mk('div','grp','',r);g.appendChild(n)};
  const tog=(l,k,after)=>{const bt=mk('button','key sm');const s=()=>{bt.textContent=settings[k]?'ON':'OFF';bt.classList.toggle('on',!!settings[k])};s();bt.onclick=()=>{settings[k]=!settings[k];s();saveSettings();F7.apply();AUD.click();after&&after()};row(l,bt)};
  const rng=(l,k,a,b,st)=>{const i=mk('input');i.type='range';i.min=a;i.max=b;i.step=st;i.value=settings[k];i.oninput=()=>{settings[k]=+i.value;saveSettings();F7.apply();F7.vol()};row(l,i)};
  const cyc=(l,k,list,after)=>{const bt=mk('button','key sm');const s=()=>bt.textContent=(list.find(x=>x[0]===settings[k])||list[0])[1];s();bt.onclick=()=>{const i=list.findIndex(x=>x[0]===settings[k]);settings[k]=list[(i+1)%list.length][0];s();saveSettings();F7.apply();AUD.click();after&&after()};row(l,bt)};
  mk('div','cap','— v7 GAMEPLAY & COMFORT —',host).style.cssText='margin:10px 0 4px;color:#ffb04a;font-size:11px;letter-spacing:.2em';
  cyc('Difficulty','diff',[['pilot','Pilot'],['explorer','Explorer (no damage)'],['veteran','Veteran (hard, real fuel use)']],()=>V9.applyMode());
  tog('Respawn at last landing','checkpoint');tog('Compass arrow','compass');tog('Radio chatter','radio');tog('Landing assist HUD','assist');
  rng('HUD brightness','hudA',.3,1,.05);tog('Minimal HUD','minHud');tog('High-contrast HUD','hc');rng('Text size','tsize',.85,1.35,.05);
  cyc('Colour-blind mode','cbm',[['off','Off'],['pro','Protanopia'],['deu','Deuteranopia'],['tri','Tritanopia']]);
  tog('Auto-level roll','autoLevel');tog('Take-off assist','takeoff');cyc('Mouse steering','mouse',[['free','Drag to steer'],['capture','Captured (Tab frees)']],()=>{S.cursor=settings.mouse!=='capture'});rng('Stick dead zone','deadzone',.05,.4,.01);rng('Stick response curve','curve',1,3,.1);tog('FOV kick','kick');tog('Lens warp','lens');rng('Camera shake','shk',0,1,.05);tog('Mouse-wheel throttle','wheel');
  tog('Battery saver (30 fps)','batt',()=>{applyGraphics()});
  rng('Music volume','mvol',0,1,.05);rng('Voice volume','vvol',0,1,.05);rng('Effects volume','svol',0,1,.05);
  const bt=mk('div','',null,host);bt.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin:8px 0';
  const B=(t,f)=>{const b=mk('button','key sm',t,bt);b.onclick=f};
  B('Export all saves',()=>v10export());B('Import saves',()=>v10import());B('Copy save code',()=>this.copyCode());B('Quick-save F5',()=>this.qs());B('Quick-load F9',()=>this.ql());B('Pause on focus loss: toggle',()=>{settings.noPause=!settings.noPause;saveSettings();toast('PAUSE ON FOCUS LOSS: '+(settings.noPause?'OFF':'ON'),'cyan')})},
 vol(){try{AUD.setVol()}catch(e){logErr(e)}},
 // ---------- save tools ----------
 allSaves(){const o={};try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith('lbnf'))o[k]=localStorage.getItem(k)}}catch(e){logErr(e)}return o},
 copyCode(){try{const c=btoa(unescape(encodeURIComponent(JSON.stringify(this.allSaves()))));navigator.clipboard.writeText(c).then(()=>toast('SAVE CODE COPIED','good'),()=>toast('COPY BLOCKED BY BROWSER','warn'))}catch(e){toast('COPY FAILED','bad')}},
 qs(){try{const k=slotKey();saveGame();localStorage.setItem(k+'_q',localStorage.getItem(k));toast('QUICKSAVED','good')}catch(e){toast('QUICKSAVE FAILED','bad')}},
 ql(){try{const q=localStorage.getItem(slotKey()+'_q');if(!q){toast('NO QUICKSAVE','warn');return}loadGame(JSON.parse(q));toast('QUICKLOADED','good')}catch(e){toast('QUICKLOAD FAILED','bad')}},
 // ---------- sections ----------
 shop(el){S.upg=S.upg||{};const rp=S.score-(S.spent||0);el.innerHTML='<div style="margin-bottom:6px">RESEARCH POINTS: <b>'+fmt(rp)+'</b><small style="display:block;color:#9aa">Earned with score. Spending never lowers your score.</small></div>'+UPG.map(([k,n,d])=>{const l=S.upg[k]||0;return '<div class="it"><b>'+n+'</b> · level '+l+'/5<small>'+d+'</small>'+(l<5?'<button class="key sm" data-k="'+k+'"'+(rp<upgCost(l)?' disabled>Need '+fmt(upgCost(l)-rp)+' more pts':'>Buy · '+fmt(upgCost(l))+' pts')+'</button>':'<small>MAX</small>')+'</div>'}).join('');
  el.querySelectorAll('button[data-k]').forEach(b=>b.onclick=()=>{const k=b.dataset.k,l=S.upg[k]||0,c=upgCost(l);if(S.score-(S.spent||0)<c){toast('NOT ENOUGH RESEARCH POINTS','warn');return}S.spent=(S.spent||0)+c;S.upg[k]=l+1;AUD.chime();toast('UPGRADED · '+k.toUpperCase()+' L'+(l+1),'good');saveGame();this.shop(el)})},
 setSas(m){if(S.sas===m){S.sas=null;toast('ATTITUDE HOLD OFF','cyan');return}if(m==='tgt'&&!(S.target&&byId[S.target])){toast('NO TARGET SELECTED','warn');return}S.sas=m;toast('ATTITUDE HOLD · '+({pro:'PROGRADE',retro:'RETROGRADE',tgt:'TARGET'})[m],'cyan')},
 aids(el){el.innerHTML='<div class="it">Attitude hold (keys , . /)<br></div>';const r=el.firstChild;[['pro','Prograde'],['retro','Retrograde'],['tgt','Target']].forEach(([m,n])=>{const b=mk('button','key sm',n,r);b.style.marginRight='6px';b.onclick=()=>this.setSas(m)});
  const c=mk('div','it','Target cycling: [ and ] keys, or tap below<br>',el);[['‹ Prev',-1],['Next ›',1]].forEach(([n,d])=>{const b=mk('button','key sm',n,c);b.style.marginRight='6px';b.onclick=()=>this.cycleTgt(d)});
  mk('div','it','Landing assist, docking guidance, compass arrow, SOI and hazard warnings are always on — turn them off in Settings.',el)},
 cycleTgt(d){const m=MBY[S.track];if(!m)return;const l=m.obj.filter(o=>o.tgt);if(!l.length)return;let i=l.findIndex(o=>o.tgt===S.target);i=(i+d+l.length)%l.length;S.target=l[i].tgt;toast('TARGET · '+(byId[S.target]?byId[S.target].name:S.target).toUpperCase(),'cyan');AUD.blip()},
 stats(el){const st=S.stat,h=Math.floor(S.playTime/3600),m=Math.floor(S.playTime/60)%60;const row=(a,b)=>'<div class="it" style="display:flex;justify-content:space-between"><span>'+a+'</span><b>'+b+'</b></div>';
  el.innerHTML=row('Play time',h+'h '+m+'m')+row('Distance flown',fmt(st.dist||0)+' u')+row('Top speed',fmt(st.top||0)+' m/s')+row('Fuel burned',fmt(st.burn||0)+' %')+row('Bodies landed on',Object.keys(st.landed||{}).length)+row('Deaths',st.deaths||0)+row('Samples collected',st.samples||0)+row('Spacewalks',st.eva||0)+row('Flags planted',st.flags||0)+row('Missions',Object.keys(S.mdone).length+'/'+MISSIONS.length)+row('Machines recovered',LOSTIDS.filter(i=>S.collected[i]).length+'/'+LOSTIDS.length)+row('Score',fmt(S.score))+
  '<div class="it"><b>TOP RUNS</b>'+this.lb().map((r,i)=>'<small>#'+(i+1)+' · '+fmt(r.s)+' pts · '+r.m+' missions · '+r.d+'</small>').join('')+'</div>';
  const b=mk('button','key sm','Share card',el);b.onclick=()=>this.shareCard();},
 lb(){try{return JSON.parse(localStorage.getItem('lbnf_lb')||'[]')}catch(e){return[]}},
 lbPush(){try{const a=this.lb();a.push({s:S.score,m:Object.keys(S.mdone).length,d:new Date().toISOString().slice(0,10)});a.sort((x,y)=>y.s-x.s);localStorage.setItem('lbnf_lb',JSON.stringify(a.slice(0,5)))}catch(e){logErr(e)}},
 journal(el){S.jr=S.jr||{};el.innerHTML=JOURNAL.map(j=>S.jr[j[0]]?'<div class="it"><b>'+j[1]+'</b><br>'+j[2]+'</div>':'<div class="it lk"><b>???</b><small>Locked entry</small></div>').join('')},
 explorer(el){const L=S.stat.landed||{};const bodies=ents.filter(e=>e.isBody&&e.loc==='sol'&&e.cat!=='star'&&!e.gas&&REAL_KM[e.id]);const scans=ents.filter(e=>e.cat==='planet'||e.cat==='moon'||e.isBody).filter(e=>e.loc==='sol'&&e.id!=='sun');
  el.innerHTML='<div class="it"><b>LAND ON…</b>'+bodies.map(b=>'<small>'+(L[b.id]?'✔':'○')+' '+b.name+'</small>').join('')+'</div><div class="it"><b>SCAN EVERY WORLD</b>'+scans.map(b=>'<small>'+(S.found['s_'+b.id]?'✔':'○')+' '+b.name+'</small>').join('')+'</div>'},
 credits(el){el.innerHTML='<div class="it">Mission facts compiled from NASA, ESA, JAXA and Roscosmos public fact sheets: nasa.gov, esa.int, jpl.nasa.gov, solarsystem.nasa.gov, nssdc.gsfc.nasa.gov.<small>Please verify details before using this game as a teaching source.</small></div><div class="it">In memory of everyone who built machines that went quiet. Not lost. Not forgotten.</div><div class="it">v'+VERSION+' · Three.js r160 · built with Claude</div>'},
 shareCard(){try{const cv=document.createElement('canvas');cv.width=1080;cv.height=1350;const x=cv.getContext('2d');x.fillStyle='#060a12';x.fillRect(0,0,1080,1350);
  try{x.drawImage(renderer.domElement,0,0,1080,720)}catch(e){logErr(e)}
  const g=x.createLinearGradient(0,600,0,760);g.addColorStop(0,'rgba(6,10,18,0)');g.addColorStop(1,'#060a12');x.fillStyle=g;x.fillRect(0,600,1080,160);
  x.fillStyle='#ffb04a';x.font='700 54px sans-serif';x.fillText('LOST BUT NOT FORGOTTEN',50,830);x.fillStyle='#cfd6e0';x.font='34px sans-serif';
  const L=['Recovery Pilot report','Score: '+fmt(S.score),'Missions: '+Object.keys(S.mdone).length+'/'+MISSIONS.length,'Machines recovered: '+LOSTIDS.filter(i=>S.collected[i]).length+'/'+LOSTIDS.length,'Distance flown: '+fmt(S.stat.dist||0)+' u','Samples: '+(S.stat.samples||0)+' · Flags: '+(S.stat.flags||0)];L.forEach((t,i)=>x.fillText(t,50,900+i*56));
  cv.toBlob(b=>{const f=new File([b],'lbnf-card.png',{type:'image/png'});if(navigator.canShare&&navigator.canShare({files:[f]}))navigator.share({files:[f],title:'Lost But Not Forgotten'}).catch(()=>{});else{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='lbnf-card.png';a.click();toast('SHARE CARD SAVED','good')}})}catch(e){toast('COULD NOT BUILD CARD','bad')}},
 // ---------- quiz ----------
 quiz(id){const q=QUIZ[id];if(!q||(S.quizDone&&S.quizDone[id]))return;S.quizDone=S.quizDone||{};const box=this.qz;box.classList.add('on');try{unlockMouse()}catch(e){logErr(e)}
  box.innerHTML='<div class="qc"><h3>MISSION DEBRIEF QUIZ</h3><p>'+q[0]+'</p></div>';const c=box.firstChild;let done=false;
  q[1].forEach((o,i)=>{const b=mk('button','key',o,c);b.onclick=()=>{if(done)return;done=true;S.quizDone[id]=1;const ok=i===q[2];b.classList.add(ok?'ok':'no');if(!ok)c.children[2+q[2]].classList.add('ok');if(ok){S.score+=150;chimeToast('CORRECT  +150')}else toast('NOT QUITE — NOW YOU KNOW','warn');const n=mk('button','key amb','Continue',c);n.onclick=()=>{box.classList.remove('on');saveGame()}}})},
 // ---------- per frame ----------
 tick(dt,t){
  if(S.ui!=='play'||!S.started)return;this.t+=dt;const st=S.stat;
  // stats
  _v.subVectors(S.vel,S.refVel);const sp=_v.length();if(!S.landed&&!EVA.on){st.dist=(st.dist||0)+sp*dt}if(sp>(st.top||0)&&!S.hyper&&!S.warp)st.top=sp;
  if(S._f0!=null&&S.fuel<S._f0)st.burn=(st.burn||0)+(S._f0-S.fuel);S._f0=S.fuel;
  if(S.landed){st.landed=st.landed||{};if(!st.landed[S.landed.id])st.landed[S.landed.id]=1;if(S._lsB!==S.landed){S._lsB=S.landed;if(S.landed.isBody&&S.landed.loc==='sol'&&!S.landed.gas&&S.landed!==earth){S.lastSafe=S.landed.id;try{S.lsDir=S.landOff.clone().normalize().toArray()}catch(e){logErr(e)}}}}else S._lsB=null;
  if(S.landed&&S.landed.isBody)this.safeAt=S.landed;
  // SOI toast
  if(S.ref!==this.ref){if(this.ref&&S.ref&&S.ref.isBody&&S.ref!==sunE&&S.ref!==bhE)toast('ENTERING '+S.ref.name.toUpperCase()+' SPHERE OF INFLUENCE','cyan');this.ref=S.ref}
  // SAS
  if(S.sas&&!S.landed&&!S.warp&&!S.hyper){let d=null;if(S.sas==='tgt'){const e=byId[S.target];if(e)d=_v2.subVectors(e.pos,S.pos)}else{d=_v2.copy(S.vel).sub(S.refVel);if(S.sas==='retro')d.negate()}
   if(d&&d.lengthSq()>.04){d.normalize();_q.setFromRotationMatrix(_m4.lookAt(ZERO,d,Y));S.quat.slerp(_q,1-Math.exp(-dt*2.2))}}
  // velocity limiter
  if(S.vel.length()>=WARP_SPEED_CAP()-1&&!S.hyper){alertFor('VELOCITY LIMITER ENGAGED',.8)}
  if(this.strobeR){const on=(this.t%1.2)<.12;this.strobeR.visible=on;this.strobeG.visible=((this.t+.6)%1.2)<.12}
  // HUD helpers
  this.stT-=dt;if(this.stT<=0){this.stT=.12;this.hud(sp)}
  this.compass();
  // low fuel/hull voice
  if(S.fuel<15&&S.fuel>0&&!S._lf){S._lf=1;try{VO.say('Fuel low.','HOUSTON')}catch(e){logErr(e)};AUD.alarm()}if(S.fuel>25)S._lf=0;
  if(S.hull<30&&S.hull>0&&!S._lh){S._lh=1;try{VO.say('Hull critical.','HOUSTON')}catch(e){logErr(e)};AUD.alarm()}if(S.hull>45)S._lh=0;
  $('fuelBar').classList&&$('fuelBar').classList.toggle('blink',S.fuel<15);
  // hazards
  if(S.loc==='sol'&&!S.landed&&!S.hyper&&!S.warp&&!EVA.on)this.hazards(dt);
  // radio chatter + hints
  if(settings.radio&&!S.landed&&!S.cine){this.radT+=dt;if(this.radT>this.rt){this.radT=0;this.rt=110+Math.random()*140;const l=RADIO[Math.floor(Math.random()*RADIO.length)];subs([['HOUSTON',l.replace('Houston: ','')]]);try{AUD.noise(.35,3000,900,.05,'bandpass')}catch(e){logErr(e)}}}
  const o=currentObj();const oid=o?S.track+o.id:'';if(oid!==this.lastObj){this.lastObj=oid;this.hintT=0}else if(o){this.hintT+=dt;if(this.hintT>200){this.hintT=-9999;subs([['HOUSTON','Stuck? Try the map (M) and the target arrow — your objective is: '+o.t.split('(')[0].trim()+'.']])}}
  // journal
  S.jr=S.jr||{};if(Math.floor(this.t*.5)!==this._jt){this._jt=Math.floor(this.t*.5);for(const j of JOURNAL)if(!S.jr[j[0]]&&j[3]()){S.jr[j[0]]=1;toast('JOURNAL UPDATED · '+j[1].toUpperCase(),'cyan')}}
  if((S.stat.samples||0)>=3&&!S.flags.s3){S.flags.s3=1;evt('samples:3')}
 },
 hud(sp){
  // landing assist
  const L=this.land,b=S.ref;let show=false;
  if(settings.assist&&b&&b.isBody&&b!==sunE&&b!==bhE&&!S.landed&&!EVA.on){const alt=S.pos.distanceTo(b.pos)-b.R,lim=SURF.b?SURF.eh*.6:Math.max(300,b.R*1.4);
   if(alt<lim){_v.copy(S.pos).sub(b.pos).normalize();_v2.subVectors(S.vel,b.vel);const vs=_v2.dot(_v),hs=Math.sqrt(Math.max(0,_v2.lengthSq()-vs*vs));if(vs<2){
    const a=MAX_ACC*(S.perks.thrust?1.15:1)*S.throttle-b.g*.9,burn=vs<-1&&a>1?(vs*vs)/(2*a):0;const bad=vs<-8||hs>8;
    L.className=bad?'bad':'';L.innerHTML='ALT <b>'+alt.toFixed(0)+'</b> · V-SPEED <b>'+vs.toFixed(1)+'</b> · H-SPEED <b>'+hs.toFixed(1)+'</b>'+(burn>0?'<br>BURN AT <b>'+burn.toFixed(0)+'</b> u'+(alt<burn*1.15?' — <b>BURN NOW</b>':''):'')+'<br>'+(bad?'TOO FAST FOR SAFE TOUCHDOWN':'SAFE · UNDER 5 m/s');show=true}}}
  // docking guidance
  if(!show&&!EVA.on){let best=null,bd=220;for(const e of act){if(!e.dock)continue;const d=S.pos.distanceTo(e.pos);if(d<bd){bd=d;best=e}}
   if(best){_v.subVectors(best.pos,S.pos);const d=_v.length();_v.normalize();_v2.subVectors(S.vel,best.vel);const cl=_v2.dot(_v),lat=Math.sqrt(Math.max(0,_v2.lengthSq()-cl*cl));
    L.className=cl>12?'bad':'';L.innerHTML='DOCK · '+best.name.toUpperCase()+'<br>RANGE <b>'+d.toFixed(0)+'</b> · CLOSING <b>'+cl.toFixed(1)+'</b> · LATERAL <b>'+lat.toFixed(1)+'</b><br>'+(d<(best.iD||100)?'IN RANGE — PRESS [E] UNDER 12 m/s':'APPROACH SLOWLY');show=true}}
  L.style.display=show?'block':'none';
  // interact prompt
  if(!EVA.on){const l=interactables();if(l.length){const e=l[0][0];this.cp.textContent=(isTouch?'[ACT] ':'[E] ')+(e.verb||'INTERACT')+' · '+e.name.toUpperCase();this.cp.style.display='block';$('crosshair').classList.add('hot')}else{this.cp.style.display='none';$('crosshair').classList.remove('hot')}}else this.cp.style.display='none';
  // objective distance & ETA
  const o=currentObj(),od=$('objD');if(od){if(o&&o.tgt&&byId[o.tgt]){const e=byId[o.tgt];if(e.loc===S.loc){const d=Math.max(0,S.pos.distanceTo(e.pos)-(e.R||0));_v.subVectors(e.pos,S.pos).normalize();const cl=_v2.subVectors(S.vel,e.vel).dot(_v);od.textContent=fmt(d)+' u'+(cl>2?' · ETA '+(d/cl<90?Math.round(d/cl)+' s':Math.round(d/cl/60)+' min'):'')}else od.textContent='IN ANOTHER SECTOR'}else od.textContent=''}
 },
 compass(){const a=this.cmp;if(!settings.compass||EVA.on){a.style.display='none';return}
  let best=null,bd=1e12;for(const id of LOSTIDS){const e=byId[id];if(!e||e.loc!==S.loc||S.collected[id])continue;const d=S.pos.distanceTo(e.pos);if(d<bd){bd=d;best=e}}
  if(S.target&&byId[S.target]&&byId[S.target].loc===S.loc){best=byId[S.target];bd=S.pos.distanceTo(best.pos)}
  if(!best||bd<150){a.style.display='none';return}
  _v.copy(best.pos).sub(camera.position).applyQuaternion(_q.copy(camera.quaternion).invert());
  const z=_v.z,sx=_v.x,sy=_v.y;const f=1/Math.tan(camera.fov*D2R/2);
  if(z<0){const nx=sx/-z*f/camera.aspect,ny=sy/-z*f;if(Math.abs(nx)<.92&&Math.abs(ny)<.88){a.style.display='none';return}}
  let ang=Math.atan2(sy,sx);const w=innerWidth,h=innerHeight,r=Math.min(w,h)*.38;
  a.style.display='block';a.style.left=(w/2+Math.cos(ang)*r*(w/h>1.4?1.6:1)-30)+'px';a.style.top=Math.max(96,Math.min(h*(h>520?.6:.7),h/2-Math.sin(ang)*r-20))+'px';a.style.width='60px';a.children[0].style.transform='rotate('+(Math.PI/2-ang)+'rad)';a.children[1].textContent=best.name.slice(0,16).toUpperCase()+' · '+fmt(bd)},
 hazards(dt){
  const dm=(DIFF[settings.diff]||DIFF.pilot).dmg;
  // solar flare
  this.flT-=dt;if(this.flT<=0&&!this.fl){this.fl={t:20};this.flT=420+Math.random()*360;toast('SOLAR FLARE WARNING — FIND SHELTER BEHIND A PLANET','warn');subs([['HOUSTON','Flare incoming. Twenty seconds. Put a planet between you and the Sun.']]);AUD.alarm()}
  if(this.fl){this.fl.t-=dt;if(this.fl.t<=0){let shield=false;_v.copy(sunE.pos).sub(S.pos);const dl=_v.length();_v.divideScalar(dl);for(const b of colBodies){if(b===sunE)continue;_v2.subVectors(b.pos,S.pos);const p=_v2.dot(_v);if(p<=0||p>dl)continue;const perp=Math.sqrt(Math.max(0,_v2.lengthSq()-p*p));if(perp<b.R*1.05){shield=true;break}}
    this.fl=null;if(shield){toast('FLARE BLOCKED — YOU WERE IN THE SHADOW','good')}else{document.body.classList.add('glitch');setTimeout(()=>document.body.classList.remove('glitch'),5000);if(dm>0&&!(SURF.b&&SURF.b.atmoH))damage(4*dm,'flare');alertFor('ELECTRONICS HIT BY SOLAR FLARE',3)}}}
  // micrometeoroids in the belt
  const r=S.pos.length();if(!SURF.b&&r>16500&&r<24000){this.meT-=dt;if(this.meT<=0){this.meT=2+Math.random()*5;if(Math.random()<.6){try{FX.burst(S.pos,S.vel,10,[1,.8,.5],25,.8)}catch(e){logErr(e)}S.shake=Math.max(S.shake,.2);AUD.thud();if(dm>0)damage(1.2*dm,'micro');alertFor('MICROMETEOROID IMPACT',1.5)}}}
  // radiation belt at Earth
  if(!SURF.b){const d=S.pos.distanceTo(earth.pos);if(d>earth.R*2.4&&d<earth.R*5.2){const k=1-Math.abs(d-earth.R*3.8)/(earth.R*1.4);if(k>0){alertFor('RADIATION BELT',.4);if(Math.random()<dt*10*k)try{AUD.tone(2400+Math.random()*800,.012,'square',.03)}catch(e){logErr(e)}if(dm>0)S.hull=Math.max(1,S.hull-.03*k*dt*dm)}}}
  // sun approach
  const ds=S.pos.length();if(ds<sunE.R*9&&ds>sunE.R*3){_v.copy(S.vel).sub(S.refVel);const cl=-_v.dot(_v2.copy(S.pos).normalize());if(cl>20&&(ds-sunE.R*4.2)/cl<18)alertFor('APPROACHING SUN — TURN AWAY',.5)}
  // distress ping
  this.dpT-=dt;if(this.dpT<=0){this.dpT=520+Math.random()*500;const c=LOSTIDS.filter(i=>byId[i]&&byId[i].loc==='sol'&&!S.collected[i]);if(c.length){const id=c[Math.floor(Math.random()*c.length)];S.target=id;subs([['HOUSTON','We are picking up a faint ping from the direction of '+byId[id].name+'. Target set, if you want it.']]);toast('FAINT SIGNAL · '+byId[id].name.toUpperCase(),'cyan');AUD.blip()}}
 }
,
 lesson(id){if(LESSON[id])setTimeout(()=>subs([['HOUSTON',LESSON[id]]]),3500)},
 tune(){const n=[523,659,784,659,880,784,659,523,587,659,523];n.forEach((fq,i)=>{try{AUD.tone(fq,.5,'sine',.07,null,i*.42)}catch(e){logErr(e)}})},
 respawnAt(){const id=S.lastSafe,b=id&&byId[id];
  if(settings.checkpoint&&b&&b.isBody&&b.loc==='sol'&&!b.gas&&b!==earth&&S.lsDir){S.landed=b;S.landOff.fromArray(S.lsDir).multiplyScalar(b.R+SHIP_R*.7);S.prevRot.copy(b.rotQ);S.pos.copy(b.pos).add(_v.copy(S.landOff).applyQuaternion(b.rotQ));S.vel.copy(b.vel);
   _v3.copy(S.landOff).applyQuaternion(b.rotQ).normalize();_v2.set(1,0,0).addScaledVector(_v3,-_v3.x);if(_v2.lengthSq()<.01)_v2.set(0,0,1);_v2.normalize();S.quat.setFromRotationMatrix(_m4.lookAt(ZERO,_v2,_v3));toast('RESPAWNED AT '+b.name.toUpperCase()+' · LAST SAFE LANDING','good')}
  else{placeOnPad();toast('RESPAWNED AT KENNEDY LAUNCH PAD','good')}}
};
/* =====================================================================
   v7 MULTIPLAYER (client) — public & private rooms, shared clock, remote pilots, chat, co-op missions
   ===================================================================== */
const MP={ws:null,on:false,id:null,room:null,peers:new Map(),chat:[],missions:[],roster:[],acc:0,fl:'',lobby:null,pendClock:null,pingT:0,err:'',
 defUrl(){const c=window.LBNF_CONFIG&&window.LBNF_CONFIG.multiplayerServer;if(c)return c;try{if(/^https?:$/.test(location.protocol)&&location.host&&!/github\.io|file/.test(location.host))return(location.protocol==='https:'?'wss://':'ws://')+location.host}catch(e){logErr(e)}try{return localStorage.getItem('lbnf_mp_url')||'ws://localhost:8080'}catch(e){return'ws://localhost:8080'}},
 init(){
  const css=document.createElement('style');css.textContent=`#mpLobby{position:fixed;inset:0;z-index:90;background:rgba(3,6,12,.92);display:none;align-items:center;justify-content:center;padding:12px}#mpLobby.on{display:flex}
#mpLobby .mc{width:min(560px,100%);max-height:94vh;overflow:auto;background:rgba(14,18,26,.98);border:1px solid rgba(255,190,120,.35);border-radius:10px;padding:16px 18px}
#mpLobby h2{margin:0 0 4px;letter-spacing:.3em;font-size:16px;color:#ffb04a}#mpLobby label{display:block;font-size:11px;letter-spacing:.15em;color:#9aa;margin:8px 0 3px}
#mpLobby input[type=text]{width:100%;box-sizing:border-box;padding:9px 10px;background:#0a0e14;border:1px solid #333c4a;color:#eee;font:15px monospace;border-radius:4px}
#mpLobby .row{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}#mpLobby .rm{display:flex;justify-content:space-between;align-items:center;padding:7px 0;border-bottom:1px solid #222a36;font-size:14px}
#mpSt{font:12px monospace;color:#8fd;min-height:16px;margin-top:6px}#mpSt.bad{color:#ff7a5a}
#mpChat{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:13;width:min(340px,60vw);pointer-events:none;font:12px/1.35 monospace;color:#d7e6ff;text-shadow:0 0 4px #000}#mpChat div{opacity:.95;transition:opacity 1s}#mpChat input{pointer-events:auto;width:100%;box-sizing:border-box;margin-top:4px;background:rgba(5,8,14,.85);border:1px solid #4a5568;color:#fff;padding:5px 7px;font:12px monospace;display:none}#mpChat.typing input{display:block}
.mpbar{height:6px;background:#1b2230;border-radius:3px;overflow:hidden;margin-top:3px}.mpbar i{display:block;height:100%;background:#59e07a}`;
  document.head.appendChild(css);
  const L=this.lobby=mk('div','',null,document.body);L.id='mpLobby';
  L.innerHTML=`<div class="mc"><h2>MULTIPLAYER</h2><div style="font-size:12px;color:#9aa">Fly the same solar system with other pilots. Public rooms are listed; private rooms need a code.</div>
<label>SERVER</label><input type="text" id="mpUrl" autocomplete="off" spellcheck="false"><label>YOUR CALLSIGN</label><input type="text" id="mpNick" maxlength="16" autocomplete="off">
<div class="row"><button class="key amb" id="mpConn">Connect</button><button class="key" id="mpBack">Back</button></div><div id="mpSt"></div>
<div id="mpMain" style="display:none"><label>PUBLIC ROOMS</label><div id="mpRooms"></div><div class="row"><button class="key sm" id="mpRef">Refresh</button></div>
<label>CREATE A ROOM</label><input type="text" id="mpRName" maxlength="28" placeholder="Room name"><div class="row"><button class="key sm" id="mpPub">Public</button><button class="key amb sm" id="mpMake">Create & join</button></div>
<label>JOIN PRIVATE ROOM BY CODE</label><div class="row"><input type="text" id="mpCode" maxlength="5" placeholder="ABCDE" style="width:140px;text-transform:uppercase"><button class="key sm" id="mpJoinC">Join</button></div></div></div>`;
  const ch=this.chatEl=mk('div','',null,document.body);ch.id='mpChat';ch.style.display='none';ch.innerHTML='<div id="mpLog"></div><input type="text" id="mpIn" maxlength="140" placeholder="Message — Enter to send, Esc to close">';
  const inp=$('mpIn');inp.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){const v=inp.value.trim();if(v)this.send({t:'chat',m:v});inp.value='';this.typing(false)}else if(e.key==='Escape'){inp.value='';this.typing(false)}});inp.addEventListener('keyup',e=>e.stopPropagation());
  addEventListener('keydown',e=>{if(!this.on||S.ui!=='play'||e.code!=='Enter'||(e.target&&/INPUT|TEXTAREA/.test(e.target.tagName)))return;e.preventDefault();this.typing(true)});
  let pub=true;const nick=localStorage.getItem('lbnf_mp_nick')||'Pilot'+Math.floor(Math.random()*900+100);$('mpNick').value=nick;$('mpUrl').value=this.defUrl();
  $('mpPub').onclick=()=>{pub=!pub;$('mpPub').textContent=pub?'Public':'Private (code only)'};
  $('mpBack').onclick=()=>{this.close()};$('mpConn').onclick=()=>this.connect();$('mpRef').onclick=()=>this.send({t:'list'});
  $('mpMake').onclick=()=>this.send({t:'create',name:$('mpRName').value||($('mpNick').value+"'s room"),pub,nick:this.nick()});
  $('mpJoinC').onclick=()=>this.send({t:'join',code:$('mpCode').value,nick:this.nick()});
  // intro button
  const b=mk('button','key','Multiplayer');b.id='btnMP';$('btnContinue').parentNode.appendChild(b);b.onclick=()=>this.open();if(!mpEnabled())b.style.display='none';
  // sidebar section
  const sb=$('sideBody'),setAcc=sb.querySelector('[data-sec="set"]');const a=mk('div','acc','<div class="hd">Multiplayer <em id="mpTag"></em></div><div class="bd"><div><div class="in f7list" id="mpPanel"></div></div></div>');a.dataset.sec='mp';sb.insertBefore(a,setAcc);if(!mpEnabled())a.style.display='none';a.querySelector('.hd').onclick=()=>{openSec('mp');if(S.openSec==='mp')this.panel()}},
 nick(){const n=($('mpNick').value||'Pilot').trim().slice(0,16);try{localStorage.setItem('lbnf_mp_nick',n)}catch(e){logErr(e)}return n},
 open(){this.lobby.classList.add('on');this.status('')},close(){this.lobby.classList.remove('on')},
 status(m,bad){const e=$('mpSt');e.textContent=m;e.className=bad?'bad':''},
 typing(on){this.chatEl.classList.toggle('typing',on);const i=$('mpIn');if(on){try{unlockMouse()}catch(e){logErr(e)}i.focus()}else i.blur()},
 send(o){if(this.ws&&this.ws.readyState===1)this.ws.send(JSON.stringify(o))},
 connect(){let url=$('mpUrl').value.trim();if(!url)return;if(!/^wss?:\/\//.test(url))url=(location.protocol==='https:'?'wss://':'ws://')+url;try{localStorage.setItem('lbnf_mp_url',url)}catch(e){logErr(e)}
  this.status('Connecting…');try{if(this.ws)this.ws.close()}catch(e){logErr(e)}
  let ws;try{ws=new WebSocket(url)}catch(e){this.status('Bad server address',true);return}this.ws=ws;
  ws.onopen=()=>{this.status('Connected · choose or create a room');$('mpMain').style.display='block';this.send({t:'hello',name:this.nick()})};
  ws.onerror=()=>this.status('Could not reach the server. Is server.js running, and is the address right?',true);
  ws.onclose=()=>{if(this.on){toast('DISCONNECTED FROM SERVER','bad');this.leaveLocal()}else $('mpMain').style.display='none'};
  ws.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch(x){return}this.msg(m)}},
 msg(m){
  switch(m.t){
   case 'hi':this.id=m.id;this.rooms(m.rooms);break;
   case 'rooms':this.rooms(m.rooms);break;
   case 'err':this.status(m.m,true);toast(m.m.toUpperCase(),'bad');break;
   case 'joined':this.joined(m);break;
   case 'roster':this.roster=m.p;this.panel();break;
   case 'joinedP':toast(m.name.toUpperCase()+' JOINED THE ROOM','cyan');break;
   case 'left':toast(m.name.toUpperCase()+' LEFT','cyan');this.drop(m.id);break;
   case 'st':this.peerState(m);break;
   case 'chat':this.addChat(m);break;
   case 'clock':if(S.started&&this.on){const d=m.c-S.simTime;if(Math.abs(d)>.4)S.simTime+=d*.5}break;
   case 'mp':this.missions.forEach(x=>{const u=m.m.find(y=>y.id===x.id);if(u){x.prog=u.prog;x.done=u.done}});if(S.openSec==='mp')this.panel();break;
   case 'mdone':{const x=this.missions.find(y=>y.id===m.id);if(x)x.done=true;S.score+=m.reward;S.stat.mp=(S.stat.mp||0)+1;AUD.fanfare();chimeToast('CO-OP MISSION COMPLETE · '+m.title+'  +'+m.reward);subs([['HOUSTON','Co-op mission complete: '+m.title.toLowerCase()+'. That took teamwork.']]);saveGame();if(S.openSec==='mp')this.panel();break}}},
 rooms(list){const el=$('mpRooms');if(!list||!list.length){el.innerHTML='<div class="rm"><span style="color:#889">No public rooms yet — create one.</span></div>';return}
  el.innerHTML=list.map(r=>'<div class="rm"><span>'+esc(r.name)+' <small style="color:#889">'+r.n+'/'+r.max+' · '+r.done+' co-op done</small></span><button class="key sm" data-id="'+esc(r.id)+'">Join</button></div>').join('');
  el.querySelectorAll('button').forEach(b=>b.onclick=()=>this.send({t:'join',id:b.dataset.id,nick:this.nick()}))},
 joined(m){this.on=true;this.room=m.room;this.id=m.id;this.roster=m.p;this.missions=m.missions;this.chat=[];this.close();this.pendClock=m.clock;
  const go=()=>{S.simTime=this.pendClock;this.chatEl.style.display='block';(m.chat||[]).forEach(c=>this.addChat(c,true));$('mpTag').textContent=this.room.name;
   toast('JOINED '+this.room.name.toUpperCase()+(this.room.pub?'':' · CODE '+this.room.code),'good');subs([['HOUSTON','Multiplayer link established. Other pilots are sharing this sky. Say hello with Enter.']])};
  if(!S.started){$('btnContinue').onclick();setTimeout(go,1200)}else go()},
 addChat(c,quiet){const d=document.createElement('div');d.textContent=c.n+': '+c.m;const log=$('mpLog');log.appendChild(d);while(log.children.length>7)log.removeChild(log.firstChild);setTimeout(()=>{d.style.opacity=.0},14000);this.chat.push(c);if(S.openSec==='mp')this.panel();if(!quiet&&c.id!==this.id)try{AUD.blip()}catch(e){logErr(e)}},
 panel(){const el=$('mpPanel');if(!el)return;if(!this.on){el.innerHTML='<div class="it">Not connected. Use the Multiplayer button on the main screen.</div>';return}
  el.innerHTML='<div class="it"><b>'+esc(this.room.name)+'</b><small>'+(this.room.pub?'Public room':'Private room · code <b>'+esc(this.room.code)+'</b>')+'</small><small>'+this.roster.map(p=>esc(p.name)+(p.id===this.id?' (you)':'')).join(' · ')+'</small></div>'+
  '<div class="it"><b>CO-OP MISSIONS</b></div>'+this.missions.map(m=>{const mx=m.id==='mp1'?6:m.id==='mp2'?20:m.id==='mp3'?10:15;return '<div class="it"><b>'+esc(m.title)+'</b> · needs '+esc(m.need)+' pilots'+(m.done?' · <span style="color:#59e07a">COMPLETE</span>':'')+'<small>'+esc(m.desc)+'</small><div class="mpbar"><i style="width:'+(m.done?100:Math.min(100,(m.prog||0)/mx*100))+'%"></i></div></div>'}).join('')+
  '<div class="it"><b>CHAT</b>'+this.chat.slice(-8).map(c=>'<small>'+esc(c.n)+': '+esc(c.m)+'</small>').join('')+'<button class="key sm" id="mpOpenChat">Type message</button> <button class="key sm" id="mpPlant">Plant co-op flag</button> <button class="key sm" id="mpLeave">Leave room</button></div>';
  $('mpOpenChat').onclick=()=>{openSec('');this.typing(true)};$('mpPlant').onclick=()=>{this.send({t:'plant'});toast('CO-OP FLAG SIGNAL SENT','cyan')};$('mpLeave').onclick=()=>{this.send({t:'leave'});this.leaveLocal()}},
 leaveLocal(){this.on=false;this.room=null;for(const id of[...this.peers.keys()])this.drop(id);this.chatEl.style.display='none';const t=$('mpTag');if(t)t.textContent='';try{this.ws&&this.ws.close()}catch(e){logErr(e)}this.ws=null;if(S.openSec==='mp')this.panel()},
 drop(id){const p=this.peers.get(id);if(!p)return;for(const o of[p.ship,p.man,p.lab])if(o&&o.parent)o.parent.remove(o);this.peers.delete(id)},
 // ---------- remote pilots ----------
 label(name){const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d');x.font='700 30px monospace';x.textAlign='center';x.fillStyle='rgba(0,0,0,.5)';x.fillRect(0,8,256,48);x.fillStyle='#8fe8ff';x.fillText(name,128,44);const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false,depthWrite:false}));sp.renderOrder=30;sp.userData.w=4;return sp},
 mkPeer(id,name){let ship;try{ship=shuttle.clone(true)}catch(e){ship=new THREE.Group();box(3,1,8,LM(0xcccccc),0,0,0,ship)}ship.visible=false;scene.add(ship);
  const man=new THREE.Group();box(.5,.8,.35,LM(0xf2f2f2),0,.5,0,man);sph(.22,LM(0xf5f5f5),0,1.05,0,man);box(.3,.2,.05,LM(0x2a6fb0),0,1.05,.2,man);man.visible=false;scene.add(man);
  const lab=this.label(name);lab.visible=false;scene.add(lab);const p={id,name,ship,man,lab,loc:'sol',tgt:null,pos:new V3(),q:new THREE.Quaternion(),init:false};this.peers.set(id,p);return p},
 peerState(m){let p=this.peers.get(m.id);if(!p){const r=this.roster.find(x=>x.id===m.id);p=this.mkPeer(m.id,r?r.name:'Pilot')}p.s=m;p.loc=m.loc;p.t=performance.now()},
 world(s,lp,lq,out,qo){ // peer data -> our current frame; returns false if not representable
  if(s.ref){const b=byId[s.ref];if(!b)return false;if(SURF.b&&b!==SURF.b)return false;const k=SURF.b===b?SURF.k:1;out.set(lp[0],lp[1],lp[2]).multiplyScalar(k).applyQuaternion(b.rotQ).add(b.pos);if(qo&&lq)qo.copy(b.rotQ).multiply(_q3.set(lq[0],lq[1],lq[2],lq[3]));return true}
  if(SURF.b)return false;out.set(s.abs[0],s.abs[1],s.abs[2]);if(qo&&s.q)qo.set(s.q[0],s.q[1],s.q[2],s.q[3]);return true},
 render(dt){for(const p of this.peers.values()){const s=p.s;const ok=s&&s.loc===S.loc&&performance.now()-p.t<5000;let vis=false,vman=false;
   if(ok){_v.set(0,0,0);if(this.world(s,s.lp,s.lq,_v,_q4)){vis=true;if(!p.init||p.pos.distanceTo(_v)>200){p.pos.copy(_v);p.q.copy(_q4);p.init=true}else{p.pos.lerp(_v,1-Math.exp(-dt*9));p.q.slerp(_q4,1-Math.exp(-dt*9))}
     p.ship.position.copy(p.pos);p.ship.quaternion.copy(p.q);
     if(s.ev&&this.world({ref:s.ref,abs:s.abs},s.ev,null,_v2,null)){p.man.position.copy(_v2);p.man.quaternion.setFromUnitVectors(Y,_v3.copy(_v2).sub(byId[s.ref].pos).normalize());vman=true}}}
   p.ship.visible=vis;p.man.visible=vman;p.lab.visible=vis;if(vis){const d=camera.position.distanceTo(p.pos);p.lab.position.copy(p.pos);p.lab.position.y+=0;const w=clamp(d*.07,8,400);p.lab.scale.set(w,w/4,1);p.lab.position.addScaledVector(_v3.set(0,1,0),SHIP_R*1.5)}}},
 tick(dt){if(!this.on)return;this.render(dt);if(S.ui!=='play'&&S.ui!=='map')return;this.acc+=dt;if(this.acc<.12)return;this.acc=0;
  const st={t:'st',loc:S.loc},ap=SURF.sp();st.abs=ap.toArray();const b=S.ref;let lp=null,lq=null;
  if(S.loc==='sol'&&b&&b.isBody&&b!==sunE&&b!==bhE&&S.pos.distanceTo(b.pos)<b.R*14){const k=SURF.b===b?SURF.k:1;_q3.copy(b.rotQ).invert();lp=_v.copy(S.pos).sub(b.pos).divideScalar(k).applyQuaternion(_q3).toArray();lq=_q3.multiply(S.quat).toArray();st.ref=b.id;st.lp=lp;st.lq=lq}
  st.q=S.quat.toArray();st.h=Math.round(S.hull);
  if(EVA.on&&EVA.mode==='out'&&EVA.body&&st.ref===EVA.body.id){_q3.copy(EVA.body.rotQ).invert();st.ev=_v.copy(EVA.pos).sub(EVA.body.pos).divideScalar(SURF.k).applyQuaternion(_q3).toArray()}
  this.send(st);
  const f={landed:S.landed&&S.loc==='sol'?S.landed.id:null,orbit:(!S.landed&&S.ref===moonE&&S.pos.distanceTo(moonE.pos)-moonE.R<moonE.R*9)?'moon':null,eva:EVA.on&&EVA.mode==='out'&&EVA.body?EVA.body.id:null},fs=JSON.stringify(f);
  if(fs!==this.fl){this.fl=fs;this.send({t:'flag',f})}}
};
const _q3=new THREE.Quaternion(),_q4=new THREE.Quaternion();
/* =====================================================================
   v7.1 PACK 2 — cruise warp, re-entry corridor, mission tracker, surface rocks, gallery, museum,
   gyro look, replay trail, malfunctions, recovery moment, extra achievements, easter eggs, polish
   ===================================================================== */
const TEX_URLS={/* optional real textures, e.g. earth:'https://.../earth_2k.jpg' — loaded lazily, procedural textures stay as fallback */};
const F8={t:0,cruise:1,trail:[],trT:0,trLine:null,rocks:null,rkT:0,rkC:new V3(1e9,0,0),mal:0,malT:700,pbd:false,tg:null,hapt:{},
 init(){
  const css=document.createElement('style');css.textContent=`
#trk{display:block;margin-top:4px;font:600 11px/1.5 monospace;color:#9fb0c0}#trk .d{color:#59e07a}#trk .c{color:#ffd86a}
#cruiseI{position:fixed;left:50%;top:calc(52px + env(safe-area-inset-top));transform:translateX(-50%);z-index:12;font:700 13px monospace;letter-spacing:.2em;color:#8fe8ff;text-shadow:0 0 8px #000;display:none}
#bigName{position:fixed;left:0;right:0;top:36%;text-align:center;z-index:60;pointer-events:none;font:700 clamp(28px,6vw,64px) 'Bebas Neue',Impact,sans-serif;letter-spacing:.25em;color:#ffd9a0;text-shadow:0 0 30px rgba(255,170,80,.8);opacity:0;transition:opacity .6s}
#bigName small{display:block;font:600 14px monospace;letter-spacing:.3em;color:#cfd8e6;margin-top:6px}
#crack{position:fixed;inset:0;z-index:5;pointer-events:none;opacity:0;transition:opacity .8s;background:
 linear-gradient(115deg,transparent 48.7%,rgba(255,255,255,.55) 49%,transparent 49.4%),linear-gradient(62deg,transparent 33.7%,rgba(255,255,255,.4) 34%,transparent 34.3%),linear-gradient(160deg,transparent 71.7%,rgba(255,255,255,.45) 72%,transparent 72.3%),linear-gradient(95deg,transparent 21.8%,rgba(255,255,255,.3) 22%,transparent 22.2%)}
#visor{position:fixed;inset:0;z-index:4;pointer-events:none;opacity:0;transition:opacity .5s;box-shadow:inset 0 0 120px 30px rgba(0,0,0,.55),inset 0 0 0 2px rgba(120,200,255,.12);border-radius:46px}
body.cinebar::before,body.cinebar::after{content:'';position:fixed;left:0;right:0;height:9vh;background:#000;z-index:59;pointer-events:none}body.cinebar::before{top:0}body.cinebar::after{bottom:0}
.gal{display:grid;grid-template-columns:repeat(2,1fr);gap:6px}.gal img{width:100%;border-radius:4px;border:1px solid #2a3340}`;
  document.head.appendChild(css);
  const b=document.body;this.cr=mk('div','',null,b);this.cr.id='cruiseI';this.bn=mk('div','','',b);this.bn.id='bigName';this.ck=mk('div','',null,b);this.ck.id='crack';this.vz=mk('div','',null,b);this.vz.id='visor';
  mk('span','','',$('objTick')).id='trk';
  const sb=$('sideBody'),setAcc=sb.querySelector('[data-sec="set"]');
  const sec=(id,title,render)=>{const a=mk('div','acc','<div class="hd">'+title+'</div><div class="bd"><div><div class="in f7list"></div></div></div>');a.dataset.sec=id;sb.insertBefore(a,setAcc);a.querySelector('.hd').onclick=()=>{openSec(id);if(S.openSec===id)render(a.querySelector('.in'))}};
  sec('gal','Photo Gallery',el=>this.galleryUI(el));sec('mus','Mission Museum',el=>this.museum(el));sec('mem','In Memory',el=>this.memorial(el));sec('f8','Flight Tools',el=>this.tools(el));
  // keys
  addEventListener('keydown',e=>{if(e.target&&/INPUT|TEXTAREA/.test(e.target.tagName))return;if(S.ui!=='play'||EVA.on)return;if(e.code==='KeyY')this.setCruise()});
  document.addEventListener('pointerlockerror',()=>toast('MOUSE CAPTURE BLOCKED — CLICK THE GAME, OR ALLOW IT IN THE BROWSER','warn'));
  // tablet extras
  const ot=openTablet;openTablet=function(e){ot(e);try{F8.tabletExtras(e)}catch(x){}};
  // tap-to-set-target on touch is handled in endLook (patched)
  // aria labels
  document.querySelectorAll('button,.hd').forEach(x=>{if(!x.getAttribute('aria-label')){const t=(x.textContent||x.title||x.id||'').trim();if(t)x.setAttribute('aria-label',t)}});
  const sbx=$('side');if(sbx){sbx.setAttribute('role','navigation');sbx.setAttribute('aria-label','Game menu')}
  // rocks
  try{const g=new THREE.IcosahedronGeometry(1,0),m=new THREE.MeshStandardMaterial({color:0x8a8478,roughness:.95,metalness:0,flatShading:true});const im=this.rocks=new THREE.InstancedMesh(g,m,420);im.count=0;im.frustumCulled=false;im.visible=false;scene.add(im)}catch(e){logErr(e)}
  // trail line
  try{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(121*3),3));this.trLine=new THREE.Line(g,new THREE.LineBasicMaterial({color:0x6ee7ff,transparent:true,opacity:.6}));this.trLine.frustumCulled=false;this.trLine.visible=false;scene.add(this.trLine)}catch(e){logErr(e)}
  // optional texture pack
  try{for(const id in TEX_URLS){const e=byId[id];if(e&&e.mesh)new THREE.TextureLoader().setCrossOrigin('anonymous').load(TEX_URLS[id],tx=>{tx.colorSpace=THREE.SRGBColorSpace;e.mesh.material.map=tx;e.mesh.material.needsUpdate=true})}}catch(e){logErr(e)}
  // extra achievements
  const add=(id,n,d,ok)=>ACH.push({id,n,d,ok});
  add('land3','WORLD HOPPER','Land on three different bodies.',()=>Object.keys(S.stat.landed||{}).length>=3);add('land6','GLOBETROTTER','Land on six different bodies.',()=>Object.keys(S.stat.landed||{}).length>=6);
  add('eva1','FIRST STEPS','Step out of the ship on foot.',()=>(S.stat.eva||0)>=1);add('smp10','ROCK HOUND','Collect 10 samples on foot.',()=>(S.stat.samples||0)>=10);add('flag1','CLAIM STAKER','Plant a flag.',()=>(S.stat.flags||0)>=1);
  add('quiz5','TOP OF THE CLASS','Answer 5 debrief quizzes.',()=>Object.keys(S.quizDone||{}).length>=5);add('shop','HANGAR RAT','Buy a ship upgrade.',()=>Object.values(S.upg||{}).some(v=>v>0));
  add('coop','WINGMAN','Complete a co-op mission online.',()=>(S.stat.mp||0)>=1);add('nodeath','CLEAN SHEET','Reach 4 missions without ever dying.',()=>Object.keys(S.mdone).length>=4&&!(S.stat.deaths>0));
  add('far','PALE BLUE DOT','Fly 60,000 u from the Sun.',()=>S.stat.pbd);add('cruise','LONG HAUL','Use the time skip.',()=>S.stat.cruised);
  // extra machines: Viking 2, Mars 2
  this.apply()},
 apply(){},
 setCruise(){if(MP.on){toast('TIME SKIP IS OFF IN MULTIPLAYER','warn');return}if(S.landed||S.loc!=='sol'){toast('TIME SKIP NEEDS OPEN SPACE IN THE SOLAR SYSTEM','warn');return}
  this.cruise=this.cruise===1?10:this.cruise===10?100:1;toast('TIME SKIP ×'+this.cruise,'cyan');S.stat.cruised=1;AUD.blip()},
 tools(el){el.innerHTML='';const row=(t,f,sub)=>{const d=mk('div','it','',el);const b=mk('button','key sm',t,d);b.onclick=f;if(sub)mk('small','',sub,d)};
  row('Time skip: cycle ×1 / ×10 / ×100',()=>this.setCruise(),'Key Y. Drops automatically near planets.');
  row('Flight recorder trail: '+(settings.trail?'ON':'OFF'),()=>{settings.trail=!settings.trail;saveSettings();this.tools(el)},'Shows your path for the last 30 seconds.');
  row('Gyro look (phones): '+(settings.gyro?'ON':'OFF'),()=>{this.gyro(!settings.gyro);this.tools(el)},'Tilt the phone to aim. Experimental.');
  row('Simplified controls: '+(settings.simple?'ON':'OFF'),()=>{settings.simple=!settings.simple;saveSettings();this.tools(el)},'Ship auto-stabilises when you let go of the controls.');
  row('Ground rocks: '+(settings.rocks===false?'OFF':'ON'),()=>{settings.rocks=settings.rocks===false;saveSettings();this.tools(el)},'Scattered rocks on planet and moon surfaces.');
  row('Left-handed touch layout',()=>{try{if($('setSwap'))$('setSwap').click();else{const t=tc();t.lefty=!t.lefty;t.pos={};applyTouch();toast('LEFT-HANDED LAYOUT '+(t.lefty?'ON':'OFF'),'cyan')}}catch(e){logErr(e)}},'Swaps the joystick and buttons.')},
 gyro(on){settings.gyro=on;saveSettings();if(!on){removeEventListener('devicemotion',this._gm);return}
  const go=()=>{this._gm=e=>{if(S.ui!=='play'||!settings.gyro||S.cursor)return;const r=e.rotationRate;if(!r)return;const dt=e.interval||.016,ang=(screen.orientation&&screen.orientation.angle)||window.orientation||0,sg=(ang===270||ang===-90)?-1:1;S.pendYaw+=sg*(r.beta||0)*D2R*dt*.9*settings.sens;S.pendPitch+=sg*(r.alpha&&0||-(r.gamma||0))*D2R*dt*.9*settings.sens};addEventListener('devicemotion',this._gm);toast('GYRO LOOK ON','good')};
  if(typeof DeviceMotionEvent!=='undefined'&&DeviceMotionEvent.requestPermission)DeviceMotionEvent.requestPermission().then(r=>{if(r==='granted')go();else{settings.gyro=false;toast('MOTION ACCESS DENIED','warn')}}).catch(()=>{settings.gyro=false});else go()},
 tabletExtras(e){const body=$('tabBody'),inf=DB[e.id]||{};let h='';
  if(e.isBody&&REAL_KM[e.id])h+='<h4>REAL VS GAME SCALE</h4><p>Real radius '+REAL_KM[e.id].toLocaleString()+' km · in this game '+Math.round(e.R0||e.R)+' u (1 u ≈ '+(REAL_KM[e.id]/(e.R0||e.R)).toFixed(1)+' km). Down at the surface the planet is scaled up to about real size relative to your ship.</p>';
  h+='<div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap"><a class="key sm" style="text-decoration:none" target="_blank" rel="noopener" href="https://www.nasa.gov/?s='+encodeURIComponent(dName(e))+'">Read more · NASA</a>'+(inf.what?'<button class="key sm" id="tbRead">Read aloud</button>':'')+'</div>';
  body.insertAdjacentHTML('beforeend',h);const rb=$('tbRead');if(rb)rb.onclick=()=>{try{VO.say((inf.what||'')+' '+(inf.why||''),'NARRATOR')}catch(x){}}},
 gallery(cv){try{const t=document.createElement('canvas');t.width=240;t.height=Math.round(240*cv.height/cv.width);t.getContext('2d').drawImage(cv,0,0,t.width,t.height);const a=JSON.parse(localStorage.getItem('lbnf_gal')||'[]');a.unshift(t.toDataURL('image/jpeg',.6));localStorage.setItem('lbnf_gal',JSON.stringify(a.slice(0,12)))}catch(e){logErr(e)}
  try{if(navigator.share&&navigator.canShare&&isTouch){cv.toBlob(b=>{const f=new File([b],'lbnf.png',{type:'image/png'});if(navigator.canShare({files:[f]}))toast('TAP SHARE IN GALLERY TO SEND THIS PHOTO','cyan')})}}catch(e){logErr(e)}},
 galleryUI(el){let a=[];try{a=JSON.parse(localStorage.getItem('lbnf_gal')||'[]')}catch(e){logErr(e)}el.innerHTML=a.length?'<div class="gal">'+a.map(u=>'<img src="'+u+'">').join('')+'</div><small style="display:block;margin-top:6px">Thumbnails of your last photos. Full-size PNGs are saved to your downloads.</small>':'<div class="it">No photos yet. Press K for photo mode, then take a shot.</div>'},
 museum(el){const rows=LOSTIDS.map(id=>({id,d:DB[id],e:byId[id]})).filter(r=>r.d&&r.e).map(r=>{const y=(/(\d{4})/.exec(r.d.launch||'')||[])[1]||'9999';return{...r,y:+y}}).sort((a,b)=>a.y-b.y);
  el.innerHTML='<div class="it"><small>Timeline of every machine in the Archive. Recovered ones are marked.</small></div>'+rows.map(r=>'<div class="it'+(S.collected[r.id]?'':' lk')+'"><b>'+(r.y===9999?'?':r.y)+' · '+r.e.name+(S.collected[r.id]?' ✔':'')+'</b><small>'+(r.d.agency||'')+' — '+(r.d.status||'')+'</small>'+(S.collected[r.id]&&LESSON[r.id]?'<small>'+LESSON[r.id]+'</small>':'')+'</div>').join('')},
 memorial(el){el.innerHTML='<div class="it"><b>Colin Pillinger</b><small>Planetary scientist who led the Beagle 2 mission and never stopped believing it would be found. (1943–2014)</small></div><div class="it"><b>Carl Sagan</b><small>Astronomer and storyteller. Helped shape the Pioneer plaques and the Voyager Golden Records. (1934–1996)</small></div><div class="it"><b>Frank Drake</b><small>Radio astronomer who helped design the Pioneer plaques. (1930–2022)</small></div><div class="it"><small>And every engineer, technician and controller behind a machine that went quiet. Please check any detail against the official mission pages.</small></div>'},
 recoverFx(e){this.bn.innerHTML=e.name.toUpperCase()+'<small>RECOVERED</small>';this.bn.style.opacity=1;setTimeout(()=>this.bn.style.opacity=0,2600);document.body.classList.add('cinebar');setTimeout(()=>document.body.classList.remove('cinebar'),2400);S.slowT=1.6;S.score+=0;try{AUD.chime()}catch(x){}},
 tick(dt,t){
  if(S.ui!=='play'||!S.started)return;this.t+=dt;
  // cruise warp
  if(this.cruise>1){let stop=S.landed||S.loc!=='sol'||MP.on||S.hyper||S.warp;if(!stop){for(const b of colBodies){if(b===sunE)continue;if(S.pos.distanceTo(b.pos)<b.R*(this.cruise>50?60:30)){stop=true;break}}if(S.pos.length()<sunE.R*(this.cruise>50?40:20))stop=true}
   if(stop){this.cruise=1;toast('TIME SKIP DROPPED','warn')}else S.simTime+=dt*(this.cruise-1)}
  this.cr.style.display=this.cruise>1?'block':'none';this.cr.textContent='TIME SKIP ×'+this.cruise;
  // tracker
  const m=MBY[S.track],trk=$('trk');if(trk){if(m&&!S.mdone[m.id]){const st=S.mobj[m.id]||{},cur=currentObj();trk.innerHTML=m.obj.map(o=>'<span class="'+(st[o.id]?'d':(cur===o?'c':''))+'">'+(st[o.id]?'✔ ':(cur===o?'▶ ':'○ '))+o.t+'</span>').join('<br>')}else trk.textContent=''}
  // visor / cracks
  this.ck.style.opacity=S.hull<40?clamp((40-S.hull)/30,0,1)*.8:0;this.vz.style.opacity=(S.cam===0&&!EVA.on&&!settings.minHud)?1:0;
  // pull up voice
  if(!S.landed&&!EVA.on&&S.ref&&S.ref.isBody&&S.ref!==sunE&&S.ref!==bhE&&!S.hyper&&!S.warp){const b=S.ref,alt=S.pos.distanceTo(b.pos)-b.R;_v.copy(S.pos).sub(b.pos).normalize();const vs=_v2.subVectors(S.vel,b.vel).dot(_v);
   if(!b.gas&&vs<-14&&alt/(-vs)<2.2&&alt<(SURF.b?SURF.eh*.35:150)&&(this._pu||0)<=0){this._pu=7;try{VO.say('Pull up. Pull up.','HOUSTON');AUD.alarm()}catch(e){logErr(e)}}this._pu=(this._pu||0)-dt}
  // waypoint ping
  const tg=S.target&&byId[S.target];if(tg&&tg.loc===S.loc&&!S.landed){const d=S.pos.distanceTo(tg.pos);if(d<(tg.iD||100)&&this.tg!==tg.id){this.tg=tg.id;toast('IN RECOVERY RANGE · '+tg.name.toUpperCase(),'good');try{AUD.blip()}catch(e){logErr(e)}}else if(d>(tg.iD||100)*1.6&&this.tg===tg.id)this.tg=null}
  // easter eggs
  if(!S.stat.pbd&&S.loc==='sol'&&S.pos.length()>60000){S.stat.pbd=1;subs([['PILOT','Look at that. Everything anyone has ever loved is on that dot.'],['HOUSTON','A pale blue dot. Some quotes you do not need to read twice.']])}
  if(S.landed&&S.landed.id==='pluto'&&!S.flags.heart){S.flags.heart=1;subs([['HOUSTON','You are standing near the great pale heart of Pluto. It is made of nitrogen ice. We did not expect it to be so beautiful.']])}
  // malfunction
  if(!S.landed&&!S.hyper&&!S.warp&&S.loc==='sol'&&(DIFF[settings.diff]||DIFF.pilot).dmg>0){this.malT-=dt;if(this.malT<=0){this.malT=700+Math.random()*600;this.mal=7;this.malS=Math.random()<.5?1:-1;toast('THRUSTER MISFIRE — COUNTERACT THE ROLL','warn');subs([['HOUSTON','Stuck RCS jet. It will clear on its own. Fly through it.']]);AUD.alarm()}}
  if(this.mal>0){this.mal-=dt;_q.setFromAxisAngle(Z,this.malS*.35*dt);S.quat.multiply(_q).normalize()}
  // trail
  this.trT+=dt;if(this.trT>.25){this.trT=0;if(S.loc!==this._tl||SURF.b!==this._ts||S.landed){this.trail.length=0;this._tl=S.loc;this._ts=SURF.b}if(!S.landed&&!EVA.on){this.trail.push(S.pos.clone());if(this.trail.length>120)this.trail.shift()}}
  if(this.trLine){const on=!!settings.trail&&this.trail.length>1;this.trLine.visible=on;if(on){const a=this.trLine.geometry.attributes.position;for(let i=0;i<this.trail.length;i++){a.setXYZ(i,this.trail[i].x,this.trail[i].y,this.trail[i].z)}a.needsUpdate=true;this.trLine.geometry.setDrawRange(0,this.trail.length)}}
  if(!this._tr&&S.flags.tutI>0&&S.tutOn&&!S.flags.tutDone){this._tr=1;S.tutI=S.flags.tutI}else if(S.tutOn&&S.tutI>0)S.flags.tutI=S.tutI;
  if(settings.simple&&!S.landed&&!EVA.on&&S.ref&&S.ref.isBody&&S.ref.vel&&!S.hyper&&!S.warp&&!MP.on){const k=S.keys;if(!(k.KeyW||k.KeyS||k.KeyA||k.KeyD||k.Space||k.KeyQ||k.KeyE||S.ab)&&S.pos.distanceTo(S.ref.pos)>S.ref.R*3){S.vel.lerp(S.ref.vel,Math.min(1,dt*.6))}}
  this.rocksTick(dt)},
 rocksTick(dt){const R=this.rocks;if(!R)return;const b=SURF.b;if(!b||settings.rocks===false||settings.batt){R.visible=false;return}
  const alt=S.pos.distanceTo(b.pos)-b.R;if(alt>420){R.visible=false;return}R.visible=true;
  const P=EVA.on&&EVA.mode==='out'?EVA.pos:S.pos;this.rkT-=dt;if(this.rkT>0&&P.distanceTo(this.rkC)<40&&this.rkB===b)return;this.rkT=.3;this.rkB=b;this.rkC.copy(P);
  const L=_v.copy(P).sub(b.pos).applyQuaternion(_q3.copy(b.rotQ).invert()),C=24,rad=Math.min(11,Math.ceil((alt+260)/C)),cx0=Math.floor(L.x/C),cy0=Math.floor(L.y/C),cz0=Math.floor(L.z/C),Rr=b.R,seed=hashStr(b.id);
  let n=0;const col=b.id==='mars'?0x9a5a3a:b.id==='moon'?0x9a9a9a:b.id==='venus'?0x8a6a40:b.id==='earth'?0x6e6a58:0x8a8478;if(R.material.color.setHex)R.material.color.setHex(col);
  for(let ix=-rad;ix<=rad&&n<420;ix++)for(let iy=-rad;iy<=rad&&n<420;iy++)for(let iz=-rad;iz<=rad&&n<420;iz++){
   const cx=cx0+ix,cy=cy0+iy,cz=cz0+iz,px=(cx+.5)*C,py=(cy+.5)*C,pz=(cz+.5)*C,d=Math.sqrt(px*px+py*py+pz*pz);if(Math.abs(d-Rr)>C*.55)continue;
   let h=Math.imul(cx*73856093^cy*19349663^cz*83492791^seed,2654435761)>>>0;if((h&255)>40)continue;h=Math.imul(h^h>>>15,2246822519)>>>0;
   const sc=.5+((h&1023)/1023)*2.4,k=Rr/d;_v2.set(px*k,py*k,pz*k).applyQuaternion(b.rotQ).add(b.pos);_m4.compose(_v2,_q4.setFromEuler(_e.set((h&7)*.8,((h>>3)&7)*.8,((h>>6)&7)*.8)),_v3.set(sc*1.3,sc*.8,sc));R.setMatrixAt(n++,_m4)}
  R.count=n;R.instanceMatrix.needsUpdate=true}
};

function init(){
 for(const k in LOC){LG[k]=new THREE.Group();scene.add(LG[k])}
 TS=settings.worldScale==='true';buildSky();buildSol();buildExtras();buildSgrA();buildNebulae();buildShuttle();buildCockpit();buildWarpFx();
 hlSprite=new THREE.Sprite(new THREE.SpriteMaterial({map:ringIconTexture(),color:0xffc070,transparent:true,depthTest:false,depthWrite:false,blending:THREE.AdditiveBlending}));hlSprite.visible=false;hlSprite.renderOrder=20;scene.add(hlSprite);
 setLocation('sol',false);buildControls();buildMissionList();buildDbList();buildInventory();syncSettingsUI();
 worldReady=true;S._texGfx=settings.gfx;initV3();queueAllTextures();ASSETS_READY.then(applyTexturePack).catch(logErr);try{F7.init()}catch(e){console.error('F7',e)}try{MP.init()}catch(e){console.error('MP',e)}try{F8.init()}catch(e){console.error('F8',e)}try{F9.init()}catch(e){console.error('F9',e)}try{V9.init()}catch(e){console.error('V9',e)}
}
function boot(){
 try{
  init();window.__lbnfBooted=true;applyGraphics();$('btnStart').disabled=false;refreshSlots();$('loadmsg').textContent='SOLAR SYSTEM ONLINE · REFINING TEXTURES…';
  initComposer();
 }catch(err){console.error(err);$('loadmsg').textContent='ERROR: '+err.message}
}
/*__V8PACK__*/
/* =====================================================================
   v8 PACK — 1:1 true-scale mode + cruise drive, real terrain, Earth
   infrastructure, smooth atmosphere transition, QoL
   ===================================================================== */
const AU_U=4.697e6,HK_DIST=447.6,HK_CL=714; /* 1 unit ≈ 31.85 km at true scale */
const TRUE_R={sun:21844,jupiter:2195,saturn:1828,uranus:796,neptune:773};
const TRUE_AU={mercury:.387,venus:.723,earth:1,mars:1.524,jupiter:5.203,saturn:9.537,uranus:19.19,neptune:30.07,pluto:39.48,ceres:2.77,vesta:2.36,pallas:2.77,eros:1.458,bennu:1.126,comet67p:3.46};
const TRUE_MOON={moon:12069,io:13240,europa:21070,ganymede:33607,callisto:59110,titan:38363,triton:11138,phobos:294,deimos:737};
function TRUE_SIZE(e){const R=TRUE_R[e.id];if(!R||!e.isBody)return;const f=R/e.R;e.node.scale.setScalar(f);e.R=R;e.pickR=R;e.atmoH=(e.atmoH||0)*f;e.g=e.GM/(R*R);e.trueF=f}
function TRUE_APPLY(){
 const setOrb=(b,r)=>{if(!b||!b.orbit)return;const o=b.orbit,old=o.w,sg=old<0?-1:1;o.r=r;o.w=sg*Math.sqrt((o.parent?o.parent.GM:GM_SUN)/r)/r;if(b.spinW===old)b.spinW=o.w};
 for(const id in TRUE_AU)setOrb(byId[id],TRUE_AU[id]*AU_U);
 for(const id in TRUE_MOON)setOrb(byId[id],TRUE_MOON[id]);
 LOC.sol.half=1.2e9}
function TRUE_BELT(o){o=Object.assign({},o);
 if(o.cluster)o.cluster={x:o.cluster.x*HK_CL,z:o.cluster.z*HK_CL,r:o.cluster.r*HK_CL};
 else if(o.rIn<40000){o.rIn=2.1*AU_U;o.rOut=3.3*AU_U}else{o.rIn=30*AU_U;o.rOut=50*AU_U}
 o.h=(o.h||800)*400;o.w=o.w*1e-4;return o}
function applyScaleView(id){const t=TS&&id==='sol';camera.far=t?2e9:7e5;camera.updateProjectionMatrix();if(skyG)skyG.scale.setScalar(t?1000:1)}
/* cruise drive: in open space (true scale) top speed and thrust grow with the distance to the nearest world */
const CR={_cap:0,_k:1,cap(){return this._cap},k(){return this._k},
 tick(){
  if(!TS||S.loc!=='sol'||SURF.b||S.landed||S.hyper||S.warp){this._cap=0;this._k=1;return}
  let md=1e12;for(const b of colBodies){if(!b.isBody)continue;const d=Math.hypot(S.pos.x-b.pos.x,S.pos.y-b.pos.y,S.pos.z-b.pos.z)-b.R;if(d<md)md=d}
  const cap=Math.max(0,md*.25*Math.max(.05,S.throttle)*(S.ab?1.6:1));this._cap=cap;this._k=Math.max(1,cap/1600)}};
function toggleScale(){
 if(S.ui!=='play'&&S.ui!=='pause')return;
 const to=TS?'compact':'true';
 uiConfirm('Switch to '+(to==='true'?'1:1 TRUE SCALE':'COMPACT SCALE')+'?\nYour game is saved and the page reloads. '+(to==='true'?'Planets and distances become real. A cruise drive raises your speed automatically in open space.':'Planets and distances shrink back to the compact game scale.'),()=>{
  try{if(SURF.b)SURF.exit(true)}catch(e){logErr(e)}
  try{EVA.end()}catch(e){logErr(e)}
  let rec=null;
  if(S.loc==='sol'&&!S.landed){let best=null,bd=1e30;for(const e of ents){if(!e.isBody||e.loc!=='sol'||e===sunE)continue;const d=S.pos.distanceTo(e.pos)-e.R;if(d<bd){bd=d;best=e}}
   if(best){const off=S.pos.clone().sub(best.pos),L=off.length(),Lc=clamp(L,best.R*1.6,best.R*10);off.multiplyScalar(Lc/(L||1));rec={ref:best.id,off:off.toArray(),sc:to}}}
  try{if(rec)localStorage.setItem('lbnf_swap',JSON.stringify(rec));else localStorage.removeItem('lbnf_swap')}catch(e){logErr(e)}
  settings.worldScale=to;saveSettings();saveGame();location.reload()})}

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
  let i=0;this.gPend=true;setTimeout(()=>{this.gPend=false},30000);const tryN=()=>{if(i>=this.GEO.length){this.gPend=false;return}fetch(this.GEO[i]).then(r=>{if(!r.ok)throw 0;return r.json()}).then(j=>{const s=this.geoSegs(j);if(s.length){place(s);this.bKind='borders';this.gPend=false;toast('COUNTRY BORDERS LOADED','cyan')}else{i++;tryN()}}).catch(()=>{i++;tryN()})};tryN()},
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
    if(pend.length&&el<45){bs.disabled=true;bc.disabled=true;if(lm)lm.textContent='LOADING · '+pend.join(' · ')}
    else{this.gate=false;clearInterval(iv);bs.disabled=false;try{refreshSlots()}catch(e){logErr(e)}if(lm)lm.textContent=(pend.length?'READY (SOME ONLINE DATA UNAVAILABLE) · ':'ALL SYSTEMS READY · ')+'EARTH: '+(V9E.texState==='real'?'SATELLITE IMAGERY':'OFFLINE MAP')+' · '+(V9E.bKind==='borders'?'BORDERS':'COASTLINES')}},250)}
  addEventListener('keydown',e=>{if(e.target&&/INPUT|TEXTAREA/.test(e.target.tagName))return;if(S.ui!=='play')return;
   if(e.code==='Backquote'&&!e.repeat){toggleOrbitLine()}else if(e.code==='Backslash'&&!e.repeat){this.where()}else if(e.code==='Quote'&&!e.repeat){this.hangar()}else if(e.code==='Semicolon'&&!e.repeat){this.atlas()}});
  every(60000,()=>this.anniv());setTimeout(()=>this.anniv(),9000);
  // notification log

 },
 applyMode(){const vet=settings.diff==='veteran';HULL_K=.25;FUEL_USE_K=vet?.4:.075;document.body.classList.toggle('psafe',!!settings.psafe)},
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
  add('sojourner','Sojourner (Mars Pathfinder)','rover',0xffa24a,{o:{attach:surf(mars,19.13,-33.22,0)}});
  add('lunokhod2','Lunokhod 2','rover',0xd0d0d0,{o:{attach:surf(moonE,25.83,30.92,0)}});
  add('yutu2','Yutu-2 (Chang\'e 4)','rover',0xff6a5a,{o:{attach:surf(moonE,-45.46,177.6,0)}});
  add('lrv15','Apollo 15 Lunar Rover','rover',0xe0c070,{verb:'HONOR',o:{attach:surf(moonE,26.13,3.63,0)}});
  add('lrv16','Apollo 16 Lunar Rover','rover',0xe0c070,{verb:'HONOR',o:{attach:surf(moonE,-8.97,15.5,0)}});
  add('lrv17','Apollo 17 Lunar Rover','rover',0xe0c070,{verb:'HONOR',o:{attach:surf(moonE,20.19,30.77,0)}});
  for(const id of['sojourner','lunokhod2','yutu2','lrv15','lrv16','lrv17'])if(!LOSTIDS.includes(id))LOSTIDS.push(id);
  M('m22',22,'ROVER RECOVERY · MARS','Mars · 1997 – 2018','Sojourner was the size of a microwave oven and proved wheels could work on Mars. Spirit and Opportunity were meant to last 90 days. Opportunity lasted 15 years. Find each rover where it stopped. Land, step out in your suit, and walk to them if you like.',['sojourner','spirit','opportunity'],'Three rovers, 15,000 days of work between them. Every one of them went on past its warranty.',3500);
  M('m23',23,'ROVER RECOVERY · THE MOON','Moon · 1970 – 2019','Lunokhod 1 and 2 were driven by remote crews in the Soviet Union. Yutu-2 is still counting lunar days on the far side. Visit all three.',['lunokhod1','lunokhod2','yutu2'],'Three drivers, three decades, one quiet Moon. They are not forgotten.',3500);
  M('m24',24,'THREE CARS ON THE MOON','Moon · 1971 – 1972','Apollo 15, 16 and 17 each left a battery-powered Lunar Roving Vehicle parked on the Moon. Walk up to each one and honour it. They are close enough to drive to on a good day.',['lrv15','lrv16','lrv17'],'Three keys left in three ignitions, for no one to find. You found them.',3500);
  QUIZ.m22=['Which rover was designed for 90 Martian days but worked about 15 years?',['Opportunity','Sojourner','Spirit','Zhurong'],0];QUIZ.m23=['Which country\'s rover Yutu-2 explores the Moon\'s far side?',['China','USSR','USA','India'],0];QUIZ.m24=['How many Lunar Roving Vehicles were left on the Moon?',['3','1','5','0'],0];
  QUIZ.m17=QUIZ.m17||['Which lander worked for three years in Utopia Planitia?',['Viking 2','Mars 2','Beagle 2','Phoenix'],0];
  for(const m of MISSIONS.slice(-7))for(const o of m.obj){if(o.ev.startsWith('near:')){const[,id,d]=o.ev.split(':');NEAR.push({ev:o.ev,id,d:+d})}}
  act=ents.filter(e=>e.loc===S.loc);gravBodies=act.filter(e=>e.GM>0);colBodies=act.filter(e=>e.isBody&&e.R>0);hillBodies=act.filter(e=>e.hill);
  try{buildMissionList();refreshMissions()}catch(e){logErr(e)}
 }};

const TRUE_RINGS=[.387,.723,1,1.524,2.77,5.203,9.537,19.19,30.07,39.48].map(a=>a*AU_U);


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
