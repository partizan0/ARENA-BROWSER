import assert from 'node:assert/strict';
import {WebSocketServer,WebSocket} from 'ws';
import {once} from 'node:events';
import {matches} from '../src/server/matches.ts';
const server=new WebSocketServer({host:'127.0.0.1',port:0});
matches(server,12000,85);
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
      for(let i=0;i<300;i++){
        const ix=inbox.findIndex(x=>x.type===type);
        if(ix>=0)return inbox.splice(ix,1)[0];
        await new Promise(done=>setTimeout(done,10));
      }
      throw Error('No llegó '+type+' '+JSON.stringify(inbox));
    }
  };
}

import {inReach,melee} from '../src/client/salmon.ts';
import {Box3,Vector3 as V} from 'three';
import {mount} from '../src/client/characters.ts';
import {launcher} from '../src/client/rockets.ts';
import {move,createPlayer} from '../src/client/motion.ts';
const eye=new V(0,1.6,0),dir=new V(0,0,-1),target=new V(0,1,-1.6);
assert(inReach(eye,dir,target,[]));
assert(!inReach(eye,dir,target,[new Box3(new V(-1,0,-1),new V(1,2,-.8))]));
assert(!inReach(eye,dir,new V(0,1.6,-2.21),[]));
assert(!inReach(eye,dir,new V(0,1.6,1),[]));
assert.equal(mount.damage,5);assert.equal(mount.stun,1.5);assert.equal(launcher.interval,0);
for(const rush of [false,true]){
  const p=createPlayer();for(let i=0;i<120;i++)move(p,{x:1,z:0,jump:false,dash:false,rush},[{x:0,z:0,w:200,d:200,base:-5,top:p.y}],[]);
  assert(Math.abs(p.vx-(rush?16:10.5)*.95)<.001);
}
try{
  for(const hero of ['cadete','anarcogato','tocon']){
    const a=await client(),b=await client();
    a.send('queue');await a.next('waiting');b.send('queue');
    for(const f of [a,b]){await f.next('pick');f.send('choose',{hero,map:'caldera'})}
    await a.next('round');const {index}=await b.next('round');
    a.send('pose',{round:1,pos:[0,0,.8],yaw:0});
    b.send('pose',{round:1,pos:[0,0,-.8],yaw:Math.PI});await a.next('pose');await b.next('pose');
    const fish=()=>a.send('melee',{round:1,dir:[0,0,-1]});
    fish();fish();
    assert.equal((await b.next('gesture')).name,'salmon');
    assert.equal((await b.next('force')).seconds,.5);
    assert.deepEqual(await a.next('slap'),await b.next('slap'));
    assert.equal((await a.next('hp')).hp[index],95);
    await new Promise(resolve=>setTimeout(resolve,melee.cooldown*1000+35));
    fish();assert.equal((await a.next('hp')).hp[index],90);
    a.socket.close();b.socket.close();
  }
  console.log('OK: movement, pig, rockets, salmon hit, range, cover and stun on all heroes');
}finally{for(const ws of sockets)ws.terminate();server.close()}
