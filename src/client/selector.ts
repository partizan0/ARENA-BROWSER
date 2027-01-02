import {magician} from './mauriView.ts';
import {hippoModel} from './javiView.ts';
import {inlay,pixels} from './pixels.ts';
import {automaton} from './cadetView.ts';
import * as T from 'three';
import {felineHead} from './anarcogato.ts';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {roster,type Character} from './characters.ts';
import {elder} from './tocon.ts';
import type {Arena} from './arena.ts';

const pi=Math.PI;
type V=[number,number,number];
export function selector(renderer:T.WebGLRenderer,onStart:(id:Character,drone:boolean,map:Arena)=>void,onPick:(id:Character)=>void){
  const $=(id:string)=>document.getElementById(id)!;
  const stage=new T.Scene(),cam=new T.OrthographicCamera(-5,5,5,-5,.01,80);
  cam.position.z=16;
  const body=new T.Group(),head=new T.Group(),cat=new T.Group();
  stage.add(body);body.add(head);head.add(cat);head.position.y=.69;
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
  function ring(col:number,x:number,y:number,z:number,r:number,size:number,ry=0){
    return mesh(new T.TorusGeometry(r,size,10,40),col,x,y,z,0,ry,0);
  }
  const eyes=felineHead(cat);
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
  for(const s of [-1,1]){
    for(let j=0;j<6;j++){
      block(0x111325,s*.66,-2.32-j*.18,1.124,.74,.143,.13,s*.07,.014);
      block(0x50485e,s*.66,-2.27-j*.18,1.195,.68,.03,.026,s*.07,.007);
      block(gold,s*1.15,-2.05-j*.19,1.16,.052,.112,.063,-s*.23,.009);
    }
    for(let j=-2;j<=2;j++)ball(chrome,s*(2.06+.18*j),-2.31,1.02-.035*j*j,.051,.053,.046);
  }
  inlay(body,['1000001','1100011','1111111','1221221','1111111','0111110','0011100'],[pink,cyan],.066,-.69,-2.54,1.23);
  pixels(body,.041);
  const tabs=Array.from(document.querySelectorAll<HTMLButtonElement>('[data-hero]'));
  const mage=magician(stage),hip=hippoModel(stage),old=elder(stage),robot=automaton(stage,true);
  const arenas=Array.from(document.querySelectorAll<HTMLButtonElement>('[data-map]'));
  let map:Arena='faro';
  for(const button of arenas)button.onclick=()=>{
    map=button.dataset.map as Arena;
    arenas.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    $('roster').classList.toggle('hell',map==='caldera');
  };
  let chosen:Character='anarcogato',startTime=0;
  function pick(id:Character){
    $('roster').classList.toggle('mauri',id==='mauri');
    $('roster').classList.toggle('javi',id==='javi');chosen=id;const hero=roster[id];
    cat.visible=hero.powers;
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
  tabs.forEach(tab=>tab.onclick=()=>{
    const hero=tab.dataset.hero as Character;
    pick(hero);onPick(hero);
  });
  pick(chosen);
  const training=$('training') as HTMLInputElement;
  $('start').onclick=()=>onStart(chosen,training.checked,map);
  function draw(t:number){
    const aspect=innerWidth/innerHeight;
    const halfH=Math.max(3.75,5.7/aspect);
    cam.top=halfH;cam.bottom=-halfH;cam.right=halfH*aspect;cam.left=-cam.right;cam.updateProjectionMatrix();
    const shift=1-Math.exp(-9*Math.max(0,t-startTime));
    const cover=document.body.classList.contains('front');
    cat.visible=cover||chosen==='anarcogato';
    old.root.visible=cover||chosen==='tocon';body.visible=cat.visible;
    mage.root.visible=!cover&&chosen==='mauri';
    if(mage.root.visible){
      mage.root.scale.setScalar(2.54);mage.root.position.set(cam.right*.424+1-shift,-2.36,0);
      mage.root.rotation.y=-.21+.123*Math.sin(t);mage.update(t,0,0,false,0,10,0,false,false,false);
    }
    hip.root.visible=!cover&&chosen==='javi';
    if(hip.root.visible){
      hip.root.scale.setScalar(2.75);hip.root.position.set(cam.right*.43+1-shift,-2.39,0);
      hip.root.rotation.y=-.29+.09*Math.sin(t);hip.update(t);
    }
    robot.root.visible=cover||chosen==='cadete';
    if(robot.root.visible){
      robot.root.scale.setScalar(2.88);
      robot.root.position.set(cam.right*.41+1-shift,-2.53,0);
      robot.root.rotation.y=-.195+.087*Math.sin(t);robot.update(t);
    }
    const size=cover?Math.min(1.18,cam.right/7.5):1;
    body.scale.setScalar(size);old.root.scale.setScalar(cover?size*.85:1);
    body.position.set(cam.right*.40+1-shift,-.21+.041*Math.sin(t*2.66),0);
    body.rotation.y=-.29+.081*Math.sin(1.37*t)-.5*(1-shift);
    old.root.position.copy(body.position);old.root.rotation.y=-.14+.09*Math.sin(1.45*t)-.4*(1-shift);
    old.head.rotation.set(.033*Math.cos(t*2),.114+.083*Math.sin(t*1.34),-.05);
    head.rotation.set(.04*Math.cos(2*t),.13+.075*Math.cos(1.88*t),-.065+.025*Math.sin(t*1.45));
    if(cover){
      robot.root.scale.setScalar(size*3.49);
      robot.root.position.set(cam.right*.456,3.43-size*7.53+.036*Math.sin(t*2),-5);
      robot.root.rotation.y=-.17+.068*Math.sin(t);
      body.position.set(cam.right*.15,-1.18+.044*Math.sin(t*2.1),1.8);
      body.rotation.y=-.48+.047*Math.sin(t);
      head.rotation.y=.23+.066*Math.sin(t*1.3);
      old.root.position.set(cam.right*.75,-.44+.046*Math.cos(t*2),-2.7);
      old.root.rotation.y=.29+.045*Math.cos(t);
      old.head.rotation.y=-.19+.055*Math.sin(t*1.4);
    }
    const blink=Math.abs(Math.sin(t*.815));
    for(const eye of eyes)eye.scale.y=Math.min(1,.05+blink*18);
    renderer.setClearColor(0x000000,0);renderer.clear();renderer.render(stage,cam);
  }
  return {draw,select:pick,shortcut:(i:number)=>tabs[i]?.click()};
}
