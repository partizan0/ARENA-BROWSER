import assert from 'node:assert/strict';
import * as T from 'three';
import {practice} from '../src/client/practice.ts';
import {loadout} from '../src/client/combat.ts';
import {createPlayer,move,embedded,climbCooldown,climbTicks,dashTicks,tick} from '../src/client/motion.ts';
import {solids} from '../src/client/arena.ts';
import {claw} from '../src/client/characters.ts';
import {footsteps,cues,readPresence} from '../src/client/presence.ts';

function advance(p,n,input){
  for(let i=0;i<n;i++){
    move(p,{x:0,z:0,jump:false,dash:false,...input});
    assert.equal(embedded(p).length,0,JSON.stringify(p));
  }
}
const player=(x,y,z)=>({...createPlayer(),x,y,z});
{
  const p=player(-25,6.4,10),gait=footsteps(),heard=[];
  function play(n,keys={}){
    for(let j=0;j<n;j++){
      const before={...p};
      advance(p,1,keys);gait.tick(p,before,tick);
      cues(gait.read(false),cue=>heard.push(cue));
    }
  }
  play(60);assert.deepEqual(heard,[]);
  play(49,{x:1});assert.ok(heard.includes('step'));heard.length=0;
  play(1,{jump:true,acrobatic:true});play(20);
  play(1,{jump:true,acrobatic:true});play(26);
  assert.deepEqual(heard,['jump','jump']);
  play(250);assert.ok(heard.includes('land'));
  play(1,{dash:true,x:1});assert.ok(heard.includes('dash'));
  assert.equal(readPresence({pitch:200,grip:true},false).grip,false);
  assert.equal(readPresence({pitch:200},false).pitch,1.54);
}
for(let i=0;i<16;i++){
  const p=player(0,13,0),x=Math.cos(i*Math.PI/8),z=Math.sin(i*Math.PI/8);
  advance(p,1,{dash:true,x,z});
  advance(p,dashTicks-1,{});
  assert.ok(Math.abs(Math.hypot(p.x,p.z)-7)<1e-7);
  advance(p,12,{dash:true,x,z});
  assert.equal(p.dash,0);
}
const q=player(-17,0,-4);
advance(q,1,{dash:true,x:-1});
advance(q,40,{});
assert.equal(q.x,-19.63);
advance(q,1,{climb:true,x:-1});
advance(q,35,{x:-1});
assert.ok(q.grip && q.y>1);
const y=q.y;
advance(q,30,{});
assert.equal(q.y,y);
advance(q,12,{x:1,vertical:-1});
assert.ok(q.y<y);
advance(q,137,{x:-1});
assert.equal(q.y,6.4);
assert.ok(q.x<-20);
const clock=player(0,0,0);
advance(clock,1,{climb:true});
advance(clock,climbTicks-2,{});
assert.equal(clock.climb,1);
advance(clock,1,{climb:true});
assert.equal(clock.climb,0);
advance(clock,climbCooldown-climbTicks,{climb:true});
assert.equal(clock.climb,0);
advance(clock,1,{climb:true});
assert.ok(clock.climb>0);
assert.equal(tick*climbTicks,5);
assert.equal(tick*climbCooldown,30);
assert.equal(claw.cooldown,35);
const runner=player(0,0,0);
advance(runner,1,{x:1,dash:true});
advance(runner,599,{x:-1,dash:true});
assert.equal(runner.cool,1);
advance(runner,1,{x:1,dash:true});
assert.equal(runner.cool,600);
for(const count of [1,2,3]){
  const jumper=player(-25,6.4,10);
  const key={acrobatic:count>1,jump:true};
  for(let k=1;k<=count;k++){
    advance(jumper,1,{...key,climb:count===3&&k===1});
    assert.ok(jumper.vy>11 && jumper.jumps===k);
    advance(jumper,50,{});
  }
  const before=jumper.vy;
  advance(jumper,1,key);
  assert.ok(jumper.vy<before);
  advance(jumper,220,{});
  assert.ok(jumper.ground && jumper.jumps===0);
}
const cat=player(-25,6.4,10);
const air={acrobatic:true,jump:true};
advance(cat,1,air);advance(cat,30,{});advance(cat,1,air);
advance(cat,32,{});advance(cat,1,{...air,climb:true});
assert.equal(cat.jumps,3);
cat.climb=1;
advance(cat,1,{});advance(cat,1,air);
assert.equal(cat.jumps,3);
const expired=player(-25,6.4,10);
advance(expired,1,{climb:true});advance(expired,510,{});
advance(expired,1,air);advance(expired,50,{});advance(expired,1,air);
advance(expired,40,{});advance(expired,1,air);
assert.ok(!expired.climb && expired.jumps===2 && expired.vy<4);
console.log('OK: dash 7 m / 5 s, claw 35 s, climb 5 s / 30 s, jump budgets, activation, expiry and landing.');

const walls=solids.map(b=>new T.Box3(new T.Vector3(b.x-b.w/2,b.base,b.z-b.d/2),new T.Vector3(b.x+b.w/2,b.top,b.z+b.d/2)));
for(const side of [0,1]){
  const c=loadout(),d=practice(new T.Scene(),c,walls);
  d.place(true,side);
  const start=d.position.clone(),origin=start.clone();origin.x+=side?-2:2;
  const dir=start.clone().sub(origin).normalize();
  assert.ok(!d.slash(origin,dir.clone().negate(),0,claw.launch));
  assert.ok(!d.slash(origin.clone().addScaledVector(dir,-5),dir,0,claw.launch));
  assert.ok(d.slash(origin,dir,.1,claw.launch));
  d.update(.3,1.9,origin,true);
  assert.equal(c.player,100);assert.ok(d.stunned);
  assert.deepEqual(d.position,start);
  assert.equal(c.rival,90);
  d.update(.35,tick,origin,true);
  assert.deepEqual(d.position,start);
  assert.equal(c.rival,80);
  d.update(.65,.01,origin,true);
  assert.ok(d.flying&&!d.stunned);
  for(let i=1;i<=180;i++){
    d.update(.65+i*tick,tick,origin,true);
    assert.ok(!walls.some(b=>b.distanceToPoint(d.position)<.609));
    if(i===30){
      assert.ok(d.position.y>start.y+1);
      assert.ok(d.position.clone().sub(start).dot(dir)>1);
    }
  }
  assert.ok(!d.flying);
  const obstacle=new T.Box3().setFromCenterAndSize(start.clone().lerp(origin,.5),new T.Vector3(.1,1,1));
  const blocked=practice(new T.Scene(),loadout(),[obstacle]);
  blocked.place(true,side);
  assert.equal(blocked.slash(origin,dir,.1,claw.launch),false);
}
console.log('OK: both claw hits, range, behind target, cover, stun, launch direction, landing on both sides.');
