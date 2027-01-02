import {Vector3 as V,Ray,Box3} from 'three';
import {towTarget} from './grab.ts';
import {height,radius} from './motion.ts';

export const ropeCooldown=10;
type Fuse={id:number,at:number,wall:number,offset:V,dir:V};
type Anchor={wall:number,offset:V};
export function magic(){
  return {fuses:[] as Fuse[],serial:0,charged:0,ready:0,slide:0,anchor:null as Anchor|null,bound:false,hold:0,last:0,ropeReady:0};
}
type Magic=ReturnType<typeof magic>;
export function charge(s:Magic,t:number){
  if(t<s.ready||s.charged)return false;
  s.ready=t+30;s.charged=7;return true;
}
export function card(s:Magic){
  if(!s.charged)return false;
  s.charged--;return true;
}
export function nearest(ray:Ray,walls:Box3[],limit=110){
  const v=new V();let wall=-1;
  for(let i=0;i<walls.length;i++){
    if(!ray.intersectBox(walls[i],v))continue;
    const d=ray.origin.distanceTo(v);
    if(d<limit){wall=i;limit=d}
  }
  return {wall,distance:limit,point:ray.at(limit,v)};
}
export function arm(s:Magic,t:number,ray:Ray,point:V,walls:Box3[],wall:number,victim:V){
  const ref=wall<0?victim:walls[wall].max;
  const id=++s.serial;
  s.fuses.push({id,at:t+.5,wall,offset:point.clone().sub(ref),dir:ray.direction.clone()});
  return id;
}
export function detonateCards(s:Magic,t:number,walls:Box3[],victim:V,center:V|undefined,explode:(id:number,pos:V,hit:boolean)=>void){
  for(let i=s.fuses.length-1;i>=0;i--){
    const f=s.fuses[i];if(t<f.at)continue;
    s.fuses.splice(i,1);
    const pos=f.offset.clone().add(f.wall<0?victim:walls[f.wall].max);
    explode(f.id,pos,!!center&&(f.wall<0||splash(new Ray(pos,f.dir),pos,center,walls)));
  }
}
export function splash(ray:Ray,end:V,target:V|undefined,walls:Box3[]){
  if(!target||target.distanceToSquared(end)>2.25)return false;
  const start=end.clone().addScaledVector(ray.direction,-.025);
  const sight=new Ray(start,target.clone().sub(start).normalize());
  return nearest(sight,walls,start.distanceTo(target)).wall===-1;
}
export function anchorPoint(s:Magic,walls:Box3[]){
  if(!s.anchor)return;
  return s.anchor.offset.clone().add(walls[s.anchor.wall].max);
}
export function castRope(s:Magic,t:number,ray:Ray,walls:Box3[],targetDistance:number){
  if(s.bound||t<s.ropeReady)return;
  const {wall,point,distance}=nearest(ray,walls,32);
  if(!s.anchor){
    if(wall<0||ray.direction.y>=0||Math.abs(point.y-walls[wall].max.y)>.001||targetDistance<distance)return;
    const free=point.clone().setY(point.y+height/2);
    if(walls.some(b=>b.max.y>point.y+.001&&b.min.y<point.y+height&&
      Math.hypot(free.x-Math.max(b.min.x,Math.min(b.max.x,free.x)),free.z-Math.max(b.min.z,Math.min(b.max.z,free.z)))<radius))return;
    s.anchor={wall,offset:point.clone().sub(walls[wall].max)};
    return {act:'anchor',wall,end:point.toArray()};
  }
  s.ropeReady=t+ropeCooldown;
  if(targetDistance<distance){
    s.bound=true;s.last=t;s.hold=0;
    return {act:'bind',end:ray.at(targetDistance,new V()).toArray()};
  }
  s.anchor=null;
  return {act:'miss',end:point.toArray()};
}
export function pull(s:Magic,t:number,walls:Box3[],target:V,player:boolean){
  const goal=anchorPoint(s,walls);
  if(!goal||!s.bound)return true;
  if(!player)goal.y+=.65;
  const reached=towTarget(target,goal,Math.max(0,t-s.last),walls,player,0);
  s.last=t;
  if(!reached&&(!s.hold||t<s.hold))return false;
  if(!s.hold&&target.distanceTo(goal)<.02)s.hold=t+2;
  if(t<s.hold)return false;
  s.anchor=null;s.bound=false;
  return true;
}
