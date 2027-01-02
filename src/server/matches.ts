import {magic,charge,card,nearest,castRope,pull,arm,detonateCards} from '../client/mauri.ts';
import {hippo,useHippo,bounce,checkMines,type EventJ} from '../client/javi.ts';
import {tide} from '../client/tide.ts';
import {exposure} from '../client/lava.ts';
import {melee,inReach} from '../client/salmon.ts';
import {turn} from '../client/playback.ts';
import {suit,activate,protection,launch,stepBombs,trail} from '../client/cadet.ts';
import {track,tracking,hitZones,trace} from '../client/hitbox.ts';
import {WebSocket,WebSocketServer} from 'ws';
import {randomInt} from 'node:crypto';
import * as T from 'three';
import {readPresence} from '../client/presence.ts';
import {armorDrops,collectArmor} from '../client/armor.ts';
import {halfX,halfZ} from '../client/arena.ts';
import {lifts,launcher,rocket,advanceRocket,blastDirection,impulse,type Rocket} from '../client/rockets.ts';
import {damage} from '../client/combat.ts';
import {catches,towTarget} from '../client/grab.ts';
import {chooseArena,solids,pads,spawns,type Arena} from '../client/arena.ts';
import {createPlayer,move,tick,slideCooldown,type Player} from '../client/motion.ts';
import {roster,claw,mount,reach,switchMs,type Character} from '../client/characters.ts';
import {connect,loadout,refill,reload,updateCombat,shotDamage} from '../client/combat.ts';

type Snapshot={seq:number,at:number,revision:number,pos:T.Vector3,pose:ReturnType<typeof tracking>,ride:boolean,small:boolean,guard:boolean};
function movement(){
  return {seq:0,stamp:-1,tokens:12,history:[] as Snapshot[],pending:0};
}
function fighter(ws:WebSocket){
  return {ws,magic:magic(),javi:hippo(),lavaDamage:exposure(),motion:movement(),suit:suit(),pose:tracking(),hero:'cadete' as Character,vote:null as Arena|null,pos:new T.Vector3(),state:loadout(),wins:0,
    hook:null as null|{ray:T.Ray,last:number,length:number,limit:number,caught:number},
    slash:null as null|{start:number,second:boolean,body:Player,steps:number},
    rockets:0,nextMelee:0,revision:0,stun:0,q:0,ride:0,dodge:0,ramUntil:0,poseAt:0};
}
type Fighter=ReturnType<typeof fighter>;
type Duel={stage?:ReturnType<typeof tide>,pair:Fighter[],phase:'pick'|'round'|'break'|'done',round:number,until:number,map:Arena,
  started:number,armor:ReturnType<typeof armorDrops>,tracks:ReturnType<typeof lifts>,walls:T.Box3[],blocks:typeof solids,serial:number,
  flying:{id:number,r:Rocket,target:Fighter,last:number}[]};
const maps=new Map<Arena,T.Box3[]>();
const terrain=new Map<Arena,{blocks:typeof solids,pads:typeof pads}>();
for(const name of ['caldera','faro'] as const){
  chooseArena(name);
  terrain.set(name,{blocks:solids.slice(),pads:pads.slice()});
  maps.set(name,solids.map(b=>new T.Box3(new T.Vector3(b.x-b.w/2,b.base,b.z-b.d/2),new T.Vector3(b.x+b.w/2,b.top,b.z+b.d/2))));
}
function send(p:Fighter,data:object){
  if(p.ws.readyState===WebSocket.OPEN)p.ws.send(JSON.stringify(data));
}
function both(m:Duel,data:object){for(const player of m.pair)send(player,data)}
function impact(m:Duel,p:Fighter,critical=false){
  both(m,{type:'impact',owner:m.pair.indexOf(p),critical,combo:p.state.combo});
}
function vitals(m:Duel){
  both(m,{type:'hp',hp:m.pair.map(f=>f.state.player),armor:m.pair.map(f=>f.state.armor)});
}
function vec(a:unknown):a is number[]{
  return Array.isArray(a)&&a.length===3&&a.every(x=>Number.isFinite(x)&&Math.abs(x)<100);
}
export function matches(wss:WebSocketServer,roundMs=600000,pauseMs=switchMs){
  const rooms=new Map<string,Fighter>(),active=new Map<Fighter,Duel>();
  let waiting:Fighter|undefined;
  function pair(a:Fighter,b:Fighter){
    const m:Duel={pair:[a,b],phase:'pick',round:0,until:Date.now()+90000,map:'faro',
      started:0,armor:[],tracks:[],walls:[],blocks:[],serial:0,flying:[]};
    for(const p of m.pair)active.set(p,m);
    both(m,{type:'pick'});
  }
  function start(m:Duel){
    m.phase='round';m.round++;m.until=Date.now()+roundMs;
    m.started=(m.until-roundMs)*.001;m.tracks=lifts(m.map);m.flying=[];
    m.armor=armorDrops(m.map);
    m.stage=tide(m.map,terrain.get(m.map)!.blocks,maps.get(m.map)!);
    m.walls=m.stage.walls.concat(m.tracks.map(l=>l.box));
    m.blocks=m.stage.blocks.concat(m.tracks.map(l=>l.block));
    m.pair.forEach((p,i)=>{
      const side=(i+m.round-1)%2,s=spawns[side];
      p.pos.set(s.x,s.y,s.z);
      p.lavaDamage=exposure();
      p.magic=magic();p.javi=hippo();p.suit=suit();p.pose=tracking();p.motion=movement();p.hook=null;p.revision=0;
      p.rockets=p.nextMelee=0;
      p.state=loadout(p.hero==='tocon',p.hero==='anarcogato',p.hero==='javi',p.hero==='mauri');
      p.slash=null;p.q=p.ride=p.stun=p.ramUntil=p.dodge=p.poseAt=0;
      send(p,{type:'round',index:i,side,heroes:m.pair.map(a=>a.hero),map:m.map,round:m.round,score:m.pair.map(a=>a.wins),ms:roundMs});
    });
  }
  function finish(m:Duel){
    if(m.phase!=='round')return;
    const hp=m.pair.map(p=>p.state.player);
    const winner=hp[0]===hp[1]?-1:hp[0]>hp[1]?0:1;
    if(winner>=0)m.pair[winner].wins++;
    m.phase=m.round===5?'done':'break';m.until=Date.now()+pauseMs;
    both(m,{type:'result',winner,hp,round:m.round,score:m.pair.map(p=>p.wins),final:m.phase==='done',switchMs:m.phase==='done'?0:pauseMs});
    if(m.phase==='done')for(const p of m.pair)active.delete(p);
  }
  function leave(p:Fighter){
    if(waiting===p)waiting=undefined;
    for(const [code,host] of rooms)if(host===p)rooms.delete(code);
    const m=active.get(p);
    if(m)for(const other of m.pair){
      active.delete(other);
      if(p!==other)send(other,{type:'exit',message:'El rival se desconectó.'});
    }
  }
  function advanceHook(m:Duel,p:Fighter,rival:Fighter,now:number){
    const h=p.hook;
    if(!h)return;
    const walls=m.walls,dt=now-h.last;
    h.last=now;
    if(!h.caught){
      const from=h.length;
      h.length=Math.min(h.limit,from+dt*reach.speed);
      if(!catches(h.ray,from,h.length,rival.pos,walls,true,now<rival.suit.cat)){
        if(h.length>=h.limit)p.hook=null;
        return;
      }
      h.caught=now;rival.hook=null;rival.ramUntil=0;rival.revision++;
      p.state.rival=rival.state.player;
      connect(p.state,now,'skill',0);
      impact(m,p);
    }
    const done=now-h.caught>1.4||towTarget(rival.pos,p.pos,now===h.caught?0:dt,walls,true);
    rival.stun=now+.4;
    const pos=rival.pos.toArray();
    send(rival,{type:'drag',pos,done,revision:rival.revision});
    send(p,{type:'grip',pos,done});
    if(done)p.hook=null;
  }
  function advanceSlash(m:Duel,p:Fighter,rival:Fighter,now:number){
    const s=p.slash;
    if(!s||m.phase!=='round')return;
    const age=now-s.start;
    if(!s.second&&age>=claw.interval){
      s.second=true;
      p.state.rival=rival.state.player;
      connect(p.state,now,'skill',claw.damage*guard(rival,now,p.pos),'claw:'+s.start,rival.state);
      send(rival,{type:'scratch',index:1});
      vitals(m);
      if(!rival.state.player)return finish(m);
    }
    const flight=age-(claw.launch-claw.first);
    if(flight<0)return;
    const body=s.body,arena=terrain.get(m.map)!;
    // Simulate the initial arc even if the victim's tab is in the background.
    while((s.steps+1)*tick<=Math.min(.6,flight)){
      move(body,{x:0,z:0,jump:false,dash:false},m.blocks,arena.pads);
      s.steps++;
      if(body.ground)break;
    }
    rival.pos.set(body.x,body.y,body.z);
    const pos=rival.pos.toArray(),done=flight>=.6||body.ground;
    send(p,{type:'clawPose',pos});
    send(rival,{type:'drag',claw:true,pos,done,revision:rival.revision,
      velocity:[body.vx,body.vy,body.vz],flight:body.flight,jumps:body.jumps,ground:body.ground});
    if(done)p.slash=null;
  }
  function zonesFor(p:Fighter,t:number){
    return hitZones(p.hero,p.pos,p.pose,t,t<p.ramUntil,!!p.javi.left||t<p.suit.cat,t<p.suit.guard);
  }
  // Clients identify two adjacent server samples, never a position or hit result.
  function viewedZones(p:Fighter,t:number,view:unknown){
    const history=p.motion.history;
    if(typeof view!=='number'||!Number.isFinite(view)||view<1||view>p.motion.seq)return zonesFor(p,t);
    const i=history.length-1-(p.motion.seq-Math.floor(view));
    const a=history[i],b=history[i+1]??a;
    if(!a||a.revision!==p.revision||t-a.at>.22||b.at-a.at>.22)return zonesFor(p,t);
    const f=view-a.seq,near=f<.5?a:b;
    const pose={...near.pose,yaw:turn(a.pose.yaw,b.pose.yaw,f),phase:T.MathUtils.lerp(a.pose.phase,b.pose.phase,f)};
    return hitZones(p.hero,a.pos.clone().lerp(b.pos,f),pose,near.at,near.ride,near.small,near.guard);
  }
  function guard(v:Fighter,t:number,src:T.Vector3){
    return protection(v.suit,t,v.pose.yaw,src,v.pos);
  }
  function advanceSuit(m:Duel,p:Fighter,v:Fighter,t:number){
    const s=p.suit;
    if(!p.state.bow||(!s.bombs.length&&t>=s.rush))return;
    const target=v.pos.clone();target.y+=t<v.suit.cat?.34:.91;
    function strike(base:number,source:T.Vector3){
      connect(p.state,t,'skill',base*guard(v,t,source),undefined,v.state);
      vitals(m);impact(m,p);
    }
    if(trail(s,t,p.pos,target,m.walls)){
      v.stun=t+3;v.ramUntil=0;v.hook=null;
      send(v,{type:'force',seconds:3});send(p,{type:'gesture',name:'shock'});send(v,{type:'shock'});strike(3,p.pos);
    }
    if(s.bombs.length){
      stepBombs(s,t,m.walls,target,(pos,hit,src)=>{
        if(hit)strike(6,src);
        both(m,{type:'pop',pos:pos.toArray()});
      },zonesFor(v,t));
    }
    both(m,{type:'particles',owner:m.pair.indexOf(p),bombs:s.bombs.map(b=>b.pos.toArray()),spent:s.spent});
    if(!v.state.player)finish(m);
  }
  function hippoEvent(m:Duel,p:Fighter,v:Fighter,e:EventJ,t:number,amount=0){
    both(m,{type:'hippo',owner:m.pair.indexOf(p),...e});
    if(!amount)return;
    connect(p.state,t,'skill',amount*guard(v,t,new T.Vector3().fromArray(e.pos)),undefined,v.state);
    vitals(m);impact(m,p);
    if(!v.state.player)finish(m);
  }
  function spell(m:Duel,p:Fighter,event:object){
    both(m,{type:'magic',owner:m.pair.indexOf(p),...event});
  }
  function advanceMagic(m:Duel,p:Fighter,v:Fighter,t:number){
    const s=p.magic;
    if(s.bound){
      const done=pull(s,t,m.walls,v.pos,true),pos=v.pos.toArray();
      send(v,{type:'drag',rope:true,done,pos,revision:v.revision});
      send(p,{type:'clawPose',pos});
      if(done)spell(m,p,{act:'release'});
    }
    if(s.fuses.length){
      const center=v.pos.clone();center.y+=t<v.suit.cat?.34:v.javi.left?.56:.92;
      detonateCards(s,t,m.walls,v.pos,center,(id,pos,hit)=>{
        if(m.phase!=='round')return;
        spell(m,p,{act:'explode',id,pos:pos.toArray()});
        if(!hit)return;
        damage(v.state,'player',5*guard(v,t,pos),false);
        vitals(m);impact(m,p);
        if(!v.state.player)finish(m);
      });
    }
  }
  function advanceWeapons(m:Duel,now:number){
    const time=now-m.started;
    m.stage?.update(time);
    for(const l of m.tracks)l.move(time);
    for(const p of m.pair){
      if(p.state.cards)advanceMagic(m,p,m.pair[0]===p?m.pair[1]:m.pair[0],now);
      if(m.phase!=='round')return;
      if(!p.state.banana)continue;
      const v=m.pair[0]===p?m.pair[1]:m.pair[0];
      if(p.javi.left&&now>=p.javi.until){
        p.javi.left=0;
        hippoEvent(m,p,v,{act:'end',pos:p.pos.toArray()},now);
      }
      checkMines(p.javi,now,m.walls,v.pos,(e,hit)=>{
        if(m.phase==='round')hippoEvent(m,p,v,e,now,hit?7:0);
      });
      if(m.phase!=='round')return;
    }
    for(let i=m.flying.length-1;i>=0;i--){
      const f=m.flying[i],{r,target,id}=f;
      const result=advanceRocket(r,now-f.last,m.walls,target.pos,false,
        zonesFor(target,now));
      f.last=now;
      both(m,{type:'missile',id,pos:r.pos.toArray(),dir:r.dir.toArray(),result});
      if(!result)continue;
      m.flying.splice(i,1);
      let damaged=false;
      for(const victim of m.pair){
        const dir=result==='floor'?blastDirection(r.pos,victim.pos,m.walls):
          result==='hit'&&victim===target?r.dir:null;
        if(!dir)continue;
        damage(victim.state,'player',launcher.damage*guard(victim,now,result==='floor'?r.pos:r.pos.clone().sub(dir)));
        victim.ramUntil=0;damaged=true;
        send(victim,{type:'push',velocity:impulse(dir).toArray()});
      }
      if(damaged){
        vitals(m);
        if(m.pair.some(p=>!p.state.player))return finish(m);
      }
    }
  }
  const timer=setInterval(()=>{
    const now=Date.now();
    for(const m of new Set(active.values())){
      if(m.phase==='round'&&now<m.until){
        const [a,b]=m.pair;
        if(m.map==='caldera'){
          let burned=false;
          for(const player of m.pair){
            const loss=player.lavaDamage(now*.001-m.started,player.pos);
            if(!loss)continue;
            player.state.player=Math.max(0,player.state.player-loss);
            burned=true;
          }
          if(burned){
            vitals(m);
            if(!a.state.player||!b.state.player){finish(m);continue}
          }
        }
        advanceSuit(m,a,b,now*.001);
        if(m.phase==='round')advanceSuit(m,b,a,now*.001);
        if(m.phase!=='round')continue;
        advanceWeapons(m,now*.001);
        if(m.phase!=='round')continue;
        advanceHook(m,a,b,now*.001);advanceHook(m,b,a,now*.001);
        advanceSlash(m,a,b,now*.001);advanceSlash(m,b,a,now*.001);
      }
      if(now>=m.until){
        if(m.phase==='round')finish(m);
        else if(m.phase==='break')start(m);
        else if(m.phase==='pick'){
          both(m,{type:'exit',message:'Se agotó el tiempo de selección.'});
          for(const p of m.pair)active.delete(p);
        }
      }
    }
  },20);
  const alive=new WeakSet<WebSocket>();
  const pulse=setInterval(()=>{
    for(const ws of wss.clients){
      if(!alive.has(ws))ws.terminate();
      else {alive.delete(ws);ws.ping()}
    }
  },25000);
  timer.unref();pulse.unref();
  wss.once('close',()=>{clearInterval(timer);clearInterval(pulse)});
  wss.on('connection',ws=>{
    const p=fighter(ws);
    alive.add(ws);ws.on('pong',()=>alive.add(ws));
    ws.on('close',()=>leave(p));ws.on('error',()=>ws.terminate());
    let entered=false;
    ws.on('message',raw=>{
      let d;
      try{d=JSON.parse(raw.toString())}catch{return}
      if(!d||typeof d.type!=='string')return;
      const m=active.get(p);
      if(!m){
        if(entered)return;
        entered=true;
        if(d.type==='queue'){
          if(waiting&&waiting.ws.readyState===WebSocket.OPEN){pair(waiting,p);waiting=undefined}
          else {waiting=p;send(p,{type:'waiting'})}
        }else if(d.type==='create'){
          const abc='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
          let code='';
          do{code=Array.from({length:7},()=>abc[randomInt(abc.length)]).join('')}while(rooms.has(code));
          rooms.set(code,p);send(p,{type:'private',code});
        }else if(d.type==='join'){
          const host=rooms.get(d.code);
          if(!host||host.ws.readyState!==WebSocket.OPEN)return send(p,{type:'exit',message:'Código incorrecto o sala ocupada.'});
          rooms.delete(d.code);pair(host,p);
        }
        return;
      }
      if(m.phase==='pick'){
        if(d.type!=='choose'||p.vote||typeof d.hero!=='string'||!Object.hasOwn(roster,d.hero)||!['caldera','faro'].includes(d.map))return;
        p.hero=d.hero;p.vote=d.map;
        if(m.pair.every(f=>f.vote)){
          m.map=m.pair[randomInt(2)].vote!;start(m);
        }
        return;
      }
      if(m.phase==='break'){
        if(d.type==='switchHero'&&d.round===m.round&&Date.now()<m.until&&
           typeof d.hero==='string'&&Object.hasOwn(roster,d.hero))p.hero=d.hero;
        return;
      }
      if(m.phase!=='round'||d.round!==m.round)return;
      if(Date.now()>=m.until)return finish(m);
      const rival=m.pair[0]===p?m.pair[1]:m.pair[0],now=Date.now()*.001;
      if(d.type==='syncMap'&&Number.isFinite(d.sent)){
        send(p,{type:'mapClock',sent:d.sent,elapsed:now-m.started});return;
      }
      const walls=m.walls;
      if(d.type==='pose'&&vec(d.pos)&&Number.isFinite(d.yaw)){
        if(rival.magic.bound||rival.slash||rival.hook?.caught||(d.revision??0)!==p.revision)return;
        const [x,y,z]=d.pos;
        if(Math.abs(x)>halfX||Math.abs(z)>halfZ||y<0||y>42)return;
        const motion=p.motion;
        // Bursty TCP delivery is normal. Rate-limit over time, not between arrivals.
        const gap=Math.max(0,now-p.poseAt);
        const tokens=Math.min(12,motion.tokens+gap*60);
        if(tokens<1)return;
        const stamp=typeof d.stamp==='number'&&Number.isFinite(d.stamp)&&d.stamp>=0?d.stamp:
          (motion.stamp<0?0:motion.stamp+Math.max(gap,.001));
        if(stamp<=motion.stamp)return;
        const dt=motion.stamp<0?0:stamp-motion.stamp;
        motion.tokens=tokens-1;motion.stamp=stamp;
        const frame=readPresence(d,p.state.cat);
        if(p.state.cards)frame.dash=frame.dash&&frame.ground&&now<p.magic.slide-slideCooldown+.57;
        track(p.pose,frame,d.yaw,new T.Vector3(x,y,z).sub(p.pos),dt,now);
        p.poseAt=now;p.pos.set(x,y,z);
        const time=now-m.started;
        const spot=collectArmor(m.armor,p.pos,p.state,time);
        if(spot>=0){
          both(m,{type:'armor',spot,owner:m.pair.indexOf(p),ready:m.armor[spot].ready});
          vitals(m);
        }
        if(!p.rockets)for(const [index,l] of m.tracks.entries()){
          if(!l.touch(p.pos,time))continue;
          l.ready=time+launcher.respawn;p.rockets=launcher.ammo;
          both(m,{type:'pickup',track:index,owner:m.pair.indexOf(p),ready:l.ready});
          break;
        }
        motion.pending|=p.pose.frame.events;
        if(rival.ws.bufferedAmount>4096)return;
        const seq=++motion.seq,ride=now<p.ramUntil;
        motion.history.push({seq,at:now,revision:p.revision,pos:p.pos.clone(),pose:{...p.pose},
          ride,small:!!p.javi.left||now<p.suit.cat,guard:now<p.suit.guard});
        if(motion.history.length>24)motion.history.shift();
        send(rival,{type:'pose',seq,stamp,pos:d.pos,yaw:d.yaw,ride,phase:p.pose.phase,...p.pose.frame,events:motion.pending});
        motion.pending=0;return;
      }
      if(rival.magic.bound)return;
      if(p.javi.left){
        if(d.type==='bounce'&&vec(d.pos)){
          const pos=new T.Vector3().fromArray(d.pos);
          const lowCeiling=walls.some(b=>b.min.y>=pos.y+1.79&&b.min.y<pos.y+2.45&&b.distanceToPoint(pos.clone().setY(b.min.y))<.4);
          if(!lowCeiling&&now-p.javi.lastBounce<.1)return;
          if(pos.distanceTo(p.pos)>2||!walls.some(b=>Math.abs(b.max.y-pos.y)<.32&&b.distanceToPoint(pos)<.42))return;
          const center=rival.pos.clone();center.y+=now<rival.suit.cat?.34:rival.javi.left?.56:.9;
          p.javi.lastBounce=now;
          const e=bounce(p.javi,pos,center,walls);
          hippoEvent(m,p,rival,e,now,e.hit?5:0);
        }
        return;
      }
      if(d.type==='suit'&&p.state.bow){
        if(d.key!=='lower'&&(now<p.stun||rival.slash||rival.hook?.caught))return;
        if(activate(p.suit,d.key,now))send(rival,{type:'suit',key:d.key});
        return;
      }
      if(now<p.stun||rival.slash||rival.hook?.caught||p.hook||(d.type==='rocket'&&now<p.suit.cat)){
        if(d.type==='rocket'&&p.rockets)send(p,{type:'deniedRocket',shot:d.shot});
        return;
      }
      const state=p.state,eye=p.pos.clone();eye.y+=now<p.suit.cat?.44:p.state.cards&&p.pose.frame.dash?1.04:1.62;
      const center=rival.pos.clone();center.y+=now<rival.suit.cat?.34:.94;
      const delta=center.clone().sub(eye),distance=delta.length();
      const point=new T.Vector3();
      function visible(ray:T.Ray,limit:number){
        return !walls.some(box=>ray.intersectBox(box,point)&&eye.distanceTo(point)<limit);
      }
      function hit(base:number,skill=false,id?:string){
        state.rival=rival.state.player;
        connect(state,now,skill?'skill':'shot',base*guard(rival,now,p.pos),id,rival.state);
      }
      if(d.type==='magic'&&state.cards){
        if(d.act==='slide'&&now>=p.magic.slide-.05){p.magic.slide=now+slideCooldown;send(rival,{type:'magic',owner:m.pair.indexOf(p),act:'slide'})}
        if(d.act==='charge'&&charge(p.magic,now))spell(m,p,{act:'charge'});
        if(d.act==='rope'&&vec(d.dir)){
          const dir=new T.Vector3().fromArray(d.dir).normalize();if(!dir.lengthSq())return;
          const ray=new T.Ray(eye,dir);
          const e=castRope(p.magic,now,ray,walls,trace(ray,viewedZones(rival,now,d.view),.06).distance);
          if(!e){send(p,{type:'ropeHint'});return}
          if(e.act==='bind'){
            rival.revision++;rival.hook=null;rival.ramUntil=0;
            if(rival.javi.left){rival.javi.left=0;hippoEvent(m,rival,p,{act:'end',pos:rival.pos.toArray()},now)}
          }
          spell(m,p,{...e,pos:eye.toArray()});
        }
        return;
      }
      if(d.type==='hippo'&&state.banana&&vec(d.dir)){
        const dir=new T.Vector3().fromArray(d.dir).normalize();
        const distance=d.act==='beam'?trace(new T.Ray(eye,dir),viewedZones(rival,now,d.view)).distance:Infinity;
        const e=useHippo(p.javi,now,d.act,p.pos,walls,dir,distance);
        if(!e)return;
        const hit='hit' in e&&e.hit;
        if(hit)send(rival,{type:'repel',dir:dir.toArray()});
        hippoEvent(m,p,rival,e,now,hit?7:0);
        return;
      }
      if(d.type==='melee'){
        if(!vec(d.dir)||now<p.nextMelee)return;
        const dir=new T.Vector3().fromArray(d.dir).normalize();
        if(!dir.lengthSq())return;
        p.nextMelee=now+melee.cooldown;
        send(rival,{type:'gesture',name:'salmon'});
        if(!inReach(eye,dir,center,walls))return;
        hit(melee.damage,true);
        rival.stun=Math.max(rival.stun,now+melee.stun);rival.ramUntil=0;
        send(rival,{type:'force',seconds:melee.stun});
        both(m,{type:'slap',pos:center.toArray()});
        vitals(m);impact(m,p);
        if(!rival.state.player)finish(m);
        return;
      }
      if(d.type==='skill'&&state.triple&&vec(d.dir)&&now>=p.q){
        const dir=new T.Vector3().fromArray(d.dir).normalize();
        if(!dir.lengthSq())return;
        const ray=new T.Ray(eye,dir);
        let limit=reach.range;
        for(const box of walls)if(ray.intersectBox(box,point))limit=Math.min(limit,eye.distanceTo(point));
        p.q=now+reach.cooldown-.1;
        p.hook={ray,last:now,length:0,limit,caught:0};
        send(rival,{type:'gesture',name:'hook',dir:dir.toArray(),limit});
        return;
      }
      if(now<p.suit.cat){
        if(d.type==='bomb'&&vec(d.dir)&&launch(p.suit,now,eye,new T.Vector3().fromArray(d.dir)))
          send(rival,{type:'flash',weapon:'bomb',dir:d.dir});
        return;
      }
      if(d.type==='rocket'){
        if(!p.rockets||!vec(d.dir))return;
        const dir=new T.Vector3().fromArray(d.dir);
        if(dir.lengthSq()<.001)return;
        p.rockets--;
        m.flying.push({id:++m.serial,r:rocket(eye,dir),target:rival,last:now});
        send(p,{type:'launched',ammo:p.rockets,id:m.serial,shot:d.shot});
        send(rival,{type:'flash',weapon:'rocket',empty:p.rockets===0,dir:dir.normalize().toArray()});return;
      }
      if(p.rockets&&(d.type==='fire'||d.type==='reload'))return;
      if(d.type==='reload'){
        updateCombat(state,now,false);
        const was=state.ready;
        reload(state,now);
        if(!was&&state.ready)send(rival,{type:'gesture',name:'reload'});
        return;
      }
      if(d.type==='step'&&state.triple&&now>=p.dodge){
        p.dodge=now+2.95;refill(state);send(rival,{type:'gesture',name:'step'});return;
      }
      if(d.type==='ride'&&state.triple&&now>=p.ride){
        p.ride=now+mount.cooldown-.05;p.ramUntil=now+mount.duration+.12;return;
      }
      if(d.type==='stop'){p.ramUntil=0;return}
      let critical=false;
      if(d.type==='fire'){
        const scoped=d.scoped===true;
        if(!Array.isArray(d.dirs)||d.dirs.length!==(state.triple?9:1)||!d.dirs.every(vec))return;
        // Allow for packet jitter without accelerating the automatic clock.
        const shotAt=Math.max(now,Math.min(now+.065,Math.max(state.next,state.ready)));
        if(!updateCombat(state,shotAt,true,scoped))return;
        if(state.cards){
          const dir=new T.Vector3().fromArray(d.dirs[0]).normalize();
          const ray=new T.Ray(eye,dir),surface=nearest(ray,walls);
          const zone=trace(ray,viewedZones(rival,now,d.view));
          const direct=zone.distance<surface.distance;
          const end=direct?ray.at(zone.distance,point):surface.point;
          const wall=direct?-1:surface.wall,energized=card(p.magic);
          const id=energized&&(direct||wall>=0)?arm(p.magic,now,ray,end,walls,wall,rival.pos):0;
          spell(m,p,{act:'card',pos:eye.toArray(),end:end.toArray(),wall,id,energized,left:p.magic.charged,reload:!!state.ready});
          if(direct){
            hit(zone.head?5:3);vitals(m);impact(m,p,zone.head);
            if(!rival.state.player)finish(m);
          }
          return;
        }
        send(rival,{type:'flash',weapon:state.banana?'banana':state.bow?'bow':state.triple?'shotgun':scoped?'sniper':'rifle',dir:d.dirs[0],reload:!!state.ready});
        const zones=viewedZones(rival,now,d.view);
        let total=0;
        for(const a of d.dirs){
          const ray=new T.Ray(eye,new T.Vector3().fromArray(a).normalize());
          const {distance,head}=trace(ray,zones);
          if(distance<110&&visible(ray,distance)){
            critical ||= head;total+=(state.banana||state.bow)&&!head?3:shotDamage(head,state.cat&&scoped);
          }
        }
        if(!total)return;
        hit(total);
      }else{
        const ray=new T.Ray(eye,delta.clone().normalize());
        if(d.type==='skill'&&state.cat&&vec(d.dir)&&now>=p.q){
          p.q=now+claw.cooldown-.1;
          send(rival,{type:'gesture',name:'claw'});
        }else if(d.type==='skill')return;
        if(!visible(ray,distance))return;
        if(d.type==='ram'&&now<p.ramUntil&&distance<2.55){
          p.ramUntil=0;hit(mount.damage,true);rival.stun=now+mount.stun;
          send(rival,{type:'force',seconds:mount.stun});send(rival,{type:'gesture',name:'ram'});
        }else if(d.type==='skill'&&vec(d.dir)){
          const dir=new T.Vector3().fromArray(d.dir).normalize();
          if(state.cat){
            if(distance>claw.range||dir.dot(delta.normalize())<.55)return;
            hit(claw.damage,true,'claw:'+now);
            rival.hook=null;rival.ramUntil=0;rival.revision++;
            const kick=delta.setY(0);
            if(kick.lengthSq()<1e-6)kick.copy(dir).setY(0);
            kick.normalize().multiplyScalar(claw.speed);
            const body={...createPlayer(),x:rival.pos.x,y:rival.pos.y,z:rival.pos.z,
              ground:false,coyote:0,vx:kick.x,vy:claw.lift,vz:kick.z,flight:.9,jumps:1};
            p.slash={start:now,second:false,body,steps:0};
            send(p,{type:'clawPose',pos:rival.pos.toArray()});
            send(rival,{type:'drag',claw:true,pos:rival.pos.toArray(),done:false,revision:rival.revision});
            send(rival,{type:'scratch',index:0});
          }else return;
        }else return;
      }
      vitals(m);
      impact(m,p,critical);
      if(!rival.state.player)finish(m);
    });
  });
}
