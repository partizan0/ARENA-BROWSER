import {Vector3 as V, Euler, Quaternion, type Ray} from 'three';
import type {Character} from './characters.ts';
import {readPresence,soundBits,type Presence} from './presence.ts';

const up=new V(0,1,0);
export function tracking(){
  return {frame:readPresence({},false),yaw:0,phase:0,dx:0,dz:0,walk:0,land:-10,dash:-10};
}
type Track=ReturnType<typeof tracking>;
export function track(p:Track,frame:Presence,yaw:number,delta:V,dt:number,t:number){
  p.frame=frame;p.yaw=yaw;
  if(frame.events&soundBits.land)p.land=t;
  if(frame.events&soundBits.dash)p.dash=t;
  delta.applyAxisAngle(up,-yaw-Math.PI);
  const horizontal=Math.hypot(delta.x,delta.z);
  const speed=dt>0&&dt<.22?(frame.grip?delta.length()/dt:Math.min(frame.speed,horizontal/dt)):0;
  p.phase+=Math.max(0,dt)*Math.min(speed,12)*Math.PI/(frame.grip?1.38:2.34);
  p.dx=delta.x/Math.max(dt,horizontal,.001);p.dz=delta.z/Math.max(dt,horizontal,.001);
  p.walk=Math.min(1,speed/5);
}
export function leg(a:V,b:V,c:V,s:number,phase:number,walk:number,bob:number,land:number,
  riding:boolean,air:boolean,boost:boolean,climbing:boolean,dx:number,dz:number){
  const step=s*Math.sin(phase)*walk,x=s*.153;
  const lift=riding?.38:air?(s>0?.29:.117):boost?.12:Math.max(0,s*Math.cos(phase))*walk*.169;
  a.set(x,.76+bob,0);
  c.set(x+(riding?s*.22:step*.217*dx),.079+lift,climbing?.21:air?s*.119:boost?s*.31:step*.293*dz);
  b.lerpVectors(a,c,.5);b.z+=.065+lift*.62+land*.08;
  return step;
}
type Zone={center:V,radii:V,head:boolean,inv?:Quaternion};
export function hitZones(hero:Character,pos:V,p:Track,t:number,ride=false,small=false,guard=false){
  const zones:Zone[]=[],old=hero==='tocon',f=p.frame,boost=f.dash||t-p.dash<.12;
  const air=!f.ground&&!ride&&!f.grip,walk=air||ride||boost?0:p.walk;
  const land=Math.exp(-16*(t-p.land)),bob=.045*walk*Math.abs(Math.sin(p.phase))-.104*land;
  const tilt=new Euler(boost?.158:0,0,boost?-.115:walk*.032*Math.cos(p.phase));
  const torso=(v:V)=>v.applyEuler(tilt).add(new V(0,bob+(ride?.065:0),-Math.sin(tilt.x)));
  function zone(center:V,x:number,y=x,z=x,head=false,inv?:Quaternion){
    zones.push({center,radii:new V(x,y,z),head,inv});
  }
  function segment(a:V,b:V,r:number){
    const axis=b.clone().sub(a);
    zone(a.clone().lerp(b,.5),r,axis.length()/2+r*.58,r,false,new Quaternion().setFromUnitVectors(axis.normalize(),up));
  }
  if(hero==='mauri'){
    const shift=f.dash?-.58:bob;
    zone(new V(0,1.565+shift,0),.23,.22,.218,true);
    zone(new V(0,1+shift,0),.303,.374,.21);
    for(const s of [-1,1]){
      const step=f.dash?-1.37:s*(air?.5:walk*.74*Math.sin(p.phase));
      const a=new V(s*.134,f.dash?.213:.714,0);
      segment(a,a.clone().add(new V(0,-.606*Math.cos(step),-.606*Math.sin(step))),.11);
      const shoulder=new V(s*.306,1.219+shift,0);
      const hand=new V(0,-.251,.377).applyEuler(new Euler(-.53-f.pitch*.68,-s*.265,0)).add(shoulder);
      segment(shoulder,hand,.107);
    }
    return {zones,pos,yaw:p.yaw};
  }
  if(hero==='javi'){
    if(small)zone(new V(0,.56,0),.56);
    else {
      zone(new V(0,1.57,.05),.355,.32,.354,true);
      zone(new V(0,1.49,.29),.34,.175,.195,true);
      zone(new V(0,.94,0),.37,.49,.32);
      for(const s of [-1,1]){
        zone(new V(s*.18,.29,0),.165,.31,.19);
        zone(new V(s*.36,1,.16),.148,.23,.24);
      }
    }
    return {zones,pos,yaw:p.yaw};
  }
  if(small){
    zone(new V(0,.45,.205),.202,.184,.19,true);
    zone(new V(0,.272,-.076),.199,.182,.31);
    for(const s of [-1,1])for(const z of [-.2,.12])zone(new V(.118*s,.111,z),.063,.111,.067);
    return {zones,pos,yaw:p.yaw};
  }
  if(hero==='cadete'){
    const y=walk*.031*Math.abs(Math.sin(p.phase));
    zone(new V(0,1.56+y,0),.218,.235,.216,true);
    zone(new V(0,1.175+y,0),.307,.194,.207);
    zone(new V(0,.973+y,0),.201,.277,.172);
    zone(new V(0,.766+y,0),.24,.139,.184);
    for(let i=0;i<3;i++){
      const s=i-1,x=s*.177,phase=p.phase+i*2*Math.PI/3;
      const lift=air?.18+.051*s:Math.max(0,Math.cos(phase))*walk*.155;
      const z=(s?0:-.292)+Math.sin(phase)*walk*.23;
      const mid=new V(x,.403+lift*.5,z*.5+(s?.124:-.114)),end=new V(x,.077+lift,z);
      segment(new V(x,.76,0),mid,.092);segment(mid,end,.081);zone(end,.075,.071,.144);
    }
    for(const s of [-1,1]){
      zone(new V(s*.281,1.212+y,0),.119);
      for(const upper of [true,false]){
        const a=new V(s*.252,upper?1.202:1.009,0);
        const c=upper?new V(0,-.078,s*.169).applyAxisAngle(new V(1,0,0),-f.pitch).add(new V(-.08,1.153,.443)):
          new V(s*(guard?.347:.481),guard?1.02:.778,guard?.72:.217);
        const b=a.clone().lerp(c,.5);b.x+=s*.12;b.y-=upper?.151:.096;
        segment(a,b,.067);segment(b,c,.068);zone(c,.079);
      }
    }
    return {zones,pos,yaw:p.yaw};
  }
  // Adornments, weapons and the extended hook do not receive damage.
  if(old)zone(torso(new V(0,1.503,.018)),.204,.207,.19,true);
  else zone(torso(new V(0,1.56,0)),.25,.222,.224,true);
  zone(torso(new V(0,1.027,0)),old?.341:.301,.369,.234);
  zone(torso(new V(0,.77,0)),.244,.15,.18);
  if(ride)zone(new V(0,.47,0),.34,.291,.48);
  for(const s of [-1,1]){
    zone(torso(new V(s*.286,1.202,0)),.131,.12,.146);
    const a=new V(),b=new V(),c=new V();
    const step=leg(a,b,c,s,p.phase,walk,bob,land,ride,air,boost,f.grip,p.dx,p.dz);
    segment(a,b,.107);segment(b,c,.088);zone(b,.095);
    zone(c.clone().add(new V(0,0,.046)),.096,.074,.151);
    a.set(s*.264,1.209+bob,0);
    if(f.grip)c.set(s*.326,1.45+.337*step,.374);
    else {
      c.set(s>0?(old?.09:.052):0,s>0?(old?-.115:-.093):-.157,s>0?.36:0)
        .applyAxisAngle(new V(1,0,0),-f.pitch+(boost?.41:0))
        .add(new V(f.scoped?-.045:-.174,old?1.065:f.scoped?1.429:1.23,.295));
      torso(c);
    }
    b.lerpVectors(a,c,.5);b.y-=.166;b.x+=s*.115;
    segment(a,b,.092);segment(b,c,.085);zone(c,.098);
  }
  return {zones,pos,yaw:p.yaw};
}
export function trace(ray:Ray,target:ReturnType<typeof hitZones>,padding=0){
  const angle=-target.yaw-Math.PI;
  const origin=ray.origin.clone().sub(target.pos).applyAxisAngle(up,angle);
  const dir=ray.direction.clone().applyAxisAngle(up,angle);
  let distance=Infinity,head=false;
  const o=new V(),d=new V(),r=new V();
  for(const zone of target.zones){
    o.copy(origin).sub(zone.center);d.copy(dir);
    if(zone.inv){o.applyQuaternion(zone.inv);d.applyQuaternion(zone.inv)}
    r.copy(zone.radii).addScalar(padding);
    // Keep the ray parameter in metres while mapping each ellipsoid to a unit sphere.
    o.divide(r);d.divide(r);
    const a=d.lengthSq(),b=o.dot(d),c=o.lengthSq()-1,disc=b*b-a*c;
    if(disc<0||c>0&&b>=0)continue;
    const entry=c<=0?0:(-b-Math.sqrt(disc))/a;
    if(entry<distance){distance=entry;head=zone.head}
  }
  return {distance,head};
}
