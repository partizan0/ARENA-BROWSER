import {Vector3 as V,Box3,Ray,Line3,Sphere} from 'three';
import {trace,type hitZones} from './hitbox.ts';

export const specs={rush:4,rushWait:12,speed:16,trail:6,cat:8,catWait:20,guard:4,guardWait:15,
  maxFlight:6,radius:2.5,interval:.65,velocity:26};
type Bomb={pos:V,dir:V,last:number,end:number};
export function suit(){
  return {rush:0,cat:0,guard:0,nextGuard:0,nextBomb:0,spent:false,path:[] as V[],bombs:[] as Bomb[]};
}
export type Suit=ReturnType<typeof suit>;
export function activate(s:Suit,key:string,t:number){
  if(key==='lower'){
    if(t>=s.guard)return false;
    s.guard=0;s.nextGuard=t+specs.guardWait;
  }else if(key==='guard'){
    if(t<s.nextGuard)return false;
    s.guard=t+specs.guard;s.nextGuard=s.guard+specs.guardWait;
  }else if(key==='rush'){
    if(s.rush&&t<s.rush+specs.rushWait)return false;
    s.rush=t+specs.rush;s.path=[];s.spent=false;
  }else if(key==='cat'){
    if(s.cat&&t<s.cat+specs.catWait)return false;
    s.cat=t+specs.cat;
  }else return false;
  return true;
}
export function protection(s:Suit,t:number,yaw:number,source:V,feet:V){
  const front=(feet.x-source.x)*Math.sin(yaw)+(feet.z-source.z)*Math.cos(yaw);
  return t<s.guard&&front>0?.5:1;
}
export function launch(s:Suit,t:number,eye:V,dir:V){
  if(t>=s.cat||t<s.nextBomb||dir.lengthSq()<.001)return false;
  s.nextBomb=t+specs.interval;
  s.bombs.push({pos:eye.clone(),dir:dir.clone().normalize(),last:t,end:t+specs.maxFlight});
  return true;
}
function blocked(from:V,to:V,walls:Box3[]){
  const ray=new Ray(from,to.clone().sub(from).normalize()),point=new V();
  return walls.some(w=>ray.intersectBox(w,point)&&point.distanceTo(from)<from.distanceTo(to)-.01);
}
// Retain the last six metres along the actual path, including bends.
export function trail(s:Suit,t:number,feet:V,target?:V,walls:Box3[]=[]){
  const path=s.path;
  if(t>=s.rush||s.spent){path.length=0;return false}
  const here=feet.clone();here.y+=t<s.cat?.32:.88;
  if(!path.length||here.distanceTo(path[0])>.07)path.unshift(here);
  let left=specs.trail;
  for(let i=1;i<path.length;i++){
    const line=new Line3(path[i-1],path[i]),d=line.distance();
    if(d>left){line.end.lerp(line.start,1-left/d);path.length=i+1}
    left-=d;
    if(target){
      const near=line.closestPointToPoint(target,true,new V());
      if(near.distanceTo(target)<=.89&&!blocked(near,target,walls)){
        s.spent=true;path.length=0;return true;
      }
    }
  }
  return false;
}
export function stepBombs(s:Suit,t:number,walls:Box3[],target:V|undefined,
  pop:(pos:V,hit:boolean,source:V)=>void,zones?:ReturnType<typeof hitZones>){
  const point=new V(),bounds=new Box3(),padding=.07;
  for(let i=s.bombs.length-1;i>=0;i--){
    const b=s.bombs[i];
    const ray=new Ray(b.pos,b.dir);
    const travel=specs.velocity*Math.max(0,Math.min(t,b.end)-b.last);
    // Sweep the whole segment to catch thin cover even on slow frames.
    let surface=Infinity,enemy=Infinity;
    for(const wall of walls){
      bounds.copy(wall).expandByScalar(padding);
      if(bounds.containsPoint(b.pos)){surface=0;break}
      if(ray.intersectBox(bounds,point))surface=Math.min(surface,point.distanceTo(b.pos));
    }
    if(target){
      if(zones)enemy=trace(ray,zones,padding).distance;
      else{
        const sphere=new Sphere(target,.73);
        if(sphere.containsPoint(b.pos))enemy=0;
        else if(ray.intersectSphere(sphere,point))enemy=point.distanceTo(b.pos);
      }
    }
    const contact=Math.min(surface,enemy);
    b.pos.addScaledVector(b.dir,Math.min(travel,contact));b.last=t;
    if(contact<=travel){
      const direct=enemy<surface;
      const hit=!!target&&(direct||b.pos.distanceTo(target)<=specs.radius&&!blocked(b.pos,target,walls));
      s.bombs.splice(i,1);
      pop(b.pos,hit,direct&&target?target.clone().sub(b.dir):b.pos);
    }else if(t>=b.end)s.bombs.splice(i,1);
  }
}
