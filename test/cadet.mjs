import assert from 'node:assert/strict';
import {WebSocketServer,WebSocket} from 'ws';
import {once} from 'node:events';
import {matches} from '../src/server/matches.ts';
const server=new WebSocketServer({host:'127.0.0.1',port:0});
matches(server,18000,85);
await once(server,'listening');
const sockets=[];
async function client(){
  const socket=new WebSocket('ws://127.0.0.1:'+server.address().port);
  sockets.push(socket);
  const inbox=[];
  socket.on('message',data=>inbox.push(JSON.parse(data)));
  await once(socket,'open');
  return {
    socket,send(type,fields={}){socket.send(JSON.stringify({type,...fields}))},
    async next(type){
      for(let i=0;i<500;i++){
        const ix=inbox.findIndex(x=>x.type===type);
        if(ix>=0)return inbox.splice(ix,1)[0];
        await new Promise(done=>setTimeout(done,10));
      }
      throw Error('No llegó '+type+' '+JSON.stringify(inbox.slice(-2)));
    }
  };
}

import {activate,launch,protection,stepBombs,suit,trail} from '../src/client/cadet.ts';
import {loadout,updateCombat} from '../src/client/combat.ts';
import {Vector3 as V,Box3} from 'three';
import {chooseArena} from '../src/client/arena.ts';
import {createPlayer,move} from '../src/client/motion.ts';
import {roster} from '../src/client/characters.ts';
for(const arena of ['faro','caldera']){
  chooseArena(arena);
  const p=createPlayer();
  const step=(jump=false)=>move(p,{x:0,z:0,jump,dash:false,acrobatic:roster.cadete.doubleJump});
  for(const count of [1,2]){
    step(true);assert.equal(p.jumps,count);assert(p.vy>11);
    for(let i=0;i<24;i++)step();
  }
  const before=p.vy;step(true);assert(p.vy<before);assert.equal(p.jumps,2);
  for(let i=0;i<220;i++)step();
  assert.equal(p.jumps,0);
}
const s=suit(),origin=new V();
assert(activate(s,'guard',1));
assert.equal(protection(s,4.99,0,new V(0,0,-3),origin),.5);
assert.equal(protection(s,4.99,0,new V(0,0,3),origin),1);
assert.equal(protection(s,5,0,new V(0,0,-3),origin),1);
assert(!activate(s,'guard',19.99));assert(activate(s,'guard',20));
assert(activate(s,'lower',21));assert(!activate(s,'guard',35.99));assert(activate(s,'guard',36));
activate(s,'rush',1);
for(let i=0;i<=10;i++)trail(s,1+i*.1,new V(i,0,0));
assert.equal(s.path.at(-1).x,4);
assert(!trail(s,3,new V(10,0,0),new V(2,.88,0)));
assert(trail(s,3,new V(10,0,0),new V(5,.88,0)));
assert(!trail(s,3,new V(10,0,0),new V(5,.88,0)));
activate(s,'cat',1);
const wall=new Box3(new V(-1,-1,2),new V(1,1,2.1));
launch(s,1,origin,new V(0,0,1));
stepBombs(s,1.05,[wall],new V(0,0,3),()=>assert.fail());
let pops=0;
stepBombs(s,1.08,[wall],new V(0,0,3),(pos,hit)=>{pops++;assert(!hit);assert(pos.z<2)});
assert.equal(pops,1);
assert.equal(s.bombs.length,0);
launch(s,2,origin,new V(0,0,1));
stepBombs(s,2.1,[wall],new V(0,0,1.5),(pos,hit)=>{pops++;assert(hit);assert(pos.z<1)});
launch(s,3,origin,new V(0,0,1));
stepBombs(s,3.1,[wall],new V(1.5,0,1.5),(_,hit)=>{pops++;assert(hit)});
assert.equal(pops,3);
launch(s,4,origin,new V(0,1,0));
stepBombs(s,11,[],undefined,()=>assert.fail());
assert.equal(s.bombs.length,0);
const c=loadout(false,false);
assert.equal(c.ammo,10);
for(let i=0;i<10;i++)assert(updateCombat(c,i*.33,true));
assert.equal(c.ammo,0);updateCombat(c,6,false);assert.equal(c.ammo,10);
const wait=ms=>new Promise(done=>setTimeout(done,ms));
try{
  const a=await client(),b=await client();
  a.send('queue');await a.next('waiting');b.send('queue');
  for(const f of [a,b]){await f.next('pick');f.send('choose',{map:'caldera',hero:'cadete'})}
  const {index}=await b.next('round');await a.next('round');
  const pose=(f,z,yaw=0)=>f.send('pose',{round:1,pos:[0,0,z],yaw});
  pose(a,2);pose(b,-2,Math.PI);await a.next('pose');await b.next('pose');
  const shoot=y=>a.send('fire',{round:1,dirs:[[0,y,-4]]});
  const hp=async value=>assert.equal((await a.next('hp')).hp[index],value);
  shoot(0);await hp(95);
  const impact=await a.next('impact');
  assert.equal(impact.critical,true);assert.notEqual(impact.owner,index);
  assert.deepEqual(await b.next('impact'),impact);
  await wait(350);shoot(-.59);await hp(92);
  b.send('suit',{round:1,key:'guard'});await a.next('suit');
  await wait(350);shoot(0);await hp(89.5);
  b.send('suit',{round:1,key:'lower'});await a.next('suit');
  await wait(3100);
  a.send('suit',{round:1,key:'cat'});await b.next('suit');
  const launched=performance.now();
  a.send('bomb',{round:1,dir:[0,.6,-4]});
  assert.deepEqual(await b.next('pop'),await a.next('pop'));
  assert.ok(performance.now()-launched<1500);
  await hp(83.5);
  a.send('suit',{round:1,key:'rush'});await b.next('suit');
  await wait(70);pose(a,-3);
  assert.equal((await b.next('force')).seconds,3);await hp(80.5);
  assert.equal((await b.next('shock')).type,'shock');
  console.log('OK: Cadete, magazine, shield, impact bombs, trail, stun and two-player 5/3 damage.');
}finally{for(const ws of sockets)ws.terminate();server.close()}
