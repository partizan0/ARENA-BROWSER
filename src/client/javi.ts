import {Box3,Ray,Vector3 as V} from 'three';
export const ballCooldown=20;
export type Act='peel'|'burst'|'beam'|'ball'|'bounce'|'end';
export type EventJ={act:Act,pos:number[],dir?:number[],end?:number[],id?:number,wall?:number,left?:number,fall?:number};
type Mine={id:number,wall:number,offset:V,land:number};
export function hippo(){
  return {charges:3,next:0,fire:0,peel:0,ball:0,lastBounce:0,left:0,until:0,serial:0,mines:[] as Mine[]};
}
type Hippo=ReturnType<typeof hippo>;
export function recharge(s:Hippo,t:number){
  if(!s.charges&&t>=s.next)s.charges=3;
}
export function surface(pos:V,walls:Box3[]){
  let wall=-1,y=-Infinity;
  walls.forEach((b,i)=>{
    if(b.max.y<=pos.y+.12&&b.max.y>y&&pos.x>=b.min.x&&pos.x<=b.max.x&&pos.z>=b.min.z&&pos.z<=b.max.z){
      wall=i;y=b.max.y;
    }
  });
  return {wall,y};
}
export function useHippo(s:Hippo,t:number,act:Act,pos:V,walls:Box3[],dir:V,dist=Infinity){
  recharge(s,t);
  const e:EventJ={act,pos:pos.toArray()};
  if(s.left)return;
  if(act==='peel'&&t>=s.peel){
    const {wall,y}=surface(pos,walls);
    if(wall<0)return;
    const land=t+.46+Math.sqrt((pos.y>y?pos.y-y:0)/13.5);
    const point=pos.clone().setY(y+.035);
    s.peel=t+20;
    s.mines.push({id:++s.serial,wall,land,offset:point.clone().sub(walls[wall].max)});
    return {...e,pos:point.toArray(),end:pos.clone().add(new V(0,1.2,0)).toArray(),wall,id:s.serial,fall:land-t};
  }
  if(act==='ball'&&t>=s.ball){
    s.left=5;s.lastBounce=t;s.until=t+10;s.ball=t+ballCooldown;
    return {...e,left:5};
  }
  if(act==='beam'&&s.charges&&t>=s.fire&&dir.lengthSq()>.001){
    s.fire=t+.38;if(!--s.charges)s.next=t+30;
    const eye=pos.clone().add(new V(0,1.62,0)),ray=new Ray(eye,dir.normalize()),point=new V();
    let length=110;
    for(const b of walls)if(ray.intersectBox(b,point))length=Math.min(length,eye.distanceTo(point));
    return {...e,dir:dir.toArray(),pos:eye.toArray(),end:ray.at(Math.min(length,dist),point).toArray(),hit:dist<length};
  }
}
export function bounce(s:Hippo,pos:V,target:V|undefined,walls:Box3[]){
  const start=pos.clone().add(new V(0,.18,0));
  const delta=target?.clone().sub(start),point=new V();
  const ray=delta&&new Ray(start,delta.clone().normalize());
  const hit=!!delta&&!!ray&&delta.lengthSq()<=9&&!walls.some(b=>ray.intersectBox(b,point)&&point.distanceToSquared(start)<delta.lengthSq());
  return {act:'bounce' as const,pos:pos.toArray(),left:--s.left,hit};
}
export function checkMines(s:Hippo,t:number,walls:Box3[],feet:V|undefined,emit:(e:EventJ,hit:boolean)=>void){
  for(let i=s.mines.length-1;i>=0;i--){
    const m=s.mines[i];if(t<m.land)continue;
    const pos=m.offset.clone().add(walls[m.wall].max),expired=t>=m.land+120;
    if(!expired&&(!feet||Math.abs(feet.y-pos.y)>.26||Math.hypot(feet.x-pos.x,feet.z-pos.z)>.63))continue;
    s.mines.splice(i,1);emit({act:'burst',id:m.id,pos:pos.toArray()},!expired);
  }
}
