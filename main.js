/* Lost But Not Forgotten - loader.
   The game source lives in src/game/*.js (listed in src/chunks.json, in order).
   The chunks share one scope, exactly as the old single file did, so they are joined here
   and run as one module. tools/build-standalone.py does the same join at build time. */
import * as THREE from 'three';
(async()=>{
  try{
    const list=await (await fetch('src/chunks.json',{cache:'no-cache'})).json();
    const parts=await Promise.all(list.map(n=>fetch('src/'+n,{cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error('Missing game file src/'+n+' ('+r.status+')');return r.text()})));
    const src="import * as THREE from 'three';\n"+parts.join('')+'\n//# sourceURL=lbnf-game.js';
    const url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}));
    await import(url);
  }catch(e){
    console.error(e);
    if(window.__lbnfShow)window.__lbnfShow('Could not load the game files: '+(e&&e.message||e),false,true);
  }
})();
