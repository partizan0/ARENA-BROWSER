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
import {magic,charge,card,castRope,arm,detonateCards,pull} from '../src/client/mauri.ts';
import {move,createPlayer,startSlide} from '../src/client/motion.ts';
import {Vector3 as V,Ray,Box3} from 'three';
import {loadout,updateCombat} from '../src/client/combat.ts';
const m=magic(),victim=new V(0,0,2),floor=new Box3(new V(-12,-1,-12),new V(12,0,12)),walls=[floor];
const down=new Ray(new V(0,1,0),new V(0,-1,0));
assert(charge(m,2));
for(let i=0;i<7;i++)assert(card(m));
assert(!card(m));assert(!charge(m,31.999));assert(charge(m,32));
arm(m,1,down,new V(),walls,0,victim);
let count=0;
detonateCards(m,1.499,walls,victim,victim,()=>assert.fail());
floor.translate(new V(0,0,1));
detonateCards(m,1.5,walls,victim,victim,(id,end,hit)=>{assert(hit);assert.equal(end.z,1);count++});
assert.equal(count,1);
assert.equal(castRope(m,3,down,walls,Infinity).act,'anchor');
assert.equal(castRope(m,3.3,new Ray(new V(0,1,0),new V(0,0,1)),walls,2).act,'bind');
assert(!pull(m,3.5,walls,victim,true));assert(victim.length()<.0001);
assert(!pull(m,5.49,walls,victim,true));assert(pull(m,5.5,walls,victim,true));
assert.equal(castRope(m,13.299,down,walls,Infinity),undefined);
assert.equal(castRope(m,13.3,down,walls,Infinity).act,'anchor');
assert.equal(castRope(m,13.31,down,walls,Infinity).act,'miss');
assert.equal(castRope(m,23.309,down,walls,Infinity),undefined);
assert.equal(castRope(m,m.ropeReady,down,walls,Infinity).act,'anchor');
const p={...createPlayer(),x:0,y:0,z:0},ground=[{x:0,z:0,w:40,d:40,base:-1,top:0,kind:'floor'}];
assert(startSlide(p,1,0,20));
for(let i=0;i<60;i++){
  move(p,{x:0,z:0,jump:false,dash:false},ground,[]);
}
assert(Math.abs(p.x-8)<.001);
assert.equal(p.slideReady,25);
assert(!startSlide(p,1,0,24.999));assert(startSlide(p,1,0,25));
console.log('Shift 8 m: bloqueado a 4.999 s y disponible a 5.000 s');
const deck=loadout(false,false,false,true);
for(let i=0;i<14;i++)assert(updateCombat(deck,i*.25,true));
assert.equal(deck.ammo,0);updateCombat(deck,6,false);assert.equal(deck.ammo,14);
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
try{
  const a=await client(),b=await client();
  a.send('queue');await a.next('waiting');b.send('queue');
  for(const f of [a,b]){await f.next('pick');f.send('choose',{map:'caldera',hero:'mauri'})}
  const {index}=await b.next('round');await a.next('round');
  const pose=(f,z)=>f.send('pose',{round:1,pos:[0,0,z],yaw:0});
  pose(a,2);pose(b,-2);await a.next('pose');await b.next('pose');
  const hp=async value=>assert.equal((await a.next('hp')).hp[index],value);
  async function shared(act){
    const event=await a.next('magic');assert.equal(event.act,act);assert.deepEqual(await b.next('magic'),event);return event;
  }
  const shoot=y=>a.send('fire',{round:1,dirs:[[0,y,-4]]});
  const skill=(act,dir)=>a.send('magic',{act,round:1,dir});
  skill('slide');assert.equal((await b.next('magic')).act,'slide');
  const slideStart=performance.now();
  shoot(0);await shared('card');await hp(95);
  skill('charge');await shared('charge');await wait(255);
  const start=performance.now();shoot(-.62);assert.equal((await shared('card')).left,6);await hp(92);
  assert(performance.now()-start<450);
  pose(b,-4);
  const burst=await shared('explode');assert(performance.now()-start>=490);assert(burst.pos[2]<-3);await hp(87);
  skill('rope',[0,-1,0]);const anchor=await shared('anchor');await wait(300);
  skill('rope',[0,0,-1]);await shared('bind');await shared('release');
  let last;
  do{last=await b.next('drag')}while(!last.done);
  assert(new V(...last.pos).distanceTo(new V(...anchor.end))<.01);
  skill('rope',[0,-1,0]);await a.next('ropeHint');
  skill('slide');await wait(Math.max(0,5020-(performance.now()-slideStart)));
  skill('slide');assert.equal((await b.next('magic')).act,'slide');
  console.log('OK Mauri: hitscan 3/5, seven cards, 500ms fuse, +5, moving platforms, slide, rope and two clients.');
}finally{for(const ws of sockets)ws.terminate();server.close()}
