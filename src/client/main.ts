import * as T from 'three';
import {armorView} from './armorView.ts';
import {armorMax,collectArmor} from './armor.ts';
import {launcher,rocket,advanceRocket,blastDirection,impulse,type Rocket} from './rockets.ts';
import {damage} from './combat.ts';
import {rocketScene,launcherView} from './rocketView.ts';
import {makeWorld} from './world.ts';
import {createPlayer, move, tick} from './motion.ts';
import {solids, spawns,chooseArena,type Arena} from './arena.ts';
import {caldera} from './caldera.ts';
import {elderView} from './tocon.ts';
import {createViewModel} from './rifle.ts';
import {loadout, reload, reloadTime, updateCombat,triggerControl,refill,pelletPattern,bonus,sniperCost} from './combat.ts';
import {impacts} from './impacts.ts';
import {weaponAudio} from './report.ts';
import {practice} from './practice.ts';
import './style.css';
import './select.css';
import {selector} from './selector.ts';
import {claw,roster,reach,type Character} from './characters.ts';
import {newSpray, punch, recover, dispersion, shotOffset} from './recoil.ts';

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
const drawLauncher=launcherView(renderer);
let rockets=0,nextRocket=0,rocketShot=-10,roundStart=0,serial=0;
const flying:{id:number,r:Rocket}[]=[];
renderer.autoClear=false;
const c=loadout(),ammo=ui('ammo'),ammoNumber=ammo.querySelector('output')!;
const life={player:ui('player'),rival:ui('rival')};
function drawHUD(){
  const n=String(rockets||(c.cat&&controls.scoped?Math.min(c.attempts,Math.floor(c.ammo/sniperCost)):c.ammo));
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
function setup(id:Arena){
  const panels:T.Box3[]=[],scene=new T.Scene();
  const animate=(id==='faro'?makeWorld:caldera)(scene,panels);
  const hitBoxes=solids.map(b=>new T.Box3(new T.Vector3(b.x-b.w/2,b.base,b.z-b.d/2),new T.Vector3(b.x+b.w/2,b.top,b.z+b.d/2)));
  const arsenal=rocketScene(scene,id);
  hitBoxes.push(...arsenal.tracks.map(l=>l.box));
  const blocks=solids.concat(arsenal.tracks.map(l=>l.block));
  return {scene,animate,panels,hitBoxes,arsenal,blocks,armor:armorView(scene,id),targetDrone:practice(scene,c,hitBoxes),hits:impacts(scene)};
}
const levels=new Map<Arena,ReturnType<typeof setup>>();
let {scene,animate,panels,hitBoxes,targetDrone,hits,arsenal,blocks,armor}=setup('faro');
levels.set('faro',{scene,animate,panels,hitBoxes,targetDrone,hits,arsenal,blocks,armor});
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
let stunned=0,revision=0,dragging=false,hooked=false,sentAt=0;
const onlineHand=new T.Vector3();
const menu=selector(renderer,(id,practiceOn,map)=>{
  if(!front.choose(id,map))return;
  enter(id,practiceOn,map,0);capture();
});
function enter(id:Character,practiceOn:boolean,map:Arena,side:number){
  chooseArena(map);
  document.title=(map==='faro'?'Faro 07':'La Caldera')+' — Arena Browser';
  if(!levels.has(map))levels.set(map,setup(map));
  ({scene,animate,panels,hitBoxes,targetDrone,hits,arsenal,blocks,armor}=levels.get(map)!);
  character=id;training=practiceOn;choosing=false;
  document.body.classList.remove('choosing');
  renderer.setClearColor(0x000000,1);
  renderer.shadowMap.needsUpdate=true;
  reset(side);
}
function home(){
  choosing=true;clear();enemy.root.removeFromParent();document.exitPointerLock();
  document.body.classList.add('choosing');menu.select(character);
}
const front=lobby(home,capture,clear,d=>{
  const t=performance.now()*.001;
  switch(d.type){
    case 'armor':
      armor.drops[d.spot].ready=d.ready;
      if(d.owner===d.index)armorNotice();
      break;
    case 'pickup':
      arsenal.tracks[d.track].ready=d.ready;
      if(d.owner===d.index)equip();else enemy.equip(true);
      break;
    case 'launched':launched(t,d.ammo);break;
    case 'missile':{
      const pos=new T.Vector3().fromArray(d.pos),dir=new T.Vector3().fromArray(d.dir);
        if(d.result)explode(d.id,pos,dir,t,d.result==='hit',d.result==='floor');
      else arsenal.show(d.id,pos,dir);
      break;
    }
    case 'push':pushPlayer(d.velocity);break;
    case 'round':{
      enter(d.heroes[d.index],false,d.map,d.side);
      const s=spawns[1-d.side];
      enemy.spawn(scene,d.heroes[1-d.index],s.x,s.y,s.z);
      if(!locked)tell('Haz clic para controlar la cámara',4);
      break;
    }
    case 'result':roundEnd=Infinity;clear();
    case 'hp':
      c.player=d.hp[d.index];c.rival=d.hp[1-d.index];
      if(d.armor){c.armor=d.armor[d.index];c.rivalArmor=d.armor[1-d.index]}
      break;
    case 'pose':enemy.pose(d.pos,d.yaw,d.ride);break;
    case 'impact':c.combo=d.combo;c.until=t+3;if(d.critical)c.headUntil=t+.55;break;
    case 'flash':enemy.flash(t);if(d.empty)enemy.equip(false);break;
    case 'grip':
      if(!hooked)tell('¡Atrapado!');
      targetDrone.cancelCast();hooked=!d.done;
      enemy.forced(d.pos);enemy.root.position.copy(enemy.target);
      break;
    case 'drag':
      if(!dragging){clear();tell('¡Atrapado!');targetDrone.cancelCast()}
      dragging=!d.done;revision=d.revision;stunned=t+(d.claw?0:.4);
      [p.x,p.y,p.z]=d.pos;
      p.vx=p.vy=p.vz=p.ride=p.dash=p.climb=p.flight=p.buffer=p.boost=p.stepOffset=p.coyote=0;
      p.ground=p.grip=false;
      if(d.velocity){
        [p.vx,p.vy,p.vz]=d.velocity;
        p.flight=d.flight;p.jumps=d.jumps;p.ground=d.ground;
      }
      break;
    case 'scratch':swipe(d.index);break;
    case 'clawPose':enemy.forced(d.pos);break;
    case 'force':
      clear();p.ride=p.dash=p.climb=0;stunned=t+d.seconds;tell('Aturdido',d.seconds);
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
function armorNotice(){audio.action();tell('Armadura · −10 % de daño',1.4)}
function reset(side:number){
  armor.reset();
  arsenal.reset();flying.length=0;rockets=nextRocket=0;rocketShot=-10;roundStart=performance.now()*.001;
  stunned=revision=sentAt=0;dragging=hooked=false;
  spawnSide=side;
  Object.assign(p,createPlayer(),spawns[side]);
  yaw=-1.04+side*Math.PI;
  pitch=-.22;
  Object.assign(c,loadout(character==='tocon',character==='anarcogato'));
  hookTime=-100;barrel=0;
  reticle.classList.toggle('triple',c.triple);
  Object.assign(spray,newSpray());
  hits.clear();heavy=false;reloadStage=turnX=turnY=0;
  roundEnd=0;targetDrone.place(training,side);
  shot=-10;aim=0;clear();clawStart=-100;phase=0;noticeUntil=0;
}
function clear(){keys.clear();climb=jump=dash=mountKey=stepKey=false;controls.cancel()}
window.addEventListener('blur',clear);
function keyCode(e:KeyboardEvent){
  if(e.code && e.code!=='Unidentified')return e.code;
  return e.key===' '?'Space':'Key'+e.key.toUpperCase();
}
window.addEventListener('keydown',e=>{
  const code=keyCode(e);
  if(front.paused){if(code==='Escape'&&!e.repeat&&!front.playing)ui('resume').click();return}
  if(code==='Escape'){
    if(!choosing)front.settings();
    else if(front.choosing)front.back();
    return;
  }
  if(choosing){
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
  if(code==='Space')jump=true;
  if(code==='ShiftLeft'||code==='ShiftRight'){
    if(c.triple){
      if(p.ride){p.ride=0;front.send('stop')}
      else if(!p.saddle)mountKey=true;
      else tell('Cerdito · '+Math.ceil(p.saddle*tick)+' s');
    }else if(!p.cool)dash=true;
    else tell('Dash · '+Math.ceil(p.cool*tick)+' s');
  }
  if(code==='KeyC'&&hasPowers()){
    if(!p.wait)climb=true;
    else if(p.climb)return;
    else tell('Trepa · '+Math.ceil(p.wait*tick)+' s');
  }
  if(code==='KeyQ'&&c.triple&&locked&&!roundEnd){
    const t=performance.now()*.001;
    if(t<hookTime+reach.cooldown)tell('Brazo · '+Math.ceil(hookTime+reach.cooldown-t)+' s');
    else if(targetDrone.cast(camera.position,camera.getWorldDirection(new T.Vector3()))){
      hookTime=t;controls.cancel();audio.action();
      front.send('skill',{dir:camera.getWorldDirection(new T.Vector3()).toArray()});
    }
  }
  if(code==='KeyQ'&&hasPowers()&&locked&&!roundEnd){
    const t=performance.now()*.001;
    if(t>=clawStart+claw.cooldown){
      clawStart=t;phase=0;controls.cancel();
    }else tell('Zarpazo · '+Math.ceil(clawStart+claw.cooldown-t)+' s');
  }
  if(code==='KeyR'&&!rockets){reload(c,performance.now()*.001);front.send('reload')}
  if(front.online)return;
  if(code==='KeyF')reset(spawnSide);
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
  if(c.triple&&e.button===2&&!roundEnd){
    if(!p.cool)stepKey=true;
    else tell('Paso · '+Math.ceil(p.cool*tick)+' s');
    return;
  }
  if((c.ready&&!rockets)||roundEnd||p.grip||performance.now()*.001-clawStart<claw.launch)return;
  if(e.button===0){controls.leftDown();if(c.triple||rockets)controls.leftUp()}
  if(e.button===2&&!rockets)controls.rightDown(performance.now()*.001);
});
window.addEventListener('mouseup',e=>{
  if(e.button===0)controls.leftUp();
  if(e.button===2)controls.rightUp(performance.now()*.001);
});
function equip(){
  rockets=launcher.ammo;aim=0;controls.cancel();audio.action();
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
  arsenal.explode(id,pos,t,floor);audio.rocket(true);
  if(floor)dir=new T.Vector3(0,-1,0);
  hits.hit(t,pos,dir.clone().negate(),true,true,hit||arsenal.tracks.some(l=>l.box.distanceToPoint(pos)<.01));
}
function fire(t:number,spread:number,scoped:boolean){
  directions.length=0;
  shot=t;heavy=scoped;
  audio.shot(scoped,c.triple);
  if(c.triple){
    barrel=2-c.ammo;
    for(const pellet of pelletPattern(Math.random()*Math.PI))traceShot(t,pellet,false);
  }else traceShot(t,shotOffset(scoped?0:spread),scoped);
  front.send('fire',{dirs:directions,scoped});
  punch(spray,t,scoped||c.triple);
}
const directions:number[][]=[];
function traceShot(t:number,offset:{x:number,y:number},scoped:boolean){
  const dir=new T.Vector3(offset.x,offset.y,-1).normalize().applyQuaternion(camera.quaternion);
  if(front.online)directions.push(dir.toArray());
  const ray=new T.Ray(camera.position,dir),point=new T.Vector3();
  let distance=110,wall:T.Box3|undefined;
  for(const box of hitBoxes){
    if(!ray.intersectBox(box,point))continue;
    const d=point.distanceTo(camera.position);
    if(d<distance){distance=d;wall=box}
  }
  const result=targetDrone.trace(ray,distance,t,scoped);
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
    if(kind!=='bumper')hits.hit(t,point,normal,['cargo','rail','gantry','bridge','plant','deck'].includes(kind),scoped,hitBoxes.indexOf(wall)>=solids.length);
  }
}

let last=performance.now(),elapsed=0;
const held=(code:string)=>Number(keys.has(code));
function frame(now:number){
  const dt=Math.min((now-last)*.001,.1);
  last=now;
  if(choosing){menu.draw(now*.001);requestAnimationFrame(frame);return}
  if(front.paused&&!front.online){roundStart+=dt;requestAnimationFrame(frame);return}
  elapsed+=dt;
  const t=now*.001;
  const time=t-roundStart;
  const previousWait=p.wait;
  if(front.online){
    front.clock();enemy.update(t,dt);
  }
  while(elapsed>=tick){
    for(const l of arsenal.tracks)l.move(time-elapsed+tick,dragging?undefined:p);
    if(dragging){elapsed=0;break}
    const flying=!!p.ride||mountKey;
    const a=held('KeyD')-held('KeyA'),f=held('KeyW')-held('KeyS')||(!a&&(dash||stepKey||flying)?1:0);
    const len=Math.hypot(a,f)||1;
    move(p,{x:(a*Math.cos(yaw)-f*Math.sin(yaw))/len,z:(-a*Math.sin(yaw)-f*Math.cos(yaw))/len,jump,dash,acrobatic:roster[character].doubleJump,climb,
      vertical:flying?held('Space'):held('KeyW')-held('KeyS'),mount:mountKey,dodge:stepKey,pitch},blocks);
    if(stepKey){refill(c);audio.action();front.send('step')}
    if(mountKey)front.send('ride');
    if(flying&&(front.online?rider.set(p.x,p.y,p.z).distanceTo(enemy.target)<1.47:targetDrone.ram(rider.set(p.x,p.y+1.14,p.z),t))){
      front.send('ram');
      p.ride=0;p.vx=p.vz=p.vy=0;audio.action();tell('Embestida');
    }
    stepKey=mountKey=false;
    climb=jump=dash=false;elapsed-=tick;
  }
  const v=Math.hypot(p.vx,p.vz);
  if(!front.online&&!rockets&&!roundEnd){
    for(const l of arsenal.tracks)if(l.touch(rider.set(p.x,p.y,p.z),time)){
      l.ready=time+launcher.respawn;equip();break;
    }
  }
  arsenal.update(time,t);
  if(!front.online&&!roundEnd&&collectArmor(armor.drops,p,c,time)>=0)armorNotice();
  armor.update(time);
  if(front.online&&!dragging&&t-sentAt>=.032){front.send('pose',{pos:[p.x,p.y,p.z],yaw,revision});sentAt=t}
  if(previousWait>0&&!p.wait)tell('Trepa lista');
  const age=t-clawStart;
  const busy=age<claw.launch || p.grip || targetDrone.extending||t<stunned||hooked||dragging||front.paused;
  document.body.classList.toggle('climbing',p.climb>0);
  const hint=t<noticeUntil;
  if(!hint)feedback.textContent=p.ride?'Vuelo · '+Math.ceil(p.ride*tick)+' s':p.climb?'Trepa  ·  '+Math.ceil(p.climb*tick)+' s':'';
  if(!c.triple)model.abilityPose(t,dt,age,p.grip,hasPowers());
  camera.position.set(p.x,p.y+1.62+T.MathUtils.clamp(p.stepOffset,-.32,.14),p.z);
  recover(spray,t,dt);
  camera.rotation.set(T.MathUtils.clamp(pitch+spray.rise,-1.55,1.55),yaw+spray.side,0);
  if(busy||(!rockets&&c.ready)||roundEnd)controls.cancel();
  const scoped=controls.scoped;
  aim=T.MathUtils.clamp(aim+dt*(scoped?6.25:-8),0,1);
  const zoom=aim*aim*(3-2*aim);
  reticle.hidden=scoped||aim>0||busy||(!rockets&&!!c.ready);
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
    swipe(phase++);
  }
  const spread=dispersion(spray,v,p.ground,0);
  const pull=controls.poll(aim);
  if(rockets){
    updateCombat(c,t,false);
    if(pull&&!roundEnd&&!busy&&t>=nextRocket){
      const dir=camera.getWorldDirection(new T.Vector3());
      nextRocket=t+launcher.interval;
      if(front.online)front.send('rocket',{dir:dir.toArray()});
      else{
        flying.push({id:++serial,r:rocket(camera.position,dir)});
        launched(t,rockets-1);
      }
    }
  }else if(updateCombat(c,t,pull&&!roundEnd&&!busy&&t-rocketShot>=.23,scoped))fire(t,spread,scoped);
  else if(pull&&c.ready)front.send('reload');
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
  hits.update(t);
  targetDrone.update(t,dt,camera.position,locked);
  const chain=c.combo>=2&&t<c.until?'Combo ×'+c.combo+'  +'+bonus[c.combo]+'%':'';
  if(chain||t<c.headUntil)feedback.textContent=[t<c.headUntil?'¡Cabeza!':'',chain].filter(Boolean).join(' · ');
  if(!front.online&&(!c.player || !c.rival)){
    if(!roundEnd)roundEnd=t+2;
    if(t>=roundEnd)reset(spawnSide);
  }
  const ageShot=t-shot;
  const progress=c.ready?T.MathUtils.clamp(1-(c.ready-t)/reloadTime,0,1):0;
  const stage=Number(progress>.19)+Number(progress>.63)+Number(progress>.81);
  if(stage>reloadStage)audio.action();
  reloadStage=stage;
  if(!c.triple)model.pose(t,dt,zoom,v,p.vy,ageShot,progress,spray.heat,turnX,turnY,heavy);
  const gap=4+Math.min(20,spread*innerHeight/(2*Math.tan(camera.fov*Math.PI/360)))+spray.heat*3;
  reticle.style.setProperty('--gap',Math.round(gap)+'px');
  drawHUD();
  animate(t);
  renderer.clear();renderer.render(scene,camera);
  if((rockets||t-rocketShot<.23)&&age>=claw.launch&&!p.grip&&!hooked&&!targetDrone.extending)
    drawLauncher(t,t-rocketShot,rockets,v,camera.aspect);
  else if(c.triple)elder.draw(t,ageShot,progress,v,!!p.ride,!!p.dash,camera,hooked?onlineHand.copy(enemy.target).setY(enemy.target.y+1):targetDrone.extending?targetDrone.hand:null,hooked||targetDrone.pulling,barrel,c.ammo,dt,turnX,turnY,p.vy);
  else if(zoom<.67)model.render();
  turnX=turnY=0;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
