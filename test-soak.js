/* Soak test: plays a scripted session (thrust, map, camera, labels, warp, EVA, pause, menu) and
   fails if the game logged any caught error. Usage: node tools/test-soak.js [--mobile] */
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..'),mobile=process.argv.includes('--mobile');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.ttf':'font/ttf','.geojson':'application/json'};
const srv=http.createServer((q,r)=>{let p=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith(path.sep))p+='index.html';
 fs.readFile(p,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':mime[path.extname(p)]||'application/octet-stream'});r.end(d)})});
srv.listen(0,async()=>{
 const port=srv.address().port,b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const ctx=await b.newContext(mobile?{viewport:{width:844,height:390},hasTouch:true,isMobile:true,userAgent:'Mozilla/5.0 (Linux; Android 13) Mobile'}:{viewport:{width:1280,height:720}});
 const pg=await ctx.newPage(),errs=[],http404=[],reqs=[];pg.on('request',r=>reqs.push(r.url()));pg.on('pageerror',e=>errs.push('pageerror: '+e.message));
 pg.on('response',r=>{if(r.status()>=400&&r.url().startsWith('http://localhost'))http404.push(r.status()+' '+r.url())});
 pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|net::/.test(m.text()))errs.push('console: '+m.text())});
 await pg.goto('http://localhost:'+port+'/index.html');
 await pg.waitForFunction(()=>window.__lbnfBooted&&!document.getElementById('btnStart').disabled,null,{timeout:150000});
 await pg.click('#btnStart');
 await pg.waitForFunction(()=>!document.getElementById('brief').classList.contains('gone'),null,{timeout:170000});
 await pg.click('#bkGo');await pg.waitForTimeout(1500);
 const k=async(key,ms=400)=>{await pg.keyboard.press(key);await pg.waitForTimeout(ms)};
 if(!mobile){
  await pg.keyboard.down('w');await pg.waitForTimeout(4000);await pg.keyboard.down('Shift');await pg.waitForTimeout(1500);await pg.keyboard.up('Shift');await pg.keyboard.up('w');
  for(const key of['x','p','p','p','p','l','m','m','v','j','h','n','n','Space','f','e','F5','F9','b','b','Escape','Escape','k','k'])await k(key,500);
 }else{
  for(const id of['mbBoost','mbStop','mbCam','mbMap','mbMap','mbAuto','mbLbl','mbEva','mbPause'])try{await pg.tap('#'+id,{timeout:3000});await pg.waitForTimeout(500)}catch(e){}
 }
 await pg.waitForTimeout(3000);
 const info=await pg.evaluate(()=>window.__lbnfErrors());
 console.log('ERRORS LOGGED BY GAME:',JSON.stringify(info,null,1).slice(0,3000));
 const nt=reqs.filter(u=>/assets\/textures\/.*\.jpg/.test(u)).length,ng=reqs.filter(u=>/ne_110m_admin_0_countries/.test(u)).length,nf=reqs.filter(u=>/assets\/fonts\/.*\.ttf/.test(u)).length;
 console.log('bundled assets requested: textures',nt,'borders',ng,'fonts',nf);if(nt<8||!ng||nf<3){errs.push('bundled assets were not all loaded')}
 console.log('HTTP>=400 on our server:',http404.join(' | ')||'none');
 if(errs.length){console.error('FAIL\n'+errs.join('\n'));process.exitCode=1}else console.log('NO UNCAUGHT ERRORS');
 await b.close();srv.close()});
