import {Vector3,type Quaternion} from 'three';

export function newSpray(){
  return {last:-10,rise:0,side:0};
}
export type Spray=ReturnType<typeof newSpray>;

export function punch(s:Spray,t:number,shotgun:boolean){
  if(shotgun)Object.assign(s,newSpray(),{last:t});
}
export function recover(s:Spray,t:number,dt:number){
  const age=t-s.last;
  if(age>=.46){s.rise=s.side=0;return}
  const firing=age<.135;
  const k=1-Math.exp(-dt*(firing?63:15));
  s.rise+=((firing?.043+.005*Math.exp(-age*29):0)-s.rise)*k;
  s.side+=((firing?-.004:0)-s.side)*k;
}
export function dispersion(cat:boolean,speed:number,ground:boolean){
  return cat?0:Math.min(1.6,speed/10.5)*.016+(ground?0:.037);
}
// Only shotgun pellets have an offset. Every other shot follows the center ray.
export function shotDirection(rotation:Quaternion,pellet?:{x:number,y:number}){
  const dir=new Vector3(0,0,-1);
  if(pellet)dir.set(pellet.x,pellet.y,-1).normalize();
  return dir.applyQuaternion(rotation);
}
export function gunPulse(age:number){
  // Local animation only. Settle before the next 100 ms firing interval.
  const u=Math.min(1,Math.max(0,age)/.098);
  const back=(.25+.75*Math.sin(Math.min(1,u/.16)*Math.PI/2))*Math.exp(-3*u)*(1-u);
  const lift=u===1?0:Math.sin(Math.PI*u*2)*Math.exp(-2.2*u)*(1-u);
  return {
    back,lift,
    bolt:Math.sin(Math.min(1,age/.084)*Math.PI),
    flash:Math.max(0,1-age/.032)**2
  };
}
