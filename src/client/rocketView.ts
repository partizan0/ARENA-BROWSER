import {inlay,pixels} from './pixels.ts';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {blast,studioLight} from './armory.ts';
import {lifts,launcher} from './rockets.ts';
import type {Arena} from './arena.ts';

const steel=new T.MeshStandardMaterial({color:0x40506b,metalness:.55,roughness:.38});
const rubber=new T.MeshStandardMaterial({color:0x141522,roughness:.69});
const orange=new T.MeshStandardMaterial({color:0xff5417,roughness:.4});
const alloy=new T.MeshStandardMaterial({color:0xc0b391,metalness:.6});
const hot=new T.MeshBasicMaterial({color:0xffc348}),ice=new T.MeshBasicMaterial({color:0x6bfffa});
function add(p:T.Object3D,m:T.Material,geo:T.BufferGeometry,x:number,y:number,z:number){
  const mesh=new T.Mesh(geo,m);mesh.position.set(x,y,z);p.add(mesh);return mesh;
}
function box(p:T.Object3D,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number){
  return add(p,m,new RoundedBoxGeometry(w,h,d,1,.035),x,y,z);
}
function tube(p:T.Object3D,m:T.Material,z:number,r:number,l:number){
  const part=add(p,m,new T.CylinderGeometry(r,r,l,16),0,0,z);
  part.rotation.x=Math.PI/2;return part;
}
function batch(g:T.Group){
  const sets=new Map<T.Material,T.BufferGeometry[]>();
  for(const part of g.children as T.Mesh<T.BufferGeometry,T.Material>[]){
    const geo=part.geometry.index?part.geometry.toNonIndexed():part.geometry;
    part.updateMatrix();geo.applyMatrix4(part.matrix);
    if(!sets.has(part.material))sets.set(part.material,[]);
    sets.get(part.material)!.push(geo);
  }
  g.clear();
  for(const [m,list] of sets)g.add(new T.Mesh(mergeGeometries(list),m));
}
export function rocketModel(first=false){
  const g=new T.Group();
  tube(g,rubber,-.55,.38,3.55);
  tube(g,steel,-.21,.427,2.31);
  tube(g,orange,-1.94,.45,1.01);
  for(const z of [-2.46,-2.31,-1.48,-.87,.21,.88])tube(g,rubber,z,.478,.11);
  for(const z of [-2.53,-1.57,-.79,.32])tube(g,alloy,z,.463,.049);
  tube(g,rubber,-2.56,.381,.05);
  tube(g,orange,.61,.459,.43);
  tube(g,steel,.96,.418,.18);
  tube(g,rubber,1.07,.35,.09);
  tube(g,alloy,1.13,.241,.05);
  tube(g,steel,1.17,.203,.054);
  tube(g,rubber,1.204,.155,.016);
  for(let i=-2;i<=2;i++){
    box(g,i===0?orange:steel,0,i*.047,1.217,.246-Math.abs(i)*.035,.031,.022);
  }
  for(let j=0;j<8;j++){
    const a=j*Math.PI/4;
    add(g,alloy,new T.CylinderGeometry(.022,.022,.021,6),.298*Math.sin(a),.298*Math.cos(a),1.12).rotation.x=Math.PI/2;
  }
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5;
    box(g,rubber,.45*Math.sin(a),.45*Math.cos(a),-1.94,.112,.032,.51).rotation.z=-a;
    box(g,hot,.46*Math.sin(a),.46*Math.cos(a),-2.04,.045,.028,.26).rotation.z=-a;
  }
  for(const s of [-1,1]){
    box(g,steel,.419*s,0,-.33,.17,.44,1.81);
    box(g,rubber,.506*s,0,-.33,.039,.318,1.61);
    for(let i=0;i<7;i++)box(g,i<3?orange:alloy,.53*s,0,-1+i*.218,.03,.263,.09).rotation.x=-.37;
    box(g,steel,.154*s,.49,-.68,.095,.225,.22);
    box(g,ice,.154*s,.554,-.565,.052,.039,.017);
  }
  box(g,rubber,0,-.64,.27,.286,.811,.38).rotation.x=-.22;
  box(g,rubber,0,.435,.16,.32,.12,1.03);
  box(g,orange,0,.48,-2.34,.078,.155,.11);
  for(let j=0;j<16;j++){
    const a=j*Math.PI/8;
    box(g,j%4?alloy:orange,.293*Math.sin(a),.293*Math.cos(a),1.19,.036,.093,.047).rotation.z=-a;
    box(g,rubber,.453*Math.sin(a),.453*Math.cos(a),.63,.05,.023,.242).rotation.z=-a;
  }
  for(const s of [-1,1]){
    box(g,alloy,s*.348,.273,-.316,.117,.084,1.283);
    for(let j=0;j<9;j++)box(g,rubber,s*.354,.323,-.816+j*.123,.098,.029,.059).rotation.y=s*.46;
  }
  inlay(g,['00011000','00122100','01222210','12011021','00011000','00011000'],[0xf86420,0xffda69],.031,0,0,1.251);
  pixels(g,first?.017:.039,[],first?'launcher':'pickup');return g;
}

export function rocketScene(scene:T.Scene,map:Arena){
  const tracks=lifts(map);
  const decks=tracks.map(({block})=>{
    const deck=new T.Group(),pad=new T.Group(),item=rocketModel();
    scene.add(deck);deck.add(pad,item);
    const edge=map==='faro'?ice:hot;
    box(pad,steel,0,-.235,0,block.w,.4,block.d);
    for(const s of [-1,1]){
      box(pad,edge,0,-.19,s*1.6,3.42,.075,.03);
      box(pad,edge,s*1.8,-.19,0,.03,.075,3);
      for(let j=-4;j<=4;j++)box(pad,orange,j*.35,-.012,s*1.39,.161,.03,.29).rotation.y=s*.45;
      for(const z of [-1,1]){
        box(pad,rubber,s*1.56,-.28,z,.52,.38,.64);
        box(pad,edge,s*1.56,-.48,z,.36,.068,.42);
      }
    }
    for(const r of [.92,1.06])add(pad,edge,new T.TorusGeometry(r,.023,6,44),0,.008,0).rotation.x=Math.PI/2;
    batch(pad);item.scale.setScalar(.53);
    return {deck,item};
  });
  const projectile=new T.Group();
  tube(projectile,orange,0,.105,.52);tube(projectile,hot,.4,.084,.33);
  add(projectile,alloy,new T.ConeGeometry(.112,.245,10),0,0,-.38).rotation.x=-Math.PI/2;
  for(let i=0;i<6;i++)tube(projectile,i<2?hot:orange,.65+i*.195,.067-i*.009,.13);
  batch(projectile);
  const pool=Array.from({length:16},()=>{
    const mesh=projectile.clone(),flare=blast();
    const ring=new T.Mesh(new T.RingGeometry(.9,1,48),new T.MeshBasicMaterial({color:0xffae46,transparent:true,depthWrite:false}));
    ring.rotation.x=-Math.PI/2;
    scene.add(mesh,flare,ring);mesh.visible=flare.visible=ring.visible=false;
    return {mesh,flare,ring,start:-10,id:-1};
  });
  const previews=Array.from({length:5},()=>{
    const mesh=projectile.clone();mesh.visible=false;scene.add(mesh);return mesh;
  });
  const forward=new T.Vector3(0,0,-1);
  function show(id:number,pos:T.Vector3,dir:T.Vector3){
    const slot=pool[id%pool.length];slot.id=id;slot.mesh.visible=true;
    slot.mesh.position.copy(pos);slot.mesh.quaternion.setFromUnitVectors(forward,dir);
  }
  function explode(id:number,pos:T.Vector3,t:number,floor=false){
    const slot=pool[id%pool.length];slot.mesh.visible=false;slot.start=t;slot.flare.position.copy(pos);
    slot.ring.visible=floor;slot.ring.position.copy(pos);slot.ring.position.y+=.06;
    slot.ring.scale.setScalar(launcher.radius);slot.ring.material.opacity=1;
  }
  function update(time:number,t:number){
    tracks.forEach(({block,ready},i)=>{
      const {deck,item}=decks[i];deck.position.set(block.x,block.top,block.z);
      item.visible=time>=ready;item.position.y=1.03+.12*Math.sin(time*3);
      item.rotation.set(-.12,time*1.33,.15);
    });
    for(const {flare,start,ring} of pool){
      const u=(t-start)/.29;flare.visible=u>=0&&u<1;
      if(ring.visible){ring.visible=u<1;ring.material.opacity=Math.max(0,1-u)}
      if(flare.visible){flare.scale.setScalar(1+3.8*Math.sqrt(u));flare.material.opacity=1-u;flare.material.rotation=u*.9}
    }
  }
  function reset(){
    for(const mesh of previews)mesh.visible=false;
    for(const s of pool){s.mesh.visible=s.flare.visible=s.ring.visible=false;s.start=-10}
    for(const track of tracks){track.ready=0;track.move(0)}
  }
  return {tracks,show,explode,update,reset,
    preview(id:number,pos:T.Vector3,dir:T.Vector3){
      const m=previews[id%5];m.visible=true;m.position.copy(pos);m.quaternion.setFromUnitVectors(forward,dir);
    },
    hide(id:number){previews[id%5].visible=false}};
}
export function launcherView(renderer:T.WebGLRenderer){
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(62,1,.02,30),gun=rocketModel(true);
  studioLight(scene);scene.add(gun);

  const flash=blast();flash.position.z=-2.72;gun.add(flash);
  const arm=new T.Group();gun.add(arm);arm.position.set(-.623,-.951,-.02);
  arm.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(.43,.61,-.89).normalize());
  add(arm,rubber,new T.CylinderGeometry(.222,.342,2.21,14),0,0,0);
  for(let j=0;j<6;j++){
    const r=.323-j*.007;
    add(arm,j===4?orange:steel,new T.CylinderGeometry(r-.024,r,.096,14),0,-.22+j*.133,0);
  }
  pixels(arm,.028);
  box(gun,steel,-.265,-.407,-.911,.38,.32,.63);
  for(let i=0;i<4;i++)box(gun,rubber,-.441,-.218,-1.18+i*.157,.15,.31,.141);
  pixels(gun,.023);
  const lights=Array.from({length:launcher.ammo},(_,i)=>box(gun,ice,0,.501,.48-i*.161,.215,.026,.077));
  return (t:number,age:number,ammo:number,speed:number,aspect:number)=>{
    cam.aspect=aspect;cam.updateProjectionMatrix();
    const kick=Math.exp(-age*7),bob=Math.min(speed/11,1);
    gun.position.set(1.02+.036*bob*Math.sin(t*9),-1.059+.04*bob*Math.cos(t*18)+.016*Math.sin(t*2),-3.22+.36*kick);
    gun.rotation.set(.035+.185*Math.sin(age*13)*kick,.205,-.086-.088*kick);
    flash.visible=age<.092;flash.scale.setScalar(2.82);flash.material.opacity=Math.max(0,1-age/.092);
    lights.forEach((l,i)=>l.visible=i<ammo);
    renderer.clearDepth();renderer.render(scene,cam);
  };
}
