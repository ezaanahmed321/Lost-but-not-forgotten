
/* ===== v12 pack: balance, finale gate, help and comfort ===== */
const V12={
 BEACON_MIN:6,
 /* the Memorial Beacon broadcasts the Archive, so it needs something to broadcast */
 beaconReady(){const n=archiveCount();if(n>=this.BEACON_MIN)return true;
  toast('BEACON NEEDS '+this.BEACON_MIN+' ARCHIVED SIGNALS · YOU HAVE '+n,'warn');
  subs([['HOUSTON','The beacon has nothing to broadcast yet. Recover at least '+this.BEACON_MIN+' machines first, pilot. Then come back and light it.']]);return false},
 /* a crash costs research points (never score) on Pilot and Veteran */
 deathCost(){const d=settings.diff||'pilot',pct=d==='veteran'?.3:d==='explorer'?0:.15,rp=S.score-(S.spent||0);
  if(pct>0&&rp>0){const c=Math.round(rp*pct);S.spent=(S.spent||0)+c;setTimeout(()=>toast('RECOVERY COST · −'+fmt(c)+' RESEARCH POINTS','warn'),700)}},
 /* shows what each star needed, under the mission-complete card */
 starNote(m){const el=$('mcS');if(!el)return;const t=S.playTime-(S.mstart[m.id]??S.playTime);
  const par=600+420*m.obj.length;el.textContent='★ BASE  ·  '+(S.hull>=90?'★':'☆')+' HULL ≥ 90%  ·  '+((S.fuel>=60&&t<par)?'★':'☆')+' FUEL ≥ 60% AND UNDER '+Math.round(par/60)+' MIN'},
 stuck:{key:'',at:performance.now(),shown:{}}
};
safe('v12brief',()=>{
 const tx=$('bkTxt');if(tx){tx.title='Click to show all';tx.addEventListener('click',()=>{if(S.briefM){clearInterval(openBrief.iv);tx.textContent=S.briefM.brief}})}
 const sk=$('bkSkip');if(sk)sk.addEventListener('click',()=>{try{VO.stop()}catch(e){logErr(e)}});
 addEventListener('keydown',e=>{if(S.ui==='brief'&&(e.code==='Space')&&S.briefM){clearInterval(openBrief.iv);$('bkTxt').textContent=S.briefM.brief}})});
every(250,()=>{document.body.classList.toggle('v12brief',S.ui==='brief');document.body.classList.toggle('v12intro',S.ui==='intro')},true);
/* "stuck?" helper: three quiet minutes on one objective, offered once per objective */
every(5000,()=>{
 if(!S.started||S.ui!=='play'||S.over||settings.noStuck)return;const st=V12.stuck,o=(typeof currentObj==='function')?currentObj():null;
 const k=(o?o.id:'-')+'|'+Object.keys(S.collected||{}).length+'|'+Object.keys(S.mdone||{}).length+'|'+(S.landed?S.landed.id:'');
 if(k!==st.key||S.warp||S.hyper){st.key=k;st.at=performance.now();return}
 if(performance.now()-st.at>180000&&o&&!st.shown[k]){st.shown[k]=1;
  subs([['HOUSTON','Still working on "'+o.t.split('(')[0].trim()+'"? Open the Nav panel and press Go, and the autopilot will fly you there. Target is set.']]);try{autoTarget()}catch(e){logErr(e)}}});
/* extra settings rows: photosensitive mode and stuck-help */
(function addRows(){const host=document.getElementById('extraSet7');if(!host){setTimeout(addRows,700);return}
 const row=(label,key,after)=>{const r=document.createElement('div');r.className='sideRow';r.innerHTML='<span>'+label+'</span>';const g=document.createElement('div');g.className='grp';const b=document.createElement('button');b.className='key sm';
  const s=()=>{const on=key==='noStuck'?!settings[key]:!!settings[key];b.textContent=on?'ON':'OFF';b.classList.toggle('on',on)};s();
  b.onclick=()=>{settings[key]=!settings[key];s();saveSettings();after&&after();try{AUD.click()}catch(e){logErr(e)}};g.appendChild(b);r.appendChild(g);host.appendChild(r)};
 row('Photosensitive mode (no flashes)','noFlash',()=>document.body.classList.toggle('noflash',!!settings.noFlash));
 row('Stuck-help hints','noStuck');
 document.body.classList.toggle('noflash',!!settings.noFlash)})();
document.body.classList.toggle('noflash',!!settings.noFlash);
/* offline support: a service worker that keeps what you have already loaded */
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)){addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(e=>logErr(e)))}
/* test hook: lets tools/test-*.js read errors the game caught and logged */
window.__lbnfErrors=()=>({logged:[...ERRLOG.entries()],features:Object.assign({},FEAT_ERR)});
