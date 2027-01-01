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
import {abilityFX} from './src/client/abilityFX.ts';
import {salmonView} from './src/client/salmon.ts';
const first=salmonView(renderer),fx=abilityFX();
const names=['Zarpazo','Gancho','Escudo','Salmón','Impacto','Estela','Inicio','Golpe','Salida'];
for(let i=0;i<9;i++){
 const x=i%3*420,y=Math.floor(i/3)*352;
 renderer.setClearColor(i%2?0x273c54:0x223249);
 const t=5;
 const id=['anarcogato','tocon','cadete','tocon','anarcogato','cadete'][i%6];
 hero.spawn(scene,id,0,0,0);
 hero.pose([0,0,0],-Math.PI,false,readPresence({},true),4.5);
 if(i===0)hero.gesture('claw',t-.09);
 if(i===1)hero.gesture('hook',t-.02,[0,0,1],9);
 if(i===2)hero.gesture('guard',t-.4);
 if(i===3||i===4)hero.gesture('salmon',t-(i===3?.062:.188));
 hero.update(t,.016,new T.Vector3(0,1,2),()=>{});
 fx.reset();fx.burst(['claw','hook','guard','salmon','slap','rush'][i%6],new T.Vector3(0,1.1,.69));
 for(let j=0;j<7;j++)fx.update(scene,.016);
 camera.position.set(2.7,1.48,2.48);camera.lookAt(0,1.04,.25);
 if(i<6)renderer.render(scene,camera);
 else first([.064,.14,.24][i-6],420/352);
 ctx.drawImage(renderer.domElement,x,y);
 ctx.fillStyle='#99ffde';ctx.font='bold 15px Arial';ctx.fillText(names[i].toUpperCase(),x+14,y+26);
}

`},bundle:true,write:false});
writeFileSync(process.argv[2]||'preview.html','<style>body{margin:0}canvas{display:block}</style><canvas width=1260 height=1056></canvas><script>'+outputFiles[0].text+'</script>');
