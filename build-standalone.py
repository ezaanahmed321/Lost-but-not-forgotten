#!/usr/bin/env python3
"""Builds PLAY.html: the whole game in ONE file that opens by double-clicking (no server needed).
Run from the project folder:  python tools/build-standalone.py"""
import base64,json,mimetypes,os,re,sys
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));os.chdir(root)
rd=lambda p:open(p,encoding='utf-8').read()
def durl(p,mime=None):
    mime=mime or mimetypes.guess_type(p)[0] or 'application/octet-stream'
    return 'data:%s;base64,%s'%(mime,base64.b64encode(open(p,'rb').read()).decode())
def js_url(p,src):return 'data:text/javascript;base64,'+base64.b64encode(src.encode()).decode()
imap={}
def addmod(spec,path):
    src=rd(path);base=os.path.dirname(spec)
    def fix(m):
        t=m.group(2)
        if t.startswith('.'):return m.group(1)+os.path.normpath(os.path.join(base,t)).replace('\\','/')+m.group(3)
        return m.group(0)
    src=re.sub(r"(from\s+')([^']+)(')",fix,src);imap[spec]=js_url(path,src)
addmod('three','vendor/three/build/three.module.js')
for d,_,fs in os.walk('vendor/three/examples/jsm'):
    for f in fs:
        if f.endswith('.js'):
            p=os.path.join(d,f).replace('\\','/');addmod('three/addons/'+p.split('examples/jsm/')[1],p)
for k in list(imap):  # addon files import 'three' (bare) and each other by mapped names
    pass
import json as _j
main="import * as THREE from 'three';\n"+''.join(rd('src/'+n) for n in _j.load(open('src/chunks.json')))
for f in ('earth/earth_atmos_2048.jpg','earth/earth_lights_2048.png','earth/earth_clouds_1024.png','earth/earth_normal_2048.jpg'):
    if os.path.exists('assets/'+f):main=main.replace("'assets/"+f+"'","'"+durl('assets/'+f)+"'")
import glob
texs=sorted(glob.glob('assets/textures/*.jpg'))
embed='window.LBNF_EMBED={'+','.join('%s:%s'%(json.dumps(t),json.dumps(durl(t))) for t in texs)+'};'
main=main.replace("fetch('assets/manifest.json',{cache:'no-cache'})","Promise.resolve({ok:true,json:()=>({files:%s})})"%json.dumps(texs))
main=main.replace("new THREE.TextureLoader().load(url,t=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy","new THREE.TextureLoader().load((window.LBNF_EMBED&&window.LBNF_EMBED[url])||url,t=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy")
if os.path.exists('assets/data/ne_110m_admin_0_countries.geojson'):main=main.replace("'assets/data/ne_110m_admin_0_countries.geojson'","'"+durl('assets/data/ne_110m_admin_0_countries.geojson','application/json')+"'")
html=rd('index.html')
css=rd('css/style.css')
css=re.sub(r"url\(\.\./assets/fonts/([^)]+)\)",lambda m:'url('+durl('assets/fonts/'+m.group(1),'font/ttf')+')',css)
html=html.replace('<link rel="stylesheet" href="css/style.css">','<style>'+css+'</style>')
html=re.sub(r'<script type="importmap">.*?</script>','<script type="importmap">'+json.dumps({'imports':imap})+'</script>',html,flags=re.S)
html=html.replace('<script src="config.js"></script>','<script>'+rd('config.js')+'</script>')
html=html.replace('<script type="module" src="src/main.js"></script>','<script type="module">'+main.replace('</script','<\\/script')+'</script>')
html=html.replace('<script type="module">','<script>'+embed+'</script><script type="module">',1)
open('PLAY.html','w',encoding='utf-8').write(html);print('PLAY.html',round(len(html)/1e6,2),'MB')
