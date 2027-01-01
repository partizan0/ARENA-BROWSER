import assert from 'node:assert/strict';
import * as T from 'three';
import {chooseArena,solids,spawns,pads} from '../src/client/arena.ts';
import {createPlayer,move,tick,embedded} from '../src/client/motion.ts';
import {loadout,updateCombat,refill,pelletPattern} from '../src/client/combat.ts';
import {practice} from '../src/client/practice.ts';
import {roster} from '../src/client/characters.ts';
const c=loadout(true);
assert.equal(c.ammo,3);
for(let i=0;i<3;i++){
  assert.ok(updateCombat(c,i,true));assert.equal(c.ammo,2-i);
  assert.equal(updateCombat(c,i+.3,true),false);
}
assert.ok(c.ready>2);
refill(c);assert.equal(c.ready,0);assert.equal(c.ammo,3);
assert.equal(pelletPattern(1).length,9);
const initial=solids.length;
function step(p,keys={}){
  move(p,{x:0,z:0,jump:false,dash:false,...keys});
  assert.equal(embedded(p).length,0,JSON.stringify(p));
}
for(const level of ['faro','caldera']){
  chooseArena(level);
  const jumper=createPlayer(),jump={jump:true,acrobatic:roster.tocon.doubleJump};
  for(const count of [1,2]){
    step(jumper,jump);
    assert.ok(jumper.vy>11&&jumper.jumps===count);
    for(let i=0;i<24;i++)step(jumper);
  }
  const before=jumper.vy;
  step(jumper,jump);
  assert.ok(jumper.vy<before&&jumper.jumps===2);
  for(let i=0;i<200;i++)step(jumper);
  assert.ok(jumper.ground&&jumper.jumps===0);
  step(jumper,{mount:true,vertical:1});
  for(let i=0;i<30;i++)step(jumper,{vertical:1});
  jumper.ride=0;
  step(jumper,jump);
  assert.ok(jumper.vy>11&&jumper.jumps===2);
  const boxes=solids.map(b=>new T.Box3(new T.Vector3(b.x-b.w/2,b.base,b.z-b.d/2),new T.Vector3(b.x+b.w/2,b.top,b.z+b.d/2)));
  for(const pad of pads){
    const p={...createPlayer(),x:pad.x,y:0,z:pad.z};
    for(let j=0;j<192;j++)step(p);
    assert.equal(p.y,pad.height,JSON.stringify({pad,p}));
  }
  for(const side of [0,1]){
    const pos=spawns[side];
    const p={...createPlayer(),...pos};
    for(let i=0;i<12;i++)step(p,{dodge:i===0,x:1});
    assert.ok(Math.abs(p.x-pos.x-3)<.00001);
    assert.ok(p.cool>0);
    const eye=new T.Vector3(pos.x,pos.y+1.62,pos.z);
    const dir=new T.Vector3(0,0,-1).applyEuler(new T.Euler(-.22,-1.04+side*Math.PI,0,'YXZ'));
    Object.assign(c,loadout(true));
    const drone=practice(new T.Scene(),c,boxes);drone.place(true,side);
    assert.ok(drone.cast(eye,dir));
    for(let j=0;j<130;j++)drone.update(j*tick,tick,eye,false);
    assert.ok(drone.position.distanceTo(eye)<1.85,level+' hook');
    assert.ok(!drone.extending);
    assert.ok(!boxes.some(b=>b.distanceToPoint(drone.position)<.61));
    for(let i=0;i<9;i++)drone.trace(new T.Ray(eye,dir),5,1.2);
    assert.equal(c.rival,90.82);
    Object.assign(c,loadout(true));drone.place(true,side);
    const flight={...createPlayer(),...pos};
    let collided=false;
    for(let i=0;i<480;i++){
      step(flight,{mount:i===0,x:dir.x/Math.cos(.22),z:dir.z/Math.cos(.22),pitch:-.22});
      if(drone.ram(new T.Vector3(flight.x,flight.y+1.14,flight.z),i*tick)){collided=true;break}
    }
    assert.ok(collided,level+' ram');assert.equal(c.rival,95);
    drone.update(.91,.01,eye,true);assert.ok(drone.stunned);
    drone.update(3,.01,eye,true);assert.ok(!drone.stunned);
    const wall=new T.Box3().setFromCenterAndSize(eye.clone().addScaledVector(dir,4),new T.Vector3(1,5,5));
    const blocked=practice(new T.Scene(),c,[wall]);blocked.place(true,side);blocked.cast(eye,dir);
    for(let j=0;j<150;j++)blocked.update(j*tick,tick,eye,false);
    assert.ok(blocked.position.distanceTo(eye)>12);
    for(let i=0;i<480;i++)step(p,{mount:i===0,x:1,pitch:.7});
    assert.equal(p.ride,0);assert.ok(p.saddle>0);assert.ok(p.y<=18.01);
  }
  console.log('OK',level,'shotgun, dash, flight, ram, stun, pull, walls, jump pads.');
}
chooseArena('faro');assert.equal(solids.length,initial);
