import * as T from 'three';
import {reach} from './characters.ts';
import {height,radius} from './motion.ts';

// Sweep the hand between ticks so it cannot skip a target at low frame rates.
export function catches(ray:T.Ray,from:number,to:number,pos:T.Vector3,walls:T.Box3[],player:boolean,small=false){
  const low=pos.clone(),high=pos.clone();
  if(player){low.y+=.3;high.y+=small?.5:height-.22}
  const hand=new T.Vector3(),contact=new T.Vector3();
  const gap=ray.distanceSqToSegment(low,high,hand,contact);
  const along=hand.distanceTo(ray.origin);
  const miss=along-T.MathUtils.clamp(along,from,to);
  if(gap+miss*miss>(small?.49:player?.73:.98)**2||contact.clone().sub(ray.origin).dot(ray.direction)<=0)return false;
  const sight=new T.Ray(ray.origin,contact.clone().sub(ray.origin).normalize());
  const limit=contact.distanceTo(ray.origin);
  return !walls.some(b=>sight.intersectBox(b,hand)&&hand.distanceTo(ray.origin)<limit);
}

export function towTarget(pos:T.Vector3,goal:T.Vector3,dt:number,walls:T.Box3[],player:boolean,stop=1.5){
  const dir=new T.Vector3(),next=new T.Vector3();
  function blocked(){
    return walls.some(b=>{
      if(!player)return b.distanceToPoint(next)<.62;
      if(next.y>=b.max.y-1e-5||next.y+height<=b.min.y+1e-5)return false;
      const dx=next.x-T.MathUtils.clamp(next.x,b.min.x,b.max.x);
      const dz=next.z-T.MathUtils.clamp(next.z,b.min.z,b.max.z);
      return dx*dx+dz*dz<(radius-1e-5)**2;
    });
  }
  for(let left=dt*reach.pull;left>0;){
    const remaining=dir.subVectors(goal,pos).length()-stop;
    if(remaining<=1e-5)return true;
    const step=Math.min(left,.075,remaining);
    left-=step;
    next.copy(pos).addScaledVector(dir.normalize(),step);
    if(blocked()){
      // Clear a ledge before descending, or lift up its face when ascending.
      if(dir.y<0)next.y=pos.y;
      else if(dir.y>0)next.copy(pos).setY(Math.min(goal.y,pos.y+step));
      if(next.distanceToSquared(pos)<1e-10||blocked())return true;
    }
    pos.copy(next);
  }
  return pos.distanceTo(goal)<=stop+.00001;
}
