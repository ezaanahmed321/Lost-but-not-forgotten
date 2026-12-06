/* =====================================================================
   v7 FEATURE PACK — HUD aids, hazards, shop, stats, journal, quiz, save tools, accessibility
   ===================================================================== */
function mpEnabled(){return !!(window.LBNF_CONFIG&&window.LBNF_CONFIG.multiplayerServer)||['localhost','127.0.0.1'].includes(location.hostname)}
const VERSION='14.0';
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
const QUIZ={m22:['What was the name of the first rover to drive on Mars?',['Sojourner','Spirit','Curiosity','Lunokhod'],0],m23:['Which was the first human-made object to reach the Moon?',['Luna 2','Apollo 11','Beresheet','Luna 9'],0],m1:['Which space agency\'s Mars Express carried Beagle 2 to Mars?',['ESA','NASA','JAXA','Roscosmos'],0],m2:['In what year did Apollo 11 land on the Moon?',['1965','1969','1972','1957'],1],m3:['What caused the loss of Mars Climate Orbiter?',['A mix of imperial and metric units','A solar flare','A parachute failure','A meteoroid'],0],m4:['In which year were the two Voyager probes launched?',['1969','1977','1985','1961'],1],m5:['What sits at the centre of the Milky Way?',['A neutron star','A supermassive black hole (Sagittarius A*)','A red giant','Nothing at all'],1],m6:['Pioneer 10 was the first spacecraft to fly past which planet?',['Jupiter','Saturn','Venus','Mars'],0],m7:['Philae landed on which comet?',['Halley','Hale-Bopp','67P/Churyumov–Gerasimenko','Tempel 1'],2],m8:['Which tiny 1958 satellite is the oldest still in orbit?',['Sputnik 1','Explorer 1','Vanguard 1','Telstar'],2],m9:['Which space telescope launched in 1990?',['Hubble','James Webb','Kepler','Spitzer'],0],m10:['What is the Orion Nebula best known as?',['A dead star','A stellar nursery','A galaxy','A comet cloud'],1],m11:['Mariner 4 returned the first close-up photos of which planet?',['Venus','Mars','Mercury','Jupiter'],1],m12:['The Huygens probe landed on which moon?',['Titan','Europa','Io','Triton'],0],m13:['The Deep Space 2 probes were built to hit Mars at roughly what speed?',['19 m/s','190 m/s','1,900 m/s','19,000 m/s'],1],m14:['Opportunity was designed for a 90-day mission. About how long did it actually work?',['6 months','2 years','About 14 years','50 years'],2],m15:['Which spacecraft made the first soft landing on the Moon in 1966?',['Luna 9','Apollo 11','Surveyor 7','Ranger 7'],0],m16:['Why must an astronaut wear a suit on the Moon?',['No breathable air and extreme temperatures','Moon dust is toxic to touch','To block moonlight','To stay heavy'],0]};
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
  document.addEventListener('mouseover',e=>{if(e.target.closest&&e.target.closest('button,.hd')&&!this._hv){this._hv=1;setTimeout(()=>this._hv=0,60);try{AUD.tone(1500,.025,'sine',.025)}catch(x){logErr(x)}}});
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
