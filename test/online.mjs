import assert from 'node:assert/strict';
import {WebSocketServer,WebSocket} from 'ws';
import {once} from 'node:events';
import {matches} from '../src/server/matches.ts';
const server=new WebSocketServer({host:'127.0.0.1',port:0});
matches(server,1500,300);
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
  const [a,b,h,j,bad]=await Promise.all(Array.from({length:5},client));
  h.send('create');const {code}=await h.next('private');
  bad.send('join',{code:'INVALID'});await bad.next('exit');
  a.send('queue');await a.next('waiting');
  j.send('join',{code});await h.next('pick');await j.next('pick');
  j.socket.close();await h.next('exit');
  b.send('queue');await a.next('pick');await b.next('pick');
  a.send('choose',{map:'caldera',hero:'tocon'});
  b.send('choose',{map:'caldera',hero:'anarcogato'});
  for(let i=1;i<=5;i++){
    const x=await a.next('round'),y=await b.next('round');
    assert.equal(x.map,'caldera');assert.equal(x.round,i);assert.notEqual(x.side,y.side);
    assert.deepEqual(x.heroes,y.heroes);
    assert.deepEqual(x.heroes,['tocon',i===2?'cadete':'anarcogato']);
    a.send('switchHero',{round:i,hero:'cadete'});
    if(i===1||i===4){
      a.send('pose',{round:i,pos:[0,0,2],yaw:0,pitch:.4,ground:false,vy:9,events:2});
      b.send('pose',{round:i,pos:[0,0,-2],yaw:0});
      await a.next('pose');
      const motion=await b.next('pose');
      assert.equal(motion.pitch,.4);assert.equal(motion.ground,false);
      assert.equal(motion.events,2);assert.equal(motion.vy,9);
      b.send('fire',{round:i,dirs:[[0,0,1]],scoped:i===4});
      const shot=await a.next('flash');
      assert.equal(shot.weapon,i===4?'sniper':'rifle');
      assert.deepEqual(shot.dir,[0,0,1]);
      b.send('reload',{round:i});
      assert.equal((await a.next('gesture')).name,'reload');
      assert.deepEqual((await a.next('hp')).hp,[i===4?93:95,100]);
    }
    if(i===2){
      a.send('pose',{round:i,pos:[0,0,4],yaw:0});
      b.send('pose',{round:i,pos:[0,0,-4],yaw:0});
      await a.next('pose');await b.next('pose');
      a.send('skill',{round:i,dir:[0,0,-1]});
      assert.equal((await b.next('gesture')).name,'hook');
      let last=-4;
      for(;;){
        const drag=await b.next('drag'),grip=await a.next('grip');
        assert.deepEqual(drag.pos,grip.pos);
        assert.equal(grip.done,drag.done);
        assert.ok(drag.pos[2]>=last&&drag.pos[2]<=2.50001);
        last=drag.pos[2];
        if(drag.done)break;
        b.send('pose',{round:i,pos:[5,0,-4],yaw:0});
      }
      assert.ok(Math.abs(last-2.5)<.001);
      b.send('pose',{round:i,pos:[5,0,-4],yaw:0});
      b.send('pose',{round:i,pos:[0,0,last],yaw:0,revision:1});
      assert.deepEqual((await a.next('pose')).pos,[0,0,last]);
    }
    if(i===3){
      a.send('pose',{round:i,pos:[0,4.5,0],yaw:0});
      b.send('pose',{round:i,pos:[-3,4.5,0],yaw:0});
      await a.next('pose');await b.next('pose');
      b.send('skill',{round:i,dir:[1,0,0]});
      assert.equal((await a.next('gesture')).name,'claw');
      const hold=await a.next('drag');
      assert.deepEqual(hold.pos,[0,4.5,0]);
      assert.deepEqual((await b.next('clawPose')).pos,hold.pos);
      assert.equal((await a.next('scratch')).index,0);
      assert.deepEqual((await a.next('hp')).hp,[90,100]);
      a.send('pose',{round:i,revision:hold.revision,pos:[0,4.5,4],yaw:0});
      b.send('pose',{round:i,pos:[-3,4.5,0],yaw:Math.PI});
      assert.equal((await a.next('scratch')).index,1);
      assert.deepEqual((await a.next('hp')).hp,[80,100]);
      let msg,peak=0;
      do{
        msg=await a.next('drag');
        assert.deepEqual(msg.pos,(await b.next('clawPose')).pos);
        assert.equal(msg.pos[2],0);
        peak=Math.max(peak,msg.pos[1]);
      }while(!msg.done);
      assert.ok(peak>7&&msg.pos[0]>9);
    }
    if(i===5){
      b.send('pose',{round:i,pos:[-42.5,6.4,0],yaw:0});
      assert.equal((await a.next('armor')).owner,1);
      assert.deepEqual((await a.next('hp')).armor,[0,10]);
      a.send('pose',{round:i,pos:[-40,6.4,0],yaw:0});
      await b.next('pose');
      a.send('fire',{round:i,dirs:Array.from({length:9},()=>[-1,-.3,0])});
      assert.equal((await b.next('flash')).weapon,'shotgun');
      const result=await a.next('hp');
      assert.deepEqual(result.hp,[100,91.9]);
      assert.deepEqual(result.armor,[0,9]);
      b.send('fire',{round:i,dirs:[[1,-.25,0]],scoped:true});
      assert.equal((await a.next('flash')).weapon,'sniper');
      assert.deepEqual((await a.next('hp')).hp,[95,91.9]);
    }
    const r=await a.next('result');
    assert.deepEqual(r,await b.next('result'));
    assert.equal(r.switchMs,i===5?0:300);
    if(i===1){
      b.send('switchHero',{round:i,hero:'tocon'});
      b.send('switchHero',{round:i,hero:'cadete'});
      b.send('switchHero',{round:i,hero:'invalid'});
      a.send('switchHero',{round:i-1,hero:'cadete'});
    }
    if(i===2)b.send('switchHero',{round:i,hero:'anarcogato'});
    assert.equal(r.winner,i===5?0:[1,3,4].includes(i)?1:-1);assert.equal(r.final,i===5);
    assert.deepEqual(r.score,[i===5?1:0,i>=4?3:i>=3?2:1]);
  }
  console.log('OK: private codes, isolation, disconnect, queue, picks, poses, headshot, HP, five timed rounds and ties.');
}finally{for(const s of sockets)s.terminate();server.close()}
