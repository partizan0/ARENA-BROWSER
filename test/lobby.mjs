import {readFileSync} from 'node:fs';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {WebSocketServer,WebSocket} from 'ws';
import {matches} from '../src/server/matches.ts';
import {build} from 'esbuild';
import {runInNewContext} from 'node:vm';

const html=readFileSync('index.html','utf8');
const result=await build({entryPoints:['src/client/lobby.ts'],bundle:true,write:false,format:'iife',globalName:'ui',loader:{'.css':'empty'},define:{'import.meta.env.VITE_WS_URL':'""'}});
const server=new WebSocketServer({host:'127.0.0.1',port:0});
await once(server,'listening');
matches(server);
const base='http://127.0.0.1:'+server.address().port;
const preferences=new Map();
const clients=[];
function client(url=base){
  const nodes=new Map();
  for(const [tag,id] of html.matchAll(/<[^>]*? id="([^"]+)"[^>]*>/g)){
    nodes.set(id,{value:tag.match(/value="(.*?)"/)?.[1],hidden:tag.includes('hidden'),parentElement:{},
      focus(){},dispatchEvent(){this.oninput?.()}});
  }
  const get=id=>nodes.get(id),classes=new Set(['front','choosing']);
  const document={body:{classList:{add:x=>classes.add(x),remove:x=>classes.delete(x),contains:x=>classes.has(x)}},
    getElementById:get,querySelector:()=>({})};
  const context={document,location:new URL(url),performance,WebSocket,URLSearchParams,Event,
    localStorage:{setItem:(k,v)=>preferences.set(k,v),getItem:k=>preferences.get(k)}};
  runInNewContext(result.outputFiles[0].text,context);
  const events=[];
  const app=context.ui.lobby(()=>{},()=>{},()=>{},d=>events.push(d));
  clients.push(app);
  return {app,get,events,click:id=>get(id).onclick()};
}
async function until(fn){
  for(let i=0;i<200;i++){if(fn())return;await new Promise(resolve=>setTimeout(resolve,10))}
  assert.fail('Timeout in lobby');
}
try{
  const practice=client();
  practice.app.choose('cadete','faro');
  assert.equal(practice.get('clock').hidden,false);
  assert.equal(practice.get('elapsedTime').textContent,'00:00');
  practice.app.clock(120.25);
  assert.equal(practice.get('elapsedTime').textContent,'02:00');
  practice.app.back();assert.equal(practice.get('clock').hidden,true);
  const a=client();a.click('prefs');assert.ok(a.app.paused);
  a.get('normal').value='135';a.get('normal').oninput();
  a.get('volume').value='42';a.get('volume').oninput();
  a.get('music').value='0';a.get('music').oninput();
  a.get('optic').value='32';a.get('optic').oninput();a.click('resume');
  a.click('private');a.click('create');
  await until(()=>a.get('link').value);
  const b=client(a.get('link').value);
  assert.equal(b.get('volumeVal').textContent,'42%');
  assert.equal(b.get('musicVal').textContent,'0%');
  assert.equal(b.app.sensitivity(1),.000021*32);assert.equal(b.app.sensitivity(0),.000021*135);
  await until(()=>a.app.choosing&&b.app.choosing);
  a.app.choose('anarcogato','faro');b.app.choose('tocon','caldera');
  await until(()=>a.app.playing&&b.app.playing);
  assert.equal(a.events[0].ms,600000);
  assert.equal(a.get('remainingTime').textContent,'Quedan 10:00');
  a.app.clock(125.9);
  assert.equal(a.get('elapsedTime').textContent,'02:05');
  assert.equal(a.get('remainingTime').textContent,'Quedan 07:55');
  a.app.clock(601);assert.equal(a.get('remainingTime').textContent,'Quedan 00:00');
  assert.equal(a.events[0].map,b.events[0].map);
  a.app.back();await until(()=>!b.app.online);
  a.click('queue');b.click('queue');
  await until(()=>a.app.choosing&&b.app.choosing);
  console.log('OK: lobby controls, saved sensitivities, generated private link, mixed votes, ten-minute clock and requeue.');
}finally{
  clients.forEach(c=>c.back());
  server.clients.forEach(s=>s.terminate());server.close();
}
