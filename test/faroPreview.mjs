import {build} from 'esbuild';
import {writeFileSync} from 'node:fs';
const {outputFiles}=await build({stdin:{resolveDir:process.cwd(),contents:`
import * as T from 'three';
import {pixelHarbor} from './src/client/pixelHarbor.ts';
import {tide,zones} from './src/client/tide.ts';
import {solids} from './src/client/arena.ts';
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(640,360);
const ctx=document.querySelector('canvas').getContext('2d');
const stage=tide('faro',solids,solids.map(()=>new T.Box3()));
const scene=new T.Scene(),draw=pixelHarbor(scene,stage);
const camera=new T.PerspectiveCamera(68,16/9,.05,400);
for(const [i,t] of [0,10,130,250,370,490].entries()){
  camera.position.set(...(i===0?[-21,8,9]:[-31,19,24]));
  camera.lookAt(0,i===0?6:2,0);
  stage.update(t);draw(t);
  renderer.render(scene,camera);
  const x=i%2*640,y=Math.floor(i/2)*360;
  ctx.drawImage(renderer.domElement,x,y);
  const label=i===0?'BROWSER ARENA   //   FARO 07':('0'+(i-1)*2+':00   '+zones[i-1].toUpperCase());
  ctx.font='bold 18px monospace';
  ctx.fillStyle='#130c37';ctx.fillRect(x+15,y+14,ctx.measureText(label).width+22,32);
  ctx.fillStyle='#5dffe7';ctx.fillText(label,x+26,y+36);
}
`},bundle:true,write:false});
writeFileSync(process.argv[2]||'preview.html','<style>body{margin:0}canvas{display:block}</style><canvas width=1280 height=1080></canvas><script>'+outputFiles[0].text+'</script>');
