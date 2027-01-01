import assert from 'node:assert/strict';
import {armorDrops,collectArmor} from '../src/client/armor.ts';
import {loadout,damage,connect} from '../src/client/combat.ts';
import {chooseArena} from '../src/client/arena.ts';
import { move, embedded, createPlayer, tick } from '../src/client/motion.ts';
import { pads, spawns, solids, halfX, halfZ } from '../src/client/arena.ts';
assert.equal(halfX*halfZ*4,60*43.2*3);
const stay={x:0,z:0,jump:false,dash:false};
const player=(x,y,z)=>Object.assign(createPlayer(),{x,y,z});
function advance(p,n,keys={}){
  for(let i=0;i<n;i++){
    move(p,{...stay,...keys});
    const hit=embedded(p);
    if(hit.length) throw Error(JSON.stringify({p,hit}));
    assert.ok(Math.abs(p.x)<=halfX && Math.abs(p.z)<=halfZ && p.y>=0);
  }
}
for(const pos of spawns)advance(Object.assign(createPlayer(),pos),120);
for(const s of [1,-1]){
  const pillar=solids.find(b=>b.kind==='gantry'&&b.team===s);
  const eye=spawns[0].y+1.62;
  assert.ok(pillar.base<eye && pillar.top>eye && Math.abs(pillar.x*spawns[0].z/spawns[0].x)<pillar.d/2);
  const p=player(-7.55*s,4.2,1.52*s);
  const direction={x:s*.94,z:s*.341};
  advance(p,1,{...direction,jump:true});advance(p,92,direction);
  assert.ok(p.ground && p.y===5.1);
  const lane=player(0,5.1,8*s);
  advance(lane,Math.ceil(173/.95),{z:-s});
  assert.ok(lane.y===5.1 && lane.z*s<-6);
  const wall=player(-3.6*s,0,6.65*s);
  advance(wall,34,{x:s,dash:true});
  assert.ok(Math.abs(wall.x)>=2.56);
}
for(const a of pads){
  const p=player(a.x,0,a.z);
  advance(p,190);
  console.log('pad', a.x, a.z, p.x.toFixed(2), p.z.toFixed(2),p.y);
  assert.ok(p.ground && Math.abs(p.y-a.height)<.01);
  for(let j=0;j<16;j++){
    const q=player(a.x+1.24*Math.cos(j*Math.PI/8),0,a.z+1.24*Math.sin(j*Math.PI/8));
    advance(q,195);
    assert.ok(q.ground && Math.abs(q.y-a.height)<.01);
  }
}
for(const s of [-1,1])for(const [x,z,dx,dz,target,dist] of [[-18,0,0,1,6.4,15],[-17,-12,1,0,5.1,12],[-13,-9.62,0,1,3.6,7.6]]){
  const p=player(x*s,0,z*s);
  const n=Math.round((dist/(10.5*.95)+.043)/tick);
  advance(p,n,{x:dx*s,z:dz*s});
  assert.equal(p.y,target);
  advance(p,n+18,{x:-dx*s,z:-dz*s});
  assert.equal(p.y,0);
}
const under=player(0,0,0);
advance(under,1,{jump:true});advance(under,50);
assert.ok(under.y<=4.15-1.8+.0001);
advance(under,80);
assert.equal(under.y,0);
let seed=76;
const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
for(let i=0;i<24;i++){
  const p=createPlayer();
  for(let j=0;j<70;j++){
    const dir=rand()*Math.PI*2;
    const keys={x:Math.cos(dir),z:Math.sin(dir),acrobatic:rand()>.2};
    advance(p,1,{...keys,jump:rand()>.4,dash:rand()>.65});
    advance(p,55,keys);
  }
}
console.log('OK: spawns, pads, stairs, ceiling, bounds and 94080 simulation steps.');
for(const map of ['faro','caldera']){
  chooseArena(map);
  const drops=armorDrops(map);
  assert.equal(drops.length,10);
  for(const [i,d] of drops.entries()){
    const c=loadout(),p=player(d.x,d.y,d.z);
    advance(p,6);assert.ok(p.ground&&p.y===d.y);
    assert.equal(collectArmor(drops,p,c,1),i);
    damage(c,'player',1);
    assert.equal(collectArmor(drops,p,c,40.99),-1);
    assert.equal(collectArmor(drops,p,c,41),i);
    assert.equal(collectArmor(drops,p,c,82),-1);
    assert.equal(c.armor,10);
    for(let j=1;j<=10;j++){
      damage(c,'player',1);
      assert.equal(c.armor,10-j);
    }
    assert.equal(c.player,90.1);
    damage(c,'player',1);
    assert.equal(c.player,89.1);
    assert.equal(collectArmor(drops,p,c,82),i);
    connect(loadout(),1,'skill',10,undefined,c);
    assert.equal(c.armor,10);assert.equal(c.player,80.1);
    damage(c,'player',10);
    assert.equal(c.armor,9);assert.equal(c.player,71.1);
  }
}
console.log('OK: both expanded arenas, all armor drops, damage reduction, ten shots, refresh and 40 s respawn.');
