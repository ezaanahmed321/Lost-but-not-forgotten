/* Smoke test: boots the game in headless Chromium, starts a mission, thrusts, opens menu sections.
   Fails on any uncaught error or game-engine error box.  Usage: node tools/test-boot.js
   Needs:  npm i playwright  (and  npx playwright install chromium) */
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const srv=http.createServer((q,r)=>{let p=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith(path.sep))p+='index.html';
 fs.readFile(p,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':mime[path.extname(p)]||'application/octet-stream'});r.end(d)})});
const fail=m=>{console.error('FAIL: '+m);process.exitCode=1};
srv.listen(0,async()=>{
 const port=srv.address().port,b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const pg=await b.newPage({viewport:{width:1280,height:720}}),errs=[];
 pg.on('pageerror',e=>errs.push('pageerror: '+e.message));
 pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|net::/.test(m.text()))errs.push('console: '+m.text())});
 await pg.goto('http://localhost:'+port+'/index.html');
 try{await pg.waitForFunction(()=>window.__lbnfBooted&&!document.getElementById('btnStart').disabled,null,{timeout:120000})}catch(e){fail('game did not become ready')}
 await pg.click('#btnStart');
 try{await pg.waitForFunction(()=>!document.getElementById('brief').classList.contains('gone'),null,{timeout:170000})}catch(e){fail('mission briefing did not open'+errs.join('|'));await pg.screenshot({path:'dbg.png'});await b.close();srv.close();return}
 await pg.click('#bkTxt');
 const full=await pg.evaluate(()=>document.getElementById('bkTxt').textContent.length);if(full<200)fail('briefing text skip did not show full text ('+full+')');
 await pg.click('#bkGo');await pg.waitForTimeout(1500);
 await pg.keyboard.down('w');await pg.waitForTimeout(3000);await pg.keyboard.up('w');
 await pg.keyboard.press('b');await pg.waitForTimeout(800);
 await pg.click('[data-sec="gls"] .hd');await pg.waitForTimeout(500);
 if(!await pg.evaluate(()=>document.querySelector('[data-sec="gls"]').classList.contains('open')))fail('glossary section did not open');
 const nm=await pg.evaluate(()=>document.querySelectorAll('#misList .mis').length);if(nm!==23)fail('expected 23 missions, found '+nm);
 if(!await pg.evaluate(()=>/MARS|MOON/.test(document.querySelector('#misList .mis small').textContent)))fail('mission act tag missing');
 await pg.keyboard.press('F1');await pg.waitForTimeout(400);if(!await pg.evaluate(()=>!document.getElementById('ctlCard').classList.contains('gone')))fail('F1 controls card did not open');await pg.click('#ctlOk');
 await pg.click('[data-sec="db"] .hd');await pg.fill('#dbSearch','Sojourner');await pg.waitForTimeout(600);
 if(!await pg.evaluate(()=>/Sojourner/i.test(document.getElementById('dbList').textContent)))fail('new entity Sojourner not in NASA database list');
 const box=await pg.evaluate(()=>{const e=document.getElementById('errBox');return e&&getComputedStyle(e).display!=='none'?document.getElementById('errM').textContent:''});
 if(box)fail('error box visible: '+box);
 if(errs.length)fail(errs.join('\n'));
 if(!process.exitCode)console.log('PASS');
 await b.close();srv.close()});
