import * as T from 'three';
import {pixels} from './pixels.ts';
type V=T.Vector3;
const V=T.Vector3,ink=0x180f35,coat=0x5228a6,plum=0x932fea,red=0xe82a60,ice=0x47fffa,gold=0xffbb36,cream=0xfff1d1;
const box=new T.BoxGeometry(),orb=new T.SphereGeometry(.5,16,12);
const palette=new Map<number,T.Material>();
function group(p:T.Object3D,x=0,y=0,z=0){
  const g=new T.Group();g.position.set(x,y,z);p.add(g);return g;
}
function piece(p:T.Object3D,c:number,x:number,y:number,z:number,w:number,h:number,d:number,round=false){
  if(!palette.has(c))palette.set(c,c===ice?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c}));
  const a=new T.Mesh(round?orb:box,palette.get(c));a.scale.set(w,h,d);a.position.set(x,y,z);p.add(a);return a;
}
const templates:T.Group[]=[];
function playingCard(n:number){
  if(templates[n])return templates[n].clone();
  const g=new T.Group(),color=n===4?ice:n%2?red:ink;
  piece(g,n===4?ice:gold,0,0,0,.112,.164,.008);
  piece(g,n===4?ink:cream,0,0,0,.104,.156,.012);
  const pattern=[
    ['0001000','0011100','0111110','1111111','1111111','0101010','0001000','0011100'],
    ['0110110','1111111','1111111','1111111','0111110','0011100','0001000'],
    ['0011100','0011100','0001000','1111111','1111111','0101010','0001000','0011100'],
    ['0001000','0011100','0111110','1111111','0111110','0011100','0001000'],
    ['0001100','0011000','0111000','1111111','0001110','0001100','0011000']
  ][n];
  for(const s of [-1,1]){
    piece(g,color,.036*s,.06*s,0,.014,.014,.017).rotation.z=.785;
    piece(g,color,.036*s,.045*s,0,.009,.006,.017);
  }
  pattern.forEach((row,j)=>Array.from(row).forEach((v,i)=>{
    if(v==='1')piece(g,color,(i-3)*.01,(3.5-j)*.01,0,.011,.011,.018);
  }));
  pixels(g,.0035);templates[n]=g;return g.clone();
}
function deck(parent:T.Object3D){
  const pivot=group(parent),cards=Array.from({length:7},(_,i)=>{
    const root=group(pivot),face=playingCard(i%4),live=playingCard(4);root.add(face,live);
    return {root,face,live};
  });
  return (t:number,age:number,load:number,charged:boolean,fps:boolean)=>{
    const u=Math.max(0,Math.min(1,age/.23)),flick=Math.sin(Math.PI*u);
    const shuffle=Math.sin(Math.PI*load)**2,side=fps?1:-1;
    pivot.rotation.set(.05+.13*Math.sin(3*t)-.52*flick,side*(-.23+.12*Math.cos(2*t)),side*(.13+.07*Math.sin(4*t)+.38*flick));
    for(const [i,{root,face,live}] of cards.entries()){
      live.visible=charged;face.visible=!charged;
      const j=i-3,split=i%2?1:-1;
      const a=j*(.202+.024*Math.sin(t*4))*(1-shuffle);
      const flip=i===6?Math.max(0,Math.sin(2*t))**4*(1-flick)*(1-shuffle):0;
      root.position.set(Math.sin(a)*.173+split*shuffle*.078*Math.cos(13*load),
        (Math.cos(a)-1)*.174+.009*Math.sin(t*5+i)+flip*.074+shuffle*split*.043*Math.sin(25*load+i*.31),j*.013*side);
      root.rotation.set(.12*shuffle*Math.sin(36*load+i),flip*Math.PI*2, -a+shuffle*split*.42*Math.sin(25*load));
      root.visible=i!==3||u>.42;
    }
  };
}
export function magician(parent:T.Object3D){
  const root=group(parent),body=group(root),head=group(body,0,1.565),cape=group(body,0,1.275,-.128);
  piece(body,ink,0,.992,0,.51,.68,.38,true);
  piece(body,red,0,1.052,.129,.34,.456,.199,true);
  piece(body,ink,0,.745,0,.519,.134,.39);
  piece(body,gold,0,.747,.2,.129,.114,.035);
  piece(body,ice,0,.747,.225,.065,.065,.02).rotation.z=.78;
  for(let i=0;i<4;i++)piece(body,gold,0,.872+i*.074,.233,.034,.033,.024,true);
  piece(head,ink,0,0,0,.454,.444,.437,true);
  piece(head,coat,0,-.139,.021,.43,.144,.39,true);
  piece(head,0xffb17a,0,-.031,.218,.075,.061,.062,true);
  for(const s of [-1,1]){
    piece(head,cream,s*.191,-.012,-.015,.136,.421,.307,true);
    piece(head,0xc1a5e5,s*.215,-.126,.013,.114,.313,.19,true);
    piece(head,ice,s*.089,.012,.207,.105,.036,.023).rotation.z=.28*s;
    piece(head,cream,s*.095,.061,.202,.136,.035,.049).rotation.z=.29*s;
    for(let i=0;i<5;i++)piece(head,cream,s*(.029+i*.03),-.063-.022*Math.sin(i*.89),.221-i*.009,.061,.051-i*.006,.058,true);
    piece(head,gold,s*.222,-.075,.114,.058,.08,.042,true);
    piece(body,coat,s*.206,1.065,.002,.205,.566,.426,true);
    piece(body,plum,s*.225,1.273,.047,.197,.369,.312).rotation.z=-s*.59;
    piece(body,gold,s*.153,1.129,.211,.037,.421,.044).rotation.z=-s*.434;
    piece(body,red,s*.083,1.304,.206,.159,.108,.09,true);
    piece(body,gold,s*.29,1.241,.122,.119,.09,.113,true);
    piece(cape,coat,s*.177,-.444,-.157,.36,.98,.086).rotation.z=s*.154;
    piece(cape,gold,s*.347,-.431,-.153,.026,.951,.105).rotation.z=s*.154;
  }
  piece(body,ice,0,1.305,.263,.08,.08,.04).rotation.z=.785;
  piece(head,ink,0,.153,0,.814,.095,.659,true);
  piece(head,gold,0,.143,0,.823,.044,.671,true);
  piece(head,ink,0,.173,0,.804,.075,.663,true);
  piece(head,ink,0,.339,0,.483,.344,.462);
  piece(head,coat,0,.379,0,.505,.261,.471);
  piece(head,red,0,.244,0,.517,.086,.486);
  piece(head,gold,0,.282,0,.524,.021,.49);
  piece(head,ink,0,.508,0,.554,.064,.511);
  piece(head,plum,0,.537,0,.493,.019,.448);
  pixels(body,.01);pixels(head,.008);pixels(cape,.014);
  const ace=playingCard(1);ace.position.set(.124,.355,.249);ace.rotation.z=-.245;ace.scale.setScalar(1.23);head.add(ace);
  const limbs=[-1,1].map(s=>{
    const leg=group(root,s*.134,.714),arm=group(body,s*.306,1.219);
    piece(leg,ink,0,-.29,0,.194,.603,.206);
    piece(leg,coat,0,-.468,0,.208,.27,.22);
    piece(leg,gold,0,-.366,0,.21,.039,.227);
    piece(leg,ink,0,-.63,.052,.212,.166,.337);
    piece(leg,gold,0,-.61,.213,.102,.063,.044);
    piece(arm,coat,0,-.161,.036,.214,.368,.223,true);
    piece(arm,ink,0,-.266,.18,.163,.171,.285);
    piece(arm,gold,0,-.266,.286,.185,.185,.053);
    piece(arm,cream,0,-.251,.377,.16,.169,.181,true);
    for(let i=-1;i<=1;i++)piece(arm,cream,i*.045,-.224,.445,.04,.099,.046,true);
    pixels(arm,.01,[],'mage-arm');pixels(leg,.011,[],'mage-leg');return {leg,arm,s};
  });
  const fan=group(limbs[0].arm,0,-.128,.428),play=deck(fan);
  return {root,update(t:number,phase:number,walk:number,air:boolean,pitch:number,age:number,load:number,hide:boolean,charged:boolean,slide:boolean){
    body.position.y=slide?-.58:.012*Math.sin(3*t)+walk*.032*Math.abs(Math.sin(phase));
    cape.rotation.x=.11+walk*.31+.064*Math.sin(t*4);
    cape.visible=!slide;
    head.rotation.set(-pitch*.59,.08*Math.sin(1.74*t),.036*Math.sin(t*2));
    const throwCard=Math.max(0,1-age/.23),mix=Math.sin(Math.PI*load)**2;
    for(const {s,leg,arm} of limbs){
      leg.position.y=slide?.213:.714;
      leg.rotation.x=slide?-1.37:s*(air?.5:walk*.74*Math.sin(phase));
      arm.rotation.x=-.53-pitch*.68+.094*Math.sin(t*4+s)-(s<0?.58*throwCard:0);
      arm.rotation.y=-s*(.265+mix*.384);
    }
    fan.visible=!hide;play(t,age,load,charged,false);
  }};
}
export function handView(renderer:T.WebGLRenderer){
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.01,4),hand=group(scene),fan=group(hand,0,.085,-.06),play=deck(fan);
  hand.scale.setScalar(.85);
  const hands=[hand,group(scene)];
  for(const h of hands){
    piece(h,coat,.016,-.144,.106,.143,.185,.208).rotation.x=-.58;
    piece(h,gold,0,-.095,.057,.156,.046,.182).rotation.x=-.58;
    piece(h,cream,0,-.034,.023,.152,.157,.151,true);
    for(let i=-1;i<=1;i++)piece(h,cream,-.049,i*.034,-.02,.074,.033,.088,true);
    piece(h,cream,-.053,.016,.041,.059,.135,.054,true).rotation.z=-.71;
    pixels(h,.005,[],'mage-glove');
  }
  return (t:number,aspect:number,age:number,load:number,charged:boolean,speed:number,slide:boolean)=>{
    const mix=Math.sin(load*Math.PI)**2,thrust=Math.max(0,1-age/.219);
    hand.position.set(.279-.19*mix+.01*Math.sin(t*5),-.241+.012*Math.sin(t*6)*Math.min(1,speed/10)+.035*thrust-.023*Number(slide),-.535-.14*thrust);
    hand.rotation.z=-.13+.24*mix*Math.cos(load*26);
    hands[1].position.set(-.56+.516*mix,-.56+.35*mix,-.579+.02*Math.sin(load*26));
    hands[1].scale.set(-.85,.85,.85);hands[1].rotation.z=-.65*mix;
    play(t,age,load,charged,true);cam.aspect=aspect;cam.updateProjectionMatrix();
    renderer.clearDepth();renderer.render(scene,cam);
  };
}

export type Trick={act:string,pos?:number[],end?:number[],wall?:number,id?:number,energized?:boolean,left?:number,reload?:boolean};
export function magicView(){
  const light=(color:number)=>new T.MeshBasicMaterial({color,side:T.DoubleSide});
  const cord=light(gold),glow=light(ice),hot=light(0xff5269);
  const ropes=[0,1].map(()=>({
    line:new T.Mesh(new T.CylinderGeometry(.016,.016,1,6),cord),
    ring:new T.Mesh(new T.RingGeometry(.38,.434,16),glow),
    seal:new T.Mesh(new T.OctahedronGeometry(.13),hot),
    wall:-1,offset:new V(),start:new V(),end:new V(),until:0,bound:false
  }));
  const slots=Array.from({length:12},()=>({mesh:playingCard(0),at:-100,id:0,wall:-1,start:new V(),end:new V(),offset:new V(),mine:false}));
  const sparks=Array.from({length:144},()=>({mesh:new T.Mesh(box,glow),v:new V(),life:0}));
  const bursts=Array.from({length:6},()=>({
    mesh:new T.Mesh(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial({color:0x62fff9,transparent:true,wireframe:true,depthWrite:false,blending:T.AdditiveBlending})),at:0
  }));
  let cursor=0,slot=0,burst=0;
  function reset(){
    for(const a of bursts)a.mesh.removeFromParent();
    for(const r of ropes){r.wall=-1;r.bound=false;r.until=0;r.line.removeFromParent();r.ring.removeFromParent();r.seal.removeFromParent()}
    for(const a of slots){a.mesh.removeFromParent();a.id=0}
    for(const p of sparks){p.mesh.removeFromParent();p.life=0}
  }
  function event(scene:T.Scene,e:Trick,t:number,mine:boolean,start:V,target:V,walls:T.Box3[]){
    const r=ropes[+mine];
    if(e.act==='card'){
      const a=slots[slot++%slots.length];
      a.mesh.removeFromParent();a.mesh=playingCard(e.energized?4:slot%4);
      a.mine=mine;a.at=t;a.id=e.id??0;a.wall=e.wall??-1;
      a.start.copy(start);a.end.fromArray(e.end!);
      a.offset.copy(a.end).sub(a.wall<0?target:walls[a.wall].max);
      scene.add(a.mesh);
    }else if(e.act==='explode'||e.act==='charge'){
      if(e.act==='explode')for(const a of slots)if(a.mine===mine&&a.id===e.id){a.mesh.removeFromParent();a.id=0}
      const pos=e.pos?new V().fromArray(e.pos):start;
      if(e.act==='explode'){
        const b=bursts[burst++%bursts.length];b.at=t;b.mesh.position.copy(pos);scene.add(b.mesh);
      }
      for(let i=0;i<32;i++){
        const p=sparks[cursor++%sparks.length];p.life=.225+Math.random()*.17;
        p.mesh.material=[glow,hot,cord][i%3];p.mesh.position.copy(pos);
        p.mesh.scale.set(.043,.09,.036);p.v.randomDirection().multiplyScalar(2+Math.random()*4);
        scene.add(p.mesh);
      }
    }else if(e.act==='slide')return;
    else if(e.act==='release'){
      r.bound=false;r.wall=-1;r.until=0;
    }else{
      r.start.copy(start);r.end.fromArray(e.end!);r.until=t+.24;
      if(e.act==='anchor'){
        r.wall=e.wall!;r.offset.copy(r.end).sub(walls[r.wall].max);
        scene.add(r.ring,r.seal);r.ring.rotation.x=-Math.PI/2;
      }else if(e.act==='bind')r.bound=true;
      else if(e.act==='miss')r.wall=-1;
      scene.add(r.line);
    }
  }
  const up=new V(0,1,0),dir=new V();
  function update(t:number,dt:number,walls:T.Box3[],player:V,enemy:V){
    for(const b of bursts)if(b.mesh.parent){
      const f=Math.max(0,(t-b.at)/.23);
      if(f>=1)b.mesh.removeFromParent();
      else {b.mesh.scale.setScalar(1.5*Math.sqrt(f));b.mesh.material.opacity=.95*(1-f)}
    }
    ropes.forEach((r,i)=>{
      const ref=r.wall<0?undefined:walls[r.wall].max;
      r.ring.visible=r.seal.visible=!!ref;
      if(ref){
        r.ring.position.copy(ref).add(r.offset);r.ring.position.y+=.034;
        r.seal.position.copy(r.ring.position);r.seal.position.y+=.15+.04*Math.sin(t*7);r.seal.rotation.y=t*4;
      }
      if(r.bound&&ref&&t>=r.until){
        r.start.copy(r.ring.position);r.end.copy(i?enemy:player);r.end.y+=.75;
      }
      r.line.visible=r.bound||t<r.until;
      if(!r.line.visible)return;
      dir.subVectors(r.end,r.start);r.line.scale.y=dir.length();r.line.position.copy(r.start).lerp(r.end,.5);
      r.line.quaternion.setFromUnitVectors(up,dir.normalize());
    });
    for(const a of slots)if(a.mesh.parent){
      const age=t-a.at;
      if(age>(a.id?1:.115)){a.mesh.removeFromParent();continue}
      if(a.id)a.end.copy(a.offset).add(a.wall<0?(a.mine?enemy:player):walls[a.wall].max);
      const f=Math.min(1,Math.max(0,age/.09));
      a.mesh.position.copy(a.start).lerp(a.end,f);
      if(f===1)a.mesh.position.y+=.064;
      a.mesh.rotation.set(.31+f*.34,age*8,6.28*f);
      a.mesh.scale.setScalar(1+f*(a.id?1.16+.36*Math.sin(age*46):.33));
    }
    for(const p of sparks)if(p.life>0){
      p.mesh.position.addScaledVector(p.v,dt);p.v.y-=9*dt;p.mesh.rotation.z+=dt*14;
      if((p.life-=dt)<=0)p.mesh.removeFromParent();
    }
  }
  return {reset,event,update};
}
