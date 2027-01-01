import {build} from 'esbuild';
import {writeFileSync} from 'node:fs';
const {outputFiles}=await build({stdin:{resolveDir:process.cwd(),contents:`
import * as T from 'three';
import {weaponAudio} from './src/client/report.ts';
async function measure(x,sound){
 const offline=new OfflineAudioContext(2,44100,44100);
 window.AudioContext=class {constructor(){return offline}};
 const audio=weaponAudio();audio.unlock();
 const cam=new T.PerspectiveCamera();
 // OfflineAudioContext starts suspended until startRendering.
 Object.defineProperty(offline,'state',{value:'running'});
 audio.spatial(new T.Vector3(x,0,-1),cam,()=>sound(audio),70);
 const data=await offline.startRendering();
 return [0,1].map(i=>Math.sqrt(data.getChannelData(i).reduce((v,n)=>v+n*n,0)/data.length));
}
async function test(){
 const shot=a=>a.shot(false,false),step=a=>a.cue('step');
 const left=await measure(-5,shot),right=await measure(5,shot),far=await measure(50,shot),steps=await measure(-5,step);
 const cues=['salmon','slap','dash','climb','scope','claw','mount','ram','hook','dodge','rush','cat','guard','lower','bomb','pop','shock','catch','wing','pad','reload','pickup','jump','land'];
 const effects=[...cues.map(name=>a=>a.cue(name)),...[1,2,3,4].map(level=>a=>a.accent(level)),...['cadete','anarcogato','tocon'].map(id=>a=>a.damage(id,5))];
 const levels=[];
 for(const sound of effects)levels.push(Math.max(...await measure(155,sound)));
 const valid=levels.every(v=>Number.isFinite(v)&&v>0)&&left[0]>left[1]&&right[1]>right[0]&&far[1]<right[1]&&far[1]>0&&steps[0]>steps[1]&&steps[0]>0;
 document.body.textContent=JSON.stringify({valid,count:levels.length,minimum:Math.min(...levels),left,right,far,steps});
}
const heartbeat=setInterval(()=>{},5);
test().catch(e=>document.body.textContent=e.message).finally(()=>clearInterval(heartbeat));
`},bundle:true,write:false});
writeFileSync(process.argv[2],'<body>testing<script>'+outputFiles[0].text+'</script></body>');
