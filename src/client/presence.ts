import type {Player} from './motion.ts';
export const soundBits={step:1,jump:2,land:4,dash:8,climb:16,mount:32,pad:64,wing:128,scope:256};
export type MovementSound=keyof typeof soundBits;
export type Cue=MovementSound|'hook'|'claw'|'ram'|'reload'|'hit'|'pickup'|'catch'|'hurt'|'dodge'|'rush'|'cat'|'guard'|'lower'|'bomb'|'shock'|'pop'|'salmon'|'slap';
export function footsteps(){
  let distance=0,wing=0,bits=0,aimed=false;
  function cue(name:MovementSound){bits|=soundBits[name]}
  return {
    reset(){distance=wing=bits=0;aimed=false},
    tick(p:Player,before:Player,dt:number){
      if(p.dash&&!before.dash)cue('dash');
      if(p.climb&&!before.climb)cue('climb');
      if(p.ride&&!before.ride)cue('mount');
      if(p.ride){
        wing-=dt;
        if(wing<=0){cue('wing');wing=.37}
      }else if(p.boost>before.boost)cue('pad');
      else if(p.jumps>before.jumps&&p.vy>9&&p.buffer===0&&p.flight===0)cue('jump');
      if(p.ground&&!before.ground&&before.vy< -2.5)cue('land');
      if((p.grip||p.ground)&&!p.dash&&!p.ride&&!before.dash){
        const ds=Math.hypot(p.x-before.x,p.z-before.z,p.grip?p.y-before.y:0);
        distance=ds>.001?distance+ds:0;
        if(distance>=(p.grip?1.38:2.34)){cue('step');distance=0}
      }else distance=0;
    },
    read(scope:boolean){
      if(aimed!==scope){cue('scope');aimed=scope}
      const events=bits;bits=0;return events;
    }
  };
}
export function cues(bits:number,play:(name:MovementSound)=>void){
  if(!bits)return;
  for(const name of Object.keys(soundBits) as MovementSound[])if(bits&soundBits[name])play(name);
}
export function presence(p:Player,pitch:number,events:number,scoped:boolean){
  return {ground:p.ground,vy:p.vy,speed:Math.hypot(p.vx,p.vz),dash:p.dash>0,climb:p.climb>0,grip:p.grip,pitch,events,scoped};
}
export type Presence=ReturnType<typeof presence>;
export function readPresence(d:Partial<Presence>,cat:boolean):Presence{
  const bound=(v:unknown,max:number)=>typeof v==='number'&&Number.isFinite(v)?Math.max(-max,Math.min(max,v)):0;
  return {ground:d.ground!==false,vy:bound(d.vy,45),dash:d.dash===true,climb:cat&&d.climb===true,
    grip:cat&&d.grip===true,speed:Math.max(0,bound(d.speed,40)),pitch:bound(d.pitch,1.54),
    events:typeof d.events==='number'?d.events&511:0,scoped:d.scoped===true};
}
