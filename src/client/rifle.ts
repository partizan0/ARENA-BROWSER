import * as T from 'three';
import {gunPulse} from './recoil.ts';
import {blast,finish,studioLight} from './armory.ts';
import {vaporTexture} from './impacts.ts';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

type Vec=[number,number,number];
const pi=Math.PI;
export function createViewModel(renderer:T.WebGLRenderer){
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(52,1,.045,32);
  studioLight(renderer,scene);
  const steel=finish('metal'),grain=finish('wood'),weave=finish('cloth');
  function material(color:number,map:T.Texture,roughness:number,metalness:number,bumpScale=.003){
    return new T.MeshStandardMaterial({color,map,roughness,metalness,bumpMap:map,bumpScale});
  }
  const blue=material(0x44566b,steel,.32,.72),dark=material(0x242337,steel,.48,.54),
    black=material(0x101217,steel,.75,.2),edge=material(0x878787,steel,.38,.78),
    parker=material(0x65758b,steel,.43,.62),wood=material(0xfdb294,grain,.39,.035,.009),
    walnut=material(0xb5957c,grain,.39,.03,.006),rubber=material(0x29292a,weave,.89,.02),
    leather=material(0x484644,weave,.62,0,.012),cloth=material(0x475453,weave,.97,0,.016),
    seams=material(0x9d8e70,weave,.8,0);
  const rig=new T.Group(),gun=new T.Group(),mag=new T.Group(),support=new T.Group();
  const bolt=new T.Group();
  scene.add(rig);rig.add(gun,mag,support,bolt);
  let group=gun;
  function piece(geo:T.BufferGeometry,m:T.Material,x:number,y:number,z:number,rx=0,ry=0,rz=0){
    const a=new T.Mesh(geo,m);a.position.set(x,y,z);a.rotation.set(rx,ry,rz);group.add(a);
    return a;
  }
  function box(m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,r=.01,rx=0,ry=0,rz=0){
    return piece(r>0?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,x,y,z,rx,ry,rz);
  }
  function tube(m:T.Material,y:number,z:number,r:number,d:number,x=0){
    return piece(new T.CylinderGeometry(r,r,d,28),m,x,y,z,pi/2);
  }
  function pin(m:T.Material,x:number,y:number,z:number,r:number,w:number){
    piece(new T.CylinderGeometry(r,r,w,20),m,x,y,z,0,0,pi/2);
  }
  function rod(m:T.Material,a:Vec,b:Vec,r:number,end=r){
    const u=new T.Vector3(...a),v=new T.Vector3(...b),axis=v.clone().sub(u),mid=u.lerp(v,.5);
    const item=piece(new T.CylinderGeometry(end,r,axis.length(),16),m,mid.x,mid.y,mid.z);
    item.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());
  }
  function oval(m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0){
    const item=piece(new T.SphereGeometry(1,20,12),m,x,y,z,rx,ry,rz);
    item.scale.set(w,h,d);
  }
  // Cross sections in local art units, with continuous grain along the handguards.
  function shell(m:T.Material,sections:number[][],shape=1){
    const verts=[],uv=[],indices=[],n=40;
    for(let k=0;k<sections.length;k++){
      const [z,y,width,depth]=sections[k];
      for(let j=0;j<=n;j++){
        const a=j*2*pi/n,c=Math.cos(a),s=Math.sin(a);
        verts.push(width*Math.sign(c)*Math.pow(Math.abs(c),shape),y+depth*Math.sign(s)*Math.pow(Math.abs(s),shape),z);
        uv.push((z-sections[0][0])/(sections.at(-1)![0]-sections[0][0]),j/n);
        const q=k*(n+1)+j;
        if(j<n&&k)indices.push(q-n-1,q-n,q,q-n,q+1,q);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(indices);geo.computeVertexNormals();piece(geo,m,0,0,0);
  }
  // Stepped stamped receiver, rolled cover, folded bottom lip and rear latch.
  box(blue,0,-.052,1.29,.46,.54,2.64,.018);
  box(dark,0,.196,1.29,.475,.075,2.68,.012);
  box(parker,0,-.299,1.31,.472,.046,2.56,.009);
  shell(blue,[[-.04,.261,.209,.181],[.01,.269,.237,.209],[.19,.275,.235,.21],
    [2.08,.275,.235,.21],[2.19,.265,.23,.202],[2.32,.22,.229,.179],[2.49,.173,.223,.149],
    [2.565,.15,.218,.134],[2.586,.149,.207,.12],[2.59,.149,0,0]],.74);
  for(const z of [.22,1.23,2.07]){
    shell(parker,[[z-.05,.274,.235,.21],[z-.026,.274,.243,.219],[z+.022,.274,.243,.219],[z+.042,.274,.235,.21]],.74);
  }
  box(dark,0,.013,2.59,.467,.637,.077,.025);
  box(black,0,.232,2.631,.202,.16,.024,.012);
  box(blue,0,.233,2.658,.17,.128,.062,.013);
  for(let j=-2;j<=2;j++)box(edge,0,.235+j*.021,2.694,.148,.007,.009,.003);
  for(const side of [-1,1]){
    box(edge,.239*side,.218,1.26,.009,.012,2.33,.003);
    box(dark,.237*side,.258,1.18,.017,.035,2.27,.007);
    box(parker,.232*side,.333,1.16,.009,.009,1.83,.003);
    for(let i=0;i<29;i++){
      const z=.07+2.35*((i*.618)%1);
      box(edge,.243*side,.216+.009*Math.cos(i),z,.005,.005,.014+.037*(i%3),.001);
    }
  }
  // Original receiver stamp, inset on the exposed left face.
  const label=document.createElement('canvas');label.width=512;label.height=128;
  const ink=label.getContext('2d')!;ink.fillStyle='#c6bca3';
  ink.font='bold 59px monospace';ink.fillText('FA  07',14,63);
  ink.font='31px monospace';ink.fillText('Nº  027681',16,103);
  ink.strokeStyle='#c6bca3';ink.lineWidth=7;
  ink.beginPath();ink.moveTo(308,103);ink.lineTo(365,12);ink.lineTo(422,103);ink.closePath();ink.stroke();
  ink.fillRect(359,54,12,42);
  const stamp=new T.CanvasTexture(label);stamp.colorSpace=T.SRGBColorSpace;stamp.anisotropy=8;
  piece(new T.PlaneGeometry(.67,.167),new T.MeshBasicMaterial({map:stamp,transparent:true,opacity:.68}),-.232,-.09,1.88,0,-pi/2);
  for(const s of [-1,1]){
    box(dark,s*.229,-.02,.57,.016,.155,.59,.008);
    box(black,s*.239,-.025,.57,.009,.105,.50,.004);
    for(const [z,y] of [[.08,.125],[.25,.125],[.16,-.16],[.97,.086],[1.38,-.08],[1.9,.07],[2.35,-.17],[2.39,.095]]){
      pin(dark,s*.233,y,z,.053,.028);pin(parker,s*.249,y,z,.039,.016);
    }
    box(parker,s*.223,-.303,1.36,.018,.018,2.33,.005);
  }
  box(dark,.25,.066,1.11,.061,.12,1.23,.014,-.075);
  box(black,.238,.214,.68,.023,.173,1.29,.008);
  group=bolt;
  box(parker,.252,.218,.388,.028,.157,.711,.009);
  pin(blue,.335,.235,.54,.068,.265);
  box(blue,.46,.246,.58,.125,.096,.26,.039);
  group=gun;
  box(black,0,-.35,1.47,.19,.08,.61);
  rod(dark,[0,-.37,1.1],[0,-.6,1.2],.028);
  rod(blue,[0,-.6,1.2],[0,-.6,1.74],.03);
  rod(blue,[0,-.6,1.74],[0,-.32,1.84],.03);
  rod(black,[0,-.34,1.48],[0,-.54,1.43],.042,.019);
  box(walnut,0,-.845,2.06,.33,1.22,.446,.09,-.28);
  shell(wood,[[2.61,-.04,.197,.28],[2.81,-.05,.191,.27],[3.14,-.09,.167,.248],[3.55,-.13,.191,.32],[4,-.16,.22,.391],[5.43,-.28,.234,.591]],.66);
  box(dark,0,-.282,5.43,.474,1.197,.08,.04);

  // Painted identification cuts, recessed fasteners and a phosphor rear sight.
  const enamel=material(0xff5828,steel,.42,.12);
  const phosphor=new T.MeshBasicMaterial({color:0x7dffde});
  for(let j=0;j<3;j++){
    const z=1.53+j*.143;
    box(enamel,-.24,.323,z,.012,.159,.065,.003,-.39);
    box(enamel,-.216,.41,z-.043,.014,.073,.065,.004,-.39,0,-.53);
    box(enamel,-.176,.462,z-.069,.013,.061,.065,.004,-.39,0,-.97);
  }
  for(const z of [.36,.55,.74,.93]){
    box(dark,-.224,.392,z,.018,.069,.13,.007,0,0,-.38);
    box(edge,-.213,.427,z,.012,.009,.12,.003);
  }
  for(const s of [-1,1]){
    box(phosphor,s*.143,.689,.197,.055,.033,.009,.004);
    box(parker,s*.224,.079,2.67,.032,.25,.18,.012);
    pin(dark,s*.242,.09,2.67,.056,.017);
    pin(edge,s*.254,.09,2.67,.03,.012);
  }
  // Rear leaf sight, two ears and notched blade.
  box(dark,0,.305,-.264,.425,.398,.58,.037);
  box(blue,0,.518,-.286,.369,.13,.584,.025);
  box(black,0,.597,-.171,.27,.063,.72,.015,-.05);
  box(parker,0,.632,-.165,.20,.018,.59,.005,-.05);
  for(let j=0;j<7;j++){
    for(const s of [-1,1])box(edge,.064*s,.649+j*.003,-.396+j*.067,.059,.008,.011,.002);
  }
  pin(dark,0,.62,-.39,.081,.47);
  for(const s of [-1,1]){
    box(blue,s*.145,.68,.14,.176,.14,.108,.013);
    box(edge,s*.145,.749,.14,.166,.007,.092,.003);
    box(blue,s*.204,.539,-.39,.072,.21,.245,.023);
    for(let j=0;j<6;j++)box(parker,s*.247,.55,-.48+j*.033,.014,.142,.014,.004);
  }
  // Laminated furniture, ferrules, barrel and vented upper cover.
  tube(dark,0,-2.13,.113,4.39);
  tube(blue,.321,-1.455,.138,2.1);
  shell(wood,[[-2.19,-.04,.19,.19],[-2.1,-.06,.24,.223],[-2.03,-.07,.251,.23],
    [-1.93,-.11,.266,.274],[-1.82,-.126,.277,.29],[-1.69,-.112,.269,.273],[-1.51,-.087,.247,.252],
    [-1,-.068,.239,.232],[-.69,-.06,.259,.226],[-.54,-.06,.245,.226],[-.48,-.05,.21,.19]],.63);
  shell(wood,[[-2.081,.325,.155,.13],[-2.024,.33,.191,.16],[-1.922,.327,.22,.187],
    [-1.58,.322,.219,.184],[-1.04,.32,.208,.18],[-.83,.329,.2,.162],[-.713,.329,.161,.125]],.8);
  for(const s of [-1,1]){
    box(black,.161*s,.17,-1.37,.041,.078,1.4,.015);
    for(const z of [-1.97,-1.53,-1.09,-.79])box(walnut,.18*s,.177,z,.031,.109,.086,.015);
    oval(walnut,.241*s,-.027,-1.27,.015,.061,.556);
    rod(walnut,[.227*s,.128,-1.92],[.228*s,.128,-.72],.018);
  }
  for(const z of [-2.088,-.675]){
    tube(blue,.323,z,.186,.147);
    tube(parker,.323,z-.067,.19,.024);
  }
  box(blue,0,-.031,-2.18,.444,.472,.123,.045);
  box(parker,0,-.044,-.482,.477,.536,.116,.034);
  tube(blue,.319,-2.309,.152,.32);
  for(let i=0;i<3;i++)tube(dark,.318,-2.195-i*.088,.16,.035);
  rod(blue,[0,.327,-2.437],[0,.027,-2.84],.15,.128);
  tube(blue,.012,-2.836,.161,.28);
  for(const z of [-2.86,-3.88,-4.15])tube(parker,0,z,.138,.093);
  tube(blue,-.155,-3.065,.023,1.79);
  tube(blue,0,-4.26,.149,.29);
  tube(black,0,-4.414,.105,.023);
  tube(blue,0,-3.975,.168,.268);
  box(blue,0,.223,-3.984,.193,.49,.227,.024);
  for(const s of [-1,1]){
    rod(blue,[.103*s,.052,-3.916],[.074*s,.545,-3.985],.071,.048);
    pin(parker,.113*s,.093,-3.91,.031,.067);
  }
  box(dark,0,.506,-3.994,.26,.131,.17,.024);
  piece(new T.TorusGeometry(.16,.032,10,36,pi*1.63),blue,0,.693,-4,0,0,pi*.685);
  box(black,0,.623,-4,.034,.178,.065,.006);
  box(edge,0,.712,-4,.034,.008,.053,.002);
  // Arced steel magazine with pressed ribs and folded floorplate.
  group=mag;
  const arc=(f:number,off:number,x:number):Vec=>[x,-.286-(2.47+off)*Math.sin(f*.895),.629+(2.47+off)*Math.cos(f*.895)-2.47];
  function strip(m:T.Material,x:number,offset:number,width:number,depth:number,from:number,to:number){
    const vertices:number[]=[],uv:number[]=[],ix:number[]=[];
    for(let k=0;k<=18;k++){
      const f=from+(to-from)*k/18;
      for(let edgeIndex=0;edgeIndex<4;edgeIndex++)for(let v=0;v<2;v++){
        const n=(edgeIndex+v)%4;
        vertices.push(...arc(f,offset+(n<2?-1:1)*depth/2,x+(n===0||n===3?-1:1)*width/2));
        uv.push(v,k/18);
        const q=vertices.length/3-1;
        if(k && !v)ix.push(q-8,q-7,q,q-7,q+1,q);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(ix);geo.computeVertexNormals();piece(geo,m,0,0,0);
  }
  strip(blue,0,0,.335,.848,0,1);
  for(const s of [-1,1]){
    for(let i=-2;i<=2;i++)strip(parker,s*.178,i*.144,.034,.049,.134,.941);
    strip(dark,0,s*.397,.386,.056,0,1);
  }
  strip(dark,0,0,.383,.902,0,.111);
  box(black,0,-.288,.629,.363,.027,.868,.008);
  box(dark,...arc(1,0,0),.408,.094,.973,.021,.895);
  strip(enamel,0,0,.396,.925,.824,.855);

  // Fabric sleeve, reinforced cuff and jointed gloved support hand.
  group=support;
  function sleeve(start:Vec,end:Vec){
    const a=new T.Vector3(...start),b=new T.Vector3(...end);
    function band(m:T.Material,u:number,v:number,w:number,r=w){
      rod(m,a.clone().lerp(b,u).toArray(),a.clone().lerp(b,v).toArray(),w,r);
    }
    band(cloth,0,.84,.59,.403);
    for(let i=0;i<6;i++){
      const t=.25+i*.082,w=.573-i*.023;
      band(cloth,t,t+.029,w-.079,w);
      band(cloth,t+.029,t+.063,w,w-.08);
    }
    band(rubber,.76,1,.398,.32);
    band(leather,.755,.857,.423,.409);
    band(seams,.771,.779,.426);band(seams,.838,.846,.415);
    band(rubber,.88,.932,.37);
    band(rubber,.56,.666,.509,.483);
    for(const u of [.572,.629])band(seams,u,u+.015,.515-(u-.56)*.25);
  }
  sleeve([-1.1,-2.56,1.46],[-.38,-.422,-1.344]);
  oval(rubber,-.265,-.326,-1.43,.357,.287,.49,.28,-.07,.41);
  oval(leather,-.337,-.275,-1.38,.281,.219,.421,.24,0,.48);
  for(let i=0;i<4;i++){
    const z=-1.845+i*.211,r=.114-i*.004;
    rod(rubber,[-.23,-.409,z],[.238,-.355,z],r,r);
    oval(rubber,.233,-.298,z,.148,.17,r);
    rod(leather,[.28,-.28,z],[.289,.007-i*.028,z],r,.094);
    oval(rubber,.273,.012-i*.028,z,.102,.119,.099);
    oval(leather,-.43,-.302,z,.143,.104,.092,0,.1,.3);
  }
  rod(leather,[-.424,-.295,-1.258],[-.331,-.005,-1.32],.17,.141);
  oval(rubber,-.333,.003,-1.36,.15,.156,.19);
  rod(leather,[-.329,.04,-1.35],[-.286,.117,-1.677],.135,.114);
  oval(rubber,-.28,.126,-1.683,.123,.122,.14);
  rod(seams,[-.448,.082,-1.387],[-.399,.149,-1.659],.008);
  for(let i=0;i<4;i++){
    oval(leather,-.518,-.324,-1.69+.174*i,.098,.165,.096,-.12,0,-.17);
    oval(rubber,-.579,-.322,-1.69+.174*i,.059,.105,.08,-.12,0,-.17);
  }
  group=gun;
  sleeve([1.98,-2.5,4.15],[.265,-1.038,2.27]);
  oval(leather,.157,-.765,2.098,.324,.448,.333,-.24);
  for(let i=0;i<3;i++)oval(rubber,-.067,-.687-i*.186,1.835+i*.06,.279,.11,.161);
  rod(rubber,[.219,-.58,1.987],[.036,-.497,1.43],.103,.081);
  // Batch components by finish, keeping moving sections independent.
  for(const part of [gun,mag,support,bolt]){
    const batches=new Map<T.Material,T.BufferGeometry[]>();
    for(const mesh of part.children as T.Mesh<T.BufferGeometry,T.Material>[]){
      mesh.updateMatrix();
      const geo=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry;
      geo.applyMatrix4(mesh.matrix);
      if(!batches.has(mesh.material))batches.set(mesh.material,[]);
      batches.get(mesh.material)!.push(geo);
    }
    part.clear();
    for(const [m,list] of batches)part.add(new T.Mesh(mergeGeometries(list),m));
  }
  const flash=new T.Group();rig.add(flash);flash.position.z=-4.48;
  const flame=new T.MeshBasicMaterial({color:0xffcb5b,blending:T.AdditiveBlending,transparent:true,depthWrite:false});
  for(let i=0;i<9;i++){
    const star=new T.Mesh(new T.ConeGeometry(.117,.824,6).translate(0,.41,0),flame);
    star.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(Math.sin(i*7)*.66,Math.cos(i*7)*.66,-1).normalize());
    flash.add(star);
  }
  const lamp=new T.PointLight(0xffa74b,0,5);
  lamp.position.set(-.25,.42,-4.34);rig.add(lamp);
  const brass=new T.MeshStandardMaterial({color:0xe3a553,metalness:.69,roughness:.32});
  const cases=Array.from({length:5},()=>{
    const casing=new T.Group();
    casing.add(new T.Mesh(new T.CylinderGeometry(.042,.055,.289,10),brass));
    const rim=new T.Mesh(new T.CylinderGeometry(.061,.061,.032,10),brass);
    rim.position.y=-.147;casing.add(rim);
    casing.visible=false;scene.add(casing);
    return {casing,born:-10,base:new T.Vector3(),spin:0};
  });
  let index=0;
  const port=new T.Vector3(.39,.22,.64);
  const halo=document.createElement('canvas');halo.width=halo.height=96;
  const ctx=halo.getContext('2d')!,grad=ctx.createRadialGradient(48,48,0,48,48,48);
  grad.addColorStop(0,'#fffce9');grad.addColorStop(.17,'#ffca69cf');
  grad.addColorStop(.46,'#ff69033a');grad.addColorStop(1,'#ff480000');
  ctx.fillStyle=grad;ctx.fillRect(0,0,96,96);
  const glow=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(halo),transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
  glow.scale.set(1.64,1.64,1);flash.add(glow);
  const core=blast();flash.add(core);core.scale.setScalar(2.06);
  const paws=[-1,1].map(side=>{
    group=new T.Group();scene.add(group);
    const fur=new T.MeshStandardMaterial({color:0x25223c,roughness:.84});
    const band=new T.MeshStandardMaterial({color:0xf81859});
    rod(fur,[0,-2.6,.8],[0,-.27,0],.51,.29);
    rod(band,[0,-.68,.14],[0,-.47,.07],.425,.399);
    oval(fur,0,-.04,0,.52,.54,.32);
    for(let j=-1;j<=1;j++){
      const x=j*.324,h=.44-.09*Math.abs(j);
      oval(fur,x,h,0,.193,.27,.24);
      rod(edge,[x,h+.12,0],[x*1.18,h+.55,-.16],.11,.065);
      rod(edge,[x*1.18,h+.55,-.16],[x*1.24,h+.83,-.51],.066,.003);
      oval(band,x,h-.22,.265,.054,.167,.025,.04,0,-.25);
    }
    oval(fur,-side*.39,-.02,-.17,.226,.24,.19);
    return group;
  });
  let lower=0;
  function abilityPose(t:number,dt:number,elapsed:number,gripping:boolean,cat:boolean){
    const active=elapsed<.64||gripping;
    lower=lerp(lower,active?1:0,24,dt);
    cloth.color.setHex(cat?0x403756:0x475453);
    seams.color.setHex(cat?0xff3476:0x9d8e70);
    for(let i=0;i<2;i++){
      const side=2*i-1,paw=paws[i];
      const u=(elapsed-i*.24)/.34;
      const swipe=u>=0&&u<=1;
      paw.visible=swipe||gripping;
      if(swipe){
        paw.position.set(side*(2.66-u*4),-1.35+.97*Math.sin(u*Math.PI)-1.46*u,-3.19);
        paw.rotation.set(-.63,side*.35,side*(1.15-u*1.73));
      }else{
        paw.position.set(side*1.43,-1.09+side*.37*Math.sin(t*8),-3.5);
        paw.rotation.set(-.62,side*.16,side*.12);
      }
    }
  }
  const lerp=T.MathUtils.damp;
  const smoke=new T.Sprite(new T.SpriteMaterial({map:vaporTexture(),color:0xc2b6a4,depthWrite:false}));
  rig.add(smoke);
  let stride=0,swing=0,lift=0,lagX=0,lagY=0;
  const clamp=T.MathUtils.clamp;
  const grip=new T.Vector3(-.265,-.326,-1.43),hand=new T.Vector3(),anchor=new T.Vector3();
  function pose(t:number,dt:number,aim:number,speed:number,vertical:number,age:number,progress:number,
    heat:number,dx:number,dy:number,heavy:boolean){
    cam.aspect=window.innerWidth/window.innerHeight;
    cam.fov=52+Math.max(0,1.24-cam.aspect)*25;cam.updateProjectionMatrix();
    const pulse=gunPulse(age),strength=heavy?1.25:1;
    const recoil=pulse.back*strength;
    const twist=Math.sin((t-age)*119)*recoil;
    const kick=(.066*pulse.lift+.033*heat+.009*recoil)*strength;
    const walk=(1-aim)*Math.min(1,speed/11);
    swing=lerp(swing,walk,10,dt);
    stride+=dt*(6+speed*.63);
    lift=lerp(lift,T.MathUtils.clamp(-vertical*.008,-.13,.12),11,dt);
    lagX=clamp(lagX*Math.exp(-dt*13)+dx,-.18,.18);
    lagY=clamp(lagY*Math.exp(-dt*13)+dy,-.14,.14);
    // Each stage has its own acceleration. Seat the magazine before releasing the grip.
    const ease=(a:number,b:number)=>T.MathUtils.smootherstep(progress,a,b);
    const raise=ease(0,.235)-ease(.705,.988);
    const reach=ease(.018,.17)-ease(.685,.908);
    const tilt=ease(.165,.29)-ease(.538,.665);
    const away=ease(.222,.417)-ease(.438,.616);
    const exchange=ease(.275,.44)-ease(.446,.595);
    const lock=ease(.58,.633)-ease(.633,.727);
    const rack=ease(.738,.818)-ease(.818,.875);
    const settle=ease(.857,.932)-ease(.932,1);
    const hip=1-aim;
    rig.position.set(hip*(1.51+.051*swing*Math.sin(stride)-lagX*.56)-.72*raise+.057*recoil+.022*twist,
      -.72-hip*.59+hip*(.011*Math.sin(t*1.82)+.032*swing*Math.sin(2*stride)+lift+lagY*.52)
        +.925*raise+.064*lock+.055*recoil+.084*heat-.09*settle,
      -5.32+.61*aim+.346*recoil+.12*heat+.16*raise-.095*lock);
    rig.rotation.order='YXZ';
    rig.position.y-=3.95*lower;
    rig.rotation.set(-.046*hip+kick+.555*raise+.031*lock-.02*settle+.24*lagY,
      .074*hip+.435*raise-.06*away+.012*twist+.24*lagX,
      -.035*hip-.4*raise+.12*away+.016*swing*Math.cos(stride)-.035*recoil+.013*twist-lagX*.26);
    bolt.position.z=.47*pulse.bolt+.62*rack;
    mag.rotation.set(.27*tilt+.12*away,.38*away,-.17*away);
    mag.position.set(-.83*away-.44*exchange,-2.61*away-.13*tilt+.04*lock-1.24*exchange,-.41*away+.08*tilt);
    // Keep the palm attached to the curved magazine throughout its arc.
    hand.set(-.27,-1.01,.55).applyQuaternion(mag.quaternion).add(mag.position);
    hand.lerp(grip,1-reach);
    hand.x-=.39*Math.sin(reach*pi);
    hand.y-=.29*Math.sin(reach*pi);
    support.rotation.set(mag.rotation.x-.64*reach,.14*reach,mag.rotation.z+.31*reach);
    support.position.copy(hand).sub(anchor.copy(grip).applyQuaternion(support.quaternion));
    flash.visible=pulse.flash>0;
    core.material.rotation=(t-age)*43;core.material.opacity=Math.sqrt(pulse.flash);
    flash.rotation.z=(t-age)*37;
    flash.scale.setScalar((1+.12*Math.cos((t-age)*57))*(.87+.36*pulse.flash));
    flame.opacity=.44*pulse.flash;glow.material.opacity=pulse.flash*.8;
    lamp.intensity=7*pulse.flash;
    smoke.visible=age<.32&&!heavy;
    if(smoke.visible){
      smoke.position.set(-.09-age*.52,.13+age*1.56,-4.91-age*1.8);
      smoke.material.opacity=(.3+.19*heat)*(1-age/.32)**2;
      smoke.material.rotation=(t-age)*17+age*1.2;
      smoke.scale.setScalar(1.26+age*4);
    }
    if(age===0&&!heavy){
      const shell=cases[index++%cases.length];
      shell.born=t;shell.spin=Math.sin(t*117);
      shell.base.copy(port);rig.localToWorld(shell.base);
    }
    for(const {casing,born,base,spin} of cases){
      const u=t-born;
      casing.visible=u<.44 && age<1;
      if(!casing.visible)continue;
      casing.position.copy(base);
      casing.position.x+=u*(9.4+spin);casing.position.y+=u*(8.3+spin-21*u);
      casing.position.z+=u*4.6;
      casing.rotation.set(1+u*24,u*31,u*42+spin);
    }
  }
  function render(){
    renderer.clearDepth();renderer.render(scene,cam);
  }
  return {pose,render,abilityPose};
}
