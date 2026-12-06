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
  const ot=openTablet;openTablet=function(e){ot(e);try{F8.tabletExtras(e)}catch(x){logErr(x)}};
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
  body.insertAdjacentHTML('beforeend',h);const rb=$('tbRead');if(rb)rb.onclick=()=>{try{VO.say((inf.what||'')+' '+(inf.why||''),'NARRATOR')}catch(x){logErr(x)}}},
 gallery(cv){try{const t=document.createElement('canvas');t.width=240;t.height=Math.round(240*cv.height/cv.width);t.getContext('2d').drawImage(cv,0,0,t.width,t.height);const a=JSON.parse(localStorage.getItem('lbnf_gal')||'[]');a.unshift(t.toDataURL('image/jpeg',.6));localStorage.setItem('lbnf_gal',JSON.stringify(a.slice(0,12)))}catch(e){logErr(e)}
  try{if(navigator.share&&navigator.canShare&&isTouch){cv.toBlob(b=>{const f=new File([b],'lbnf.png',{type:'image/png'});if(navigator.canShare({files:[f]}))toast('TAP SHARE IN GALLERY TO SEND THIS PHOTO','cyan')})}}catch(e){logErr(e)}},
 galleryUI(el){let a=[];try{a=JSON.parse(localStorage.getItem('lbnf_gal')||'[]')}catch(e){logErr(e)}el.innerHTML=a.length?'<div class="gal">'+a.map(u=>'<img src="'+u+'">').join('')+'</div><small style="display:block;margin-top:6px">Thumbnails of your last photos. Full-size PNGs are saved to your downloads.</small>':'<div class="it">No photos yet. Press K for photo mode, then take a shot.</div>'},
 museum(el){const rows=LOSTIDS.map(id=>({id,d:DB[id],e:byId[id]})).filter(r=>r.d&&r.e).map(r=>{const y=(/(\d{4})/.exec(r.d.launch||'')||[])[1]||'9999';return{...r,y:+y}}).sort((a,b)=>a.y-b.y);
  el.innerHTML='<div class="it"><small>Timeline of every machine in the Archive. Recovered ones are marked.</small></div>'+rows.map(r=>'<div class="it'+(S.collected[r.id]?'':' lk')+'"><b>'+(r.y===9999?'?':r.y)+' · '+r.e.name+(S.collected[r.id]?' ✔':'')+'</b><small>'+(r.d.agency||'')+' — '+(r.d.status||'')+'</small>'+(S.collected[r.id]&&LESSON[r.id]?'<small>'+LESSON[r.id]+'</small>':'')+'</div>').join('')},
 memorial(el){el.innerHTML='<div class="it"><b>Colin Pillinger</b><small>Planetary scientist who led the Beagle 2 mission and never stopped believing it would be found. (1943–2014)</small></div><div class="it"><b>Carl Sagan</b><small>Astronomer and storyteller. Helped shape the Pioneer plaques and the Voyager Golden Records. (1934–1996)</small></div><div class="it"><b>Frank Drake</b><small>Radio astronomer who helped design the Pioneer plaques. (1930–2022)</small></div><div class="it"><small>And every engineer, technician and controller behind a machine that went quiet. Please check any detail against the official mission pages.</small></div>'},
 recoverFx(e){this.bn.innerHTML=e.name.toUpperCase()+'<small>RECOVERED</small>';this.bn.style.opacity=1;setTimeout(()=>this.bn.style.opacity=0,2600);document.body.classList.add('cinebar');setTimeout(()=>document.body.classList.remove('cinebar'),2400);S.slowT=1.6;S.score+=0;try{AUD.chime()}catch(x){logErr(x)}},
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

