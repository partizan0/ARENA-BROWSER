import {build} from 'esbuild';
import {writeFileSync} from 'node:fs';
const {outputFiles}=await build({stdin:{resolveDir:process.cwd(),contents:`
import * as T from 'three';
import {opponent} from './src/client/opponent.ts';
import {readPresence} from './src/client/presence.ts';

const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(420,352);
const camera=new T.PerspectiveCamera(38,420/352,.02,30);
const ctx=document.querySelector('canvas').getContext('2d');
const scene=new T.Scene(),hero=opponent();
scene.add(new T.HemisphereLight(0xfff7f7,0x8689c4,2.35));
const sun=new T.DirectionalLight(0xffe7c1,2.27);
sun.position.set(3,5,5);scene.add(sun);
const rim=new T.DirectionalLight(0x8dcfff,3);
rim.position.set(-4,3,-3);scene.add(rim);
const names=['Disparo','Doble zarpazo','Trepa','Recarga','Vuelo','Gancho','Frente','Perfil','Espalda'];
for(let i=0;i<9;i++){
 const x=i%3*420,y=Math.floor(i/3)*352;
 renderer.setClearColor(i%2?0x273c54:0x223249);
 const id=['anarcogato','tocon','anarcogato'][Math.floor(i/3)];
 hero.spawn(scene,id,0,0,0);
 const t=5;
 const frame=readPresence({ground:![2,4,7].includes(i),vy:7,speed:10,grip:i===2,climb:i===2},true);
 hero.pose([0,0,0],-Math.PI,i===4,frame,4);
 if(i===0)hero.shoot(t-.024,'rifle',[0,0,1],false,false);
 if(i===1)hero.gesture('claw',t-.09);
 if(i===3)hero.gesture('reload',t-1);
 if(i===5)hero.gesture('hook',t-.029,[0,0,1],8);
 
 for(let j=0;j<12;j++){
   if(i===6||i===2)hero.pose([0,i===2?j*.08:0,i===6?j*.135:0],-Math.PI,false,frame,t-.18+j*.016);
   hero.update(t-.176+j*.016,.016,new T.Vector3(0,1,2),()=>{});
 }
 hero.root.position.set(0,0,0);
 camera.position.set(i===5?3.4:2.12,1.57,i===5?1.85:2.72);camera.lookAt(0,1.01,i===5?.67:.16);
 if(i===6){camera.position.set(.14,1.64,1.63);camera.lookAt(0,1.53,0)}
 if(i===7){camera.position.set(-1.78,1.64,.76);camera.lookAt(0,1.46,0)}
 if(i===8){camera.position.set(-1.19,1.6,-2.97);camera.lookAt(0,1.02,0)}
 renderer.render(scene,camera);
 ctx.drawImage(renderer.domElement,x,y);
 ctx.fillStyle='#99ffde';ctx.font='bold 15px Arial';ctx.fillText(names[i].toUpperCase(),x+14,y+26);
}

`},bundle:true,write:false});
writeFileSync(process.argv[2]||'preview.html','<style>body{margin:0}canvas{display:block}</style><canvas width=1260 height=1056></canvas><script>'+outputFiles[0].text+'</script>');
