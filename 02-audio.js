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

