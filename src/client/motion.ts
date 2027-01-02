import { solids, pads, spawns, type Solid } from './arena.ts';
import {mount,dodge} from './characters.ts';

export const radius = .37, height = 1.8, tick = 1/120;
export const dashTicks=24,dashLength=7,dashCooldown=5/tick,climbTicks=600,climbCooldown=3600;
export const moveScale=.95;
const gravity = 27, eps = .00001;
export const bounceSpeed=Math.sqrt(2*gravity*7)+gravity*tick/2;
export function createPlayer(){
  return {...spawns[0],vx:0,vy:0,vz:0,ground:true,coyote:.1,buffer:0,
    slideReady:0,slideTicks:0,blast:0,bx:0,by:0,bz:0,flight:0,cool:0,dash:0,boost:0,stepOffset:0,jumps:0,
    climb:0,wait:0,grip:false,detach:0,nx:0,nz:0,ride:0,saddle:0};
}
export type Player = ReturnType<typeof createPlayer>;
export type Input = { x:number,z:number,jump:boolean,dash:boolean,acrobatic?:boolean,climb?:boolean,vertical?:number,
  rush?:boolean,dodge?:boolean,mount?:boolean,pitch?:number };
const clamp = (v:number,l:number,h:number)=>Math.max(l,Math.min(v,h));
function dx(x:number,b:Solid){return x-clamp(x,b.x-b.w/2,b.x+b.w/2)}
function dz(z:number,b:Solid){return z-clamp(z,b.z-b.d/2,b.z+b.d/2)}
export function over(p:Player,b:Solid){
  return dx(p.x,b)**2+dz(p.z,b)**2 < (radius-eps)**2;
}
export function embedded(p:Player){
  return solids.filter(b=>p.y<b.top-eps && p.y+height>b.base+eps && over(p,b));
}
function slide(p:Player, axis:'x'|'z', delta:number,near:Solid[]){
  if(!delta) return;
  const before=p[axis];
  p[axis]+=delta;
  let up=p.y;
  for(const b of near){
    if(b.top<=p.y+eps || b.base>=p.y+height-eps || !over(p,b)) continue;
    if(p.ground && b.top-p.y<.29 && b.kind==='step') up=Math.max(up,b.top);
  }
  if(up>p.y && !near.some(b=>b.base<up+height-eps && b.top>up+eps && over(p,b))) {
    p.stepOffset+=p.y-up; p.y=up;
  }
  for(const b of near){
    if(b.top<=p.y+eps || b.base>=p.y+height-eps || !over(p,b)) continue;
    const other=axis==='x'?dz(p.z,b):dx(p.x,b);
    const reach=Math.sqrt(Math.max(0,radius**2-other**2))+(axis==='x'?b.w:b.d)/2;
    const edge=b[axis]-Math.sign(delta)*reach;
    p[axis]=delta>0?Math.max(before,edge):Math.min(before,edge);
    if(axis==='x') p.vx=0; else p.vz=0;
  }
}
export const slideCooldown=5;
export function startSlide(p:Player,x:number,z:number,now:number){
  if(!p.ground||now<p.slideReady||p.blast)return false;
  const scale=8/(.5*(Math.hypot(x,z)||1));
  p.vx=x*scale;p.vz=z*scale;p.dash=p.slideTicks=Math.round(.5/tick);
  p.slideReady=now+slideCooldown;p.flight=p.buffer=0;
  return true;
}
export function repel(p:Player,d:{x:number,y:number,z:number}){
  p.slideTicks=p.ride=p.dash=p.climb=p.flight=p.buffer=p.coyote=0;p.grip=false;
  p.blast=24;p.bx=d.x*25;p.bz=d.z*25;p.by=d.y*25;
}
export function move(p:Player,input:Input,blocks=solids,launchPads=pads){
  const dt=tick;
  if(p.slideTicks&&(!p.dash||!p.ground||input.jump))p.slideTicks=p.dash=0;
  const near=blocks.filter(b=>Math.abs(p.x-b.x)<b.w/2+1 && Math.abs(p.z-b.z)<b.d/2+1);
  p.cool=Math.max(0,p.cool-1);
  p.saddle=Math.max(0,p.saddle-1);
  if(input.mount&&!p.saddle){
    p.ride=mount.duration/tick;p.saddle=mount.cooldown/tick;p.dash=p.flight=0;
  }
  p.wait=Math.max(0,p.wait-1); p.detach=Math.max(0,p.detach-1);
  if(input.climb&&!p.wait){p.climb=climbTicks;p.wait=climbCooldown}
  p.flight=Math.max(0,p.flight-dt); p.boost=Math.max(0,p.boost-dt);
  p.stepOffset*=Math.exp(-19*dt);
  p.coyote=p.ground?.105:Math.max(0,p.coyote-dt);
  p.buffer=input.jump?.13:Math.max(0,p.buffer-dt);
  if((input.dash||input.dodge) && !p.cool){
    const n=Math.hypot(input.x,input.z)||1;
    const ticks=input.dodge?dodge.ticks:dashTicks;
    const speed=(input.dodge?dodge.length:dashLength)/(tick*ticks*n);
    p.vx=input.x*speed; p.vz=input.z*speed;
    p.dash=ticks; p.cool=input.dodge?dodge.cooldown/tick:dashCooldown; p.flight=0;
  }
  const attached=p.grip;
  p.grip=false;
  if(p.climb>0 && !p.dash && !p.detach){
    let best=-Infinity;
    for(const b of near){
      if(b.kind==='bumper' || b.kind==='step' || b.top<=p.y+eps || b.base>=p.y+height-.1)continue;
      const x=dx(p.x,b),z=dz(p.z,b),n=Math.hypot(x,z);
      if(n<eps || n>radius+.06)continue;
      const face=-(input.x*x+input.z*z)/n;
      const same=attached && (x*p.nx+z*p.nz)/n>.98;
      const score=same?2:face;
      if(score<=best || score<.48)continue;
      best=score;p.nx=x/n;p.nz=z/n;p.grip=true;
    }
  }
  const maxJumps=input.acrobatic?(p.climb>0?3:2):1;
  // A fall or a launch pad already used the takeoff, except during coyote time.
  if(!p.ground && !p.coyote && p.jumps===0)p.jumps=1;
  if(p.grip && p.buffer){
    p.grip=false;p.buffer=p.coyote=0;p.detach=26;
    p.vy=p.jumps<maxJumps?10:0;
    if(p.vy)p.jumps++;
    p.vx=p.nx*10;p.vz=p.nz*10;p.ground=false;
  }else if(p.grip){
    const normal=p.nx*input.x+p.nz*input.z;
    const vertical=input.vertical??-normal;
    p.vx=(input.x-p.nx*normal)*6*moveScale;
    p.vz=(input.z-p.nz*normal)*6*moveScale;
    p.vy=vertical*6.2*moveScale+gravity*dt;
    p.flight=p.coyote=0;
    p.ground=false;
  }else if(attached&&!p.dash){
    // Carry over a lip instead of getting caught on the edge.
    p.vy=p.climb>0&&p.vy>0?2.6:0;
    p.vx=-p.nx*4;p.vz=-p.nz*4;
  }
  if(p.climb>0)p.climb--;
  if(!p.ride&&!p.grip && p.buffer>0 && (p.coyote>0 || (input.jump && p.jumps<maxJumps))){
    p.jumps++;p.buffer=p.coyote=p.flight=0; p.vy=11.6; p.ground=false;
  }
  if(p.ride){
    p.ride--;p.buffer=p.coyote=0;p.ground=false;p.jumps=1;
    const angle=input.pitch??0;
    if(!p.dash){
      p.vx=input.x*mount.speed*moveScale*Math.cos(angle);
      p.vz=input.z*mount.speed*moveScale*Math.cos(angle);
    }
    const up=(input.vertical?10:mount.speed*Math.sin(angle))*moveScale;
    p.vy=Math.min(up,(18-p.y)/dt)+gravity*dt;
  }else if(!p.dash&&!p.grip) {
    const speed=(input.rush?16:10.5)*moveScale;
    if(p.flight>0){
      // No input follows the launch arc. Strafe to adjust the landing.
      p.vx+=input.x*dt*4; p.vz+=input.z*dt*4;
    }else{
      const k=1-Math.exp(-dt*(p.ground?22:(input.x||input.z?4.6:.48)));
      p.vx+=(input.x*speed-p.vx)*k; p.vz+=(input.z*speed-p.vz)*k;
    }
  }
  if(p.blast){
    p.blast--;p.vx=p.bx;p.vz=p.bz;p.vy=p.by+gravity*dt;
    if(p.by>0)p.ground=false;
  }
  slide(p,'x',p.vx*dt,near); slide(p,'z',p.vz*dt,near);
  p.vy-=gravity*dt;
  if(p.dash && (--p.dash===0 || (!p.vx&&!p.vz))){p.dash=0;p.vx=p.vz=0}
  let y=p.y+p.vy*dt;
  const wasGround=p.ground;
  p.ground=false;
  for(const b of near){
    if(!over(p,b)) continue;
    if(b.base>=p.y+height-eps && y+height>b.base){
      y=b.base-height; p.vy=0;
    }
  }
  let floor=-Infinity;
  for(const b of near) if(b.top<=p.y+eps && over(p,b)) floor=Math.max(floor,b.top);
  if(p.vy<=0 && (floor>=y || (wasGround && p.y-floor<.29))){
    if(floor<y) p.stepOffset+=p.y-floor;
    y=floor; p.vy=0; p.ground=true; p.flight=0;p.jumps=0;
  }
  p.y=y;
  if(p.slideTicks)p.slideTicks=p.dash;
  if(!p.blast&&(p.bx||p.bz||p.by)){
    p.vx=p.vz=0;p.vy=Math.max(0,p.vy*.62);p.bx=p.by=p.bz=0;
  }
  if(!p.ride&&p.ground && p.y===0){
    for(const pad of launchPads){
      if(Math.hypot(p.x-pad.x,p.z-pad.z)>1.25) continue;
      const time=1.21;
      p.vy=pad.height/time+gravity*(time+dt)*.5;
      p.vx=(pad.tx-p.x)/time; p.vz=(pad.tz-p.z)/time;
      p.flight=time+.03; p.boost=.7; p.dash=p.coyote=p.buffer=0; p.ground=false;p.jumps=1;
      break;
    }
  }
}
