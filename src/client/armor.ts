import type {Arena} from './arena.ts';
import type {Combat} from './combat.ts';

export const armorMax=10,armorDelay=40;
export function armorDrops(map:Arena){
  const spots=[];
  for(const s of [-1,1]){
    for(const [x,y,z,style] of [
      [-42.5,6.4,0,0],[-24,6.4,24.5,1],[0,4.5,26,2],
      [-43,map==='faro'?4.8:5.6,-23,1],[-6.3,0,1.8,0]
    ]){
      spots.push({x:x*s,y,z:z*s,style,ready:0});
    }
  }
  return spots;
}
export function collectArmor(drops:ReturnType<typeof armorDrops>,p:{x:number,y:number,z:number},c:Combat,time:number){
  if(c.armor>=armorMax||!c.player)return -1;
  const i=drops.findIndex(d=>time>=d.ready&&p.y>=d.y-.1&&p.y<d.y+1.5&&Math.hypot(d.x-p.x,d.z-p.z)<.94);
  if(i>=0){drops[i].ready=time+armorDelay;c.armor=armorMax}
  return i;
}
