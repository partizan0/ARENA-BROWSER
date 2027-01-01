import {build} from 'esbuild';
import {writeFileSync} from 'node:fs';
const {outputFiles}=await build({stdin:{resolveDir:process.cwd(),contents:`
import * as T from 'three';
import {createViewModel} from './src/client/rifle.ts';
import {elderView} from './src/client/tocon.ts';
const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
r.setSize(960,540);r.setClearColor(0x78869a);
const cam=new T.PerspectiveCamera(76,16/9,.01,100);
const ak=createViewModel(r),sg=elderView(r);
r.autoClear=false;
const c=document.querySelector('canvas'),ctx=c.getContext('2d');
const poses=[[5,0],[.007,0],[5,.27]];
ctx.fillStyle='#10151e';ctx.fillRect(0,0,1920,1080);
ctx.font='bold 25px monospace';ctx.fillStyle='#95a9bc';
ctx.fillText('SKYBREAK   /   ARENA',36,54);
['01   EN GUARDIA','02   DISPARO','03   RECARGA'].forEach((label,i)=>ctx.fillText(label,398+i*620,54));
for(let row=0;row<2;row++){
  ctx.fillStyle=row?'#ffb44e':'#ff566c';ctx.font='italic 900 43px Arial';
  ctx.fillText(row?'TOCÓN    /    TRIPLE CAÑÓN':'ANARCOGATO    /    AK-47',36,136+row*490);
}
for(let i=0;i<poses.length;i++)for(let k=0;k<2;k++){
 const [age,reload]=poses[i];r.setClearColor(0x414c61);r.clear();
 if(k)sg.draw(2,age,reload,0,false,false,cam,null,false,2,reload?0:age<1?2:3);
 else {ak.abilityPose(2,.016,5,false,true);ak.pose(2,.016,0,0,0,age,reload,0,0,0,false);ak.render()}
 const x=36+i*620,y=160+k*490;
 ctx.drawImage(r.domElement,245,84,715,456,x,y,607,387);
 ctx.fillStyle='#fff';ctx.fillRect(x+198,y+156,3,3);
}
`},bundle:true,write:false});
writeFileSync(process.argv[2]||'weapons.html','<style>body{margin:0;background:#141a25}canvas{display:block}</style><canvas width=1920 height=1080></canvas><script>'+outputFiles[0].text+'</script>');
