import assert from 'node:assert/strict';
import * as T from 'three';
import {loadout, reload, reloadTime, updateCombat, damage, triggerControl, sniperInterval, shotDamage} from '../src/client/combat.ts';
import {practice} from '../src/client/practice.ts';
import {connect} from '../src/client/combat.ts';
for(const first of ['skill','shot']){
  const chain=loadout();
  connect(chain,1,first,1);
  connect(chain,2,first==='skill'?'shot':'skill',1);
  assert.equal(chain.rival,97.98);
  connect(chain,3,'shot',1);
  assert.equal(chain.rival,96.94);
  connect(chain,4,'shot',5);
  assert.equal(chain.rival,91.69);
  connect(chain,7.1,'shot',1);
  assert.equal(chain.combo,1);
}
import {solids,spawns} from '../src/client/arena.ts';
import {newSpray,punch,recover,dispersion,shotOffset,gunPulse} from '../src/client/recoil.ts';

for(const fps of [24,30,60,90,120,144,240]){
  const gun=loadout(),s=newSpray(),shots=[];
  for(let i=0;i<3*fps;i++){
    const time=i/fps;
    recover(s,time,1/fps);
    if(!updateCombat(gun,time,true))continue;
    if(!shots.length)assert.equal(dispersion(s,0,true,0),0);
    shots.push(time);punch(s,time);
    if(shots.length===30)break;
  }
  assert.equal(shots.length,30);
  assert.ok(Math.abs(shots[29]-2.9)<=1/fps+1e-6);
  assert.ok(s.rise>.04 && s.rise<.1 && s.heat>.8);
  recover(s,3.5,1/fps);
  assert.equal(s.rise,0);assert.equal(s.side,0);
  assert.equal(dispersion(s,0,true,0),0);
  assert.ok(dispersion(s,0,false,0)>dispersion(s,10,true,0));
  const offset=shotOffset(.01,()=>.71);
  assert.ok(Math.hypot(offset.x,offset.y)<=.01);
}
// The stock takes 17 ms to travel back, then returns before the next shot.
assert.ok(gunPulse(0).back>0&&gunPulse(0).back<gunPulse(.017).back);
assert.ok(gunPulse(.017).back>gunPulse(.04).back);
assert.ok(Math.abs(gunPulse(.1).back)<.05);
assert.ok(gunPulse(.022).lift>gunPulse(.09).lift);
assert.equal(gunPulse(.05).flash,0);
console.log('OK: sustained cadence, recoil, spread and recovery at 24–240 FPS.');

const c=loadout();
const control=triggerControl(), sniper=loadout();
control.rightDown(0);control.rightUp(.09);
assert.equal(control.scoped,true);
control.leftDown();
assert.equal(control.poll(.5),false);
assert.equal(updateCombat(sniper,.16,control.poll(1),control.scoped),true);
assert.equal(sniper.ammo,25);
assert.equal(updateCombat(sniper,1.3,control.poll(1),true),false);
control.leftUp();
assert.equal(updateCombat(sniper,.16+sniperInterval-.01,true),false);
assert.equal(shotDamage(true),5*shotDamage(false));
for(let i=1;i<=3;i++){
  control.leftDown();control.leftUp();
  assert.ok(updateCombat(sniper,i+.16,control.poll(1),true));
  assert.equal(sniper.ammo,30-5*(i+1));
}
assert.ok(sniper.ready>5.16);
assert.equal(sniper.attempts,0);
assert.equal(updateCombat(sniper,4.2,true,true),false);
updateCombat(sniper,sniper.ready,false);
assert.equal(sniper.attempts,4);
assert.equal(sniper.ammo,30);
control.rightDown(6);control.rightUp(6.05);
assert.equal(control.scoped,false);
control.rightDown(7);control.leftDown();control.rightUp(7.45);
assert.equal(control.scoped,false);
assert.equal(control.poll(0),false);
for(let n=1;n<5;n++){
  const short={...loadout(),ammo:n};
  assert.equal(updateCombat(short,0,true,true),false);
  assert.equal(short.ammo,n);assert.equal(short.ready,reloadTime);
}
console.log('OK: 4x trigger, four scoped attempts, automatic reload.');
reload(c,0);
assert.equal(c.ready,0);
let t=0;
for(let i=0;i<100;i++){
  for(let j=0;j<30;j++){
    assert.equal(updateCombat(c,t,true),true);
    assert.equal(c.ammo,29-j);
    assert.equal(updateCombat(c,t+.02,true),false);
    t+=.1;
  }
  assert.ok(c.ready>t);
  assert.equal(updateCombat(c,c.ready-.01,true),false);
  t=c.ready;
  updateCombat(c,t,false);
  assert.equal(c.ammo,30);
}
updateCombat(c,t,true);
reload(c,t+.03);
assert.equal(c.ammo,29);
reload(c,t+.7);
assert.equal(c.ready,t+.03+reloadTime);
assert.equal(updateCombat(c,c.ready-.01,true),false);
updateCombat(c,c.ready,false);
assert.equal(c.ammo,30);

const walls=solids.map(b=>new T.Box3(new T.Vector3(b.x-b.w/2,b.base,b.z-b.d/2),new T.Vector3(b.x+b.w/2,b.top,b.z+b.d/2)));
const drone=practice(new T.Scene(),c,walls);
for(const side of [0,1]){
  Object.assign(c,loadout());
  const s=spawns[side],eye=new T.Vector3(s.x,s.y+1.62,s.z);
  const ray=new T.Ray(eye,new T.Vector3(0,0,-1).applyEuler(new T.Euler(-.22,-1.04+side*Math.PI,0,'YXZ')));
  drone.place(true,side);
  drone.update(0,1.8,eye,true);
  assert.equal(c.player,99);
  drone.update(1,2,new T.Vector3(0,1.6,14* (side?-1:1)),true);
  assert.equal(c.player,99);
  assert.equal(drone.trace(ray,1,0),1);
  assert.equal(c.rival,100);
  drone.update(0,0,eye,false);
  const dist=Math.min(...walls.map(b=>ray.intersectBox(b,new T.Vector3())?.distanceTo(eye)??110));
  for(let i=0;i<5;i++)assert.ok(drone.trace(ray,dist,0)<dist);
  assert.equal(c.rival,95);
  c.rival=100;
  drone.trace(ray,1,0,true);
  assert.equal(c.rival,100);
  drone.trace(ray,dist,0,true);
  assert.equal(c.rival,99);
  const head=drone.position.clone().add(new T.Vector3(0,.69,0));
  drone.trace(new T.Ray(eye,head.sub(eye).normalize()),dist,1);
  assert.equal(c.rival,94);
  drone.trace(new T.Ray(eye,head),dist,2,true);
  assert.equal(c.rival,87);
  c.cat=false;
  drone.trace(new T.Ray(eye,head),dist,3,true);
  assert.equal(c.rival,82);
  damage(c,'player',500);
  assert.equal(c.player,0);
  assert.equal(updateCombat(c,1,true),false);
}
console.log('OK: 100 magazines, reload, fire interval, both health meters, both spawns and cover.');
