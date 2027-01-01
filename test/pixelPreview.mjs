import {build} from 'esbuild';
import {writeFileSync} from 'node:fs';
const {outputFiles}=await build({stdin:{resolveDir:process.cwd(),contents:`
import * as T from 'three';
import {createViewModel} from './src/client/rifle.ts';
import {elderView} from './src/client/tocon.ts';
import {cadetView} from './src/client/cadetView.ts';
import {launcherView} from './src/client/rocketView.ts';
import {salmonView} from './src/client/salmon.ts';
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:true});
renderer.setSize(960,540);renderer.autoClear=false;
const rifle=createViewModel(renderer),elder=elderView(renderer),bow=cadetView(renderer),rocket=launcherView(renderer),fish=salmonView(renderer);
const camera=new T.PerspectiveCamera(76,16/9,.044,420);
const ctx=document.querySelector('canvas').getContext('2d');
const labels=['ANARCOGATO   /   AK-47','TOCÓN   /   TRIPLE CAÑÓN','CADETE   /   BALLESTA','LANZACOHETES','SALMÓN','TOCÓN   /   RECARGA'];
for(let i=0;i<6;i++){
 const x=i%2*640,y=Math.floor(i/2)*336;
 const gradient=ctx.createLinearGradient(0,y,0,y+336);
 gradient.addColorStop(0,'#20213b');gradient.addColorStop(1,i%2?'#994660':'#28738c');
 ctx.fillStyle=gradient;ctx.fillRect(x,y,640,336);
 renderer.setClearColor(0,0);renderer.clear();
 if(i===0){rifle.abilityPose(4,.016,3,false);rifle.pose(4,.016,0,0,0,3,0,0,0,0,false);rifle.render()}
 if(i===1||i===5)elder.draw(4,3,i===5?.49:0,0,false,false,camera,null,false,0);
 if(i===2)bow(4,16/9,3,0,0,false,false,false);
 if(i===3)rocket(4,3,5,0,16/9);
 if(i===4)fish(.13,16/9);
 ctx.drawImage(renderer.domElement,290,185,670,355,x,y,640,336);
 ctx.fillStyle='#81ffe6';ctx.font='bold 15px monospace';ctx.fillText(labels[i],x+16,y+28);
}
`},bundle:true,write:false});
writeFileSync(process.argv[2]||'preview.html','<style>body{margin:0}canvas{display:block}</style><canvas width=1280 height=1008></canvas><script>'+outputFiles[0].text+'</script>');
