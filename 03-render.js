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
function texCredit(){if($('texCredit'))return;const d=document.createElement('div');d.id='texCredit';d.style.cssText='font-size:11px;opacity:.6;margin-top:6px';d.textContent='Planet textures: threex.planets, maps by J. Hastings-Trew (planetpixelemporium.com)';$('intro').querySelector('.box').appendChild(d)}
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

