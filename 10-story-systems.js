/* ======================================================================
   v3 FEATURES — part A: safety, voiceover, FX, archive/story, tutorial,
   achievements, cinematic intro, credits, save slots
   ====================================================================== */
const FEAT_ERR={};
function safe(name,fn){if(FEAT_ERR[name]>=5)return;try{fn()}catch(e){FEAT_ERR[name]=(FEAT_ERR[name]||0)+1;console.error('[feature '+name+']',e);if(FEAT_ERR[name]===1&&window.__lbnfShow)window.__lbnfShow('Feature "'+name+'" hit a problem: '+e.message,true);if(FEAT_ERR[name]>=5)try{toast('FEATURE DISABLED · '+name.toUpperCase()+' (see Error log)','warn')}catch(x){logErr(x)}}}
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
const LOSTIDS=['beagle2','apollo11','lunokhod1','mpl','mco','schiaparelli','marsobs','voyager1','voyager2','pioneer10','pioneer11','philae','vanguard1','skylab','genesis','mariner4','mars96','huygens','ds2a','ds2b','opportunity','spirit','viking1','viking2','mars2','mars3','luna9','venera7','pathfinder','sojourner','luna2','beresheet','vikram2'];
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
 pathfinder:'Landed in airbags on Jul 4, 1997. Last contact Sep 27, 1997, after nearly three times its planned life.',
 sojourner:'The first rover on Mars. Its last signal came with the lander, Sep 27, 1997.',
 luna2:'The first human-made object to reach the Moon, Sep 13, 1959. A hard impact, and a first.',
 beresheet:'Contact held until the final seconds. It crashed in the Sea of Serenity on Apr 11, 2019.',
 vikram2:'Contact lost about 2 km above the surface on Sep 7, 2019. Its debris was photographed by LRO in December.',
 luna9:'The first soft landing on the Moon, Feb 3, 1966. It sent pictures for about three days.',
 venera7:'The first signal from the surface of another planet. About 23 minutes of data from Venus, Dec 15, 1970.'};
const PURPOSE_TXT='PURPOSE · Recover every lost machine, copy its last signal into the Archive, and broadcast it from the beacon beside Sagittarius A* so it is never lost again.';
const archiveCount=()=>LOSTIDS.filter(k=>S.collected[k]).length;
function archiveOn(e){const t=LASTSIG[e.id];if(!t)return;toast('LAST SIGNAL ARCHIVED · '+e.name.toUpperCase()+' · '+archiveCount()+'/'+LOSTIDS.length,'cyan');
 const L=[['ARCHIVE',t]];if(e.id==='voyager1')L.push(['PILOT','On Valentine\'s Day 1990 it turned around and photographed us from six billion kilometres. A pale blue dot. Everyone we have ever known.']);
 if(S.found.memorial)L.push(['HOUSTON','Beacon uplink confirmed. It is being broadcast from the heart of the galaxy.']);subs(L);buildInventory();try{F8.recoverFx(e)}catch(x){logErr(x)}try{F7.lesson(e.id);if(e.id==='beagle2')setTimeout(()=>F7.tune(),2500)}catch(x){logErr(x)}}
function deployArchive(){const n=archiveCount(),have=LOSTIDS.filter(id=>S.collected[id]).map(id=>byId[id].name);S.found.archiveUp=true;
 subs([['HOUSTON','The Beacon is live. Uploading the Archive: '+n+' of '+LOSTIDS.length+' last signals.'],['ARCHIVE',(have.length?have.slice(0,8).join(', ')+(have.length>8?' and '+(have.length-8)+' more':''):'No signals yet — recover machines and they will be added automatically')+'. Received. Stored. Remembered.'],['PILOT','Lost, but not forgotten.']])}
function startMissionTimer(m){if(m&&S.mstart[m.id]==null)S.mstart[m.id]=S.playTime}
function missionTimerTxt(){const m=MBY[S.track];if(!m||S.mdone[m.id]||S.mstart[m.id]==null)return'';return'  ·  '+fmtT(S.playTime-S.mstart[m.id])}
function starsFor(m){const t=S.playTime-(S.mstart[m.id]??S.playTime);return 1+(S.hull>=90?1:0)+(S.fuel>=60&&t<600+420*m.obj.length?1:0)}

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
const MB_IDS=['mbUp','mbBoost','mbAct','mbDown','mbStop','mbRoll','mbRollR','mbCam','mbMap','mbPause','mbAuto','mbLbl','mbEva'];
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
 mobCtl.addEventListener('touchstart',e=>{if(!S.touchEdit)return;e.stopImmediatePropagation();(e.cancelable&&e.preventDefault());const t=e.changedTouches[0],el=document.elementFromPoint(t.clientX,t.clientY),b=el&&el.closest&&el.closest('.mbtn');
  if(b){S.sel=b.id;drag={id:b.id,x:t.clientX,y:t.clientY,p:(tc().pos[b.id]||[0,0]).slice(),tid:t.identifier}}else{S.sel=null;drag=null}applyTouch();syncTouchEd()},cap);
 mobCtl.addEventListener('touchmove',e=>{if(!S.touchEdit)return;e.stopImmediatePropagation();(e.cancelable&&e.preventDefault());if(!drag)return;for(const t of e.changedTouches)if(t.identifier===drag.tid){tc().pos[drag.id]=[drag.p[0]+(t.clientX-drag.x)/innerWidth,drag.p[1]+(t.clientY-drag.y)/innerHeight];applyTouch()}},cap);
 const end=e=>{if(!S.touchEdit)return;e.stopImmediatePropagation();(e.cancelable&&e.preventDefault());drag=null};mobCtl.addEventListener('touchend',end,cap);mobCtl.addEventListener('touchcancel',end,cap);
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

