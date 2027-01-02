import {abilityFX} from './abilityFX.ts';
import {melee,inReach,salmonView} from './salmon.ts';
import './feedback.css';
import {ropeCooldown,magic,charge,castRope,pull,card,detonateCards,arm} from './mauri.ts';
import {magicView,handView,type Trick} from './mauriView.ts';
import {startSlide} from './motion.ts';
import {ballCooldown,hippo,recharge,bounce,useHippo,checkMines,type EventJ} from './javi.ts';
import {hippoView} from './javiView.ts';
import {repel,bounceSpeed} from './motion.ts';
import {suit,activate,launch,protection,trail,stepBombs,specs} from './cadet.ts';
import {cadetView,cadetFX} from './cadetView.ts';
import * as T from 'three';
import {armorView} from './armorView.ts';
import {armorMax,collectArmor} from './armor.ts';
import {launcher,rocket,advanceRocket,blastDirection,impulse,type Rocket} from './rockets.ts';
import {damage,connect} from './combat.ts';
import {rocketScene,launcherView} from './rocketView.ts';
import {pixelHarbor} from './pixelHarbor.ts';
import {exposure,flood,waveAge} from './lava.ts';
let lavaDamage=exposure(),inCaldera=false;
import {tide,period,zones} from './tide.ts';
import {score,silence} from './music.ts';
let arenaStart=0,cycle=0,nextSync=0,haveClock=false;
import {createPlayer, move, tick} from './motion.ts';
import {solids, spawns,chooseArena,type Arena} from './arena.ts';
import {caldera} from './caldera.ts';
import {elderView} from './tocon.ts';
import {createViewModel} from './rifle.ts';
import {loadout, reload, reloadTime, updateCombat,triggerControl,refill,pelletPattern,bonus,sniperCost} from './combat.ts';
import {impacts} from './impacts.ts';
import {weaponAudio} from './report.ts';
import {footsteps,cues,presence,soundBits,type Cue} from './presence.ts';
import {practice} from './practice.ts';
import './style.css';
import './select.css';
import {selector} from './selector.ts';
import {claw,roster,reach,switchMs,type Character} from './characters.ts';
import {newSpray, punch, recover, dispersion, shotDirection} from './recoil.ts';

const ui=(id:string)=>document.getElementById(id)!;
import {lobby} from './lobby.ts';
import {opponent} from './opponent.ts';
const camera=new T.PerspectiveCamera(76,innerWidth/innerHeight,.044,420);
camera.rotation.order='YXZ';
const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate=false;
renderer.shadowMap.needsUpdate=true;
document.body.appendChild(renderer.domElement);
function resize(){
  renderer.setPixelRatio(Math.min(1.6,devicePixelRatio));
  renderer.setSize(innerWidth,innerHeight);
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();
}
resize();
window.addEventListener('resize',resize);
const model=createViewModel(renderer),elder=elderView(renderer);
const drawCadet=cadetView(renderer),fx=cadetFX();
const local=suit(),remote=suit();
const positions:T.Vector3[][]=[[],[]];
const sparks=abilityFX(),drawSalmon=salmonView(renderer);
let swingAt=-10,nextSpark=0;
const predicted=new Map<number,{r:Rocket,at:number,confirmed:number}>();
const drawLauncher=launcherView(renderer);
let rockets=0,rocketShot=-10,roundStart=0,serial=0;
const flying:{id:number,r:Rocket}[]=[];
renderer.autoClear=false;
const c=loadout(),ammo=ui('ammo'),ammoNumber=ammo.querySelector('output')!;
const life={player:ui('player'),rival:ui('rival')};
function drawHUD(){
  const n=performance.now()*.001<local.cat?"∞":String(rockets||(c.cat&&controls.scoped?Math.min(c.attempts,Math.floor(c.ammo/sniperCost)):c.ammo));
  if(n!==ammoNumber.textContent){
    ammoNumber.textContent=n;
  }
  ammo.className=rockets?(rockets===1?'low':''):!c.ammo?'empty':c.ammo<=(c.triple?1:6)?'low':'';
  for(const key of ['player','rival'] as const){
    const el=life[key],value=String(c[key]);
    const charges=key==='player'?c.armor:c.rivalArmor;
    if(el.dataset.armor!==String(charges)){
      el.dataset.armor=String(charges);
      el.style.setProperty('--armor',charges*100/armorMax+'%');
      el.classList.toggle('armored',charges>0);
      el.setAttribute('aria-valuetext',value+' de vida, '+charges+' cargas de armadura');
    }
    if(el.getAttribute('aria-valuenow')!==value){
      el.setAttribute('aria-valuenow',value);
      el.setAttribute('aria-valuetext',value+' de vida, '+charges+' cargas de armadura');
      el.style.setProperty('--hp',String(c[key]/100));
      el.querySelector('strong')!.textContent=String(Math.ceil(c[key]));
    }
  }
}
const controls=triggerControl(),scope=ui('scope'),audio=weaponAudio();
const gait=footsteps(),previous=createPlayer(),viewer=new T.Vector3();
const effects=ui('effects');
const injury=ui('injury'),chain=ui('chain'),critical=ui('critical');
let lastHead=-10,tierUntil=0,rivalHero:Character='anarcogato';
const levelsHeard=[0,0],expires=[0,0];
function announce(t:number,head:boolean,tier=c.combo,rival=false){
  const slot=Number(rival);
  const upgrade=tier>=2&&(t>=expires[slot]||levelsHeard[slot]!==tier);
  levelsHeard[slot]=tier;expires[slot]=t+3;
  if(!rival)tierUntil=c.until;
  if(head){
    critical.textContent=rival?'¡Impacto en tu cabeza!':'✦ ¡A la cabeza! ✦';
    critical.style.color=rival?'#ff7188':'#ffdf59';
    audio.accent(1);
    critical.getAnimations().forEach(a=>a.cancel());
    critical.animate([{opacity:1,transform:'translate(-50%,10px) scale(1.2)'},
      {opacity:1,transform:'translate(-50%,0)',offset:.54},
      {opacity:0,transform:'translate(-50%,-8px)'}],590);
    lastHead=t;
  }
  if(!upgrade)return;
  audio.accent(tier);
  chain.style.setProperty('--accent',['','','#58ffdf','#ffda50','#ff527e'][tier]);
  chain.innerHTML='COMBO <b>×'+tier+'</b><small>'+(rival?'RIVAL · ':'')+['','','DOBLE','TRIPLE','BRUTAL'][tier]+'　 +'+bonus[tier]+'% DE DAÑO</small>';
  chain.getAnimations().forEach(a=>a.cancel());
  chain.animate([{opacity:0,transform:'translate(-50%,14px) scale(1.56) rotate(-7deg)'},
    {opacity:1,transform:'translate(-50%,0) scale(.94) rotate(-3deg)',offset:.08},
    {opacity:1,transform:'translate(-50%,0) scale(1) rotate(-3deg)',offset:.16},
    {opacity:1,transform:'translate(-50%,0) rotate(-3deg)',offset:.77},
    {opacity:0,transform:'translate(-50%,-20px) scale(.86) rotate(-3deg)'}],1380);
}
function hurt(amount:number){
  audio.damage(character,amount);
  injury.getAnimations().forEach(a=>a.cancel());
  injury.animate([{opacity:Math.min(1,.53+amount*.046)},{opacity:0}],{duration:390,easing:'ease-out'});
}
function motionPulse(color:string,ms:number){
  effects.animate([{boxShadow:'inset 0 0 6vw '+color},{boxShadow:'inset 0 0 0 transparent'}],{duration:ms,easing:'ease-out'});
}
let pendingSounds=0,oldHealth=100,oldRival=100;
function setup(id:Arena){
  const panels:T.Box3[]=[],scene=new T.Scene();
  const stage=tide(id,solids,solids.map(b=>new T.Box3(new T.Vector3(b.x-b.w/2,b.base,b.z-b.d/2),new T.Vector3(b.x+b.w/2,b.top,b.z+b.d/2))));
  const animate=id==='faro'?pixelHarbor(scene,stage):caldera(scene,panels);
  const hitBoxes=stage.walls.slice();
  const arsenal=rocketScene(scene,id);
  hitBoxes.push(...arsenal.tracks.map(l=>l.box));
  const blocks=stage.blocks.concat(arsenal.tracks.map(l=>l.block));
  return {stage,scene,animate,panels,hitBoxes,arsenal,blocks,armor:armorView(scene,id),targetDrone:practice(scene,c,hitBoxes),hits:impacts(scene)};
}
const levels=new Map<Arena,ReturnType<typeof setup>>();
let {stage,scene,animate,panels,hitBoxes,targetDrone,hits,arsenal,blocks,armor}=setup('faro');
levels.set('faro',{stage,scene,animate,panels,hitBoxes,targetDrone,hits,arsenal,blocks,armor});
let mountKey=false,stepKey=false,hookTime=-100,barrel=0;
const rider=new T.Vector3();
let aim=0,shot=-10,heavy=false,reloadStage=0,turnX=0,turnY=0;
const p=createPlayer(),keys=new Set<string>();
let yaw=0,pitch=0,locked=false,jump=false,dash=false,spawnSide=0;
let training=false,roundEnd=0,choosing=true,character:Character='anarcogato';
let climb=false,clawStart=-100,phase=0,noticeUntil=0;
const hasPowers=()=>roster[character].powers;
const feedback=ui('feedback');
const spray=newSpray(),reticle=ui('reticle');
const enemy=opponent();
function localCue(name:Cue){
  if(c.cards&&name==='dash')return;
  audio.cue(name);
  sparks.burst(name,camera.position,camera.getWorldDirection(new T.Vector3()));
}
function remoteCue(name:Cue){
  if(rivalHero==='mauri'&&name==='dash')return;
  if(rivalHero==='mauri'&&name==='reload'){audio.spatial(enemy.root.position,camera,()=>audio.magic('shuffle'));return}
  sparks.burst(name,enemy.root.position.clone().add(new T.Vector3(0,1,0)));
  audio.spatial(enemy.root.position,camera,()=>audio.cue(name),name==='step'?28:52);
}
let stunned=0,revision=0,dragging=false,hooked=false,nextPose=0;
const onlineHand=new T.Vector3();
let intermission:{start:number,duration:number,hero:Character}|undefined;
const menu=selector(renderer,(id,practiceOn,map)=>{
  if(intermission)return;
  audio.unlock();
  if(!front.choose(id,map))return;
  enter(id,practiceOn,map,0);capture();
},hero=>{
  if(!intermission)return;
  intermission.hero=hero;
  if(front.online)front.send('switchHero',{hero});
});
function beginSwitch(duration:number){
  intermission={start:performance.now(),duration,hero:character};
  choosing=true;roundEnd=Infinity;clear();silence();
  document.body.classList.add('choosing','switching');
  document.exitPointerLock();
  ui('clock').hidden=true;ui('summary').hidden=false;
  menu.select(character);
}
function endSwitch(){
  intermission=undefined;ui('summary').hidden=true;
  document.body.classList.remove('switching');
}
function enter(id:Character,practiceOn:boolean,map:Arena,side:number){
  endSwitch();
  chooseArena(map);
  document.title=(map==='faro'?'Faro 07':'La Caldera')+' — Browser Arena';
  if(!levels.has(map))levels.set(map,setup(map));
  ({stage,scene,animate,panels,hitBoxes,targetDrone,hits,arsenal,blocks,armor}=levels.get(map)!);
  character=id;training=practiceOn;choosing=false;
  document.body.classList.remove('choosing');
  renderer.setClearColor(0x000000,1);
  renderer.shadowMap.needsUpdate=true;
  arenaStart=performance.now()*.001;cycle=nextSync=0;haveClock=false;
  inCaldera=map==='caldera';
  stage.update(0);silence();
  reset(side);
}
function home(){
  endSwitch();
  silence();
  document.title='Browser Arena';
  choosing=true;clear();enemy.root.removeFromParent();document.exitPointerLock();
  document.body.classList.add('choosing');menu.select(character);
}
const front=lobby(home,capture,clear,d=>{
  const t=performance.now()*.001;
  switch(d.type){
    case 'mapClock':{
      if(d.sent<arenaStart-.5||t-d.sent>1)break;
      const estimate=(t+d.sent)*.5-d.elapsed;
      arenaStart=haveClock?arenaStart+T.MathUtils.clamp(estimate-arenaStart,-.015,.015):estimate;
      haveClock=true;break;
    }
    case 'magic':handleTrick(d,t,d.owner===d.index);break;
    case 'ropeHint':if(!marked)tell('Apunta al suelo a menos de 32 m');break;
    case 'hippo':hipEvent(d,t,d.owner===d.index);break;
    case 'repel':repel(p,new T.Vector3().fromArray(d.dir));break;
    case 'suit':
      activate(remote,d.key,t);enemy.gesture(d.key,t);remoteCue(d.key);break;
    case 'particles':
      positions[d.owner]=d.bombs.map((a:number[])=>new T.Vector3().fromArray(a));
      if(d.spent)(d.owner===d.index?local:remote).spent=true;
      break;
    case 'pop':detonate(new T.Vector3().fromArray(d.pos),t);break;
    case 'armor':
      armor.drops[d.spot].ready=d.ready;
      if(d.owner===d.index)armorNotice();else remoteCue('pickup');
      break;
    case 'pickup':
      arsenal.tracks[d.track].ready=d.ready;
      if(d.owner===d.index)equip();else {enemy.equip(true);remoteCue('pickup')}
      break;
    case 'slap':slap(new T.Vector3().fromArray(d.pos));break;
    case 'deniedRocket':
      if(predicted.delete(d.shot)){
        arsenal.hide(d.shot);rockets=Math.min(launcher.ammo,rockets+1);
      }
      break;
    case 'launched':{
      const missile=predicted.get(d.shot);
      if(missile)missile.confirmed=d.id;
      break;
    }
    case 'missile':{
      const pos=new T.Vector3().fromArray(d.pos),dir=new T.Vector3().fromArray(d.dir);
      const own=Array.from(predicted).find(([,value])=>value.confirmed===d.id);
      if(own){
        if(!d.result)break;
        arsenal.hide(own[0]);predicted.delete(own[0]);
      }
      if(d.result)explode(d.id,pos,dir,t,d.result==='hit',d.result==='floor');
      else arsenal.show(d.id,pos,dir);
      break;
    }
    case 'push':pushPlayer(d.velocity);break;
    case 'round':{
      enter(d.heroes[d.index],false,d.map,d.side);
      const s=spawns[1-d.side];
      rivalHero=d.heroes[1-d.index];
      enemy.spawn(scene,rivalHero,s.x,s.y,s.z);
      if(!locked)tell('Haz clic para controlar la cámara',4);
      break;
    }
    case 'result':beginSwitch(d.switchMs);break;
    case 'hp':
      if(d.hp[d.index]<c.player)hurt(c.player-d.hp[d.index]);
      if(d.hp[1-d.index]<c.rival){
        const lost=c.rival-d.hp[1-d.index];
        audio.spatial(enemy.root.position,camera,()=>audio.damage(rivalHero,lost),80);
        enemy.hit(t);
      }
      c.player=d.hp[d.index];c.rival=d.hp[1-d.index];
      if(d.armor){c.armor=d.armor[d.index];c.rivalArmor=d.armor[1-d.index]}
      break;
    case 'pose':
      enemy.pose(d.pos,d.yaw,d.ride,d,t);
      cues(d.events,remoteCue);
      break;
    case 'gesture':
      enemy.gesture(d.name,t,d.dir,d.limit);
      remoteCue(d.name==='step'?'dodge':d.name);
      break;
    case 'shock':audio.cue('shock');break;
    case 'impact':{
      const rival=d.owner!==d.index;
      if(!rival){c.combo=d.combo;c.until=t+3;if(d.critical)c.headUntil=t+.55}
      announce(t,d.critical,d.combo,rival);break;
    }
    case 'flash':
      enemy.shoot(t,d.weapon,d.dir,d.reload,d.empty);
      audio.spatial(enemy.root.position,camera,()=>{
        if(d.weapon==='banana')audio.tropical('banana');
        else if(d.weapon==='rocket')audio.rocket();
        else if(d.weapon==='bow')audio.bow();
        else if(d.weapon==='bomb'){audio.cue('bomb');sparks.burst('bomb',enemy.root.position.clone().add(new T.Vector3(0,.45,0)))}
        else audio.shot(d.weapon==='sniper',d.weapon==='shotgun');
      },128);
      break;
    case 'grip':
      if(!hooked){tell('¡Atrapado!');audio.cue('catch')}
      targetDrone.cancelCast();hooked=!d.done;
      enemy.forced(d.pos,t);enemy.root.position.copy(enemy.target);
      break;
    case 'drag':
      if(!d.claw&&!d.rope){enemy.grab(!d.done);if(!dragging)audio.cue('catch')}
      if(!dragging){clear();tell('¡Atrapado!');targetDrone.cancelCast()}
      dragging=!d.done;revision=d.revision;stunned=t+(d.claw||d.rope?0:.4);
      p.slideTicks=p.blast=p.bx=p.by=p.bz=0;
      [p.x,p.y,p.z]=d.pos;
      p.vx=p.vy=p.vz=p.ride=p.dash=p.climb=p.flight=p.buffer=p.boost=p.stepOffset=p.coyote=0;
      p.ground=p.grip=false;
      if(d.velocity){
        [p.vx,p.vy,p.vz]=d.velocity;
        p.flight=d.flight;p.jumps=d.jumps;p.ground=d.ground;
      }
      break;
    case 'scratch':swipe(d.index);break;
    case 'clawPose':enemy.forced(d.pos,t);break;
    case 'force':
      clear();p.vx=p.vz=p.ride=p.dash=p.climb=p.buffer=0;stunned=Math.max(stunned,t+d.seconds);tell('Aturdido',d.seconds);
  }
});
function tell(text:string,duration=.9){
  feedback.textContent=text;noticeUntil=performance.now()*.001+duration;
}
function capture(){
  audio.unlock();
  const attempt=renderer.domElement.requestPointerLock();
  attempt?.catch(()=>tell('Haz clic para controlar la cámara',2));
}
function swipe(index:number){
  const mark=document.createElement('div');
  mark.className='scratch '+(index?'reverse':'');
  for(let i=0;i<3;i++)mark.append(document.createElement('i'));
  ui('swipes').append(mark);
  mark.onanimationend=()=>mark.remove();
}
function armorNotice(){audio.cue('pickup');tell('Armadura · −10 % de daño',1.4)}
const hip=hippo(),tropical=hippoView(renderer);
function hipEvent(e:EventJ,t:number,mine=true){
  if(e.act==='end'){
    if(mine)hip.left=0;else enemy.hippo(e,t);
    return;
  }
  if(!mine)enemy.hippo(e,t);
  if(mine){
    if(e.act==='ball'){
      hip.left=5;hip.until=t+10;hip.ball=t+ballCooldown;
      controls.cancel();p.ground=false;p.buffer=p.coyote=p.flight=0;p.vy=bounceSpeed;
    }
    if(e.act==='peel')hip.peel=t+20;
    if(e.act==='beam'){
      if(front.online){recharge(hip,t);hip.fire=t+.38;if(!--hip.charges)hip.next=t+30}
      const back=new T.Vector3().fromArray(e.dir!).negate();
      repel(p,back);
    }
    if(e.act!=='burst')motionPulse(e.act==='beam'?'#22ffe487':'#ffca325e',240);
  }
  tropical.event(scene,t,e,mine,hitBoxes,camera);
  audio.spatial(new T.Vector3().fromArray(e.pos),camera,()=>audio.tropical(e.act),95);
}
function ability(act:'beam'|'peel'|'ball'){
  const t=performance.now()*.001;
  recharge(hip,t);
  if(hip.left||p.blast||t-swingAt<melee.duration)return;
  const ready=act==='beam'?(hip.charges?hip.fire:hip.next):act==='ball'?hip.ball:hip.peel;
  if(t<ready)return tell('Recarga · '+Math.ceil(ready-t)+' s');
  const dir=camera.getWorldDirection(new T.Vector3());
  if(front.online){front.send('hippo',{act,dir:dir.toArray(),view:enemy.view});return}
  const target=targetDrone.position,eye=new T.Vector3(p.x,p.y+1.62,p.z);
  const point=targetDrone.active&&new T.Ray(eye,dir).intersectSphere(new T.Sphere(target,.68),new T.Vector3());
  const event=useHippo(hip,t,act,new T.Vector3(p.x,p.y,p.z),hitBoxes,dir,point?point.distanceTo(eye):Infinity);
  if(!event)return;
  hipEvent(event,t);
  if('hit' in event&&event.hit){connect(c,t,'skill',7);targetDrone.beamPush(dir)}
}
const tricks=magicView(),drawHand=handView(renderer),deckState=magic();
let rivalCards=0,marked=false;
function handleTrick(e:Trick,t:number,mine=true){
  const target=front.online?enemy.root.position:targetDrone.position;
  const start=mine?new T.Vector3(.23,-.14,-.62).applyQuaternion(camera.quaternion).add(camera.position):
    target.clone().add(new T.Vector3(0,1.18,0));
  if(e.act==='card'){
    if(mine)deckState.charged=e.left!;
    else {
      rivalCards=e.left!;
      const dir=new T.Vector3().fromArray(e.end!).sub(new T.Vector3().fromArray(e.pos!)).normalize();
      enemy.shoot(t,'card',dir.toArray(),!!e.reload,false);
    }
  }
  if(e.act==='charge'){
    if(mine){
      deckState.charged=7;deckState.ready=t+30;motionPulse('#2cffee85',300);tell('7 cartas cargadas');
    }else rivalCards=7;
  }
  if(mine&&e.act==='anchor'){marked=true;tell('Ancla lista · Apunta al rival y pulsa clic derecho',1.8)}
  if(mine&&['miss','release','bind'].includes(e.act)){
    marked=false;
    if(e.act!=='release')deckState.ropeReady=t+ropeCooldown;
    if(e.act!=='release')tell(e.act==='bind'?'¡Rival atado!':'Lazo fallido');
  }
  if(e.act!=='release'&&!(mine&&e.act==='card')){
    const sound=e.act==='explode'?new T.Vector3().fromArray(e.pos!):start;
    audio.spatial(sound,camera,()=>audio.magic(e.act),98);
  }
  tricks.event(scene,e,t,mine,start,mine?target:new T.Vector3(p.x,p.y,p.z),hitBoxes);
}
function castMagic(act:'charge'|'rope'){
  const t=performance.now()*.001;
  if(t-swingAt<melee.duration)return;
  if(act==='rope'&&t<deckState.ropeReady)return tell('Lazo · '+Math.ceil(deckState.ropeReady-t)+' s');
  if(act==='charge'){
    if(deckState.charged)return tell('Cartas cargadas · '+deckState.charged);
    if(t<deckState.ready)return tell('Q · '+Math.ceil(deckState.ready-t)+' s');
  }
  const dir=camera.getWorldDirection(new T.Vector3());
  if(front.online){front.send('magic',{act,dir:dir.toArray(),view:enemy.view});return}
  if(act==='rope'&&t<deckState.ropeReady)return tell('Lazo · '+Math.ceil(deckState.ropeReady-t)+' s');
  if(act==='charge'){
    if(charge(deckState,t))handleTrick({act},t);
    return;
  }
  const ray=new T.Ray(camera.position,dir);
  const d=targetDrone.trace(ray,Infinity,t,false,true);
  const e=castRope(deckState,t,ray,hitBoxes,d);
  if(e)handleTrick(e,t);
  else if(!deckState.anchor)tell('Apunta al suelo a menos de 32 m');
}
function updateMagic(t:number,dt:number,feet:T.Vector3,dummy?:T.Vector3){
  if(!front.online&&c.cards){
    if(deckState.bound){
      const done=pull(deckState,t,hitBoxes,targetDrone.position,false);
      targetDrone.bind(t);
      if(done)handleTrick({act:'release'},t);
    }
    detonateCards(deckState,t,hitBoxes,targetDrone.position,dummy,(id,pos,hit)=>{
      handleTrick({act:'explode',pos:pos.toArray(),id},t);
      if(hit)damage(c,'rival',5,false);
    });
  }
  tricks.update(t,dt,hitBoxes,feet,front.online?enemy.root.position:targetDrone.position);
}
function reset(side:number){
  Object.assign(deckState,magic());tricks.reset();rivalCards=0;marked=false;
  Object.assign(hip,hippo());tropical.reset();
  lavaDamage=exposure();
  Object.assign(local,suit());Object.assign(remote,suit());positions[0]=[];positions[1]=[];
  lastHead=-10;tierUntil=0;levelsHeard.fill(0);expires.fill(0);
  for(const el of [chain,critical,injury])el.getAnimations().forEach(a=>a.cancel());
  gait.reset();pendingSounds=0;oldHealth=oldRival=100;
  armor.reset();
  arsenal.reset();flying.length=0;predicted.clear();sparks.reset();swingAt=-10;rockets=0;rocketShot=-10;roundStart=performance.now()*.001;
  stunned=revision=nextPose=0;dragging=hooked=false;
  spawnSide=side;
  Object.assign(p,createPlayer(),spawns[side]);
  yaw=-1.04+side*Math.PI;
  pitch=-.22;
  Object.assign(c,loadout(character==='tocon',character==='anarcogato',character==='javi',character==='mauri'));
  hookTime=-100;barrel=0;
  reticle.classList.toggle('triple',c.triple);
  Object.assign(spray,newSpray());
  hits.clear();heavy=false;reloadStage=turnX=turnY=0;
  roundEnd=0;targetDrone.place(training,side);
  shot=-10;aim=0;clear();clawStart=-100;phase=0;noticeUntil=0;
}
function useSuit(key:'rush'|'cat'|'guard'|'lower'){
  const t=performance.now()*.001;
  if(!activate(local,key,t)){
    if(key!=='lower'){
      const ready=key==='guard'?local.nextGuard:key==='cat'?local.cat+specs.catWait:local.rush+specs.rushWait;
      tell('Recarga · '+Math.ceil(ready-t)+' s');
    }
    return;
  }
  if(key==='cat')controls.cancel();
  front.send('suit',{key});
  localCue(key);if(key!=='lower')motionPulse('#56ffe597',260);
}
function detonate(pos:T.Vector3,t:number){
  fx.pop(pos,t);sparks.burst('pop',pos);
  audio.spatial(pos,camera,()=>audio.cue('pop'),80);
}

function slap(pos:T.Vector3){
  sparks.burst('slap',pos);
  audio.spatial(pos,camera,()=>audio.cue('slap'));
}
function fishStrike(t:number){
  if(t<swingAt+melee.cooldown){tell('Salmón · '+(swingAt+melee.cooldown-t).toFixed(1)+' s',.3);return}
  if(t-clawStart<claw.launch||targetDrone.extending||hooked)return;
  swingAt=t;controls.cancel();localCue('salmon');
  const dir=camera.getWorldDirection(new T.Vector3());
  if(front.online)front.send('melee',{dir:dir.toArray()});
  else if(targetDrone.active&&inReach(camera.position,dir,targetDrone.position,hitBoxes)){
    connect(c,t,'skill',melee.damage);targetDrone.shock(t,melee.stun);slap(targetDrone.position);
  }
}
function clear(){if(local.guard)useSuit('lower');keys.clear();climb=jump=dash=mountKey=stepKey=false;controls.cancel()}
window.addEventListener('blur',clear);
function keyCode(e:KeyboardEvent){
  if(e.code && e.code!=='Unidentified')return e.code;
  return e.key===' '?'Space':'Key'+e.key.toUpperCase();
}
window.addEventListener('keydown',e=>{
  const code=keyCode(e);
  if(intermission){
    if(!e.repeat&&/^(Digit|Numpad)[12345]$/.test(code))menu.shortcut(Number(code.slice(-1))-1);
    return;
  }
  if(front.paused){if(code==='Escape'&&!e.repeat&&!front.playing)ui('resume').click();return}
  if(code==='Escape'){
    if(!choosing)front.settings();
    else if(front.choosing)front.back();
    return;
  }
  if(choosing){
    if(document.body.classList.contains('front')&&!ui('actions').hidden&&!e.altKey&&!e.ctrlKey&&!e.metaKey){
      const items=Array.from(document.querySelectorAll<HTMLButtonElement>('#actions button'));
      const index=items.findIndex(button=>button===document.activeElement);
      if(code==='ArrowDown'||code==='ArrowUp'){
        e.preventDefault();
        const step=code==='ArrowDown'?1:-1;
        items[index<0?(step===1?0:items.length-1):(index+step+items.length)%items.length].focus();
      }else if(code==='Enter'&&index===-1&&!e.repeat){e.preventDefault();items[0].click()}
      return;
    }
    if(front.choosing&&e.code==='Enter' && !(e.target instanceof HTMLButtonElement))ui('start').click();
    return;
  }
  if(code==='KeyM'&&!e.ctrlKey){
    if(front.online)front.settings();else {home();ui('practice').click()}return;
  }
  if(roundEnd||dragging||performance.now()*.001<stunned)return;
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  if(code==='Space')e.preventDefault();
  if(e.repeat)return;
  keys.add(code);
  if(hip.left)return;
  if(c.cards&&locked&&code==='KeyQ'){castMagic('charge');return}
  if(c.banana&&locked&&code==='KeyQ'){ability('beam');return}
  if(code==='KeyF'&&locked){fishStrike(performance.now()*.001);return}
  if(code==='Space')jump=true;
  if(code==='ShiftLeft'||code==='ShiftRight'){
    if(c.cards){
      if(!locked)return;
      const now=performance.now()*.001;
      if(now<p.slideReady)return tell('Deslizamiento · '+Math.ceil(p.slideReady-now)+' s');
      const a=held('KeyD')-held('KeyA'),f=held('KeyW')-held('KeyS')||(!a?1:0);
      if(!startSlide(p,a*Math.cos(yaw)-f*Math.sin(yaw),-a*Math.sin(yaw)-f*Math.cos(yaw),now))tell('Deslízate en el suelo');
      else {audio.magic('slide');front.send('magic',{act:'slide'})}
      return;
    }
    if(c.banana){if(locked)ability('ball');return}
    if(c.bow){if(locked)useSuit('rush');return}
    if(c.triple){
      if(p.ride){p.ride=0;front.send('stop')}
      else if(!p.saddle)mountKey=true;
      else tell('Cerdito · '+Math.ceil(p.saddle*tick)+' s');
    }else if(!p.cool)dash=true;
    else tell('Dash · '+Math.ceil(p.cool*tick)+' s');
  }
  if(code==='KeyQ'&&c.bow&&locked)useSuit('cat');
  if(code==='KeyC'&&hasPowers()){
    if(!p.wait)climb=true;
    else if(p.climb)return;
    else tell('Trepa · '+Math.ceil(p.wait*tick)+' s');
  }
  if(code==='KeyQ'&&c.triple&&locked&&!roundEnd){
    const t=performance.now()*.001;
    if(t<hookTime+reach.cooldown)tell('Brazo · '+Math.ceil(hookTime+reach.cooldown-t)+' s');
    else if(targetDrone.cast(camera.position,camera.getWorldDirection(new T.Vector3()))){
      hookTime=t;controls.cancel();localCue('hook');
      front.send('skill',{dir:camera.getWorldDirection(new T.Vector3()).toArray()});
    }
  }
  if(code==='KeyQ'&&hasPowers()&&locked&&!roundEnd){
    const t=performance.now()*.001;
    if(t>=clawStart+claw.cooldown){
      clawStart=t;phase=0;controls.cancel();
    }else tell('Zarpazo · '+Math.ceil(clawStart+claw.cooldown-t)+' s');
  }
  if(code==='KeyR'&&!rockets&&performance.now()*.001>=local.cat){reload(c,performance.now()*.001);front.send('reload')}
  if(front.online)return;
  if(code==='KeyB')reset(spawnSide);
  if(code==='KeyT')reset(1-spawnSide);
  if(code==='KeyP'){training=!training;reset(spawnSide)}
});
window.addEventListener('keyup',e=>keys.delete(keyCode(e)));
document.addEventListener('pointerlockchange',()=>{
  const wasLocked=locked;
  locked=document.pointerLockElement===renderer.domElement;
  if(wasLocked&&!locked&&!choosing)front.settings();
  document.body.classList.toggle('playing',locked);
  clear();
});
document.addEventListener('mousemove',e=>{
  if(locked){
    const sensitivity=front.sensitivity(aim);
    turnX+=e.movementX*sensitivity;turnY+=e.movementY*sensitivity;
    yaw-=e.movementX*sensitivity;
    pitch=T.MathUtils.clamp(pitch-e.movementY*sensitivity,-1.53,1.53);
  }
});
reset(0);
renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());
renderer.domElement.addEventListener('mousedown',e=>{
  if(choosing||front.paused||roundEnd||dragging||performance.now()*.001<stunned)return;
  if(!locked){if(e.button===0)capture();return}
  if(hip.left)return;
  if(c.cards&&e.button===2){castMagic('rope');return}
  if(c.banana&&e.button===2){ability('peel');return}
  if(c.bow&&e.button===2){useSuit('guard');return}
  if(c.triple&&e.button===2&&!roundEnd){
    if(!p.cool)stepKey=true;
    else tell('Paso · '+Math.ceil(p.cool*tick)+' s');
    return;
  }
  if((c.ready&&!rockets&&performance.now()*.001>=local.cat)||roundEnd||p.grip||performance.now()*.001-clawStart<claw.launch)return;
  if(e.button===0&&rockets&&performance.now()*.001>=local.cat){
    const t=performance.now()*.001;
    if(t-swingAt<melee.duration||targetDrone.extending||hooked)return;
    const dir=camera.getWorldDirection(new T.Vector3()),id=++serial;
    if(front.online){
      if(!front.send('rocket',{dir:dir.toArray(),shot:id}))return;
      predicted.set(id,{r:rocket(camera.position,dir),at:t,confirmed:-1});
    }else flying.push({id,r:rocket(camera.position,dir)});
    launched(t,rockets-1);return;
  }
  if(e.button===0){controls.leftDown();if(c.cards||c.bow||c.triple||rockets)controls.leftUp()}
  if(e.button===2&&!rockets)controls.rightDown(performance.now()*.001);
});
window.addEventListener('mouseup',e=>{
  if(e.button===0)controls.leftUp();
  if(e.button===2&&c.bow)useSuit('lower');
  if(e.button===2)controls.rightUp(performance.now()*.001);
});
function equip(){
  rockets=launcher.ammo;aim=0;controls.cancel();audio.cue('pickup');
  reticle.classList.remove('triple');tell('Lanzacohetes · 5 cohetes',1.25);
}
function launched(t:number,left:number){
  rocketShot=t;rockets=left;audio.rocket();controls.cancel();
  if(!left){reticle.classList.toggle('triple',c.triple);tell('Arma principal')}
}
function pushPlayer(velocity:number[]){
  [p.vx,p.vy,p.vz]=velocity;p.ground=p.grip=false;
  p.ride=p.dash=p.climb=p.buffer=p.coyote=0;p.flight=.47;
}
function explode(id:number,pos:T.Vector3,dir:T.Vector3,t:number,hit:boolean,floor=false){
  arsenal.explode(id,pos,t,floor);audio.spatial(pos,camera,()=>audio.rocket(true),115);
  if(floor)dir=new T.Vector3(0,-1,0);
  hits.hit(t,pos,dir.clone().negate(),true,true,hit||arsenal.tracks.some(l=>l.box.distanceToPoint(pos)<.01));
}
function fire(t:number,scoped:boolean){
  directions.length=0;
  shot=t;heavy=scoped;
  if(c.cards)audio.magic('card');else if(c.banana)audio.tropical('banana');else if(c.bow)audio.bow();else audio.shot(scoped,c.triple);
  if(c.triple){
    barrel=2-c.ammo;
    for(const pellet of pelletPattern(Math.random()*Math.PI))traceShot(t,pellet,false);
  }else traceShot(t,undefined,scoped);
  front.send('fire',{dirs:directions,scoped,view:enemy.view});
  punch(spray,t,c.triple);
}
const directions:number[][]=[];
function traceShot(t:number,offset:{x:number,y:number}|undefined,scoped:boolean){
  const dir=shotDirection(camera.quaternion,offset);
  if(front.online)directions.push(dir.toArray());
  const ray=new T.Ray(camera.position,dir),point=new T.Vector3();
  let distance=110,wall:T.Box3|undefined;
  for(const box of hitBoxes){
    if(!ray.intersectBox(box,point))continue;
    const d=point.distanceTo(camera.position);
    if(d<distance){distance=d;wall=box}
  }
  const result=targetDrone.trace(ray,distance,t,scoped);
  if(c.cards){
    if(!front.online){
      const energized=card(deckState),end=ray.at(result,new T.Vector3()),surface=result<distance||!wall?-1:hitBoxes.indexOf(wall);
      const id=energized&&result<110?arm(deckState,t,ray,end,hitBoxes,surface,targetDrone.position):0;
      handleTrick({act:'card',end:end.toArray(),id,wall:surface,energized,left:deckState.charged},t);
    }
    return;
  }
  if(result<distance){
    hits.hit(t,ray.at(result,point),dir.clone().negate(),true,scoped,true);
  }else if(wall){
    const kind=blocks[hitBoxes.indexOf(wall)].kind;
    // Snap the decal to the visible cladding without changing damage or cover.
    const probe=new T.Vector3();
    let surface=wall,depth=result;
    ray.at(result,point);
    for(const panel of panels){
      if(panel.distanceToPoint(point)>.15||!ray.intersectBox(panel,probe))continue;
      const d=probe.distanceTo(camera.position);
      if(d<depth&&d>result-.24){depth=d;surface=panel}
    }
    const normal=new T.Vector3();
    ray.at(depth,point);
    for(const axis of ['x','y','z'] as const){
      if(Math.abs(point[axis]-surface.min[axis])<.0001){normal[axis]=-1;break}
      if(Math.abs(point[axis]-surface.max[axis])<.0001){normal[axis]=1;break}
    }
    if(kind!=='bumper')hits.hit(t,point,normal,['cargo','rail','gantry','bridge','plant','deck'].includes(kind),scoped,hitBoxes.indexOf(wall)>=solids.length||stage.parts.some(({i})=>hitBoxes[i]===wall));
  }
}

let last=performance.now(),elapsed=0;
const held=(code:string)=>Number(keys.has(code));
function frame(now:number){
  const dt=Math.min((now-last)*.001,.1);
  if(front.paused&&!front.online&&!choosing){arenaStart+=(now-last)*.001;silence()}
  last=now;
  if(intermission){
    const {start,duration,hero}=intermission;
    const remaining=T.MathUtils.clamp(start+duration-now,0,duration);
    ui('switchSeconds').textContent=String(Math.ceil(remaining/1000));
    ui('switchProgress').style.transform='scaleX('+remaining/duration+')';
    if(!front.online&&remaining===0){
      arenaStart+=(now-start)*.001;
      character=hero;choosing=false;endSwitch();
      document.body.classList.remove('choosing');ui('clock').hidden=false;
      renderer.setClearColor(0x000000,1);renderer.shadowMap.needsUpdate=true;
      reset(spawnSide);tell('Haz clic para controlar la cámara',4);
    }
  }
  if(choosing){if(!document.body.classList.contains('front'))menu.draw(now*.001);requestAnimationFrame(frame);return}
  if(front.paused&&!front.online){
    roundStart+=dt;
    if(p.slideReady)p.slideReady+=dt;
    if(deckState.ready)deckState.ready+=dt;
    if(deckState.ropeReady)deckState.ropeReady+=dt;
    if(deckState.hold)deckState.hold+=dt;
    if(deckState.bound)deckState.last+=dt;
    for(const f of deckState.fuses)f.at+=dt;
    for(const k of ['next','fire','peel','ball','until'] as const)if(hip[k])hip[k]+=dt;
    for(const m of hip.mines)m.land+=dt;
    if(c.bow){
      for(const key of ['rush','cat','nextGuard','nextBomb'] as const)if(local[key])local[key]+=dt;
      for(const b of local.bombs){b.end+=dt;b.last+=dt}
    }
    requestAnimationFrame(frame);return;
  }
  elapsed+=dt;
  const t=now*.001;
  const time=t-roundStart,small=t<local.cat,guard=t<local.guard;
  const arenaTime=Math.max(0,t-arenaStart);
  front.clock(arenaTime);
  if(roundEnd)silence();
  else score(audio.context,arenaTime,inCaldera?'caldera':'faro');
  if(front.online&&!roundEnd&&t>=nextSync){front.send('syncMap',{sent:t});nextSync=t+15}
  if(inCaldera&&!roundEnd){
    const n=Math.floor(arenaTime/flood.period);
    if(n>cycle){
      cycle=n;
      tell('¡Lava! Sube a una plataforma',3);
      motionPulse('#ff5317',620);
    }else if(cycle===n&&waveAge(arenaTime)>=flood.duration){
      cycle=n+.25;tell('La lava se retira',flood.travel);
    }else if(cycle<n+.5&&arenaTime>=(n+1)*flood.period-5){
      cycle=n+.5;tell('Lava en 5 s · Busca altura',4.5);
      motionPulse('#ff9221',500);
    }
  }
  if(!inCaldera&&!roundEnd){
    const n=Math.floor(arenaTime/period);
    if(n>cycle){
      cycle=n;tell('FARO 07 · '+zones[n%zones.length],3);motionPulse('#45ffed',380);
    }else if(arenaTime>=(n+1)*period-4&&cycle===n){
      cycle=n+.5;tell('Faro 07 · Cambio de sector en 4 s',3.5);
    }
  }
  const feet=new T.Vector3(p.x,p.y,p.z);
  const previousWait=p.wait;
  if(front.online){
    enemy.update(t,dt,viewer.set(p.x,p.y+1,p.z),remoteCue,rivalCards>0);
  }
  if(hip.left&&t>=hip.until)hip.left=0;
  while(elapsed>=tick){
    stage.update(Math.max(0,arenaTime-elapsed+tick),dragging?undefined:p);
    for(const l of arsenal.tracks)l.move(time-elapsed+tick,dragging?undefined:p);
    if(dragging){elapsed=0;break}
    const flying=!!p.ride||mountKey;
    const a=held('KeyD')-held('KeyA'),f=held('KeyW')-held('KeyS')||(!a&&(dash||stepKey||flying)?1:0);
    const len=Math.hypot(a,f)||1;
    Object.assign(previous,p);
    move(p,{x:(a*Math.cos(yaw)-f*Math.sin(yaw))/len,z:(-a*Math.sin(yaw)-f*Math.cos(yaw))/len,jump,dash,rush:!!hip.left||t<local.rush,acrobatic:roster[character].doubleJump,climb,
      vertical:flying?held('Space'):held('KeyW')-held('KeyS'),mount:mountKey,dodge:stepKey,pitch},blocks,hip.left?[]:undefined);
    if(hip.left&&p.ground){
      const pos=new T.Vector3(p.x,p.y,p.z);
      const e=bounce(hip,pos,targetDrone.active?targetDrone.position:undefined,hitBoxes);
      if(front.online)front.send('bounce',{pos:e.pos});
      else {hipEvent(e,t);if(e.hit)connect(c,t,'skill',5)}
      if(hip.left){p.vy=bounceSpeed;p.ground=false;p.coyote=p.buffer=0}
    }
    gait.tick(p,previous,tick);
    if(stepKey){refill(c);localCue('dodge');front.send('step')}
    if(mountKey)front.send('ride');
    if(flying&&(front.online?rider.set(p.x,p.y,p.z).distanceTo(enemy.target)<1.47:targetDrone.ram(rider.set(p.x,p.y+1.14,p.z),t))){
      front.send('ram');
      p.ride=0;p.vx=p.vz=p.vy=0;localCue('ram');tell('Embestida');
    }
    stepKey=mountKey=false;
    climb=jump=dash=false;elapsed-=tick;
  }
  const v=Math.hypot(p.vx,p.vz);
  feet.set(p.x,p.y,p.z);
  const dummy=!front.online&&targetDrone.active?targetDrone.position:undefined;
  updateMagic(t,dt,feet,dummy);
  if(trail(local,t,feet,dummy,hitBoxes)&&!roundEnd){
    connect(c,t,'skill',3);targetDrone.shock(t);localCue('shock');tell('Aturdido · 3 s');
  }
  if(!front.online&&hip.mines.length)checkMines(hip,t,hitBoxes,dummy?.clone().add(new T.Vector3(0,-.64,0)),(e,hit)=>{
    hipEvent(e,t);if(hit)connect(c,t,'skill',7);
  });
  tropical.update(t,dt,hitBoxes);
  trail(remote,t,enemy.root.position);
  if(!front.online&&!roundEnd)stepBombs(local,t,hitBoxes,dummy,(pos,hit)=>{
    detonate(pos,t);if(hit)connect(c,t,'skill',6);
  });
  fx(scene,t,front.online?positions.flat():local.bombs.map(b=>b.pos),[local.path,remote.path]);
  if(!front.online&&!rockets&&!roundEnd){
    for(const l of arsenal.tracks)if(l.touch(rider.set(p.x,p.y,p.z),time)){
      l.ready=time+launcher.respawn;equip();break;
    }
  }
  arsenal.update(time,t);
  if(!front.online&&!roundEnd&&collectArmor(armor.drops,p,c,time)>=0)armorNotice();
  armor.update(time);
  const sounds=gait.read(controls.scoped)&(c.triple?~soundBits.dash:-1);
  if(!roundEnd&&!dragging)cues(sounds,name=>{
    localCue(name);
    if(name==='dash'||name==='pad')motionPulse('#53eaff89',260);
    if(name==='land')motionPulse('#10183154',155);
  });
  if(front.online&&!dragging){
    pendingSounds|=sounds;
    if(t>=nextPose&&front.send('pose',{pos:[p.x,p.y,p.z],yaw,revision,stamp:t-elapsed,
      ...presence(p,pitch,pendingSounds,controls.scoped)})){
      // Keep the transmission cadence independent of the monitor refresh rate.
      nextPose=nextPose+1/40>t?nextPose+1/40:t+1/40;
      pendingSounds=0;
    }
  }
  if(previousWait>0&&!p.wait)tell('Trepa lista');
  const age=t-clawStart;
  const swinging=t-swingAt<melee.duration;
  const busy=!!hip.left||swinging||age<claw.launch || p.grip || targetDrone.extending||t<stunned||hooked||dragging||front.paused;
  document.body.classList.toggle('climbing',p.climb>0);
  const hint=t<noticeUntil;
  if(!hint)feedback.textContent=p.ride?'Vuelo · '+Math.ceil(p.ride*tick)+' s':p.climb?'Trepa  ·  '+Math.ceil(p.climb*tick)+' s':'';
  if(c.cards&&!hint)feedback.textContent=[marked?'Ancla lista':'',deckState.charged?'Q · '+deckState.charged+'/7':''].filter(Boolean).join(' · ');
  if(c.banana){
    recharge(hip,t);
    if(!hint)feedback.textContent=hip.left?'Balón · '+hip.left+' rebotes':'Q · '+(hip.charges?hip.charges+'/3':Math.ceil(hip.next-t)+' s');
  }
  if(c.bow&&!hint)feedback.textContent=([['Escudo',local.guard],['Gata',local.cat],['Estela',local.rush]] as const)
    .filter(([,end])=>t<end).map(([name,end])=>name+' '+Math.ceil(end-t)+' s').join(' · ');
  if(c.cat)model.abilityPose(t,dt,age,p.grip);
  camera.position.set(p.x,p.y+(small?.44:hip.left?.64:p.slideTicks?1.04:1.62)+T.MathUtils.clamp(p.stepOffset,-.32,.14),p.z);
  recover(spray,t,dt);
  camera.rotation.set(T.MathUtils.clamp(pitch+spray.rise,-1.55,1.55),yaw+spray.side,0);
  if(busy||(!small&&!rockets&&c.ready)||roundEnd)controls.cancel();
  const scoped=controls.scoped;
  aim=T.MathUtils.clamp(aim+dt*(scoped?6.25:-8),0,1);
  const zoom=aim*aim*(3-2*aim);
  reticle.hidden=scoped||aim>0||busy||(!small&&!rockets&&!!c.ready);
  scope.hidden=zoom<.38;
  if(!scope.hidden)scope.style.opacity=String(T.MathUtils.smoothstep(zoom,.38,.86));
  const target=76+Math.max(0,v-8)*.68+p.boost*6;
  const opticFov=360/Math.PI*Math.atan(Math.tan(76*Math.PI/360)/4);
  camera.fov=T.MathUtils.lerp(target,opticFov,zoom);camera.updateProjectionMatrix();
  while(phase<2 && age>=claw.first+phase*claw.interval && age<claw.launch){
    if(phase===0){
      const dir=camera.getWorldDirection(new T.Vector3());
      front.send('skill',{dir:dir.toArray()});
      targetDrone.slash(camera.position,dir,t,clawStart+claw.launch);
    }
    localCue('claw');swipe(phase++);
  }
  const spread=dispersion(c.cards||c.cat||c.banana,v,p.ground);
  const pull=controls.poll(aim);
  if(small){
    updateCombat(c,t,false);
    if(pull&&!roundEnd&&!busy&&t>=local.nextBomb){
      const dir=camera.getWorldDirection(new T.Vector3());
      if(front.online){front.send('bomb',{dir:dir.toArray()});local.nextBomb=t+specs.interval}
      else launch(local,t,camera.position,dir);
      shot=t;localCue('bomb');motionPulse('#ff55775a',120);
    }
  }else if(rockets){
    updateCombat(c,t,false);
  }else if(updateCombat(c,t,pull&&!roundEnd&&!busy&&t-rocketShot>=.23,scoped))fire(t,scoped);
  else if(pull&&c.ready)front.send('reload');
  for(const [id,missile] of predicted){
    const {r,at}=missile;
    if(t-at>4){arsenal.hide(id);predicted.delete(id);continue}
    if(r.distance<100){
      if(advanceRocket(r,dt,hitBoxes,enemy.target)){
        r.distance=100;arsenal.hide(id);
      }else arsenal.preview(id,r.pos,r.dir);
    }
  }
  for(let i=flying.length-1;i>=0;i--){
    const {id,r}=flying[i];
    const result=advanceRocket(r,dt,hitBoxes,targetDrone.active?targetDrone.position:undefined,true);
    if(!result){arsenal.show(id,r.pos,r.dir);continue}
    if(result==='hit')targetDrone.rocketHit(r.dir,t);
    if(result==='floor'){
      const kick=blastDirection(r.pos,new T.Vector3(p.x,p.y,p.z),hitBoxes);
      if(kick){damage(c,'player',launcher.damage);pushPlayer(impulse(kick).toArray())}
      const droneKick=targetDrone.active&&blastDirection(r.pos,targetDrone.position,hitBoxes,true);
      if(droneKick)targetDrone.rocketHit(droneKick,t);
    }
    explode(id,r.pos,r.dir,t,result==='hit',result==='floor');flying.splice(i,1);
  }
  if(t>=nextSpark){
    nextSpark=t+.05;
    const trailType=p.dash?'dash':p.ride?'wing':p.grip?'climb':t<local.rush?'rush':guard?'guard':undefined;
    if(trailType)sparks.burst(trailType,camera.position,camera.getWorldDirection(new T.Vector3()),true);
    if(front.online){
      const type=enemy.trail(t)??(t<remote.rush?'rush':t<remote.guard?'guard':undefined);
      if(type)sparks.burst(type,enemy.root.position.clone().add(new T.Vector3(0,.8,0)),undefined,true);
    }
  }
  sparks.update(scene,dt);
  hits.update(t);
  targetDrone.update(t,dt,camera.position,locked,protection(local,t,yaw,targetDrone.position,feet));
  if(inCaldera&&!front.online&&!roundEnd)c.player=Math.max(0,c.player-lavaDamage(arenaTime,p));
  if(!front.online&&c.player<oldHealth)hurt(oldHealth-c.player);
  if(!front.online&&(c.rival<oldRival||c.until!==tierUntil)&&c.until>t)announce(t,c.headUntil===t+.55);
  if(c.rival<oldRival){
    if(!front.online&&t-lastHead>.075)audio.cue('hit');
  }
  oldHealth=c.player;oldRival=c.rival;
  if(!front.online&&(!c.player || !c.rival)){
    ui('roundResult').textContent=c.player===c.rival?'Empate':c.player?'Ronda ganada':'Ronda perdida';
    beginSwitch(switchMs);
    requestAnimationFrame(frame);return;
  }
  const ageShot=t-shot;
  const progress=c.ready?T.MathUtils.clamp(1-(c.ready-t)/reloadTime,0,1):0;
  const reloadPhase=Number(progress>.19)+Number(progress>.63)+Number(progress>.81);
  if(reloadPhase>reloadStage){if(c.cards)audio.magic('shuffle');else audio.cue('reload')}
  reloadStage=reloadPhase;
  if(c.cat)model.pose(t,dt,zoom,v,p.vy,ageShot,progress,turnX,turnY,heavy);
  const gap=4+Math.min(20,spread*innerHeight/(2*Math.tan(camera.fov*Math.PI/360)));
  reticle.style.setProperty('--gap',Math.round(gap)+'px');
  drawHUD();
  animate(arenaTime);
  renderer.clear();renderer.render(scene,camera);
  if(hip.left)tropical.draw(t,camera.aspect,ageShot,progress,v,true);
  else if(swinging)drawSalmon(t-swingAt,camera.aspect);
  else if(!small&&(rockets||t-rocketShot<.23)&&age>=claw.launch&&!p.grip&&!hooked&&!targetDrone.extending)
    drawLauncher(t,t-rocketShot,rockets,v,camera.aspect);
  else if(c.cards)drawHand(t,camera.aspect,ageShot,progress,deckState.charged>0,v,!!p.slideTicks);
  else if(c.banana)tropical.draw(t,camera.aspect,ageShot,progress,v,false);
  else if(c.triple)elder.draw(t,ageShot,progress,v,!!p.ride,!!p.dash,camera,hooked?onlineHand.copy(enemy.target).setY(enemy.target.y+1):targetDrone.extending?targetDrone.hand:null,hooked||targetDrone.pulling,barrel,c.ammo,dt,turnX,turnY,p.vy);
  else if(c.cat&&zoom<.67)model.render();
  if(c.bow&&!swinging)drawCadet(t,camera.aspect,ageShot,progress,Math.min(1,v/10),small,guard,!!rockets||t-rocketShot<.23,dt,turnX,turnY,p.vy);
  turnX=turnY=0;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
