import * as T from 'three';
import {impulse,launcher} from './rockets.ts';
import {catches,towTarget} from './grab.ts';
import {damage, connect, shotDamage, type Combat} from './combat.ts';
import {claw,mount,reach} from './characters.ts';

// Optional offline sparring target. Both traces are clipped by the arena.
export function practice(scene:T.Scene, state:Combat, walls:T.Box3[]){
  const drone=new T.Group();
  const orange=new T.MeshStandardMaterial({color:0xff5724,roughness:.42});
  const steel=new T.MeshStandardMaterial({color:0x28303b});
  const signal=new T.MeshBasicMaterial({color:0xffc848});
  const shell=new T.Mesh(new T.SphereGeometry(.61,24,16),orange);
  const lens=new T.Mesh(new T.SphereGeometry(.42,20,16),steel);
  const eye=new T.Mesh(new T.SphereGeometry(.24,20,16),signal);
  lens.position.z=.29;eye.position.z=.51;
  drone.add(shell,lens,eye);
  const crown=new T.Mesh(new T.SphereGeometry(.255,24,16),new T.MeshBasicMaterial({color:0xffe253}));
  crown.position.y=.69;drone.add(crown);
  const head=new T.Sphere(new T.Vector3(),.255);
  for(const s of [-1,1]){
    const arm=new T.Mesh(new T.BoxGeometry(.64,.16,.26),steel);
    arm.position.x=s*.69;
    const rotor=new T.Mesh(new T.TorusGeometry(.367,.085,8,28),steel);
    rotor.position.x=s*1.033;rotor.rotation.x=Math.PI/2;
    const fan=new T.Mesh(new T.CylinderGeometry(.33,.33,.07,16),orange);
    fan.position.x=rotor.position.x;
    drone.add(arm,rotor,fan);
  }
  const beam=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xff4724}));
  beam.frustumCulled=false;
  scene.add(drone,beam);
  let attack=0,flash=0,hit=0;
  let stunUntil=0,airborne=false,hover=5.38;
  const velocity=new T.Vector3();
  const halo=new T.Group();
  for(let j=0;j<5;j++){
    const piece=new T.Mesh(new T.OctahedronGeometry(.13),new T.MeshBasicMaterial({color:0xffdb39}));
    piece.position.set(.52*Math.cos(j*1.257),0,.52*Math.sin(j*1.257));
    halo.add(piece);
  }
  scene.add(halo);halo.visible=false;
  drone.visible=beam.visible=false;
  const target=new T.Sphere(new T.Vector3(),.64),point=new T.Vector3();
  const arm=new T.Ray(),hand=new T.Vector3(),tow=new T.Vector3();
  let mode:'idle'|'out'|'back'|'pull'='idle',length=0,limit=0,dizzy=0;
  function cast(origin:T.Vector3,dir:T.Vector3){
    if(mode!=='idle')return false;
    arm.set(origin,dir);hand.copy(origin);mode='out';length=0;limit=reach.range;
    for(const box of walls)if(arm.intersectBox(box,point))limit=Math.min(limit,origin.distanceTo(point));
    return true;
  }
  function ram(origin:T.Vector3,t:number){
    if(!drone.visible||!state.rival||drone.position.distanceTo(origin)>1.48)return false;
    const dir=tow.subVectors(drone.position,origin),d=dir.length();
    const ray=new T.Ray(origin,dir.normalize());
    if(walls.some(box=>ray.intersectBox(box,point)&&point.distanceTo(origin)<d))return false;
    connect(state,t,'skill',mount.damage);dizzy=t+mount.stun;hit=t+.15;
    attack=flash=0;
    return true;
  }
  function extend(t:number,dt:number,eye:T.Vector3){
    if(mode==='idle')return;
    if(mode==='out'){
      const prev=length;
      length=Math.min(limit,length+dt*reach.speed);
      arm.at(length,hand);
      if(drone.visible&&state.rival&&catches(arm,prev,length,drone.position,walls,false)){
        airborne=false;stunUntil=0;velocity.set(0,0,0);
        mode='pull';attack=flash=0;hand.copy(drone.position);connect(state,t,'skill',0);
      }else if(length>=limit)mode='back';
    }else if(mode==='pull'){
      const pos=drone.position;
      if(towTarget(pos,eye,dt,walls,false)||!state.rival)mode='back';
      hand.copy(pos);hover=pos.y;
      if(mode==='back')dizzy=Math.max(dizzy,t+.45);
    }else{
      const d=eye.distanceTo(hand);
      if(d<=dt*reach.speed+.45)mode='idle';
      else hand.lerp(eye,dt*reach.speed/d);
    }
  }
  let secondHit=0;
  function place(enabled:boolean,side:number){
    secondHit=0;
    drone.visible=enabled;beam.visible=false;
    drone.position.set(-9.45,5.38,2.1).multiply(new T.Vector3(side?-1:1,1,side?-1:1));
    attack=flash=hit=stunUntil=0;hover=5.38;airborne=halo.visible=false;
    velocity.set(0,0,0);mode='idle';dizzy=0;
  }
  function slash(origin:T.Vector3,dir:T.Vector3,t:number,launchAt:number){
    if(!drone.visible||!state.rival||airborne||stunUntil)return false;
    const to=drone.position.clone().sub(origin),distance=to.length();
    const ray=new T.Ray(origin,to.normalize());
    if(distance>claw.range || dir.dot(to)<.55 ||
      walls.some(b=>ray.intersectBox(b,point)&&point.distanceTo(origin)<distance-.1))return false;
    connect(state,t,'skill',claw.damage,'claw:'+launchAt);
    stunUntil=launchAt;attack=flash=0;hit=t+.14;
    secondHit=launchAt-claw.launch+claw.first+claw.interval;
    velocity.set(to.x,0,to.z);
    if(velocity.lengthSq()<1e-6)velocity.set(dir.x,0,dir.z);
    velocity.normalize().multiplyScalar(claw.speed);
    velocity.y=claw.lift;
    return true;
  }
  // Axis sweeps with small substeps let the target land on a different platform.
  function fly(dt:number){
    const size=.61;
    while(dt>0&&airborne){
      const h=Math.min(dt,1/120);dt-=h;velocity.y-=24*h;
      for(const axis of ['x','z','y'] as const){
        if(!velocity[axis])continue;
        const pos=drone.position,old=pos[axis];
        pos[axis]+=velocity[axis]*h;
        if(walls.some(box=>box.distanceToPoint(pos)<size)){
          pos[axis]=old;
          if(axis==='y'&&velocity.y<0){
            airborne=false;hover=old+.18;
          }
          velocity[axis]=0;
        }
      }
    }
  }
  function trace(ray:T.Ray,max:number,t:number,scoped=false,probe=false){
    if(!drone.visible || !state.rival)return max;
    target.center.copy(drone.position);
    crown.getWorldPosition(head.center);
    const bodyDist=ray.intersectSphere(target,point)?ray.origin.distanceTo(point):Infinity;
    const headDist=ray.intersectSphere(head,point)?ray.origin.distanceTo(point):Infinity;
    const dist=Math.min(bodyDist,headDist);
    if(dist>=max)return max;
    if(probe)return dist;
    const critical=headDist<bodyDist;
    if(critical)state.headUntil=t+.55;
    connect(state,t,'shot',(state.cards||state.banana||state.bow)&&!critical?3:shotDamage(critical,state.cat&&scoped));hit=t+.08;
    return dist;
  }
  function update(t:number,dt:number,eyePos:T.Vector3,active:boolean,guard=1){
    extend(t,dt,eyePos);
    beam.visible=t<flash;
    halo.visible=false;
    if(!drone.visible)return;
    if(stunUntil&&secondHit&&t>=secondHit){
      connect(state,t,'skill',claw.damage,'claw:'+stunUntil);
      hit=t+.14;secondHit=0;
    }
    if(stunUntil && t>=stunUntil){airborne=true;stunUntil=0}
    if(airborne)fly(dt);
    else if(!stunUntil&&mode!=='pull'){
      const bob=hover+.15*Math.sin(2.4*t);
      point.copy(drone.position);point.y=bob;
      if(!walls.some(box=>box.distanceToPoint(point)<.61))drone.position.y=bob;
    }
    drone.lookAt(eyePos);
    if(!state.rival){drone.visible=false;beam.visible=false;return}
    orange.emissive.setHex(t<hit?0xffdcb0:0x000000);
    if(stunUntil || airborne || dizzy>t || mode==='pull'){
      halo.visible=!airborne;halo.position.copy(drone.position);halo.position.y+=.95;
      halo.rotation.y=t*5;drone.rotateZ(airborne?t*6:Math.sin(42*t)*.14);
      signal.color.setHex(0x54f9ff);
      return;
    }
    if(!active||!state.player)return;
    const vector=eyePos.clone().sub(drone.position),distance=vector.length();
    const ray=new T.Ray(drone.position,vector.normalize());
    const blocked=walls.some(b=>ray.intersectBox(b,point)&&point.distanceTo(drone.position)<distance);
    attack=blocked?0:attack+dt;
    signal.color.setHex(attack>1.35?0xff2820:0xffd985);
    if(attack>=1.75){
      attack=0;flash=t+.12;
      const end=eyePos.clone().add(new T.Vector3(.09,-.11,0));
      beam.geometry.setFromPoints([drone.position,end]);
      damage(state,'player',guard);
    }
  }
  return {shock(t:number,duration=3){dizzy=Math.max(dizzy,t+duration);attack=0},place,trace,update,slash,cast,ram,hand,position:drone.position,
    get active(){return drone.visible&&state.rival>0},
    bind(t:number){
      hover=drone.position.y;airborne=false;stunUntil=secondHit=attack=flash=0;
      velocity.set(0,0,0);dizzy=t+.1;
    },
    beamPush(dir:T.Vector3){
      const end=drone.position.clone();
      for(let i=0;i<50;i++){
        end.addScaledVector(dir,.1);
        if(walls.some(w=>w.distanceToPoint(end)<.6))break;
        drone.position.copy(end);
      }
      hover=drone.position.y;velocity.set(0,0,0);airborne=true;
    },
    rocketHit(dir:T.Vector3,t:number){
      damage(state,'rival',launcher.damage);
      velocity.copy(impulse(dir));airborne=true;stunUntil=secondHit=attack=flash=0;
      mode='idle';hit=t+.16;
    },
    cancelCast(){mode='idle'},
    get extending(){return mode!=='idle'},get pulling(){return mode==='pull'},
    get stunned(){return !!stunUntil||halo.visible},get flying(){return airborne}};
}
