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
main=rd('src/main.js')
for f in ('earth/earth_atmos_2048.jpg','earth/earth_lights_2048.png','earth/earth_clouds_1024.png','earth/earth_normal_2048.jpg'):
    if os.path.exists('assets/'+f):main=main.replace("'assets/"+f+"'","'"+durl('assets/'+f)+"'")
main=main.replace("fetch('assets/manifest.json',{cache:'no-cache'})","Promise.resolve({ok:true,json:()=>({files:[]})})")
html=rd('index.html')
html=html.replace('<link rel="stylesheet" href="css/style.css">','<style>'+rd('css/style.css')+'</style>')
html=re.sub(r'<script type="importmap">.*?</script>','<script type="importmap">'+json.dumps({'imports':imap})+'</script>',html,flags=re.S)
html=html.replace('<script src="config.js"></script>','<script>'+rd('config.js')+'</script>')
html=html.replace('<script type="module" src="src/main.js"></script>','<script type="module">'+main.replace('</script','<\\/script')+'</script>')
open('PLAY.html','w',encoding='utf-8').write(html);print('PLAY.html',round(len(html)/1e6,2),'MB')
