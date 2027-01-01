import assert from 'node:assert/strict';
import * as T from 'three';
import {WebSocketServer,WebSocket} from 'ws';
import {once} from 'node:events';
import {matches} from '../src/server/matches.ts';
import {lifts,rocket,advanceRocket,launcher,blastDirection} from '../src/client/rockets.ts';
import {chooseArena,solids} from '../src/client/arena.ts';
import {createPlayer,move,embedded,tick} from '../src/client/motion.ts';
import {loadout} from '../src/client/combat.ts';
import {practice} from '../src/client/practice.ts';

for(const map of ['faro','caldera']){
  chooseArena(map);
  for(const l of lifts(map)){
    const b=l.block,p={...createPlayer(),x:b.x,y:b.top+1,z:b.z,ground:false};
    const blocks=solids.concat(b);
    for(let i=0;i<1050;i++){
      l.move(i*tick,p);
      move(p,{x:0,z:0,jump:false,dash:false},blocks);
      assert.equal(embedded(p).length,0);
      if(i>35)assert.equal(p.y,b.top);
    }
    assert.ok(l.touch(new T.Vector3(b.x,b.top,b.z),9));
    l.ready=39;
    assert.ok(!l.touch(new T.Vector3(b.x,b.top,b.z),38));
    assert.ok(l.touch(new T.Vector3(b.x,b.top,b.z),39));
    const target=new T.Vector3(b.x,0,b.z);
    const r=rocket(new T.Vector3(b.x,10,b.z),new T.Vector3(0,-1,0));
    assert.equal(advanceRocket(r,.5,[l.box],target),'floor');
    assert.ok(blastDirection(r.pos,r.pos.clone().add(new T.Vector3(1,0,0)),[l.box]));
    assert.equal(blastDirection(r.pos,r.pos.clone().add(new T.Vector3(1.01,0,0)),[l.box]),null);
    assert.ok(blastDirection(r.pos,r.pos.clone().add(new T.Vector3(.6,.61,0)),[l.box],true));
    assert.ok(Math.abs(r.pos.y-b.top)<.001);
  }
}
const state=loadout(),d=practice(new T.Scene(),state,[]);d.place(true,0);
const start=d.position.clone(),dir=new T.Vector3(1,0,0),r=rocket(start.clone().addScaledVector(dir,-5),dir);
assert.equal(advanceRocket(r,.05,[],start,true),null);
assert.equal(advanceRocket(r,.16,[],start,true),'hit');
d.rocketHit(dir,0);d.update(.1,.1,start,false);
assert.equal(state.rival,90);assert.ok(d.position.x>start.x+1&&d.position.y>start.y);

const server=new WebSocketServer({host:'127.0.0.1',port:0});matches(server,10000);
await once(server,'listening');
const clients=[];
async function connect(){
  const ws=new WebSocket('ws://127.0.0.1:'+server.address().port);
  clients.push(ws);const data=[];
  ws.on('message',raw=>data.push(JSON.parse(raw)));
  await once(ws,'open');
  return {data,send(type,fields={}){ws.send(JSON.stringify({type,round:1,...fields}))},
    async next(type){
      for(let i=0;i<200;i++){
        const j=data.findIndex(o=>o.type===type);
        if(j>=0)return data.splice(j,1)[0];
        await new Promise(resolve=>setTimeout(resolve,10));
      }
      throw Error(type);
    }};
}
try{
  const [a,b]=await Promise.all([connect(),connect()]);
  a.send('queue');await a.next('waiting');b.send('queue');
  await a.next('pick');await b.next('pick');
  a.send('choose',{map:'faro',hero:'tocon'});b.send('choose',{map:'faro',hero:'anarcogato'});
  await a.next('round');await b.next('round');
  a.send('syncMap',{sent:123});
  const clock=await a.next('mapClock');
  assert.equal(clock.sent,123);assert.ok(clock.elapsed>=0&&clock.elapsed<5);
  a.send('pose',{pos:[-11,6.6,-3.5],yaw:0});
  const pick=await a.next('pickup');assert.equal(pick.owner,0);assert.deepEqual(pick,await b.next('pickup'));
  b.send('pose',{pos:[-11,6.6,-3.5],yaw:0});await a.next('pose');
  await new Promise(resolve=>setTimeout(resolve,40));
  b.send('pose',{pos:[-6,6.6,-3.5],yaw:0});await a.next('pose');
  assert.ok(!b.data.some(e=>e.type==='pickup'));
  for(let i=1;i<=5;i++){
    if(i===5){
      a.send('pose',{pos:[-.8,0,0],yaw:0});
      b.send('pose',{pos:[.8,0,0],yaw:0});
      await new Promise(resolve=>setTimeout(resolve,50));
    }
    a.send('rocket',{dir:i===5?[.8,-1.62,0]:[1,0,0]});
    assert.equal((await a.next('launched')).ammo,5-i);
    const vfx=await b.next('flash');
    assert.equal(vfx.weapon,'rocket');assert.equal(vfx.empty,i===5);
    const push=(await b.next('push')).velocity;
    if(i===5){
      assert.ok(push[0]>0&&(await a.next('push')).velocity[0]<0);
    }else assert.deepEqual(push,[14,6,0]);
    assert.deepEqual((await b.next('hp')).hp,[i===5?90:100,100-10*i]);
    await new Promise(resolve=>setTimeout(resolve,launcher.interval*1000));
  }
  a.send('rocket',{dir:[1,0,0]});
  a.send('fire',{dirs:Array.from({length:9},()=>[1,0,0])});
  assert.equal((await b.next('hp')).hp[1],5);
  assert.ok(!a.data.some(e=>e.type==='launched'));
  console.log('OK: moving decks, pickup, respawn, cover, drone, five network rockets, damage, push and primary return.');
}finally{for(const ws of clients)ws.terminate();server.close()}
