import {halfX,halfZ} from './arena.ts';

export const flood={period:120,duration:20,travel:3,level:.2,damage:5};
type Point={x:number,y:number,z:number};

// The leading edge crosses the arena from the outer walls to the center.
// The trailing edge follows the same path exactly 20 seconds later.
export function arrival(p:Point){
  return flood.travel*Math.max(0,1-Math.max(Math.abs(p.x)/halfX,Math.abs(p.z)/halfZ));
}
export function waveAge(t:number){
  return t<flood.period?-1:t%flood.period;
}
export function submerged(t:number,p:Point){
  const age=waveAge(t)-arrival(p);
  return p.y<flood.level&&age>=0&&age<flood.duration;
}
export function exposure(initial=0){
  let last=initial,contact=0;
  return (t:number,p:Point)=>{
    if(t<=last)return 0;
    const start=Math.floor(t/flood.period)*flood.period;
    if(last<start)contact=0;
    const before=last;last=t;
    if(!start||p.y>=flood.level)return 0;
    const enter=start+arrival(p);
    contact+=Math.max(0,Math.min(t,enter+flood.duration)-Math.max(before,enter));
    const ticks=Math.floor(contact+1e-7);
    contact-=ticks;
    return ticks*flood.damage;
  };
}
