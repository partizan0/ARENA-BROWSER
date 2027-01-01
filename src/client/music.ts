import faro from './faro07.ogg?url';
import caldera from './caldera.ogg?url';
import type {Arena} from './arena.ts';
import {output} from './mixer.ts';

const songs={faro,caldera};
const buffers=new Map<Arena,AudioBuffer>();
const loading=new Set<Arena>();
let source:AudioBufferSourceNode|undefined,playing:Arena|undefined;
let volume:GainNode,anchor=0;
export function silence(){
  if(!source)return;
  const t=volume.context.currentTime;
  volume.gain.setTargetAtTime(0,t,.012);
  source.stop(t+.07);
  source=undefined;playing=undefined;
}
export function score(ctx:AudioContext|undefined,seconds:number,map:Arena){
  if(!ctx)return;
  if(playing&&playing!==map)silence();
  const track=buffers.get(map);
  if(!track){
    if(loading.has(map))return;
    loading.add(map);
    fetch(songs[map]).then(r=>{
      if(!r.ok)throw new Error('HTTP '+r.status);
      return r.arrayBuffer();
    }).then(b=>ctx.decodeAudioData(b)).then(buffer=>{
      buffers.set(map,buffer);
      loading.delete(map);
    }).catch(e=>{
      console.warn('Audio',map,e);
      setTimeout(()=>loading.delete(map),15000);
    });
    return;
  }
  if(ctx.state!=='running')return;
  const t=ctx.currentTime;
  if(source&&Math.abs(t-anchor-seconds)<.3)return;
  silence();
  volume=ctx.createGain();
  volume.gain.setValueAtTime(0,t);
  volume.gain.linearRampToValueAtTime(.5,t+.05);
  source=ctx.createBufferSource();
  source.buffer=track;source.loop=true;source.loopEnd=track.duration;
  source.connect(volume).connect(output(ctx,true));
  playing=map;anchor=t-seconds;source.start(t,seconds%track.duration);
}
