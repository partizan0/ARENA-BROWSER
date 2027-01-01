import {pixels,inlay} from './pixels.ts';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {vaporTexture} from './impacts.ts';
import {blast,studioLight} from './armory.ts';

const pi=Math.PI,gold=0xffbd49,brass=0xad6727,steel=0x404459,black=0x151424,wood=0x862f22,
  wine=0xa92042,robe=0x23445f,teal=0x087477,skin=0xf0ac79,beard=0xffecc9,white=0xfffcea;
type V=[number,number,number];
const mats=new Map<number,T.Material>();
function group(p:T.Object3D,x=0,y=0,z=0){
  const g=new T.Group();p.add(g);g.position.set(x,y,z);return g;
}
function shape(p:T.Object3D,geo:T.BufferGeometry,c:number,x:number,y:number,z:number){
  if(!mats.has(c)){
    const metal=[steel,gold,brass].includes(c);
    mats.set(c,new T.MeshStandardMaterial({color:c,roughness:metal?.29:.68,metalness:metal?.38:.04}));
  }
  const m=new T.Mesh(geo,mats.get(c));m.position.set(x,y,z);p.add(m);return m;
}
function oval(p:T.Object3D,c:number,x:number,y:number,z:number,a:number,b:number,d:number,r=0){
  const m=shape(p,new T.SphereGeometry(1,24,16),c,x,y,z);m.scale.set(a,b,d);m.rotation.z=r;return m;
}
function rod(p:T.Object3D,c:number,a:V,b:V,r:number,end=r){
  const u=new T.Vector3(...a),v=new T.Vector3(...b),dir=v.clone().sub(u),mid=u.lerp(v,.5);
  const m=shape(p,new T.CylinderGeometry(end,r,dir.length(),24),c,mid.x,mid.y,mid.z);
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());return m;
}
function box(p:T.Object3D,c:number,x:number,y:number,z:number,w:number,h:number,d:number){
  return shape(p,new RoundedBoxGeometry(w,h,d,2,.055),c,x,y,z);
}
function ring(p:T.Object3D,c:number,x:number,y:number,z:number,r:number,t:number){
  return shape(p,new T.TorusGeometry(r,t,10,36),c,x,y,z);
}
function gem(p:T.Object3D,x:number,y:number,z:number,r:number){
  shape(p,new T.OctahedronGeometry(r),gold,x,y,z).scale.y=1.42;
  shape(p,new T.OctahedronGeometry(r*.68),0x30f5d8,x,y,z+r*.45).scale.y=1.4;
}
export function shotgun(p:T.Object3D,first=false){
  const gun=group(p),breach=group(gun,0,-.22,0);
  box(gun,wood,0,-.12,1.3,.63,.66,2.09).rotation.x=.14;
  box(gun,steel,0,.04,.59,.8,.77,1.22);
  box(gun,brass,0,.05,.64,.829,.54,.87);
  box(gun,steel,0,.05,.64,.846,.43,.75);
  for(const s of [-1,1]){
    for(let j=0;j<4;j++)oval(gun,gold,s*.427,.06,.39+j*.17,.016,.085,.044,.2);
    box(gun,gold,s*.26,.448,.35,.09,.062,.67);
  }
  for(const z of [.08,1.11])box(gun,gold,0,.05,z,.842,.784,.089);
  gem(gun,0,.46,.77,.135);
  box(breach,wood,0,-.053,-1.18,.81,.35,1.87);
  for(let i=0;i<11;i++)box(breach,0x532022,0,-.05,-.58-i*.125,.825,.3,.042);
  const bores=[[-.22,.19],[.22,.19],[0,.565]];
  const shells=bores.map(([x,y])=>{
    const tube=(c:number,z:number,d:number,r:number)=>rod(breach,c,[x,y,z],[x,y,z-d],r);
    tube(steel,0,3.7,.216);tube(black,-3.69,.025,.17);
    for(const z of [-.12,-.33,-2.18,-3.46,-3.64])tube(gold,z,.06,.223);
    ring(breach,brass,x,y,-3.711,.187,.025);
    tube(black,.01,.02,.177);
    const round=group(breach,x,y,.014);
    rod(round,wine,[0,0,-.6],[0,0,0],.158);
    rod(round,gold,[0,0,-.08],[0,0,.02],.176);
    rod(round,brass,[0,0,.02],[0,0,.03],.062);return round;
  });
  box(breach,brass,0,.79,-1.87,.082,.043,3.38);
  oval(breach,0xff3c1f,0,.84,-3.45,.055,.064,.055);
  for(const s of [-1,1]){
    for(let j=0;j<7;j++){
      const z=-.72-j*.161;
      box(breach,brass,s*.344,.54,z,.093,.053,.082).rotation.z=s*.52;
      box(breach,0x25eac5,s*.357,.576,z,.043,.026,.04);
    }
    rod(breach,gold,[s*.31,.41,-.46],[s*.31,.41,-2.05],.029);
    for(let j=0;j<3;j++)ring(breach,brass,s*.224,.191,-.43-j*.049,.213,.016);
  }
  inlay(gun,['00100','01210','12221','01210','00100'],[gold,0x24fbd3],.043,-.499,.153,.648,'left');
  if(!first){
    pixels(gun,.036,[],'scatter');pixels(breach,.036,[],'barrels');
  }
  for(const casing of shells)pixels(casing,.025,[],'shell');
  return {gun,breach,shells,bores};
}

export function elder(stage:T.Scene,duel=false){
  const root=group(stage),head=group(root,0,.47,0);
  oval(root,robe,0,duel?-2.38:-2.62,0,2.08,duel?1.92:2.64,1.24);
  oval(root,teal,0,-1.44,0,2.26,.91,1.29);
  for(const s of [-1,1]){
    if(!duel)oval(root,robe,s*1.94,-2.38,.36,.81,1.28,.88,s*.33);
    oval(root,brass,s*1.68,-1.54,.71,.77,.41,.59,-s*.41);
    oval(root,gold,s*1.68,-1.47,.76,.73,.35,.58,-s*.41);
    oval(root,teal,s*1.68,-1.37,.79,.68,.31,.53,-s*.41);
    gem(root,s*1.7,-1.61,1.31,.19);
  }
  oval(head,skin,0,0,0,1.22,1.28,1.04);
  oval(head,0xd4bcc0,0,-.8,.4,1.32,1.23,.91);
  for(let i=-3;i<=3;i++){
    const x=i*.334,h=2.59-Math.abs(i)*.34;
    oval(head,i%2?beard:white,x,-.83,.99-.044*i*i,.381,.74,.37,-i*.14);
    rod(head,i%2?beard:white,[x,-.83,1-.04*i*i],[x*.59,-h,1.33-.04*i*i],.37,.012);
  }
  for(const s of [-1,1]){
    oval(head,skin,1.21*s,-.04,0,.32,.41,.22);
    oval(head,white,1.11*s,-.34,.43,.24,.62,.36,-s*.23);
    oval(head,0xd97654,.7*s,-.17,.82,.357,.234,.159);
    oval(head,black,.51*s,.08,.983,.115,.167,.086);
    oval(head,white,.48*s,.136,1.067,.036,.041,.019);
    ring(head,brass,.533*s,.056,1.118,.316,.031);
    oval(head,white,.55*s,.339,1.056,.514,.137,.158,.249*s);
    oval(head,beard,.43*s,-.559,1.358,.61,.224,.252,-s*.19);
    rod(head,white,[.68*s,-.58,1.362],[1.32*s,-.28,1.276],.212,.009);
  }
  oval(head,0xf3996c,0,-.189,1.307,.365,.299,.321);
  oval(head,robe,0,.76,0,1.94,.199,1.55,-.059);
  oval(head,gold,0,.754,0,1.96,.104,1.566,-.059);
  oval(head,teal,0,.84,0,1.915,.164,1.52,-.059);
  // A single curved crown keeps the felt continuous through the bend.
  const crown=new T.LatheGeometry([[1.36,.84],[1.18,1.3],[.94,1.64],[.73,1.95],
    [.54,2.27],[.41,2.55],[.32,2.79],[.21,3.02],[.015,3.34]].map(([r,y])=>new T.Vector2(r,y)),48);
  const vertices=crown.attributes.position;
  for(let i=0;i<vertices.count;i++){
    const h=vertices.getY(i),u=Math.max(0,h-1.45);
    vertices.setXYZ(i,vertices.getX(i)+.418*u*u,h-1.31*Math.max(0,h-2.56)**2,vertices.getZ(i));
  }
  crown.computeVertexNormals();shape(head,crown,teal,0,0,0);
  oval(head,gold,1.49,2.51,0,.132,.154,.132);
  rod(head,wood,[0,.945,0],[.018,1.315,0],1.38,1.205);
  for(const [y,r] of [[1.016,1.359],[1.304,1.216]]){
    rod(head,gold,[0,y,0],[0,y+.041,0],r,r-.019);
  }
  for(let j=0;j<24;j++){
    const a=j*pi/12;
    oval(head,j%4===0?gold:brass,1.302*Math.sin(a),1.173,1.302*Math.cos(a),.056,.074,.056);
  }
  for(const s of [-1,1]){
    ring(head,gold,1.383*s,-.32,.239,.162,.041);
    gem(head,1.383*s,-.514,.242,.078);
    rod(head,brass,[s*.852,.077,1.114],[s*1.207,.092,.26],.028);
    rod(head,brass,[s*.208,.096,1.151],[s*.076,.124,1.332],.036);
    for(let j=0;j<3;j++){
      oval(head,0xd89561,s*(.741+j*.069),-.215+j*.019,1.004,.032,.026,.027);
      const x=s*(.32+.245*j);
      rod(head,0xe2bd9d,[x,-.96,1.393-j*.093],[x*.655,-1.91+j*.297,1.456-j*.105],.047,.011);
    }
    for(let j=0;j<4;j++)oval(root,gold,s*(1.31+.19*j),-1.93+.066*j,1.14,.064,.093,.07);
    for(let j=0;j<3;j++)box(root,0x126474,s*(1.1+.24*j),-2.59,.963-.146*j,.184,1.12,.143).rotation.z=-s*.28;
  }
  box(root,0x5d2b2a,0,-3.08,0,3.73,.38,2.17);
  box(root,brass,0,-3.08,1.116,.73,.461,.092);gem(root,0,-3.08,1.23,.188);
  gem(head,.04,1.15,1.29,.29);
  for(let j=0;j<6;j++)gem(head,.55*Math.cos(4*j)+.081*j,1.54+j*.186,.9-j*.116,.088);
  pixels(head,duel?.052:.033);
  const {gun}=shotgun(root);
  if(duel){pixels(root,.061);gun.visible=false;return {root,head,gun}}
  gun.position.set(-.57,-2.36,1.74);gun.rotation.order='ZYX';gun.rotation.set(0,-1.87,.29);
  for(const s of [-1,1]){
    const x=1.42*s,y=-2.48+x*.29;
    oval(root,0x492625,x,y,1.71,.49,.42,.48);
    for(let i=0;i<4;i++)oval(root,skin,x-.27+i*.17,y+.04,2.054,.12,.222,.151,.19);
  }
  pixels(root,.048);
  return {root,head,gun};
}

// Keep the small portrait model inexpensive. Only the first-person weapon
// needs these engraved plates, textured finishes and moving parts.
function detailGun(gun:T.Group,breach:T.Group,glove:T.Group,loader:T.Group){
  const stock=group(gun,0,-.12,1.3);stock.rotation.x=.14;
  rod(gun,wood,[0,-.22,.74],[0,-.99,1.14],.231,.18);
  oval(gun,0x51262a,.154,-.65,.973,.282,.315,.369);
  rod(gun,robe,[.209,-.76,1.07],[1.93,-2.58,2.83],.304,.586);
  rod(gun,brass,[.346,-.905,1.21],[.417,-.98,1.28],.352,.361);
  for(let j=0;j<3;j++)oval(gun,skin,-.078,-.54-j*.144,.733+j*.065,.222,.094,.132);
  box(stock,black,0,.329,.33,.288,.042,1.27);
  box(stock,brass,0,.352,.33,.212,.023,1.23);
  box(stock,black,0,.366,.33,.16,.014,1.18);
  for(const s of [-1,1]){
    for(let j=0;j<4;j++)box(stock,gold,s*.032,.378,-.01+j*.181,.026,.013,.104).rotation.y=s*.69;
    box(stock,brass,s*.244,.335,.27,.022,.018,1.29);
    box(gun,black,s*.218,.435,.59,.182,.055,.95);
    box(gun,brass,s*.218,.467,.59,.151,.029,.91);
    for(let i=0;i<6;i++)box(gun,steel,s*.218,.486,.26+i*.127,.128,.015,.064).rotation.y=s*.43;
    box(gun,brass,s*.376,.347,.62,.116,.18,1.067);
    for(let i=0;i<5;i++)box(gun,black,s*.433,.339,.291+i*.163,.024,.112,.096).rotation.x=.4;
    for(const z of [.157,1.028]){
      rod(gun,black,[s*.405,.064,z],[s*.465,.064,z],.119);
      rod(gun,gold,[s*.464,.064,z],[s*.48,.064,z],.085);
      box(gun,black,s*.482,.064,z,.011,.021,.126).rotation.x=.75;
    }
    for(let j=0;j<3;j++){
      const z=-.57-j*1.28;
      rod(breach,brass,[s*.412,.199,z],[s*.157,.645,z],.043);
      rod(breach,black,[s*.401,.199,z-.069],[s*.15,.636,z-.069],.038);
    }
    rod(breach,brass,[s*.12,.736,-.37],[s*.12,.736,-3.51],.026);
  }
  for(const z of [.061,.69,.76]){
    box(stock,black,0,0,z,.658,.69,.089);
    box(stock,brass,0,0,z,.672,.707,.037);
  }
  box(gun,black,0,.446,.79,.297,.074,.415);
  for(let i=0;i<10;i++)box(breach,steel,0,.826,-.55-i*.273,.116,.043,.157);
  for(const z of [-.22,-2.21,-3.54]){
    ring(breach,black,0,.565,z,.221,.034);
    ring(breach,brass,0,.565,z-.028,.224,.019);
  }
  const hammer=group(gun,0,.438,1.045);
  box(hammer,steel,0,.049,.026,.304,.121,.215);
  for(let j=0;j<4;j++)box(hammer,brass,0,.115,-.036+j*.042,.257,.016,.021);
  const lamps=[-1,0,1].map(s=>{
    box(gun,black,s*.182,.345,1.179,.154,.1,.043);
    return box(gun,0x30f5d8,s*.182,.345,1.205,.103,.047,.019);
  });
  for(let i=0;i<6;i++){
    const a=new T.Vector3(-1.94,-1.91,1.72),b=new T.Vector3(-.43,-.37,-1.42);
    const along=(u:number)=>a.clone().lerp(b,u).toArray() as V;
    const u=.34+.069*i,r=.524-i*.012;
    rod(glove,i%2?robe:teal,along(u),along(u+.046),r,r-.054);
    rod(glove,i===5?gold:black,along(u-.008),along(u+.006),r+.005);
  }
  rod(glove,black,[-.852,-.795,-.54],[-.641,-.565,-1.025],.448,.419);
  for(const z of [-.59,-.69,-.945]){
    const u=(1.72-z)/3.14;
    rod(glove,brass,[-1.94+1.51*u,-1.91+1.54*u,z],[-1.92+1.51*u,-1.89+1.54*u,z-.04],.455);
  }
  const finishes=new Map<number,T.Material>();
  for(const part of [gun,breach,stock,hammer,glove,loader]){

    for(const mesh of [...part.children]){
      if(!(mesh instanceof T.Mesh)||lamps.includes(mesh as typeof lamps[number]))continue;
      const c=mesh.material.color.getHex();
      if(!finishes.has(c)){
        const metal=[steel,brass,gold,black].includes(c);
        const timber=c===wood||c===0x532022;
        const cloth=c===robe||c===teal;
        if(!metal&&!timber&&!cloth)continue;
        const name=metal?'metal':cloth?'cloth':'wood';
        const color=c===wood?0xc6a39c:c===0x532022?0x764440:c===steel?0x455970:
          c===gold?0xffca67:c===brass?0xdf883f:c===robe?0x375777:c;
        finishes.set(c,new T.MeshStandardMaterial({color,name,
          metalness:metal?.69:.035,roughness:metal?.32:cloth?.88:.41}));
      }
      mesh.material=finishes.get(c)!;
    }
  }
  for(const part of [stock,gun,breach,hammer,glove,loader])pixels(part,.019,lamps);
  return {lamps,hammer};
}
export function elderView(renderer:T.WebGLRenderer){
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.02,40);
  studioLight(scene);
  const {gun,breach,shells,bores}=shotgun(scene,true);
  const glove=group(breach);
  rod(glove,robe,[-1.94,-1.91,1.72],[-.43,-.37,-1.42],.54,.37);
  rod(glove,gold,[-.632,-.564,-1.03],[-.574,-.5,-1.14],.408);
  oval(glove,0x51262a,-.25,-.215,-1.57,.41,.32,.57);
  for(let j=0;j<4;j++)oval(glove,skin,-.443,-.105,-1.27-j*.19,.132,.242,.116);
  const flash=new T.Sprite(new T.SpriteMaterial({map:vaporTexture(),color:0xffba44,blending:T.AdditiveBlending,depthWrite:false}));
  breach.add(flash);
  const core=blast();breach.add(core);
  const smoke=new T.Sprite(new T.SpriteMaterial({map:vaporTexture(),color:0xb5ada7,depthWrite:false}));
  breach.add(smoke);
  const lightShot=new T.PointLight(0xffa132,0,6);breach.add(lightShot);
  const loader=group(breach);
  const forearm=group(scene),wrist=new T.Vector3(),elbow=new T.Vector3(-1.72,-2.11,-1.12);
  const coat=rod(forearm,robe,[0,0,0],[0,1,0],.51,.29);
  const trim=group(forearm);
  for(let i=0;i<6;i++){
    const u=.41+.081*i,r=.558-u*.22;
    rod(trim,i%2?teal:black,[0,u,0],[0,u+.048,0],r,r-.03);
    rod(trim,i===5?gold:robe,[0,u-.012,0],[0,u,0],r-.02,r);
  }
  const cuff=rod(forearm,gold,[0,0,0],[0,.12,0],.344,.34);
  oval(loader,0x51262a,-.89,.02,.22,.55,.35,.25);
  for(let i=0;i<4;i++)oval(loader,skin,-.29,.266-.159*i,.135,.47,.096,.125,.06);
  oval(loader,skin,-.42,-.22,.02,.29,.132,.16,.33);
  const {lamps,hammer}=detailGun(gun,breach,glove,loader);
  const lit=new T.MeshBasicMaterial({color:0x66ffe1}),spentLamp=new T.MeshBasicMaterial({color:0x351a16});
  const spent=shells.map(s=>{const clone=s.clone();breach.add(clone);return clone});
  const pig=group(scene);
  oval(pig,0xff8985,0,0,0,.775,.629,.73);
  oval(pig,0xf6847d,0,-.35,.61,.856,.527,.88);
  oval(pig,wood,0,-.33,.86,.806,.513,.54);
  for(let i=-1;i<=1;i++)oval(pig,0xe15e64,.12*i,.572,.059,.1,.169,.091,-.5+i*.19);
  const wings=[-1,1].map(s=>{
    oval(pig,0xfc8588,s*.565,.482,-.07,.227,.389,.169,-s*.58);
    oval(pig,0xa63d5b,s*.576,.5,.046,.153,.282,.077,-s*.58);
    oval(pig,wood,s*.62,.146,.29,.076,.362,.174,-s*.4);
    ring(pig,gold,s*.64,.124,.433,.106,.033);
    const wing=group(pig,s*.64,-.094,.33);
    for(let i=0;i<5;i++)oval(wing,i%2?beard:white,s*(.43+.108*i),.22-.17*i,0,.193,.75,.13,-s*(.95+i*.185));
    return wing;
  });
  pixels(pig,.027);for(const wing of wings)pixels(wing,.034);
  const arm=group(scene);
  const sleeve=rod(arm,teal,[0,0,0],[0,1,0],.23,.15);
  const palm=group(arm);
  rod(palm,gold,[0,.1,0],[0,-.16,0],.23);
  oval(palm,skin,0,.35,0,.31,.369,.24);
  const fingers=Array.from({length:4},(_,i)=>oval(palm,skin,(i-1.5)*.148,.764,0,.083,.292,.093,(1.5-i)*.17));
  oval(palm,skin,.308,.433,0,.119,.237,.128,-.75);
  pixels(palm,.016,fingers);pixels(trim,.022);
  const shoulder=new T.Vector3(-.62,-.55,-.5),end=new T.Vector3(),axis=new T.Vector3(0,1,0);
  let stride=0,swing=0,lagX=0,lagY=0,lower=0,air=0;
  function draw(t:number,age:number,progress:number,v:number,riding:boolean,dashing:boolean,
    camera:T.PerspectiveCamera,hand:T.Vector3|null,pulling:boolean,barrel:number,
    ammo=3,dt=1/60,dx=0,dy=0,vertical=0){
    cam.aspect=camera.aspect;cam.fov=69+Math.max(0,1.24-cam.aspect)*25;cam.updateProjectionMatrix();
    const ease=T.MathUtils.smootherstep;
    const stage=(a:number,b:number)=>ease(progress,a,b);
    const wave=stage(.04,.25)-stage(.78,.99),open=stage(.124,.24)-stage(.735,.812);
    const lock=stage(.77,.815)-stage(.815,.92);
    const kick=(.28+.72*ease(age,0,.043))*(1-ease(age,.047,.269));
    const lift=ease(age,0,.079)-ease(age,.091,.448);
    const settle=ease(age,.25,.427)-ease(age,.427,.612);
    stride+=dt*(5+Math.min(v,11)*.56);
    swing=T.MathUtils.damp(swing,Math.min(v/10,1),9,dt);
    lower=T.MathUtils.damp(lower,hand?.64:dashing?.4:0,18,dt);
    air=T.MathUtils.damp(air,T.MathUtils.clamp(-vertical*.009,-.15,.14),10,dt);
    lagX=T.MathUtils.clamp(lagX*Math.exp(-dt*10)+dx,-.16,.16);
    lagY=T.MathUtils.clamp(lagY*Math.exp(-dt*10)+dy,-.14,.14);
    const rock=.054*swing*Math.sin(stride),breath=.017*Math.sin(t*1.76);
    gun.position.set(1.19-.58*wave+rock+.105*kick-.6*lagX,
      -1.205+.47*wave+.148*lift-.093*settle+.04*swing*Math.sin(2*stride)-lower+air+breath+.47*lagY,
      -3.73+.51*kick-.115*settle+.09*lock);
    gun.rotation.set(.023+.36*lift-.049*settle+.084*wave+.09*lock+.28*lagY,
      .133+.39*wave+.044*lift+.26*lagX,-.064-.59*wave-.103*kick+.032*settle-.35*lagX+rock*.31);
    hammer.rotation.x=-.72*kick+.39*open;
    lamps.forEach((lamp,i)=>lamp.material=i<(progress>.64?3:ammo)?lit:spentLamp);
    breach.rotation.x=-.91*open;
    const push=stage(.466,.636),away=stage(.644,.795);
    loader.visible=forearm.visible=progress>.32&&progress<.795;
    loader.position.set(-4.6*(1-stage(.32,.481))-3.8*away,.362+.08*(1-push)-2.13*away,.08+1.18*(1-push));
    if(loader.visible){
      loader.localToWorld(wrist.set(-1.15,.02,.22));
      forearm.position.copy(elbow);
      const length=wrist.sub(elbow).length();
      forearm.quaternion.setFromUnitVectors(axis,wrist.normalize());
      trim.scale.y=coat.scale.y=length;coat.position.y=length*.5;cuff.position.y=length-.12;
    }
    shells.forEach((s,i)=>{
      const [x,y]=bores[i],u=Math.max(0,progress-.214-.012*i);
      const empty=spent[i];
      empty.visible=progress>.001&&u<.241&&i<=barrel;
      empty.position.set(x+u*(i-2)*6,y+u*(5-22*u),.014+u*16);
      empty.rotation.set(u*(12+i*3),u*(i-1)*8,u*7);
      s.visible=progress===0||progress>.32||i>barrel;
      s.position.set(x,y,.014);
      if(progress>.32&&progress<.64&&i<=barrel){
        s.position.x+=loader.position.x;s.position.z+=1.18*(1-push);
      }
    });
    const release=stage(.04,.205)-stage(.767,.954);
    glove.visible=!hand&&release<1;
    glove.position.set(-1.37*release,-1.96*release,.83*release);
    glove.rotation.z=.49*release;
    const [x,y]=bores[barrel];flash.position.set(x,y,-3.85);flash.scale.setScalar(2.52);
    flash.material.opacity=Math.max(0,1-age/.066)**2;
    core.position.copy(flash.position);core.material.rotation=(t-age)*59;
    core.scale.setScalar(2.93+age*.7);core.visible=age<.059;
    core.material.opacity=1-ease(age,.009,.059);
    lightShot.position.copy(flash.position);lightShot.intensity=flash.material.opacity*22;
    smoke.visible=age<.49;
    smoke.position.set(x-age*.67,y+.2+age*1.64,-4-age*2.8);
    smoke.scale.setScalar(1.35+age*4);smoke.material.opacity=.61*Math.max(0,1-age/.49)**2;
    pig.visible=riding;
    pig.position.set(-.23,-1.68+.07*Math.sin(t*13),-2.84);
    wings.forEach((w,i)=>w.rotation.z=(i*2-1)*(.34+.53*Math.sin(t*17)));
    arm.visible=!!hand;
    if(hand){
      end.copy(hand).sub(camera.position).applyQuaternion(camera.quaternion.clone().invert());
      const dir=end.sub(shoulder),len=dir.length();
      arm.position.copy(shoulder);arm.quaternion.setFromUnitVectors(axis,dir.normalize());
      sleeve.scale.y=len;sleeve.position.y=len/2;palm.position.y=len;
      fingers.forEach(f=>{f.rotation.x=pulling?1.34:.17;f.position.z=pulling?.2:0});
    }
    renderer.clearDepth();renderer.render(scene,cam);
  }
  return {draw};
}
