import * as T from 'three';
import type {Cue} from './presence.ts';
const palette:Partial<Record<Cue,number>>={
  dash:0x2bfff5,climb:0xb5ff46,claw:0xff255b,scope:0x68ffe3,hook:0xffb543,ram:0xff7b42,
  mount:0xff93cc,wing:0xffedd4,dodge:0xff9b26,shock:0xf4ff42,rush:0x32ffd7,cat:0xc379ff,
  guard:0x4fcdff,lower:0x71e9fa,bomb:0xff579e,pop:0xff3782,catch:0xffde61,
  salmon:0xff886b,slap:0x73e6ff,pad:0x6adfff
};
export function abilityFX(){
  const max=384,mesh=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({
    transparent:true,opacity:.93,depthWrite:false,blending:T.AdditiveBlending}),max);
  mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const pool=Array.from({length:max},()=>({p:new T.Vector3(),v:new T.Vector3(),life:0,duration:0,
    gravity:0,size:0,color:new T.Color()}));
  const obj=new T.Object3D(),axis=new T.Vector3(0,1,0),unit=new T.Vector3();
  let cursor=0;
  function burst(name:Cue,where:T.Vector3,forward?:T.Vector3,trail=false){
    const tint=palette[name];if(!tint)return;
    const ring=name==='guard'||name==='lower'||name==='cat'||name==='mount';
    const n=trail?3:ring?38:name==='wing'||name==='scope'?7:24;
    for(let i=0;i<n;i++){
      const a=2*Math.PI*i/n,part=pool[cursor++%max];
      const speed=(trail?1.2:3.1)*(.55+Math.random());
      part.p.copy(where);
      part.v.set(Math.sin(a),ring?.17:Math.random()*1.7-.73,Math.cos(a)).multiplyScalar(speed);
      if(ring)part.p.y+=Math.random()*.22;
      if(forward){
        part.p.addScaledVector(forward,.95);
        part.v.addScaledVector(forward,name==='hook'?8:2.4);
      }
      part.life=part.duration=(trail?.14:.23)+Math.random()*.23;
      part.size=.016+Math.random()*.026;part.gravity=ring?-4:7;
      part.color.setHex(i%6?tint:0xfff8db);
    }
  }
  function update(scene:T.Scene,dt:number){
    if(mesh.parent!==scene)scene.add(mesh);
    let count=0;
    for(const part of pool){
      if(part.life<=0)continue;
      const f=part.life/part.duration;
      part.life-=dt;part.v.y-=part.gravity*dt;part.p.addScaledVector(part.v,dt);
      obj.position.copy(part.p);obj.quaternion.setFromUnitVectors(axis,unit.copy(part.v).normalize());
      const w=f*part.size;obj.scale.set(w,w*(1+part.v.length()*.67),w);obj.updateMatrix();
      mesh.setMatrixAt(count,obj.matrix);mesh.setColorAt(count++,part.color);
    }
    mesh.count=count;
    if(count){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor!.needsUpdate=true}
  }
  return {burst,update,reset(){mesh.count=0;for(const part of pool)part.life=0}};
}
