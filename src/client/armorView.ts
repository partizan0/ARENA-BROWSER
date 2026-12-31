import * as T from 'three';
import type {Arena} from './arena.ts';
import {armorDrops} from './armor.ts';

export function armorView(scene:T.Scene,map:Arena){
  const drops=armorDrops(map);
  const trim=new T.MeshStandardMaterial({color:0xe4edf4,metalness:.26,roughness:.35});
  const plate=new T.MeshStandardMaterial({color:0x344254,metalness:.35,roughness:.42});
  const light=new T.MeshBasicMaterial({color:0x69ffec});
  const rim=new T.TorusGeometry(.73,.034,6,36);
  const outlines=[
    [[0,-.61],[.44,-.24],[.5,.35],[0,.53],[-.5,.35],[-.44,-.24]],
    [[-.45,-.4],[-.5,.1],[-.34,.42],[0,.55],[.34,.42],[.5,.1],[.45,-.4],[.22,-.49],[.2,-.21],[-.2,-.21],[-.22,-.49]],
    [[-.38,-.52],[-.41,.08],[-.62,.24],[-.43,.5],[-.22,.53],[0,.31],[.22,.53],[.43,.5],[.62,.24],[.41,.08],[.38,-.52]]
  ];
  const models=outlines.map((points,index)=>{
    const model=new T.Group();
    const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
    const shell=new T.ExtrudeGeometry(shape,{depth:.23,bevelThickness:.045,bevelSize:.038,bevelSegments:2});
    shell.center();model.add(new T.Mesh(shell,trim));
    const insert=new T.Mesh(shell,plate);insert.scale.set(.82,.82,1.12);model.add(insert);
    const stripe=(x:number,y:number,w:number,h:number,angle=0)=>{
      const part=new T.Mesh(new T.BoxGeometry(w,h,.392),light);
      part.position.set(x,y,0);part.rotation.z=angle;model.add(part);
    };
    if(index===1)stripe(0,.06,.697,.127);
    else for(const s of [-1,1])for(const y of [-.17,.041])stripe(.144*s,y,.331,.076,.47*s);
    return model;
  });
  const items=drops.map(d=>{
    const item=models[d.style].clone(),ring=new T.Mesh(rim,light);
    ring.rotation.x=Math.PI/2;ring.position.set(d.x,d.y+.077,d.z);
    item.position.set(d.x,d.y+1,d.z);scene.add(item,ring);
    return {item,ring};
  });
  return {drops,reset(){for(const d of drops)d.ready=0},update(time:number){
    drops.forEach((d,i)=>{
      const {item,ring}=items[i];
      item.visible=ring.visible=time>=d.ready;
      item.rotation.y=time*1.8+i;item.position.y=d.y+1.045+.115*Math.sin(time*3+i);
    });
  }};
}
