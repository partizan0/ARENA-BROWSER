import * as T from 'three';
import {elder} from './tocon.ts';
import {rocketModel} from './rocketView.ts';
import type {Character} from './characters.ts';
export function opponent(){
  const root=new T.Group(),body=new T.Group();root.add(body);
  const portrait=elder(new T.Scene()),wizard=portrait.root;
  const launcher=rocketModel();launcher.scale.setScalar(.4);launcher.rotation.y=Math.PI;
  launcher.position.set(-.265,1.22,.37);root.add(launcher);
  wizard.scale.setScalar(.19);wizard.position.y=1.17;root.add(wizard);
  const mat=new T.MeshStandardMaterial({color:0x34324a});
  const bright=new T.MeshBasicMaterial({color:0xff426a});
  const cyan=new T.MeshBasicMaterial({color:0x63ffef});
  function part(g:T.Object3D,geo:T.BufferGeometry,m:T.Material,x:number,y:number,z:number){
    const mesh=new T.Mesh(geo,m);mesh.position.set(x,y,z);g.add(mesh);return mesh;
  }
  const cat=new T.Group();body.add(cat);
  const legs=[-1,1].map(s=>{
    const leg=part(root,new T.CapsuleGeometry(.117,.44),mat,s*.165,.355,0);
    part(body,new T.CapsuleGeometry(.103,.37),mat,s*.305,1.052,.105).rotation.x=-.91;
    part(cat,new T.ConeGeometry(.12,.27,4),mat,s*.172,1.755,0).rotation.z=-s*.27;
    part(body,new T.BoxGeometry(.102,.038,.054),cyan,s*.085,1.59,.206).rotation.z=s*.22;
    return leg;
  });
  part(body,new T.CapsuleGeometry(.268,.382),mat,0,.975,0);
  part(body,new T.SphereGeometry(.246),mat,0,1.565,0);
  part(body,new T.CylinderGeometry(.23,.239,.09),bright,0,1.333,0);
  for(let i=-2;i<=2;i++)part(cat,new T.ConeGeometry(.092,.28,5),bright,0,1.814,.081*i);
  const rifle=part(body,new T.BoxGeometry(.13,.16,.85),mat,-.165,1.223,.418);
  function equip(active:boolean){
    launcher.visible=active;portrait.gun.visible=rifle.visible=!active;
  }
  const fire=part(root,new T.SphereGeometry(.114),new T.MeshBasicMaterial({color:0xffdd71}),-.16,1.219,.87);
  const pig=part(root,new T.SphereGeometry(.35),new T.MeshStandardMaterial({color:0xff8680}),0,.53,.16);
  pig.scale.set(1,.87,1.52);
  for(const s of [-1,1])part(pig,new T.ConeGeometry(.106,.23),pig.material,.18*s,.32,.124);
  let shot=-1;
  const target=new T.Vector3();
  function spawn(scene:T.Scene,hero:Character,x:number,y:number,z:number){
    equip(false);
    root.visible=true;scene.add(root);pig.visible=false;fire.visible=false;shot=-1;
    root.position.set(x,y,z);target.copy(root.position);
    wizard.visible=hero==='tocon';body.visible=!wizard.visible;cat.visible=hero==='anarcogato';
  }
  function update(t:number,dt:number){
    const walk=target.distanceToSquared(root.position)>.008;
    root.position.lerp(target,1-Math.exp(-32*dt));fire.visible=t<shot;
    legs.forEach((leg,i)=>leg.rotation.x=walk?.56*Math.sin(t*17+i*Math.PI):0);
  }
  return {root,target,spawn,update,equip,flash(t:number){shot=t+.085},
    forced(pos:number[]){target.fromArray(pos);pig.visible=false},
    pose(pos:number[],yaw:number,ride:boolean){target.fromArray(pos);root.rotation.y=yaw+Math.PI;pig.visible=ride}};
}
