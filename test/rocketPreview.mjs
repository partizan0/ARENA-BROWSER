import {build} from 'esbuild';
import {writeFileSync} from 'node:fs';
const {outputFiles}=await build({stdin:{resolveDir:process.cwd(),contents:`
import * as T from 'three';
import {rocketScene,launcherView} from './src/client/rocketView.ts';
import {armorView} from './src/client/armorView.ts';
import {makeWorld} from './src/client/world.ts';
import {caldera} from './src/client/caldera.ts';
import {chooseArena} from './src/client/arena.ts';
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(960,540);renderer.autoClear=false;
const draw=launcherView(renderer);
const camera=new T.PerspectiveCamera(76,16/9,.044,420);
const ctx=document.querySelector('canvas').getContext('2d');
for(const [i,map] of ['faro','caldera'].entries()){
 chooseArena(map);
 const scene=new T.Scene(),animate=(i?caldera:makeWorld)(scene,[]);
 const arsenal=rocketScene(scene,map);
 armorView(scene,map).update(.9);
 for(const track of arsenal.tracks)track.move(.9);
 arsenal.update(.9,.9);animate(.9);
 const deck=arsenal.tracks[0].block;
 camera.position.set(-15.3,deck.top+2.75,2.31);camera.lookAt(-10.3,deck.top+.8,deck.z);
 renderer.clear();renderer.render(scene,camera);draw(1,3,5,0,16/9);
 ctx.drawImage(renderer.domElement,0,540*i);
}
`},bundle:true,write:false});
writeFileSync(process.argv[2]||'rocket-preview.html','<style>body{margin:0}canvas{display:block}</style><canvas width=960 height=1080></canvas><script>'+outputFiles[0].text+'</script>');
