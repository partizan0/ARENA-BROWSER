import {pixels} from './pixels.ts';
import {magician} from './mauriView.ts';
import {hippoModel} from './javiView.ts';
import {gunPulse} from './recoil.ts';
import {salmon,melee} from './salmon.ts';
import {playback,type MotionFrame} from './playback.ts';
import {automaton,kitten} from './cadetView.ts';
import {leg} from './hitbox.ts';
import {battleKit,felineHead} from './anarcogato.ts';
import * as T from 'three';
import {elder,shotgun} from './tocon.ts';
import {rocketModel} from './rocketView.ts';
import {blast} from './armory.ts';
import {claw,reach,type Character} from './characters.ts';
import {reloadTime} from './combat.ts';
import {readPresence,soundBits,type Cue} from './presence.ts';

type Weapon='card'|'banana'|'bow'|'bomb'|'shotgun'|'rifle'|'sniper'|'rocket';
const V=T.Vector3,up=new V(0,1,0),pi=Math.PI;
const clamp=T.MathUtils.clamp,smooth=T.MathUtils.smootherstep;
function group(parent:T.Object3D,x=0,y=0,z=0){
  const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
}
const colors=new Map<number,T.Material>();
function part(g:T.Object3D,geo:T.BufferGeometry,col:number,x:number,y:number,z:number,lit=false){
  const key=lit?-col:col;
  if(!colors.has(key))colors.set(key,lit?new T.MeshBasicMaterial({color:col}):new T.MeshStandardMaterial({color:col}));
  const m=new T.Mesh(geo,colors.get(key));g.add(m);m.position.set(x,y,z);return m;
}
function box(g:T.Object3D,c:number,x:number,y:number,z:number,w:number,h:number,d:number,lit=false){
  return part(g,new T.BoxGeometry(w,h,d),c,x,y,z,lit);
}
function ball(g:T.Object3D,c:number,x:number,y:number,z:number,w:number,h=w,d=w){
  const m=part(g,new T.SphereGeometry(1,14,10),c,x,y,z);m.scale.set(w,h,d);return m;
}
const axis=new V();
function span(m:T.Object3D,a:T.Vector3,b:T.Vector3){
  m.position.lerpVectors(a,b,.5);
  m.scale.y=Math.max(.001,axis.subVectors(b,a).length());
  m.quaternion.setFromUnitVectors(up,axis.normalize());
}

export function opponent(){
  const root=new T.Group(),torso=group(root),body=group(torso),head=group(body,0,1.56);
  const portrait=elder(new T.Scene(),true),wizard=portrait.root;
  wizard.scale.setScalar(.167);wizard.position.y=1.425;torso.add(wizard);
  const ink=0x212238,cloth=0x43445d,pink=0xff2453,cyan=0x54ffeb,blue=0x18516a,gold=0xffaf48;
  const cat=group(head);
  ball(body,cloth,0,1.025,0,.29,.39,.215);
  ball(body,ink,0,.77,0,.245,.151,.177);
  const eyes=felineHead(cat,true),kit=battleKit(body);
  cat.scale.set(.17,.169,.194);
  const gun=group(torso),ak=group(gun),mag=box(ak,ink,0,-.16,.22,.093,.249,.146);
  box(ak,ink,0,0,.15,.11,.135,.53);
  box(ak,0x9c472c,0,0,.49,.117,.117,.243);
  box(ak,ink,0,.017,.718,.055,.061,.292);
  box(ak,0x994125,0,-.02,-.203,.095,.144,.241);
  box(ak,cloth,0,.111,.151,.084,.085,.28);
  mag.rotation.x=-.21;
  for(let i=0;i<5;i++)box(ak,0x592832,0,0,.42+i*.035,.122,.121,.011);
  box(ak,cloth,0,.073,.578,.044,.036,.282);
  box(ak,ink,0,.079,.783,.025,.114,.035);
  box(ak,ink,0,.017,.85,.072,.077,.086);
  box(ak,ink,0,-.026,-.31,.101,.163,.037);
  const optic=box(ak,cyan,0,.11,.3,.061,.058,.02,true);
  for(const s of [-1,1]){
    for(let j=0;j<3;j++)box(ak,pink,s*.058,.028,.09+j*.042,.013,.07,.017).rotation.x=.35;
    for(let j=0;j<5;j++)box(ak,0x788296,s*.057,-.035,-.041+j*.099,.013,.014,.018);
    box(ak,gold,s*.062,.043,.491,.009,.01,.225);
    box(ak,cyan,s*.033,.112,.424,.015,.013,.012,true);
  }
  box(ak,cloth,0,.092,.34,.096,.06,.164);
  box(ak,ink,0,.106,.419,.088,.069,.029);
  box(ak,ink,0,.027,.887,.061,.062,.024);
  pixels(ak,.006,[optic,mag]);
  pixels(body,.014);
  const shotgunModel=shotgun(gun),sg=shotgunModel.gun;sg.scale.setScalar(.214);sg.rotation.y=pi;
  const launcher=rocketModel();launcher.scale.setScalar(.306);launcher.rotation.y=pi;gun.add(launcher);
  const muzzle=group(gun),flash=blast();muzzle.add(flash);
  const flare=part(muzzle,new T.SphereGeometry(.083,8,6),0xfff2a1,0,0,0,true);
  const caseMesh=part(torso,new T.CylinderGeometry(.018,.021,.08,8),gold,0,0,0);
  const pig=group(root,0,.49,0);
  ball(pig,0xff877f,0,0,0,.341,.295,.48);
  ball(pig,0xff9a93,0,.117,.31,.273,.24,.26);
  ball(pig,0xe95877,0,.087,.54,.157,.104,.07);
  const sleeve=new T.MeshStandardMaterial({color:blue});
  const limbs=[-1,1].map(s=>{
    const x=s*.153;
    const segment=(r:number,c:number)=>part(root,new T.CylinderGeometry(r,r*.85,1,10),c,0,0,0);
    const thigh=segment(.104,cloth),shin=segment(.088,ink),foot=box(root,ink,0,0,0,.188,.136,.297);
    const arm=segment(.092,cloth),fore=segment(.083,ink),palm=group(root);
    const elbow=ball(root,ink,0,0,0,.085),knee=ball(root,ink,0,0,0,.092);
    const armor=box(root,cloth,0,0,0,.139,.124,.066);
    const hand=group(palm);
    for(let i=-1;i<=1;i++)ball(hand,0xffba7c,.05*i,0,.072,.026,.071,.047);
    part(hand,new T.CylinderGeometry(.105,.098,.059,12),gold,0,-.065,0);
    ball(palm,ink,0,0,0,.098,.091,.111);
    const nails=group(palm);
    for(let i=-1;i<=1;i++)part(nails,new T.ConeGeometry(.031,.24,5),cyan,i*.063,0,.15,true).rotation.x=pi/2;
    const wing=group(pig,s*.244,.108,0);
    for(let i=0;i<4;i++)ball(wing,0xfff8d9,s*(.31-i*.028),.04,-.19+i*.11,.325-.026*i,.06,.09);
    ball(pig,ink,s*.114,.161,.538,.025);
    ball(pig,ink,s*.059,.087,.604,.021);
    part(pig,new T.ConeGeometry(.077,.179,5),0xff7283,x,.335,.26).rotation.z=-s*.35;
    const slash=part(root,new T.TorusGeometry(.595,.028,6,20,1.76),cyan,0,1.17,.53,true);
    const trail=box(root,cyan,x*1.64,.993,-.53,.038,.041,1.05,true);
    return {s,x,thigh,shin,foot,arm,fore,palm,elbow,knee,armor,hand,nails,wing,slash,trail};
  });
  for(const s of [-1,1]){
    ball(pig,0x221831,s*.116,.157,.536,.047,.038,.023);
    ball(pig,0xfff8e6,s*.123,.171,.559,.012);
    ball(pig,gold,s*.21,.082,.48,.043);
    box(pig,0x64323a,s*.27,.022,.28,.054,.273,.081).rotation.z=-s*.34;
    for(const z of [-.23,.23]){
      ball(pig,0xee6979,s*.173,-.218,z,.093,.113,.089);
      ball(pig,ink,s*.173,-.3,z,.075,.055,.075);
    }
  }
  pixels(pig,.013);
  for(const limb of limbs){pixels(limb.wing,.015);pixels(limb.hand,.008)}
  const wardrobe=limbs.flatMap(kit.dress);
  const robes:T.Group[]=[];
  for(const l of limbs){
    const boot=group(l.foot),shin=group(l.shin),guard=group(l.fore),sleeveTrim=group(l.arm);
    const knee=group(l.armor),belt=group(l.thigh);
    robes.push(boot,shin,guard,sleeveTrim,knee,belt);
    box(boot,0x713832,0,.013,.026,.222,.148,.33);
    box(boot,ink,0,-.061,.021,.237,.045,.344);
    box(boot,0xbd7334,0,.032,.137,.215,.082,.104);
    box(boot,gold,0,.049,.193,.119,.024,.016);
    for(const [g,r,c] of [[shin,.097,0x764031],[guard,.093,0x146864],[sleeveTrim,.1,blue],[belt,.108,blue]] as const){
      part(g,new T.CylinderGeometry(r,r+.009,.89,10),c,0,0,0);
      for(const y of [-.39,-.29,.27,.36])part(g,new T.CylinderGeometry(r+.014,r+.014,.056,10),Math.abs(y)>.35?gold:ink,0,y,0);
      box(g,0x251934,0,0,r,.065,.436,.017);
      for(let i=-1;i<=1;i++)box(g,i===0?cyan:gold,0,i*.132,r+.014,.042,.06,.01);
    }
    part(knee,new T.CylinderGeometry(.094,.095,.057,8),gold,0,0,.025).rotation.x=pi/2;
    part(knee,new T.OctahedronGeometry(.065),0x10a99e,0,0,.065);
    for(const [i,g] of [boot,shin,guard,sleeveTrim,knee,belt].entries())pixels(g,.012,[],'elder'+i);
  }
  const halo=part(root,new T.TorusGeometry(.285,.021,6,22),gold,0,2.02,0,true);
  const ordinary=[...root.children].filter(g=>g!==torso&&g!==halo);
  const mage=magician(root),hip=hippoModel(root),robot=automaton(root),pet=kitten(root);
  let morph=0,guard=0;
  const travel=new V(),target=new V(),velocity=new V(),dir=new V(),aim=new V(),origin=new V(),hookEnd=new V();
  const a=new V(),b=new V(),c=new V(),q=new T.Quaternion();
  let hero:Character='cadete',state=readPresence({},false),rocket=false,gunType:Weapon='rifle';
  let shot=-10,reload=-10,slash=-10,hook=-10,hurt=-10,landing=-10,dash=-10,stun=-10;
  let stride=0,walk=0,limit=0,aimPitch=0,oldStage=0,slashAudio=false,catching=false,dropAt=0; 
  const motion=playback(),fish=salmon(root);
  let slapped=-10;
  function equip(active:boolean){rocket=active;dropAt=0}
  function spawn(scene:T.Scene,id:Character,x:number,y:number,z:number){
    slapped=-10;morph=guard=0;hero=id;equip(false);state=readPresence({},id==='anarcogato');
    root.visible=true;scene.add(root);pig.visible=false;root.rotation.set(0,0,0);
    root.position.set(x,y,z);target.copy(root.position);velocity.set(0,0,0);
    wizard.visible=id==='tocon';cat.visible=id==='anarcogato';
    kit.jacket.visible=cat.visible;
    for(const g of wardrobe)g.visible=cat.visible;
    for(const g of robes)g.visible=wizard.visible;
    for(const obj of ordinary)obj.visible=id!=='cadete'&&id!=='javi'&&id!=='mauri';
    mage.root.visible=id==='mauri';
    hip.root.visible=id==='javi';hip.act({act:'end',pos:[]},0);
    pig.visible=false;body.visible=id==='anarcogato';
    robot.root.visible=id==='cadete';pet.root.visible=false;
    stride=walk=aimPitch=oldStage=0;catching=slashAudio=false;motion.reset();
    shot=reload=slash=hook=hurt=landing=dash=stun=-10;
    for(const l of limbs){
      l.arm.material=id==='tocon'?sleeve:colors.get(cloth)!;
      l.hand.visible=id==='tocon';
    }
  }
  function pose(pos:number[],yaw:number,ride:boolean,frame:MotionFrame,t:number){
    motion.push(pos,yaw,ride,frame,t);
    target.fromArray(pos);
    if(frame.events&soundBits.land)landing=t;
    if(frame.events&soundBits.dash)dash=t;
  }
  function gesture(name:string,t:number,vector?:number[],length=0){
    if(name==='salmon')slapped=t;
    if(name==='shock')stun=t+3;
    if(name==='cat')morph=t+8;
    if(name==='guard')guard=t+4;
    if(name==='lower')guard=0;
    if(name==='reload'){reload=t;oldStage=0}
    if(name==='step')reload=-10;
    if(name==='claw'){slash=t-.06;slashAudio=true}
    if(name==='hook'&&vector){
      hook=t;limit=length;dir.fromArray(vector);origin.copy(target);origin.y+=1.62;
    }
    if(name==='ram')pig.visible=false;
  }
  function shoot(t:number,weapon:Weapon,vector:number[],auto:boolean,empty:boolean){
    shot=t;gunType=weapon;aim.fromArray(vector).normalize();
    if(empty)dropAt=t+.16;
    if(weapon==='bomb')pet.update(t,walk,0);
    if(auto)gesture('reload',t);
  }
  function update(t:number,dt:number,viewer:T.Vector3,play:(name:Cue)=>void,charged=false){
    const snapshot=motion.sample(t,dt);
    if(snapshot){
      root.position.copy(snapshot.pos);velocity.copy(snapshot.velocity);
      root.rotation.y=snapshot.yaw+pi;pig.visible=snapshot.ride;state=snapshot.frame;
      if(snapshot.phase!==undefined)stride=snapshot.phase;
    }else root.position.lerp(target,1-Math.exp(-32*dt));
    if(dropAt&&t>=dropAt)equip(false);
    const age=t-shot,heavy=gunType!=='rifle',climbing=state.grip,riding=pig.visible;
    const boost=state.dash||t-dash<.12,air=!state.ground&&!riding&&!climbing;
    const speed=climbing?velocity.length():Math.min(state.speed,Math.hypot(velocity.x,velocity.z));
    if(cat.visible){
      kit.animate(t,speed,air);
      for(const eye of eyes)eye.scale.y=Math.min(1,.09+Math.abs(Math.sin(t*.815))*24);
    }
    const moving=!riding&&!air&&!boost&&t>stun?Math.min(1,speed/5):0;
    walk=T.MathUtils.damp(walk,moving,18,dt);
    if(snapshot?.phase===undefined)stride+=dt*Math.min(speed,12)*pi/(climbing?1.38:2.34);
    const impact=Math.exp(-15*(t-hurt)),land=Math.exp(-16*(t-landing));
    const sway=Math.sin(stride),bob=.045*walk*Math.abs(sway)-.104*land+.012*Math.sin(t*3);
    const burst=Math.exp(-age*(heavy?10:24)),catAge=t-slash;
    const pulse=gunType==='rifle'||gunType==='sniper'?gunPulse(age):null;
    const recoil=pulse?.back??burst,barrelLift=pulse?.lift??burst;
    const slashing=catAge<claw.launch,cast=t-hook,stretch=cast<limit*2/reach.speed;
    const loading=clamp((t-reload)/reloadTime,0,1),tilt=rocket?0:smooth(loading,0,.22)-smooth(loading,.73,1);
    const stage=Number(loading>.19)+Number(loading>.63)+Number(loading>.81);
    if(stage>oldStage&&loading<1&&!rocket)play('reload');
    oldStage=stage;
    if(slashAudio&&catAge>=claw.first+claw.interval){play('claw');slashAudio=false}
    torso.position.y=bob+(riding?.065:0);
    torso.rotation.z=boost?-.115:t<stun?.096*Math.cos(t*28):walk*.032*Math.cos(stride);
    torso.rotation.x=(boost?.158:0)-.067*impact;
    torso.position.z=-Math.sin(torso.rotation.x);
    aimPitch=T.MathUtils.damp(aimPitch,state.pitch,24,dt);
    head.rotation.x=portrait.head.rotation.x=-aimPitch*.57+impact*.23;
    halo.visible=t<stun;halo.rotation.set(1.35,t*6,.13);
    pig.position.y=.467+.038*Math.sin(t*11);
    gun.position.set(state.scoped?-.045:-.174,hero==='tocon'?1.065:state.scoped?1.429:1.23,.295-.127*recoil);
    gun.rotation.set(-aimPitch-.252*barrelLift+.54*tilt+(boost?.41:0),0,-.63*tilt-.08*walk*sway);
    if(age<.095&&aim.lengthSq()){
      const local=a.copy(aim).applyQuaternion(q.copy(root.quaternion).invert());
      gun.rotation.y=Math.atan2(local.x,local.z);
      gun.rotation.x=-Math.asin(clamp(local.y,-1,1))-.252*barrelLift;
    }
    const cad=hero==='cadete',small=cad&&t<morph;
    robot.root.visible=cad&&!small;pet.root.visible=small;
    const swing=t-slapped<melee.duration;
    fish.swing(t-slapped,false,small);
    if(cad){
      robot.update(t,stride,walk,air,aimPitch,age,loading,t<guard,rocket||swing,swing?fish.root.position:undefined);
      pet.update(t,walk,age,t<guard);
    }
    if(hero==='mauri')mage.update(t,stride,walk,air,aimPitch,age,loading,rocket||swing,charged,state.dash);
    if(hero==='javi')hip.update(t,stride,walk,air,aimPitch,age,loading,rocket||swing);
    gun.visible=!swing&&(cad||hero==='javi'||hero==='mauri'?rocket&&!small:!slashing&&!climbing);
    sg.visible=hero==='tocon'&&!rocket;ak.visible=!rocket&&!sg.visible;launcher.visible=rocket;
    mag.position.y=-.16-.34*(smooth(loading,.18,.41)-smooth(loading,.47,.65));
    shotgunModel.breach.rotation.x=-.68*(smooth(loading,.13,.25)-smooth(loading,.73,.82));
    optic.visible=state.scoped;
    muzzle.position.z=rocket?.91:sg.visible?.86:.897;
    muzzle.visible=age<(heavy?.094:.066);
    flash.scale.setScalar((heavy?1.27:.81)*(.74+burst*.55));flash.material.rotation=shot*39;
    flare.scale.setScalar(burst+.4);
    caseMesh.visible=!cad&&hero!=='javi'&&hero!=='mauri'&&age<.34&&gunType!=='rocket'&&gunType!=='shotgun';
    caseMesh.position.set(-.19-age*2,1.25+age*(2.7-8*age),.42-age*.55);
    caseMesh.rotation.set(age*23,age*13,age*31);
    if(catching)hookEnd.copy(viewer).sub(root.position).applyQuaternion(q.copy(root.quaternion).invert());
    else if(stretch)hookEnd.copy(origin).addScaledVector(dir,Math.min(cast*reach.speed,2*limit-cast*reach.speed))
      .sub(root.position).applyQuaternion(q.copy(root.quaternion).invert());
    const localV=travel.copy(velocity).applyQuaternion(q.copy(root.quaternion).invert());
    const horizontal=Math.max(1,Math.hypot(localV.x,localV.z));
    for(const l of limbs){
      const {s}=l;
      const step=leg(a,b,c,s,stride,walk,bob,land,riding,air,boost,climbing,localV.x/horizontal,localV.z/horizontal);
      l.knee.position.copy(b);l.armor.position.copy(b);l.armor.position.z+=.072;
      span(l.thigh,a,b);span(l.shin,b,c);l.foot.position.copy(c);l.foot.position.z+=.046;
      l.foot.rotation.x=air?clamp(-state.vy*.034,-.42,.42):step*.33;
      l.wing.rotation.z=s*(.26+.67*Math.sin(t*17));
      l.trail.visible=!cad&&(boost||state.climb);l.trail.scale.z=boost?1:.18;
      l.trail.position.z=boost?-.53:-.03;
      const u=(catAge-(s<0?0:claw.interval))/.35,cut=slashing&&u>=0&&u<1;
      l.slash.visible=l.nails.visible=cut;
      if(swing)c.copy(fish.root.position).add(a.set(s*.055,0,0));
      else if(cut){
        l.slash.rotation.set(0,0,s*(1.9-u*3.6));l.slash.scale.setScalar(Math.sin(pi*u));
        c.set(s*(.57-u*1.03),1.58-u*.74,.35+.49*Math.sin(pi*u));
      }else if(climbing)c.set(s*.326,1.45+.337*step,.374);
      else if(s===1&&(stretch||catching))c.copy(hookEnd);
      else{
        if(s===1&&sg.visible){
          c.set(.09,-.115,.35).applyAxisAngle(axis.set(1,0,0),-shotgunModel.breach.rotation.x);
          const load=smooth(loading,.24,.48)-smooth(loading,.61,.76);
          c.lerp(a.set(.101,.086,.056),load);
        }else if(s===1&&ak.visible)c.set(.052,-.093,.367).lerp(a.set(.083,mag.position.y,.224),tilt);
        else c.set(0,s===1?-.093:-.157,s===1?.367:0);
        c.applyQuaternion(gun.quaternion).add(gun.position).applyQuaternion(torso.quaternion).add(torso.position);
      }
      a.set(s*.264,1.209+bob,0);
      b.lerpVectors(a,c,.5);b.y-=.166;b.x+=s*.115;
      span(l.arm,a,b);span(l.fore,b,c);l.elbow.position.copy(b);l.palm.position.copy(c);
      l.palm.scale.setScalar(s===1&&(catching||stretch)?1.43:1);
    }
  }
  return {root,target,hippo:hip.act,get view(){return motion.view},spawn,update,equip,pose,gesture,shoot,
    trail(t:number):Cue|undefined{return state.dash||t-dash<.12?'dash':pig.visible?'wing':state.grip?'climb':undefined},
    grab(active:boolean){catching=active;hook=-10},
    hit(t:number){hurt=t},
    forced(pos:number[],t:number){motion.reset();target.fromArray(pos);pig.visible=false;stun=t+.13;velocity.set(0,0,0)}};
}
