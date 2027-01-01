import {arenaPeriod,halfX,halfZ} from './arena.ts';

export const flood={period:arenaPeriod,duration:20,travel:3,level:.2,damage:5};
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
export function exposure(){
  let wave=-1,next=0;
  return (t:number,p:Point)=>{
    if(!submerged(t,p)){wave=-1;return 0}
    const current=Math.floor(t/flood.period);
    if(current!==wave){
      wave=current;
      next=t+1;
      return flood.damage;
    }
    if(t<next)return 0;
    const ticks=1+Math.floor(t-next);
    next+=ticks;
    return ticks*flood.damage;
  };
}
