import song from './faro07.ogg?inline';
import {output} from './mixer.ts';

let track:AudioBuffer|undefined,loading=false,source:AudioBufferSourceNode|undefined;
let volume:GainNode,anchor=0;
export function silence(){
  if(!source)return;
  const t=volume.context.currentTime;
  volume.gain.setTargetAtTime(0,t,.012);
  source.stop(t+.07);
  source=undefined;
}
export function score(ctx:AudioContext|undefined,seconds:number){
  if(!ctx)return;
  if(!loading){
    loading=true;
    fetch(song).then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b))
      .then(buffer=>{track=buffer}).catch(e=>console.warn('Audio Faro 07',e));
  }
  if(!track||ctx.state!=='running')return;
  const t=ctx.currentTime;
  if(source&&Math.abs(t-anchor-seconds)<.3)return;
  silence();
  volume=ctx.createGain();
  volume.gain.setValueAtTime(0,t);
  volume.gain.linearRampToValueAtTime(.5,t+.05);
  source=ctx.createBufferSource();
  source.buffer=track;source.loop=true;source.loopEnd=60;
  source.connect(volume).connect(output(ctx,true));
  anchor=t-seconds;source.start(t,seconds%60);
}
