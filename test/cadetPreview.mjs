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
import {cadetView} from './src/client/cadetView.ts';
const first=cadetView(renderer);
const names=['Cadete','Perfil','Escudo','Serpientes','Gata bomba','Carrera','Ballesta','Bloqueo','Gata'];
for(let i=0;i<9;i++){
 const x=i%3*420,y=Math.floor(i/3)*352;
 renderer.setClearColor(i%2?0x273c54:0x223249);
 const id='cadete';
 hero.spawn(scene,id,0,0,0);
 const t=5;
 const frame=readPresence({ground:true,speed:10},false);
 hero.pose([0,0,0],-Math.PI,false,frame,4.8);
 if(i===2)hero.gesture('guard',4);
 if(i===4)hero.gesture('cat',4);
 for(let j=0;j<12;j++){
   hero.pose([0,0,i===5?j*.135:0],-Math.PI,false,frame,t-.18+j*.016);
   hero.update(t-.176+j*.016,.016,new T.Vector3(0,1,2),()=>{});
 }
 hero.root.position.set(0,0,0);
 camera.position.set(i===0?0:i===1?3.55:2.12,1.43,i===1?.43:3.32);camera.lookAt(0,1.065,.1);
 if(i===3){camera.position.set(.58,1.68,1.52);camera.lookAt(0,1.56,0)}
 if(i===4){camera.position.set(.88,.72,1.55);camera.lookAt(0,.36,0)}
 if(i<6)renderer.render(scene,camera);
 else {renderer.clear();first(5,420/352,5,0,0,i===8,i===7,false)}
 ctx.drawImage(renderer.domElement,x,y);
 ctx.fillStyle='#99ffde';ctx.font='bold 15px Arial';ctx.fillText(names[i].toUpperCase(),x+14,y+26);
}

`},bundle:true,write:false});
writeFileSync(process.argv[2]||'preview.html','<style>body{margin:0}canvas{display:block}</style><canvas width=1260 height=1056></canvas><script>'+outputFiles[0].text+'</script>');
