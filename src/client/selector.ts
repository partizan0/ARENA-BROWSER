import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {roster,type Character} from './characters.ts';
import {elder} from './tocon.ts';
import type {Arena} from './arena.ts';

const pi=Math.PI;
type V=[number,number,number];
export function selector(renderer:T.WebGLRenderer,onStart:(id:Character,drone:boolean,map:Arena)=>void){
  const $=(id:string)=>document.getElementById(id)!;
  const stage=new T.Scene(),cam=new T.OrthographicCamera(-5,5,5,-5,.01,80);
  cam.position.z=16;
  const body=new T.Group(),head=new T.Group(),cat=new T.Group(),helmet=new T.Group();
  stage.add(body);body.add(head);head.add(cat,helmet);head.position.y=.69;
  const sky=new T.HemisphereLight(0xfffaff,0x9a91ff,1.5);
  stage.add(sky);
  function lamp(x:number,y:number,z:number,c:number,p:number){
    const l=new T.DirectionalLight(c,p);l.position.set(x,y,z);stage.add(l);
  }
  lamp(-4,6,5,0xffe2ca,2.15);lamp(4,2,-3,0x23fff1,5);lamp(-5,2,-3,0xff2861,4);
  let parent=cat;
  const ink=0x111126,fur=0x24233c,shade=0x35314c,pink=0xff124f,light=0xff4a69,
    purple=0x70133c,cyan=0x25ffda,gold=0xffb52a,white=0xfff5de,chrome=0x9296ac;
  const mats=new Map<number,T.Material>();
  function mesh(geo:T.BufferGeometry,col:number,x:number,y:number,z:number,rx=0,ry=0,rz=0){
    if(!mats.has(col))mats.set(col,[cyan,white,0x070717].includes(col)
      ?new T.MeshBasicMaterial({color:col,side:T.DoubleSide})
      :new T.MeshStandardMaterial({color:col,roughness:col===chrome?.25:.58,metalness:col===chrome?.44:.04,side:T.DoubleSide}));
    const m=new T.Mesh(geo,mats.get(col));m.position.set(x,y,z);m.rotation.set(rx,ry,rz);parent.add(m);return m;
  }
  function ball(col:number,x:number,y:number,z:number,w:number,h:number,d:number,rz=0){
    const m=mesh(new T.SphereGeometry(1,40,24),col,x,y,z,0,0,rz);m.scale.set(w,h,d);return m;
  }
  function block(col:number,x:number,y:number,z:number,w:number,h:number,d:number,rz=0,r=.06){
    return mesh(new RoundedBoxGeometry(w,h,d,3,r),col,x,y,z,0,0,rz);
  }
  function rod(col:number,a:V,b:V,r:number,end=r){
    const from=new T.Vector3(...a),to=new T.Vector3(...b),dir=to.clone().sub(from),mid=from.lerp(to,.5);
    const m=mesh(new T.CylinderGeometry(end,r,dir.length(),14),col,mid.x,mid.y,mid.z);
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());return m;
  }
  function plate(col:number,points:number[][],z:number,d=.03,r=.018){
    const outline=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));outline.closePath();
    return mesh(new T.ExtrudeGeometry(outline,{depth:d,bevelSize:r,bevelThickness:r,bevelSegments:3}),col,0,0,z);
  }
  function ring(col:number,x:number,y:number,z:number,r:number,size:number,ry=0){
    return mesh(new T.TorusGeometry(r,size,10,40),col,x,y,z,0,ry,0);
  }
  const eyes:T.Group[]=[];
  ball(fur,0,0,0,1.47,1.23,1.09);
  ball(fur,0,-.47,.12,1.28,.91,.97);
  for(const s of [-1,1]){
    const side=(pts:number[][])=>pts.map(([x,y])=>[x*s,y]);
    plate(ink,side([[.48,.82],[1.65,1.93],[1.46,.12],[1.16,-.12]]),-.34,.52,.085);
    plate(shade,side([[.62,.79],[1.59,1.8],[1.4,.23],[1.02,.06]]),.18,.07,.05);
    plate(purple,side([[.85,.8],[1.49,1.58],[1.28,.39]]),.27,.04);
    plate(pink,side([[1.07,.8],[1.44,1.4],[1.26,.68],[1.21,.81],[1.13,.67]]),.33);
    plate(fur,side([[.64,.18],[1.96,.32],[1.44,-.17],[1.88,-.38],[1.26,-.65],[1.56,-.9],[.94,-.99],[.52,-1.18]]),-.22,.55,.049);
    plate(shade,side([[1.19,.05],[1.76,.2],[1.27,-.14]]),.41);
    plate(shade,side([[1.29,-.35],[1.64,-.39],[1.12,-.58]]),.43);
    const eye=new T.Group();cat.add(eye);eye.position.set(s*.648,.013,.909);
    eye.rotation.y=s*.39;eye.rotation.z=s*.22;eyes.push(eye);parent=eye;
    const shape=new T.Shape();
    shape.moveTo(-.505*s,.075);shape.quadraticCurveTo(-.04*s,-.55,.543*s,.162);shape.quadraticCurveTo(.34*s,.19,-.505*s,.075);
    const outline=mesh(new T.ShapeGeometry(shape),0x070717,0,0,.051);outline.scale.set(1.19,1.56,1);
    mesh(new T.ShapeGeometry(shape),cyan,0,0,.075);
    ball(0x070717,-s*.06,.012,.099,.068,.172,.037,-.08*s);
    ball(white,.042*s,.034,.144,.038,.034,.016);
    plate(ink,side([[-.55,.11],[.56,.222],[.68,.43],[.3,.35],[-.39,.235]]),.057,.072);
    parent=cat;
    ball(0x4d4962,s*.324,-.526,1.006,.419,.278,.198,s*.135);
    for(let i=0;i<3;i++){
      ball(ink,s*(.42+i%2*.126),-.462-i*.075,1.207,.024,.024,.018);
      rod(0xc7b9cb,[s*.65,-.47-i*.088,1.111],[s*(2.06-i*.07),-.28-i*.342,.98],.018,.004);
    }
    rod(white,[s*.45,-.688,1.116],[s*.417,-.899,1.109],.079,.009);
  }
  ball(ink,0,-.752,.918,.605,.242,.17);
  plate(ink,[[-.236,-.341],[.237,-.341],[0,-.54]],1.215,.064,.045);
  plate(0xcf415c,[[-.151,-.35],[.161,-.35],[.055,-.407],[-.063,-.415]],1.337,.018,.008);
  rod(ink,[0,-.51,1.215],[0,-.655,1.193],.025);
  for(let j=0;j<2;j++)ring(gold,1.55,.98+j*.288,.072,.166,.044,.48);
  ring(chrome,-1.556,1.17,.12,.181,.042,-.55);
  // Layered, swept crest with broad roots and pointed tips.
  for(let j=0;j<7;j++){
    const u=j/7;
    const x=.15*Math.sin(j*1.28),z=-.96+u*1.86;
    const tipX=x+.55-u*.94,tipY=2.37+.74*Math.sin(u*pi)-1.09*u*u;
    const spike=rod(j%2?pink:0xe50d4b,[x,.85-u*.39,z],[tipX,tipY,z-.72],.46-u*.138,.014);
    spike.scale.z=.78;
    rod(light,[x-.106,.86-u*.39,z+.079],[tipX-.066,tipY-.16,z-.60],.23-u*.105,.004);
  }
  for(const s of [-1,1]){
    for(let j=0;j<3;j++)rod(j===0?light:pink,[s*.2,.77,.48-j*.35],[s*(.66+j*.16),1.66+.28*j,.12-j*.5],.244,.009);
    const points=[[.25,.58],[.409,.833],[.765,.954],[.491,.685]];
    plate(shade,points.map(([x,y])=>[s*x,y]),.91,.03);
  }

  parent=helmet;
  ball(ink,0,0,0,1.29,1.43,1.04);
  block(0x3f4962,0,.22,.12,2.67,2.47,1.94,0,.58);
  block(ink,0,.024,.82,2.65,1.14,1.03,0,.34);
  block(0xe7711b,0,.06,1.108,2.37,.81,.56,0,.216);
  block(gold,0,.203,1.362,2.07,.195,.066,0,.062);
  block(ink,0,-.86,.805,1.56,.88,.918,0,.31);
  for(let i=-2;i<=2;i++)block(chrome,i*.21,-.86,1.269,.091,.415,.033,0,.014);
  for(const s of [-1,1]){
    block(gold,s*1.28,-.19,0,.371,1.09,.726,0,.136);
    block(ink,s*.71,.97,.986,.106,.59,.14,s*.32);
  }
  parent=body;
  ball(fur,0,-.86,.024,.864,.76,.797);
  ball(ink,0,-2.89,-.1,1.99,2.08,1.11);
  for(const s of [-1,1]){
    const x=1.969*s;
    ball(shade,x,-2.663,-.16,.81,1.48,.906,.36*s);
    ball(ink,x,-1.956,0,.864,.788,.966);
    ball(0x3f425f,x,-1.84,.17,.86,.683,.91);
    block(ink,1.44*s,-2.16,.77,.48,2.04,.33,-s*.38,.088);
    block(0x585974,1.47*s,-2.06,.967,.375,1.79,.107,-s*.38);
    block(chrome,1.55*s,-1.829,1.057,.5,.335,.148,-s*.38);
    block(ink,1.55*s,-1.829,1.141,.343,.177,.037,-s*.38);
    for(let j=0;j<3;j++){
      const a=j*.526+.118;
      rod(chrome,[x+s*Math.sin(a)*.63,-1.927+Math.cos(a)*.523,.432],
        [x+s*Math.sin(a)*1.25,-1.927+Math.cos(a)*1.236,.596],.185,.005);
    }
    for(let j=0;j<3;j++)block(pink,x+s*(.02+.17*j),-2.03+.06*j,1.048,.092,.361,.047,-.55);
    block(0x37354b,s*.62,-2.78,.969,1.02,1.57,.237,-s*.19,.113);
  }
  ball(0x860335,0,-1.209,.036,1.54,.538,1.268);
  ball(pink,0,-1.066,.102,1.476,.402,1.258);
  block(ink,0,-1.325,1.286,1.918,.348,.15,0,.123);
  for(const s of [-1,1])for(let i=0;i<3;i++)ball(chrome,s*(.302+i*.242),-1.331,1.359,.075,.077,.061);
  ring(gold,0,-1.637,1.394,.278,.05);
  for(const s of [-1,1])rod(gold,[s*.22,-1.815,1.43],[0,-1.431,1.43],.032);
  rod(gold,[-.19,-1.722,1.443],[.214,-1.631,1.443],.03);
  const tabs=Array.from(document.querySelectorAll<HTMLButtonElement>('[data-hero]'));
  const old=elder(stage);
  const arenas=Array.from(document.querySelectorAll<HTMLButtonElement>('[data-map]'));
  let map:Arena='faro';
  for(const button of arenas)button.onclick=()=>{
    map=button.dataset.map as Arena;
    arenas.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    $('roster').classList.toggle('hell',map==='caldera');
  };
  let chosen:Character='anarcogato',startTime=0;
  function pick(id:Character){
    chosen=id;const hero=roster[id];
    cat.visible=hero.powers;helmet.visible=!cat.visible;
    old.root.visible=id==='tocon';body.visible=!old.root.visible;
    $('roster').classList.toggle('elder',old.root.visible);
    tabs.forEach(tab=>tab.setAttribute('aria-pressed',String(tab.dataset.hero===id)));
    $('roster').classList.toggle('basic',!hero.powers);
    $('heroName').textContent=hero.name;$('role').textContent=hero.role;
    $('moves').replaceChildren(...hero.moves.map(([key,name,description])=>{
      const li=document.createElement('li'),kbd=document.createElement('kbd'),b=document.createElement('b'),span=document.createElement('span');
      kbd.textContent=key;b.textContent=name;span.textContent=description;li.append(kbd,b,span);return li;
    }));
    startTime=performance.now()*.001;
  }
  tabs.forEach(tab=>tab.onclick=()=>pick(tab.dataset.hero as Character));
  pick(chosen);
  const training=$('training') as HTMLInputElement;
  $('start').onclick=()=>onStart(chosen,training.checked,map);
  function draw(t:number){
    const aspect=innerWidth/innerHeight;
    const halfH=Math.max(3.75,5.7/aspect);
    cam.top=halfH;cam.bottom=-halfH;cam.right=halfH*aspect;cam.left=-cam.right;cam.updateProjectionMatrix();
    const shift=1-Math.exp(-9*Math.max(0,t-startTime));
    body.position.set(cam.right*.40+1-shift,-.21+.041*Math.sin(t*2.66),0);
    body.rotation.y=-.29+.081*Math.sin(1.37*t)-.5*(1-shift);
    old.root.position.copy(body.position);old.root.rotation.y=-.14+.09*Math.sin(1.45*t)-.4*(1-shift);
    old.head.rotation.set(.033*Math.cos(t*2),.114+.083*Math.sin(t*1.34),-.05);
    head.rotation.set(.04*Math.cos(2*t),.13+.075*Math.cos(1.88*t),-.065+.025*Math.sin(t*1.45));
    const blink=Math.abs(Math.sin(t*.815));
    for(const eye of eyes)eye.scale.y=Math.min(1,.05+blink*18);
    renderer.setClearColor(0x000000,0);renderer.clear();renderer.render(stage,cam);
  }
  return {draw,select:pick};
}
