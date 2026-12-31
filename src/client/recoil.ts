export function newSpray(){
  return {shots:0,last:-10,rise:0,side:0,heat:0,goalRise:0,goalSide:0};
}
export type Spray=ReturnType<typeof newSpray>;

// Camera follows a repeatable arc, independent of mouse input.
export function punch(s:Spray,t:number,scoped=false){
  if(scoped){
    Object.assign(s,newSpray(),{shots:1,last:t,goalRise:.043,goalSide:-.004});
    return;
  }
  const n=++s.shots;
  s.last=t;
  s.heat=Math.min(1,s.heat+.117);
  const amount=Math.min(1,(n-1)/9);
  s.goalRise=.009+.067*amount+.003*Math.sin(n*1.29)*amount;
  s.goalSide=amount*(.021*Math.sin(n*.53)+.007*Math.sin(n*1.06));
}
export function recover(s:Spray,t:number,dt:number){
  const age=t-s.last;
  if(age>=.46){if(s.shots)Object.assign(s,newSpray());return}
  // At 24 Hz three frames may separate consecutive automatic shots.
  const firing=age<.135;
  const k=1-Math.exp(-dt*(firing?63:15));
  const impulse=.005*Math.exp(-age*29);
  s.rise+=((firing?s.goalRise+impulse:0)-s.rise)*k;
  s.side+=((firing?s.goalSide:0)-s.side)*k;
  if(!firing)s.heat*=Math.exp(-dt*11);
}
export function dispersion(s:Spray,speed:number,ground:boolean,aim:number){
  return (s.heat*.009+Math.min(1.6,speed/10.5)*.016+(ground?0:.037))*(1-.38*aim);
}
export function shotOffset(spread:number,random=Math.random){
  const a=random()*Math.PI*2, r=Math.sqrt(random())*spread;
  return {x:r*Math.cos(a),y:r*Math.sin(a)};
}
// Separate short rearward travel from the slower muzzle rise and settle.
export function gunPulse(age:number){
  const u=Math.max(0,age-.026);
  return {
    back:(.32+.68*Math.sin(Math.min(1,age/.017)*Math.PI/2))*Math.exp(-Math.max(0,age-.017)*21)*Math.cos(u*23),
    lift:Math.sin(Math.min(1,age/.026)*Math.PI/2)*Math.exp(-u*13)*Math.cos(u*21),
    bolt:Math.sin(Math.min(1,age/.084)*Math.PI),
    flash:Math.max(0,1-age/.032)**2
  };
}
