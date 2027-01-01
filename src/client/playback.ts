import {Vector3,MathUtils} from 'three';
import type {Presence} from './presence.ts';

export type MotionFrame=Presence & {phase?:number,stamp?:number,seq?:number};
type Sample={at:number,pos:Vector3,yaw:number,ride:boolean,frame:MotionFrame};
const clamp=MathUtils.clamp;
export function turn(a:number,b:number,f:number){
  return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*f;
}

// The sender's clock sets the spacing. Arrival time only controls how much
// buffered motion to keep. No wall-clock synchronization is required.
export function playback(){
  const samples:Sample[]=[];
  let clock=0,offset=0,jitter=0,lastArrival=0,spacing=1/40,view=0;
  const pos=new Vector3(),velocity=new Vector3(),correction=new Vector3();
  let predicted=false,repair=false;
  function reset(){
    samples.length=0;view=jitter=0;spacing=1/40;predicted=repair=false;
    correction.set(0,0,0);velocity.set(0,0,0);
  }
  function push(coords:number[],yaw:number,ride:boolean,frame:MotionFrame,arrival:number){
    const at=frame.stamp??arrival,previous=samples.at(-1);
    if(!Number.isFinite(at)||previous&&at<=previous.at)return;
    const next={at,pos:new Vector3().fromArray(coords),yaw,ride,frame};
    const gap=previous?at-previous.at:0;
    if(!previous||gap>.45||arrival-lastArrival>.55||previous.pos.distanceTo(next.pos)>2+gap*55){
      reset();offset=arrival-at;clock=at-.064;
    }else{
      const variation=Math.abs(arrival-lastArrival-gap);
      jitter+=(Math.min(variation,.14)-jitter)*(variation>jitter?.21:.032);
      spacing+=.12*(Math.min(.09,gap)-spacing);
      offset=Math.min(offset+gap*.002,arrival-at);
      if(predicted)repair=true;
    }
    lastArrival=arrival;samples.push(next);
    if(samples.length>40)samples.shift();
  }
  function sample(now:number,dt:number){
    if(!samples.length)return;
    const last=samples[samples.length-1];
    const delay=clamp(spacing*1.55+.015+2*jitter,.055,.145);
    const target=now-offset-delay;
    const error=target-(clock+dt);
    // Ease in changes of delay instead of repeatedly freezing or skipping frames.
    clock+=dt*(1+clamp(error*4,-.12,.18));
    if(error>.32)clock=target;
    clock=Math.min(clock,last.at+.036);
    while(samples.length>2&&samples[1].at<=clock)samples.shift();
    const a=samples[0],b=samples[1]??a;
    const span=b.at-a.at;
    const f=span?clamp((clock-a.at)/span,0,1):0;
    const near=f<.5?a:b;
    const old=repair?pos.clone():undefined;
    pos.lerpVectors(a.pos,b.pos,f);
    velocity.subVectors(b.pos,a.pos).divideScalar(span||1).clampLength(0,42);
    // Coast only briefly on missing updates. Never extend a dash or a vertical jump.
    predicted=clock>b.at&&span>0&&!b.frame.dash&&!a.frame.dash;
    if(predicted){
      const extra=clamp(clock-b.at,0,.036);
      pos.x+=velocity.x*extra;pos.z+=velocity.z*extra;
    }
    if(now-lastArrival>.16)velocity.set(0,0,0);
    if(old){
      correction.copy(old).sub(pos).clampLength(0,.65);
      repair=predicted=false;
    }
    correction.multiplyScalar(Math.exp(-dt*32));pos.add(correction);
    view=MathUtils.lerp(a.frame.seq??0,b.frame.seq??0,f);
    const phase=a.frame.phase===undefined||b.frame.phase===undefined?undefined:
      MathUtils.lerp(a.frame.phase,b.frame.phase,f);
    return {pos,velocity,phase,yaw:turn(a.yaw,b.yaw,f),ride:near.ride,frame:near.frame};
  }
  return {reset,push,sample,get view(){return view}};
}
