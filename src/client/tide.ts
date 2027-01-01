import {Box3,MathUtils} from 'three';
import {arenaPeriod,type Arena,type Solid} from './arena.ts';
import {over,height,type Player} from './motion.ts';

export const zones=['Puerto neón','Torres de coral','Circuito polar','Cañón solar','Órbita violeta'];
export const period=arenaPeriod,duration=10;
export function phase(time:number){
  const n=Math.floor(Math.max(0,time)/period);
  return {from:Math.max(0,n-1)%zones.length,to:n%zones.length,age:Math.max(0,time)-n*period};
}
export function tide(map:Arena,base:Solid[],bounds:Box3[]){
  const blocks=map==='faro'?base.map(b=>({...b})):base.slice();
  const walls=map==='faro'?bounds.map(b=>b.clone()):bounds.slice();
  const parts:{i:number,x:number,z:number,h:number[],dx:number[],delay:number}[]=[];
  function add(i:number,h:number[],dx=[0,0,0,0,0]){
    const b=blocks[i];
    parts.push({i,x:b.x,z:b.z,h,dx,delay:((Math.abs(b.x)+Math.abs(b.z))%12)*.21});
  }
  if(map==='faro'){
    // Expand existing columns from their fixed underside. Never lower a ceiling.
    blocks.forEach((b,i)=>{
      if(b.kind==='cargo'&&b.base===0){
        // Keep clearance for jump arcs and the rocket lifts.
        if([37,7.8].includes(Math.abs(b.x))){add(i,[b.top,2.7,1.2,3.2,2]);return}
        const east=Math.abs(b.z)>16;
        add(i,[b.top,east?8:2.7,1.2,east?2.8:8.4,5.1]);
      }
      if(b.kind==='bridge'&&b.team&&Math.abs(b.x)!==12.5){
        add(i,[b.top,b.top+3.2,b.top,b.top+5,b.top+1.7]);
      }
      if(b.kind==='cabin'&&Math.abs(b.x)===47)
        add(i,[b.top,14,8.3,12,15]);
    });
    // Pairs share timing and stay inside reserved lanes, away from pads and pickups.
    for(const s of [1,-1]){
      function tower(x:number,z:number,w:number,d:number,h:number[],dx?:number[]){
        const i=blocks.length;
        blocks.push({kind:'deck',x:x*s,z:z*s,w,d,top:h[0],base:0,team:s});
        walls.push(new Box3());add(i,h,dx?.map(v=>s*v));
      }
      tower(-14,8,3.4,3.7,[.04,3.6,1.6,7.8,2.1]);
      tower(-14,12,3.4,3.7,[.04,5.8,1.6,5.1,4.2]);
      tower(-14,16,3.4,3.7,[.04,8.1,1.6,2.5,6.4]);
      tower(-14,-16,3.7,3.6,[.04,7.6,5.1,1.8,9.4]);
      tower(-10,-16,3.7,3.6,[.04,5.1,5.1,3.6,7.3]);
      tower(-14,-20,3.7,3.6,[.04,10,2.7,1.6,6.5]);
      tower(-38,13.65,3.5,3.5,[.04,3.4,6.4,8.3,1.7]);
      tower(-38,17.4,3.5,3.5,[.04,5.6,6.4,10.6,3.4]);
      tower(-38,-13,3.2,3.2,[.04,5.4,2.1,7.4,1.8]);
      tower(-22,-24,3.4,3.4,[.04,7.3,4.6,2.2,9.1]);
      tower(-6,22,3.5,3.3,[.04,2.4,5.1,7.4,2.2]);
      tower(-2,22,3.5,3.3,[.04,5.1,5.1,9.5,4.4]);
      for(let j=0;j<5;j++)tower(-50+4*j,32,3.95,3.6,[.04,1.9*(1+j),6.4,1.9*(5-j),j%2?2:6]);
      // Sliding islands sink to step height before changing lanes.
      tower(-48,-32,6,3.6,[1.8,6.5,4.8,8.4,3.2],[0,9,5,12,1]);
      tower(-48,-8,4,3.2,[1.6,4.2,6.4,2.5,8.6],[0,6,2,5,0]);
    }
  }
  const originalCount=base.length;
  let revision=0,last=-1;
  function update(time:number,p?:Player){
    if(!parts.length)return;
    const {from,to,age}=phase(time);
    const signature=to*period+(from===to?duration:Math.min(age,duration));
    if(signature===last)return;
    last=signature;revision++;
    for(const {i,x,z,h,dx,delay} of parts){
      const b=blocks[i],old=b.top,oldX=b.x;
      const riding=p&&p.ground&&Math.abs(p.y-old)<.015&&over(p,b);
      const slide=dx[from]!==dx[to],u=MathUtils.clamp((age-delay)/(duration-delay),0,1);
      const ease=MathUtils.smootherstep;
      b.top=slide ? .2+(h[from]-.2)*(1-ease(u,0,.35))+(h[to]-.2)*ease(u,.65,1):MathUtils.lerp(h[from],h[to],ease(u,0,1));
      b.x=x+MathUtils.lerp(dx[from],dx[to],ease(u,.35,.65));
      if(i>=originalCount)b.kind=b.top<.29?'step':'deck';
      if(p&&riding&&oldX!==b.x)p.x+=b.x-oldX;
      if(p&&over(p,b)&&p.y+height>b.base+.001){
        if(riding)p.y=b.top;
        else if(p.y<b.top&&(old<=p.y+.02||oldX!==b.x)){p.y=b.top;p.vy=Math.max(0,p.vy)}
      }
      const box=walls[i];
      box.min.set(b.x-b.w/2,b.base,z-b.d/2);box.max.set(b.x+b.w/2,b.top,z+b.d/2);
    }
  }
  update(0);
  return {blocks,walls,parts,update,get revision(){return revision}};
}
