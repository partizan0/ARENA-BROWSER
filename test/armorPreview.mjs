import {build} from 'esbuild';
import {readFileSync,writeFileSync} from 'node:fs';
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
 armorView(scene,map).update(1.02);
 for(const track of arsenal.tracks)track.move(.9);
 arsenal.update(.9,.9);animate(.9);
 const deck=arsenal.tracks[0].block;
 if(!i){camera.position.set(-44.45,8.02,-2.95);camera.lookAt(-41.2,7.2,.22)}else{camera.position.set(-46,16,32);camera.lookAt(-17,4,8)}
 renderer.clear();renderer.render(scene,camera);if(!i)draw(1,3,5,0,16/9);
 ctx.drawImage(renderer.domElement,0,540*i);
}
`},bundle:true,write:false});
writeFileSync(process.argv[2]||'armor-preview.html','<style>'+readFileSync('src/client/style.css','utf8')+'</style>'+readFileSync('index.html','utf8').match(/<header>[^]*?<\/header>/)[0].replace('class="life"','class="life armored" style="--armor:70%"')+'<canvas width=960 height=1080></canvas><script>'+outputFiles[0].text+'</script>');


