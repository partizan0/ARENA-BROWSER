import {trace,type hitZones} from './hitbox.ts';
import * as T from 'three';
import type {Arena,Solid} from './arena.ts';
import {over,height,radius,type Player} from './motion.ts';

export const launcher={ammo:5,damage:10,speed:32,interval:.74,respawn:30,radius:1};
export function lifts(map:Arena){
  return [1,-1].map(side=>{
    const top=map==='faro'?6.6:5.65;
    const block:Solid={kind:'deck',x:-11*side,z:-3.5*side,w:3.6,d:3.2,top,base:top-.45,team:side};
    const box=new T.Box3(),size=new T.Vector3(block.w,.45,block.d);
    const center=new T.Vector3(block.x,top-.225,block.z);
    box.setFromCenterAndSize(center,size);
    return {block,box,ready:0,
      touch(pos:T.Vector3,t:number){
        return t>=this.ready&&pos.y>=top-.08&&pos.y<top+1.28&&
          Math.hypot(pos.x-block.x,pos.z-block.z)<1.02;
      },
      move(time:number,p?:Player){
        const old=block.z,z=side*(-3.5+3.15*Math.sin(time*Math.PI/4));
        if(p&&p.ground&&Math.abs(p.y-top)<.001&&over(p,block))p.z+=z-old;
        block.z=z;center.z=z;box.setFromCenterAndSize(center,size);
        if(p&&p.y<top-.00001&&p.y+height>block.base+.00001&&over(p,block)&&z!==old){
          const dx=Math.max(0,Math.abs(p.x-block.x)-block.w/2);
          p.z=z+Math.sign(z-old)*(block.d/2+Math.sqrt(Math.max(0,radius**2-dx*dx)));
        }
      }};
  });
}
export function rocket(pos:T.Vector3,dir:T.Vector3){
  return {pos:pos.clone(),dir:dir.clone().normalize(),distance:0};
}
export type Rocket=ReturnType<typeof rocket>;
export function advanceRocket(r:Rocket,dt:number,walls:T.Box3[],target?:T.Vector3,drone=false,zones?:ReturnType<typeof hitZones>){
  const ray=new T.Ray(r.pos,r.dir),point=new T.Vector3();
  let limit=100-r.distance,hit=false,floor=false;
  for(const b of walls){
    if(b.containsPoint(r.pos)){limit=0;floor=r.dir.y<0&&Math.abs(r.pos.y-b.max.y)<1e-6;break}
    if(ray.intersectBox(b,point)&&point.distanceTo(r.pos)<limit){
      limit=point.distanceTo(r.pos);
      floor=r.dir.y<0&&Math.abs(point.y-b.max.y)<1e-6;
    }
  }
  if(zones){
    const {distance}=trace(ray,zones,.09);
    if(distance<limit){limit=distance;hit=true}
  }else if(target){
    const shape=drone?new T.Sphere(target,.75):
      new T.Box3().setFromCenterAndSize(target.clone().setY(target.y+.9),new T.Vector3(.94,1.96,.94));
    const contact=shape.containsPoint(r.pos)?r.pos:shape instanceof T.Sphere?
      ray.intersectSphere(shape,point):ray.intersectBox(shape,point);
    if(contact&&contact.distanceTo(r.pos)<limit){limit=contact.distanceTo(r.pos);hit=true}
  }
  const step=dt*launcher.speed;
  r.pos.addScaledVector(r.dir,Math.min(step,limit));r.distance+=Math.min(step,limit);
  return step<limit?null:hit?'hit':floor?'floor':'wall';
}
// Measure from the impact to the feet (or underside of the hovering drone).
export function blastDirection(at:T.Vector3,pos:T.Vector3,walls:T.Box3[],drone=false){
  const delta=pos.clone().sub(at);
  if(drone)delta.y-=.61;
  if(delta.lengthSq()>launcher.radius**2+1e-8||delta.y<-.05)return null;
  const from=at.clone().setY(at.y+.03),end=pos.clone();
  if(!drone)end.y+=.45;
  const ray=new T.Ray(from,end.clone().sub(from).normalize()),point=new T.Vector3();
  if(walls.some(b=>ray.intersectBox(b,point)&&point.distanceTo(from)<from.distanceTo(end)-.001))return null;
  return delta.setY(.35).normalize();
}
export function impulse(dir:T.Vector3){
  return dir.clone().multiplyScalar(14).setY(6+Math.max(0,dir.y)*5);
}
