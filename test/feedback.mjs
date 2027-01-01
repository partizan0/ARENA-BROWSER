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
try{
  const a=await client(),b=await client();
  a.send('queue');await a.next('waiting');b.send('queue');
  await a.next('pick');await b.next('pick');
  a.send('choose',{map:'caldera',hero:'tocon'});
  b.send('choose',{map:'caldera',hero:'anarcogato'});
  const {index}=await a.next('round');await b.next('round');
  a.send('pose',{round:1,pos:[0,0,4],yaw:0});
  b.send('pose',{round:1,pos:[0,0,-4],yaw:0});
  await a.next('pose');await b.next('pose');
  a.send('skill',{round:1,dir:[0,0,-1]});
  while(!(await a.next('grip')).done){}
  for(let combo=1;combo<=4;combo++){
    if(combo>1){
      await new Promise(done=>setTimeout(done,650));
      a.send('fire',{round:1,dirs:Array.from({length:9},()=>[0,-.4,-1])});
    }
    const hit=await a.next('impact');
    assert.equal(hit.combo,combo);assert.equal(hit.owner,index);
    assert.deepEqual(await b.next('impact'),hit);
  }
  console.log('OK: identical combo events for both clients, levels 2, 3 and 4');
}finally{for(const s of sockets)s.terminate();server.close()}
