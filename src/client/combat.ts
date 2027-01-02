export const capacity=30, reloadTime=2.05, interval=.1;
export const sniperCost=5, sniperInterval=.95;
export const shotDamage=(head:boolean,catSniper=false)=>catSniper?(head?7:5):(head?5:1);
export const shotgun={capacity:3,interval:.62,pellets:9};
export const bonus=[0,0,2,4,5];
export function loadout(triple=false,cat=!triple,banana=false,cards=false){
  const bow=!cat&&!triple&&!banana&&!cards,size=cards?14:banana?15:bow?10:triple?shotgun.capacity:capacity;
  return {cards,banana,bow,ammo:size,size,triple,cat,attempts:4,next:0, ready:0, player:100, rival:100,armor:0,rivalArmor:0,
    combo:0,until:-1,lastKind:'',lastAction:'',headUntil:-1};
}
export type Combat=ReturnType<typeof loadout>;
export function reload(c:Combat,time:number){
  if(!c.ready && c.ammo<c.size)c.ready=time+reloadTime;
}
export function refill(c:Combat){c.ready=0;c.ammo=c.size;c.attempts=4}
export function connect(c:Combat,t:number,kind:'skill'|'shot',base:number,action=kind+':'+t,victim?:Combat){
  if(c.lastAction!==action){
    if(t>c.until)c.combo=0;
    c.combo=c.combo===0||c.combo===1&&kind===c.lastKind?1:Math.min(4,c.combo+1);
    c.lastKind=kind;c.until=t+3;c.lastAction=action;
  }
  const amount=base*(100+bonus[c.combo])/100;
  if(victim){
    damage(victim,'player',amount,kind==='shot');
    c.rival=victim.player;
  }else damage(c,'rival',amount,kind==='shot');
}
export function pelletPattern(angle:number){
  return Array.from({length:shotgun.pellets},(_,i)=>{
    const a=angle+i*Math.PI/4,r=i===0?0:i%2?.046:.082;
    return {x:r*Math.cos(a),y:r*Math.sin(a)};
  });
}
export function updateCombat(c:Combat,time:number,trigger:boolean,scoped=false){
  if(c.ready && time>=c.ready){
    refill(c);
  }
  if(!trigger || c.ready || c.next>time+1e-7 || !c.player || (scoped&&(!c.cat)))return false;
  const cost=scoped?sniperCost:1;
  if(c.ammo<cost){reload(c,time);return false}
  // Preserve the automatic shot clock across frame rounding.
  c.next=c.cards?time+.24:c.banana?time+.2:c.bow?time+.32:c.triple?time+shotgun.interval:scoped?time+sniperInterval:(c.next>0 && time-c.next<.04?c.next:time)+interval;
  c.ammo-=cost;
  if(scoped&&c.cat)c.attempts--;
  if(!c.ammo||!c.attempts)reload(c,time);
  return true;
}

// A short right click toggles the optic. Holding it scopes until release.
export function triggerControl(){
  let held=false,tap=false,requested=false,queued=false,downAt=-1;
  function cancel(){
    held=tap=requested=queued=false;downAt=-1;
  }
  return {
    get scoped(){return requested},
    cancel,
    rightDown(t:number){
      held=tap=queued=false;
      requested=!requested;
      downAt=requested?t:-1;
    },
    rightUp(t:number){
      if(downAt>=0&&t-downAt>=.24)cancel();
      downAt=-1;
    },
    leftDown(){
      if(requested)queued=true;
      else held=tap=true;
    },
    leftUp(){held=false},
    poll(zoom:number){
      if(requested){
        if(!queued||zoom<.98)return false;
        queued=false;
        return true;
      }
      if(zoom>0)return false;
      const fire=held||tap;
      tap=false;
      return fire;
    }
  };
}
export function damage(c:Combat,who:'player'|'rival',amount:number,shot=true){
  const armor=who==='player'?'armor':'rivalArmor';
  if(c[armor]>0&&amount>0){
    amount*=.9;
    if(shot)c[armor]--;
  }
  c[who]=Math.max(0,Math.round((c[who]-amount)*100)/100);
}
