import * as T from 'three';

export function vaporTexture(){
  const c=document.createElement('canvas'); c.width=c.height=128;
  const g=c.getContext('2d')!;
  for(let i=0;i<100;i++){
    const a=Math.random()*6.28,d=Math.random()*38,r=7+Math.random()*20;
    const x=64+d*Math.cos(a),y=64+d*Math.sin(a);
    const f=g.createRadialGradient(x,y,0,x,y,r);
    f.addColorStop(0,'#ffffff54');f.addColorStop(1,'#ffffff00');
    g.fillStyle=f;g.fillRect(0,0,128,128);
  }
  return new T.CanvasTexture(c);
}
export function impacts(scene:T.Scene){
  const c=document.createElement('canvas');c.width=c.height=128;
  const g=c.getContext('2d')!;
  for(const [r,color] of [[48,'#61585455'],[39,'#beaf9fbb'],[28,'#403630'],[19,'#100f0f']] as const){
    g.fillStyle=color; g.beginPath();
    for(let i=0;i<32;i++){
      const a=i*Math.PI/16,d=r*(.72+.56*Math.random());
      g.lineTo(64+d*Math.cos(a),64+d*Math.sin(a));
    }
    g.closePath();g.fill();
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const ink=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const plane=new T.PlaneGeometry(.165,.165);
  const holes=Array.from({length:56},()=>{
    const hole=new T.Mesh(plane,ink);hole.visible=false;scene.add(hole);return hole;
  });
  const cloud=vaporTexture(),grit=new T.TetrahedronGeometry(.013);
  const stone=new T.MeshBasicMaterial({color:0x625c57}),spark=new T.MeshBasicMaterial({color:0xffd785});
  const bursts=Array.from({length:6},()=>{
    const mist=new T.Sprite(new T.SpriteMaterial({map:cloud,depthWrite:false}));
    mist.visible=false;scene.add(mist);
    const chips=Array.from({length:8},()=>{
      const mesh=new T.Mesh(grit,stone);mesh.visible=false;scene.add(mesh);
      return {mesh,velocity:new T.Vector3()};
    });
    return {mist,chips,born:-10,at:new T.Vector3(),scale:1};
  });
  let i=0;
  function hit(t:number,point:T.Vector3,normal:T.Vector3,metal:boolean,heavy:boolean,target:boolean){
    const burst=bursts[i%bursts.length],hole=holes[i++%holes.length];
    burst.at.copy(point).addScaledVector(normal,.012);
    burst.born=t;burst.scale=heavy?1.45:1;
    if(!target){
      hole.visible=true;hole.position.copy(point).addScaledVector(normal,.003);
      hole.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),normal);
      hole.rotateZ(Math.random()*6.28);hole.scale.setScalar(burst.scale);
    }
    burst.mist.material.color.setHex(metal?0xc9c8c4:0xdbcdb9);
    burst.mist.material.rotation=Math.random()*6;
    for(const {mesh,velocity} of burst.chips){
      velocity.randomDirection();
      if(velocity.dot(normal)<0)velocity.reflect(normal);
      velocity.addScaledVector(normal,.36).multiplyScalar((metal?6:3)*(.25+Math.random()));
      mesh.material=metal?spark:stone;
      mesh.scale.set(1,1,metal?4:1.6).multiplyScalar(burst.scale);
      mesh.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),velocity.clone().normalize());
    }
  }
  function update(t:number){
    for(const {born,at,mist,chips,scale} of bursts){
      const age=t-born;
      mist.visible=age<.41;
      if(!mist.visible){
        for(const {mesh} of chips)mesh.visible=false;
        continue;
      }
      mist.position.copy(at);mist.position.y+=age*.48;
      mist.scale.setScalar((.21+age*2.6)*scale);
      mist.material.opacity=.65*(1-age/.41)**2;
      for(const {mesh,velocity} of chips){
        mesh.visible=age<(mesh.material===spark?.115:.23);
        mesh.position.copy(at).addScaledVector(velocity,age);
        mesh.position.y-=8*age*age;
      }
    }
  }
  function clear(){
    for(const hole of holes)hole.visible=false;
    for(const b of bursts){
      b.mist.visible=false;b.born=-10;
      for(const {mesh} of b.chips)mesh.visible=false;
    }
  }
  return {hit,update,clear};
}
