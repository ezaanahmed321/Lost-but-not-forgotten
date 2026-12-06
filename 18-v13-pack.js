
/* ===== v13 pack: acts, weekly challenge, controls card, gamepad test, FPS cap ===== */
const ACT_TAG={m1:'MARS',m2:'MOON',m3:'MARS',m4:'DEEP SPACE',m5:'GALAXY',m6:'DEEP SPACE',m7:'COMET',m8:'EARTH ORBIT',m9:'EARTH ORBIT',m10:'GALAXY',m11:'MARS',m12:'TITAN',m13:'MARS',m14:'MARS',m15:'SURFACE FIRSTS',m16:'MOON',m17:'MARS',m18:'MOON',m19:'MARS',m20:'EARTH ORBIT',m21:'EARTH ORBIT',m22:'MARS',m23:'MOON'};
{const _bml=buildMissionList;buildMissionList=function(){_bml();document.querySelectorAll('#misList .mis').forEach(el=>{const a=ACT_TAG[el.dataset.m],sm=el.querySelector('.mh small');if(a&&sm&&!sm.dataset.a){sm.dataset.a=1;sm.textContent=a+' · '+sm.textContent}})}}
{const _ob=openBrief;openBrief=function(m){_ob(m);const n=$('bkNote');if(n)n.textContent='Facts are from NASA, ESA, ISRO, JAXA and Roscosmos records. Distances and sizes are reduced in Compact scale; switch to True Scale in Settings for 1:1.'}}
/* weekly challenge: land on this week's world */
function v13weekly(){const bodies=ents.filter(e=>e.isBody&&e.loc==='sol'&&e.R>0&&e.name&&e!==earth&&e!==sunE&&!e.gas),d=new Date(),wk=Math.floor((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(2026,0,5))/604800000);
 return{k:wk,e:bodies.length?bodies[(Math.imul(wk+7,2654435761)>>>0)%bodies.length]:null}}
V12.weekly=v13weekly;
safe('v13weekly',()=>{every(2000,()=>{if(!S.started||S.ui!=='play'||S.over||!S.landed)return;const c=v13weekly();if(!c.e||S.flags['wc'+c.k]||S.landed!==c.e)return;
 S.flags['wc'+c.k]=true;S.score+=1500;S.stat.weekly=(S.stat.weekly||0)+1;try{chimeToast('WEEKLY CHALLENGE COMPLETE · LANDED ON '+c.e.name.toUpperCase()+'  +1,500')}catch(e){logErr(e)}saveGame()});
 every(90000,()=>{if(!S.started||S.ui!=='play')return;const c=v13weekly();if(c.e&&!S.flags['wc'+c.k]&&!S.flags['wcn'+c.k]){S.flags['wcn'+c.k]=true;toast('WEEKLY CHALLENGE · LAND ON '+c.e.name.toUpperCase()+' THIS WEEK','cyan')}})});
/* controls card */
safe('v13ctl',()=>{
 const card=document.createElement('div');card.id='ctlCard';card.className='ov gone';
 card.innerHTML='<div class="sheet"><h2>CONTROLS</h2><div class="sub">A quick card. It is always in the menu under Controls.</div><div class="ctlGrid">'+
 '<div><b>Keyboard</b><p>W / S thrust · A / D strafe<br>Space up · F down · Shift boost<br>Drag = look · Q / Z roll<br>X full stop · E interact<br>M map · H hyperdrive · P camera<br>B menu · L labels · Esc pause</p></div>'+
 '<div><b>Gamepad</b><p>Left stick thrust and strafe<br>Right stick look<br>A / B up and down · LB / RB roll<br>LT brake · RT boost<br>X interact · Y camera</p></div>'+
 '<div><b>Touch</b><p>Left thumb: joystick<br>Right thumb: drag to look<br>Buttons: UP, DOWN, BOOST, STOP, ACT, MAP<br>Hold ACT near a machine to recover it</p></div></div>'+
 '<div style="margin-top:14px;text-align:right"><button class="key sm" id="ctlNever">Do not show again</button> <button class="key amb" id="ctlOk">Got it</button></div></div>';
 document.body.appendChild(card);
 const show=()=>{card.classList.remove('gone')},hide=()=>{card.classList.add('gone')};
 $('ctlOk').onclick=hide;$('ctlNever').onclick=()=>{settings.seenCtl=true;saveSettings();hide()};
 const pc=$('pCtl');if(pc)pc.onclick=show;
 addEventListener('keydown',e=>{if(e.code==='F1'&&S.started){e.preventDefault();card.classList.contains('gone')?show():hide()}});
 let t0=0;every(2000,()=>{if(settings.seenCtl||!S.started||S.ui!=='play'){t0=0;return}t0+=2;if(t0>=30){settings.seenCtl=true;saveSettings();show()}})});
/* gamepad tester + FPS cap rows */
(function addRows13(){const host=document.getElementById('extraSet7');if(!host){setTimeout(addRows13,700);return}
 const mkrow=(l,node)=>{const r=document.createElement('div');r.className='sideRow';r.innerHTML='<span>'+l+'</span>';const g=document.createElement('div');g.className='grp';g.appendChild(node);r.appendChild(g);host.appendChild(r)};
 const cap=document.createElement('button');cap.className='key sm';const caps=[[0,'Unlimited'],[60,'60 FPS'],[30,'30 FPS']];
 const sc=()=>cap.textContent=(caps.find(x=>x[0]===(settings.fpsCap||0))||caps[0])[1];sc();
 cap.onclick=()=>{const i=caps.findIndex(x=>x[0]===(settings.fpsCap||0));settings.fpsCap=caps[(i+1)%caps.length][0];sc();saveSettings();try{AUD.click()}catch(e){logErr(e)}};mkrow('FPS cap',cap);
 const gp=document.createElement('button');gp.className='key sm';gp.textContent='Open';
 const box=document.createElement('div');box.id='gpTest';box.className='panel gone';document.body.appendChild(box);
 gp.onclick=()=>{box.classList.toggle('gone')};mkrow('Gamepad test',gp);
 setInterval(()=>{if(box.classList.contains('gone'))return;const p=(navigator.getGamepads?[...navigator.getGamepads()].find(x=>x):null);
  if(!p){box.textContent='No gamepad found. Connect one and press a button.';return}
  box.innerHTML='<b>'+p.id.slice(0,40)+'</b><br>Buttons pressed: '+(p.buttons.map((b,i)=>b.pressed?i:null).filter(x=>x!==null).join(', ')||'none')+'<br>Sticks: '+p.axes.slice(0,4).map(a=>a.toFixed(2)).join(' · ')+'<br><small>Tap this panel to close.</small>';box.onclick=()=>box.classList.add('gone')},120)})();
