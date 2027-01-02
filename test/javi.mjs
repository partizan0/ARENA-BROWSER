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
import {Box3,Vector3 as V} from 'three';
import {hippo,useHippo,checkMines,recharge,bounce} from '../src/client/javi.ts';
import {bounceSpeed,createPlayer,repel,move} from '../src/client/motion.ts';
const s=hippo(),pos=new V(),dir=new V(0,0,-1),floor=new Box3(new V(-10,-1,-10),new V(10,0,10));
const cast=(act,t)=>useHippo(s,t,act,pos,[floor],dir,5);
assert(cast('beam',0).hit);recharge(s,60);assert.equal(s.charges,2);
assert(cast('beam',61));assert(cast('beam',62));assert(!cast('beam',91.99));
recharge(s,92);assert.equal(s.charges,3);
assert(cast('peel',0));assert(!cast('peel',19.99));
floor.translate(new V(2,0,0));
checkMines(s,1,[floor],pos,()=>assert.fail());
checkMines(s,1,[floor],new V(2,0,0),(e,h)=>assert(h));
assert.equal(s.mines.length,0);
assert(cast('peel',20));checkMines(s,140.47,[floor],pos,(e,h)=>assert(!h));
assert.equal(s.mines.length,0);
cast('ball',141);
const jumper={...createPlayer(),x:0,y:0,z:0};
const ground=[{x:0,z:0,w:100,d:100,top:0,base:-1,kind:'floor'}];
const peaks=[];
for(let i=4;i>=0;i--){
  jumper.ground=false;jumper.vy=bounceSpeed;
  let peak=0;
  for(let n=0;n<240&&!jumper.ground;n++){
    move(jumper,{x:0,z:0,jump:false,dash:false},ground,[]);
    peak=Math.max(peak,jumper.y);
  }
  assert(jumper.ground&&Math.abs(peak-7)<.001);peaks.push(peak.toFixed(3));
  const e=bounce(s,pos,new V(0,1,2),[floor]);assert(e.hit);assert.equal(e.left,i);
}
assert(!cast('ball',160.999));assert(cast('ball',161));
console.log('Alturas (m)',peaks,'Recarga 20 s');
const p={...createPlayer(),x:0,y:0,z:0};
repel(p,dir);
for(let i=0;i<24;i++)move(p,{x:0,z:0,jump:false,dash:false},[],[]);
assert(Math.abs(p.z+5)<1e-6);
repel(p,new V(0,1,0));move(p,{x:0,z:0,jump:false,dash:false},[],[]);assert(p.vy>20);
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
try{
  const a=await client(),b=await client();
  a.send('queue');await a.next('waiting');b.send('queue');
  for(const f of [a,b]){await f.next('pick');f.send('choose',{map:'caldera',hero:'javi'})}
  const {index}=await b.next('round');await a.next('round');
  const pose=(f,z)=>f.send('pose',{round:1,pos:[0,0,z],yaw:0});
  pose(a,2);pose(b,-2);await a.next('pose');await b.next('pose');
  const hp=async value=>assert.equal((await a.next('hp')).hp[index],value);
  a.send('fire',{round:1,dirs:[[0,0,-4]]});await hp(95);
  assert.equal((await b.next('flash')).weapon,'banana');
  await wait(210);a.send('fire',{round:1,dirs:[[0,-.64,-4]]});await hp(92);
  async function shared(act){
    const event=await a.next('hippo');assert.equal(event.act,act);assert.deepEqual(await b.next('hippo'),event);
  }
  const skill=act=>a.send('hippo',{act,round:1,dir:[0,0,-1]});
  skill('beam');await shared('beam');assert.deepEqual((await b.next('repel')).dir,[0,0,-1]);
  await hp(84.86);
  skill('peel');await shared('peel');pose(b,2);await shared('burst');
  skill('ball');await shared('ball');
  await wait(800);a.send('bounce',{round:1,pos:[0,0,2]});await shared('bounce');
  console.log('OK: Javi, 3/5 banana, 3-ray magazine, 30s refill, 5m push, moving peels, expiry and shared effects.');
}finally{for(const ws of sockets)ws.terminate();server.close()}
