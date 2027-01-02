import './lobby.css';
import {setVolume} from './mixer.ts';
import type {Arena} from './arena.ts';
import type {Character} from './characters.ts';
const el=(id:string)=>document.getElementById(id)!;
const field=(id:string)=>el(id) as HTMLInputElement;
const local=location.protocol==='file:';
const base=local?'http://127.0.0.1:10000/':location.origin+'/';
const wsUrl=import.meta.env.VITE_WS_URL||(location.port==='5173'?'ws://'+location.hostname+':10000/ws':base.replace(/^http/,'ws')+'ws');
export function lobby(home:()=>void,resume:()=>void,clear:()=>void,event:(d:any)=>void){
  let ws:WebSocket|undefined,index=0,round=0,limit=0,game=false,online=false,pick=false;
  let lastSecond=-1;
  const digits=(n:number)=>String(n).padStart(2,'0');
  const time=(seconds:number)=>digits(Math.floor(seconds/60))+':'+digits(seconds%60);
  function clock(seconds:number){
    const elapsed=Math.floor(online?Math.min(limit,seconds):seconds);
    if(elapsed===lastSecond)return;
    lastSecond=elapsed;
    el('elapsedTime').textContent=time(elapsed);
    el('remainingTime').textContent=online?'Quedan '+time(limit-elapsed):'';
  }
  function startClock(label:string){
    lastSecond=-1;
    el('roundScore').textContent=label;
    el('clock').hidden=false;
    clock(0);
  }
  const options=el('options');
  const note=(s:string)=>el('note').textContent=s;
  const settingsKeys=['normal','optic','volume','music'];
  for(const key of settingsKeys){
    const slider=field(key);
    try{slider.value=localStorage.getItem('sky.'+key)??slider.defaultValue}catch{}
    slider.oninput=()=>{
      el(key+'Val').textContent=slider.value+'%';
      setVolume(key,Number(slider.value));
      try{localStorage.setItem('sky.'+key,slider.value)}catch{}
    };
    slider.dispatchEvent(new Event('input'));
  }
  el('defaults').onclick=()=>{for(const name of settingsKeys){
    field(name).value=field(name).defaultValue;field(name).dispatchEvent(new Event('input'));
  }};
  function page(name:string,msg=''){
    for(const id of ['actions','wait','rooms'])el(id).hidden=id!==name;
    el('invites').hidden=true;el('cancel').hidden=name==='actions';
    document.body.classList.add('front');el('status').textContent=msg;note('');
  }
  function close(){
    const old=ws;ws=undefined;old?.close();
    online=pick=game=false;round=0;options.hidden=el('summary').hidden=el('clock').hidden=true;
    home();
  }
  function back(){close();page('actions')}
  function exit(msg:string){close();page('wait',msg)}
  function settings(){
    if(!options.hidden)return;
    clear();options.hidden=false;
    el('notice').textContent=online?'La partida online sigue en curso. Salir termina el duelo.':'Los cambios se guardan en este navegador.';
    el('abandon').hidden=!game;el('resume').textContent=game?'Continuar':'Volver';
    if(document.pointerLockElement)document.exitPointerLock();
  }
  el('resume').onclick=()=>{options.hidden=true;if(game)resume()};
  el('prefs').onclick=settings;
  el('abandon').onclick=el('cancel').onclick=el('back').onclick=back;
  el('private').onclick=()=>{page('rooms');field('code').focus()};
  function select(network:boolean){
    pick=network;document.body.classList.remove('front');
    el('training').parentElement!.hidden=network;
    document.querySelector('.mapTitle')!.textContent=network?'Vota el mapa · 1 voto por jugador':'Elige la arena';
    el('start').textContent=network?'Confirmar voto y personaje':'Entrar a la arena ❯❯';
  }
  el('practice').onclick=()=>select(false);
  function send(type:string,fields:object={}){
    if(ws?.readyState!==WebSocket.OPEN)return false;
    if(type==='pose'&&ws.bufferedAmount>2048)return false;
    ws.send(JSON.stringify({type,round,...fields}));return true;
  }
  function invite(code:string){
    el('status').textContent='Esperando al invitado';
    el('invites').hidden=false;el('roomCode').textContent=code;
    field('link').value=base+'?sala='+code;
    if(/localhost|127\.0\.0\.1/.test(base))note('Enlace local. Para invitar a otro equipo, abre el juego desde la dirección de red del servidor.');
    for(const key of ['copyCode','copyLink'])el(key).onclick=async()=>{
      try{await navigator.clipboard.writeText(key==='copyCode'?code:field('link').value);note('Copiado')}
      catch{
        const temp=document.createElement('textarea');temp.value=key==='copyCode'?code:field('link').value;
        document.body.append(temp);temp.select();const ok=document.execCommand('copy');temp.remove();
        note(ok?'Copiado':'Selecciona el código o el enlace para copiarlo.');
      }
    };
  }
  function receive(d:any){
    if(d.type==='exit')return exit(d.message);
    if(d.type==='private')return invite(d.code);
    if(d.type==='waiting')return page('wait','Buscando rival…');
    if(d.type==='pick')return select(true);
    if(d.type==='round'){
      document.body.classList.remove('front');
      index=d.index;round=d.round;game=true;limit=Math.ceil(d.ms/1000);
      startClock('Ronda '+round+'/5 · '+d.score[index]+' – '+d.score[1-index]);
      el('summary').hidden=true;
    }
    if(d.type==='result'){
      const diff=d.score[index]-d.score[1-index];
      if(d.final)return exit((diff===0?'Empate':diff>0?'Victoria':'Derrota')+' · '+d.score[index]+' – '+d.score[1-index]);
      options.hidden=true;
      el('roundResult').textContent=(d.winner<0?'Empate':d.winner===index?'Ronda ganada':'Ronda perdida')+' · '+d.score[index]+' – '+d.score[1-index];
      el('clock').hidden=true;
    }
    event({...d,index});
  }
  function connect(type:string,code=''){
    online=true;page('wait',type==='queue'?'Buscando rival…':'Conectando…');
    const failure=()=>exit(local?'Servidor local apagado. Abre Jugar-online.cmd.':'Se perdió la conexión con el servidor.');
    try{
      const conn=ws=new WebSocket(wsUrl);
      conn.onopen=()=>{if(conn===ws)send(type,{code})};
      conn.onmessage=e=>{if(conn===ws)receive(JSON.parse(e.data))};
      conn.onclose=()=>{if(conn===ws)failure()};
    }catch{failure()}
  }
  el('queue').onclick=()=>connect('queue');
  el('create').onclick=()=>connect('create');
  function join(){
    const input=field('code').value.trim();
    const code=(input.match(/[?&]sala=([a-z0-9]+)/i)?.[1]??input).toUpperCase();
    if(!/^[A-Z2-9]{7}$/.test(code))return note('Introduce un código de 7 caracteres.');
    connect('join',code);
  }
  el('join').onclick=join;
  field('code').onkeydown=e=>{if(e.key==='Enter')join()};
  const code=new URLSearchParams(location.search).get('sala');
  if(code){field('code').value=code;page('rooms');join()}
  return {send,back,settings,
    get playing(){return game},get online(){return online},get paused(){return !options.hidden},
    get choosing(){return options.hidden&&!document.body.classList.contains('front')},
    sensitivity:(aim:number)=>.000021*((1-aim)*Number(field('normal').value)+aim*Number(field('optic').value)),
    choose(hero:Character,map:Arena){
      if(!pick){game=true;startClock('');return true}
      send('choose',{hero,map});page('wait','Esperando al rival…');return false;
    },
    clock
  };
}
