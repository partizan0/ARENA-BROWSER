import assert from 'node:assert/strict';
import {WebSocketServer,WebSocket} from 'ws';
import {once} from 'node:events';
import {matches} from '../src/server/matches.ts';
const server=new WebSocketServer({host:'127.0.0.1',port:0});
matches(server,10000,85);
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

import {playback,turn} from '../src/client/playback.ts';
import {readPresence} from '../src/client/presence.ts';
const frame=readPresence({ground:true,speed:10.5},true);
function simulation(fps){
  const track=playback(),packets=[];
  let due=0;
  for(let n=0;n<240;n++){
    const at=n/40;
    // Ordered WebSocket stream, 45 ms baseline with stalls and batched updates.
    due=Math.max(due,at+.045+[0,.012,.003,.056,.004,.013,.028,.002,.017,.006,.076,.005][n%12]);
    packets.push({at,due,x:10.5*at});
  }
  let previous=0,old=0,target=0,oldError=0,error=0,max=0,count=0,lastView=0;
  for(let i=0;i<fps*6;i++){
    const t=i/fps;
    while(packets.length&&packets[0].due<=t){
      const {x,at,due}=packets.shift();target=x;
      track.push([x,0,0],0,false,{...frame,stamp:at+500,seq:1+at*40},due);
    }
    const s=track.sample(t,1/fps);
    if(!s)continue;
    const was=old;old+=(target-old)*(1-Math.exp(-32/fps));
    const delta=s.pos.x-previous;
    if(t>1){
      count++;
      assert(track.view>=lastView);
      oldError+=Math.abs((old-was)*fps-10.5);
      error+=Math.abs(delta*fps-10.5);
      max=Math.max(max,delta*fps);
      assert(delta>=-.0001);
    }
    previous=s.pos.x;lastView=track.view;
  }
  console.log(fps+' FPS, mean speed error (m/s), old:',(oldError/count).toFixed(3),'new:',(error/count).toFixed(3),'peak speed:',max.toFixed(2));
  assert(error<oldError*.45);
  assert(max<14);
}
try{
  for(const fps of [30,60,144])simulation(fps);
  assert(Math.abs(turn(Math.PI-.1,-Math.PI+.1,.5)-Math.PI)<1e-5);
  const track=playback();
  for(let i=0;i<=8;i++)track.push([i*.875,0,0],0,false,{...frame,stamp:i*.025,dash:true},i*.025);
  for(let i=0;i<50;i++)assert(track.sample(i/60,1/60).pos.x<=7);
  assert.equal(track.sample(1,1/60).pos.x,7);
  track.reset();assert.equal(track.sample(1,1/60),undefined);
  const a=await client(),b=await client();
  a.send('queue');await a.next('waiting');b.send('queue');
  for(const f of [a,b]){await f.next('pick');f.send('choose',{map:'caldera',hero:'anarcogato'})}
  await a.next('round');const {index}=await b.next('round');
  a.send('pose',{round:1,pos:[0,0,2],yaw:0,stamp:1});await b.next('pose');
  for(let i=0;i<6;i++)b.send('pose',{round:1,pos:[-.375+.25*i,0,-2],yaw:0,stamp:5+i*.025});
  for(let i=0;i<6;i++){
    const p=await a.next('pose');assert.equal(p.seq,i+1);assert.equal(p.stamp,5+i*.025);
  }
  // The crosshair was between samples 2 and 3. Latest target is already .875 m away.
  a.send('fire',{round:1,view:2.5,dirs:[[0,0,-1]]});
  assert.equal((await a.next('hp')).hp[index],95);
  await new Promise(done=>setTimeout(done,250));
  a.send('fire',{round:1,view:2.5,dirs:[[0,0,-1]]});await b.next('flash');await b.next('flash');
  await new Promise(done=>setTimeout(done,120));
  a.send('fire',{round:1,dirs:[[.875,0,-4]]});
  assert.equal((await a.next('hp')).hp[index],90);
  console.log('OK: bursts, yaw wrap, dash, resets, shot interpolation and expiry');
}finally{for(const ws of sockets)ws.terminate();server.close()}
