import assert from 'node:assert/strict';
import {once} from 'node:events';
import {WebSocketServer,WebSocket} from 'ws';
import {matches} from '../src/server/matches.ts';
import {exposure,submerged} from '../src/client/lava.ts';

const center={x:0,y:0,z:0},edge={x:-54,y:0,z:0},step={...center,y:.24};
assert.ok(!submerged(119.99,edge)&&submerged(120,edge));
assert.ok(!submerged(122.9,center)&&submerged(123,center));
assert.ok(!submerged(140,edge)&&submerged(140,center)&&!submerged(143,center));
assert.ok(!submerged(125,step)&&submerged(243,center));
for(const rate of [24,60,144]){
  const burn=exposure();
  let total=0;
  for(let i=0;i<=24*rate;i++)total+=burn(120+i/rate,center);
  assert.equal(total,100);
}
const burn=exposure();
assert.equal(burn(124,center),5);
assert.equal(burn(132,step),0);
assert.equal(burn(133,center),5);
assert.equal(burn(134,center),5);
assert.equal(exposure(133.8)(134,center),0);

// Advance only the match clock while two real WebSocket clients occupy different heights.
const server=new WebSocketServer({host:'127.0.0.1',port:0});
matches(server);
await once(server,'listening');
const real=Date.now;
let now=real();
Date.now=()=>now;
const clients=[];
async function client(){
  const ws=new WebSocket('ws://127.0.0.1:'+server.address().port);
  clients.push(ws);
  const messages=[];
  ws.on('message',raw=>messages.push(JSON.parse(raw)));
  await once(ws,'open');
  return {
    send(type,fields={}){ws.send(JSON.stringify({type,round:1,...fields}))},
    async next(type){
      for(let i=0;i<150;i++){
        const n=messages.findIndex(m=>m.type===type);
        if(n>=0)return messages.splice(n,1)[0];
        await new Promise(resolve=>setTimeout(resolve,10));
      }
      throw Error('Falta '+type);
    }
  };
}
try{
  const a=await client(),b=await client();
  a.send('queue');await a.next('waiting');b.send('queue');
  await a.next('pick');await b.next('pick');
  for(const c of [a,b])c.send('choose',{map:'caldera',hero:'tocon'});
  await a.next('round');await b.next('round');
  a.send('pose',{pos:[0,0,0],yaw:0});await b.next('pose');
  now+=124100;
  assert.deepEqual((await a.next('hp')).hp,[95,100]);
  assert.deepEqual((await b.next('hp')).hp,[95,100]);
  now+=19000;
  const result=await b.next('result');
  assert.equal(result.winner,1);assert.deepEqual(result.hp,[0,100]);
  console.log('OK: lava, 20 s por zona, altura segura, daño y fin de ronda online.');
}finally{
  Date.now=real;
  for(const c of clients)c.terminate();
  server.close();
}
