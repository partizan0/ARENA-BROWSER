import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Bake the rigid pieces once per finish. Eyelids, the head and the tail stay independent.
function bake(group:T.Group){
  const sets=new Map<T.Material,T.BufferGeometry[]>();
  for(const mesh of [...group.children]){
    if(!(mesh instanceof T.Mesh))continue;
    mesh.updateMatrix();
    const geo:T.BufferGeometry=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry;
    geo.applyMatrix4(mesh.matrix);
    if(!sets.has(mesh.material))sets.set(mesh.material,[]);
    sets.get(mesh.material)!.push(geo);group.remove(mesh);
  }
  for(const [material,geos] of sets){
    const mesh=new T.Mesh(mergeGeometries(geos),material);
    mesh.castShadow=true;group.add(mesh);
  }
}
const pi=Math.PI;
type V=[number,number,number];
export function felineHead(cat:T.Group,compact=false){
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
    const m=mesh(new T.SphereGeometry(1,compact?18:40,compact?12:24),col,x,y,z,0,0,rz);m.scale.set(w,h,d);return m;
  }
  function rod(col:number,a:V,b:V,r:number,end=r){
    const from=new T.Vector3(...a),to=new T.Vector3(...b),dir=to.clone().sub(from),mid=from.lerp(to,.5);
    const m=mesh(new T.CylinderGeometry(end,r,dir.length(),14),col,mid.x,mid.y,mid.z);
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());return m;
  }
  function plate(col:number,points:number[][],z:number,d=.03,r=.018){
    const outline=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));outline.closePath();
    return mesh(new T.ExtrudeGeometry(outline,{depth:d,bevelSize:r,bevelThickness:r,bevelSegments:compact?1:3}),col,0,0,z);
  }
  function ring(col:number,x:number,y:number,z:number,r:number,size:number,ry=0){
    return mesh(new T.TorusGeometry(r,size,compact?6:10,compact?18:40),col,x,y,z,0,ry,0);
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


  // Copper ear rivets, swept temple locks, nape and split eyebrow.
  for(const s of [-1,1]){
    for(let j=0;j<3;j++){
      ball(j===1?chrome:gold,s*(1.374+.044*j),.49+j*.163,.32,.052,.054,.046);
      const x=1.01-j*.09,y=.18-j*.294;
      rod(j%2?ink:shade,[s*x,y,-.32],[s*(x+.47),y-.26,-.87],.254,.012);
      rod(shade,[s*.48,y,-.87],[s*.81,y-.41,-1.012],.193,.015);
    }
    rod(ink,[s*.238,-.638,1.198],[0,-.69,1.178],.025);
    rod(ink,[s*.389,-.645,1.16],[s*.231,-.638,1.198],.024);
  }
  for(let j=0;j<2;j++)rod(0xed6785,[-.77-j*.14,.61,.88],[-.612-j*.14,.39,.996],.038,.013);
  for(let j=0;j<4;j++)rod(j%2?pink:purple,[0,1-j*.31,-.69],[.18,.91-j*.43,-1.43],.286,.027);
  for(const eye of eyes)bake(eye);
  bake(cat);
  return eyes;
}

// Battle jacket, layered panels and webbing in metres, relative to the original hips.
export function battleKit(parent:T.Group){
  const jacket=new T.Group();parent.add(jacket);
  const ink=0x111425,indigo=0x343451,slate=0x575779,red=0xff174f,
    leather=0x211e31,silver=0xbcc6db,gold=0xffb440,mint=0x42ffdf;
  const mats=new Map<number,T.Material>();
  function mesh(g:T.Group,geo:T.BufferGeometry,c:number,x:number,y:number,z:number){
    if(!mats.has(c)){
      const metal=c===silver||c===gold;
      mats.set(c,new T.MeshStandardMaterial({color:c,metalness:metal?.5:.08,roughness:metal?.3:.71,
        emissive:c===mint?0x187569:c===red?0x640321:0}));
    }
    const m=new T.Mesh(geo,mats.get(c));g.add(m);m.position.set(x,y,z);return m;
  }
  function plate(c:number,x:number,y:number,z:number,w:number,h:number,d:number,rz=0,g=jacket){
    const m=mesh(g,new T.BoxGeometry(w,h,d),c,x,y,z);m.rotation.z=rz;return m;
  }
  function band(c:number,y:number,r:number,h:number,d:number){
    const m=mesh(jacket,new T.CylinderGeometry(r,r*.99,h,24),c,0,y,0);
    m.scale.z=d/r;
  }
  function stud(x:number,y:number,z:number,r:number,c=silver){
    return mesh(jacket,new T.SphereGeometry(r,8,6),c,x,y,z);
  }
  function crest(y:number,z:number,size:number){
    mesh(jacket,new T.TorusGeometry(size,.009,6,24),gold,0,y,z);
    for(const s of [-1,1])plate(gold,s*size*.35,y,z,.016,2.15*size,.014,s*.41);
    plate(gold,0,y-size*.26,z,.022,1.84*size,.015,1.32);
  }
  band(ink,.793,.252,.092,.196);
  band(slate,.826,.254,.009,.2);
  plate(gold,0,.797,.201,.113,.081,.026);
  plate(ink,0,.797,.217,.089,.057,.012);
  for(const s of [-1,1]){
    plate(red,s*.014,.797,.227,.012,.038,.009,-.38);
    plate(indigo,s*.098,1.042,.192,.183,.319,.052,-s*.045);
    plate(leather,s*.202,1.087,.16,.084,.398,.076,-s*.15);
    plate(slate,s*.217,1.146,.203,.012,.264,.009,-s*.15);
    plate(silver,s*.202,1.097,.209,.092,.068,.019,-s*.15);
    plate(ink,s*.202,1.097,.219,.054,.044,.014,-s*.15);
    for(let j=0;j<4;j++){
      plate(j===3?slate:ink,s*.087,.909+.043*j,.224,.136,.022,.015);
      plate(silver,s*.216,1.209-j*.024,.212,.021,.006,.005);
    }
    for(let j=0;j<2;j++){
      const x=s*(.133+j*.093);
      plate(leather,x,.785,.159-j*.051,.08,.123,.086);
      plate(slate,x,.815,.205-j*.051,.083,.063,.019);
      stud(x,.803,.219-j*.051,.012,gold);
    }
    // Domed shoulder guards, crimson slashes and outward-facing spikes.
    const shell=stud(s*.298,1.206,0,.141,indigo);shell.scale.set(1,.935,1.13);
    const rim=mesh(jacket,new T.CylinderGeometry(.152,.153,.042,14),ink,s*.3,1.201,0);
    rim.rotation.z=-s*.37;
    for(let j=-1;j<=1;j++){
      const spike=mesh(jacket,new T.ConeGeometry(.035,.127-Math.abs(j)*.028,6),silver,
        s*(.328+.063*j),1.367-.035*j,-.044);
      spike.rotation.z=-s*(.34+.41*j);
      plate(red,s*(.314+j*.035),1.208-j*.015,.151,.02,.081,.012,-.42);
    }
    plate(ink,s*.162,1.05,-.178,.071,.374,.073,-s*.124);
    plate(red,s*.167,1.081,-.219,.017,.287,.009,-s*.124);
    plate(slate,s*.243,.923,-.052,.043,.148,.088);
  }
  plate(leather,0,1.071,-.201,.287,.344,.084);
  crest(1.09,-.25,.103);
  for(let i=-2;i<=2;i++)plate(silver,i*.038,.943,-.25,.022,.012,.009);
  band(red,1.306,.246,.081,.244);
  band(ink,1.306,.249,.046,.247);
  for(let j=0;j<18;j++)stud(.249*Math.sin(j*pi/9),1.306,.247*Math.cos(j*pi/9),.012);
  crest(1.215,.255,.061);
  for(let j=0;j<3;j++)plate(mint,-.09+j*.034,1.148,.224,.016,.049,.016,-.41);
  bake(jacket);
  // Each section follows the one before it so the tail swings from the hips.
  const tail:T.Group[]=[];
  let base=jacket;
  for(let i=0;i<10;i++){
    const node=new T.Group();base.add(node);base=node;tail.push(node);
    if(i===0)node.position.set(0,.792,-.161);else node.position.z=-.077;
    const r=.054-.0017*i;
    mesh(node,new T.CylinderGeometry(r-.002,r,.097,10),i===6||i===8?red:i===9?slate:ink,0,0,-.04).rotation.x=pi/2;
    if(i===9)mesh(node,new T.SphereGeometry(r,10,7),slate,0,0,-.087);
  }
  function dress(l:{s:number,armor:T.Object3D,fore:T.Object3D,thigh:T.Object3D,foot:T.Object3D,palm:T.Group}){
    const layers:T.Group[]=[];
    function layer(parent:T.Object3D){
      const g=new T.Group();parent.add(g);layers.push(g);return g;
    }
    const bracer=layer(l.fore),boot=layer(l.foot),leg=layer(l.thigh),paw=layer(l.palm);
    for(const [y,r,h,c] of [[.16,.093,.488,slate],[.381,.097,.063,red],[-.045,.092,.054,ink]]){
      mesh(bracer,new T.CylinderGeometry(r,r*.94,h,12),c,0,y,0);
    }
    for(const y of [-.19,.19])mesh(leg,new T.CylinderGeometry(.109,.11,.086,12),leather,0,y,0);
    plate(slate,l.s*.103,0,0,.038,.514,.134,0,leg);
    plate(red,l.s*.124,0,0,.006,.271,.038,0,leg);
    plate(indigo,0,-.05,0,.196,.049,.309,0,boot);
    plate(slate,0,.011,.117,.19,.093,.076,0,boot);
    for(let i=-1;i<=1;i++){
      plate(ink,0,.073,.035+i*.028,.149,.012,.013,0,boot);
      mesh(paw,new T.SphereGeometry(.032,9,6),slate,l.s*.079,.016,i*.051);
      plate(red,l.s*.109,.017,i*.051,.013,.024,.018,0,paw);
    }
    const knee=layer(l.armor);
    const cap=mesh(knee,new T.CylinderGeometry(.079,.085,.045,6),ink,0,0,.035);
    cap.rotation.x=pi/2;
    mesh(knee,new T.CylinderGeometry(.064,.071,.024,6),indigo,0,0,.063).rotation.x=pi/2;
    for(const side of [-1,1]){
      plate(red,.019*side,0,.078,.046,.012,.006,.53*side,knee);
      mesh(knee,new T.SphereGeometry(.009,7,5),silver,.054*side,.034,.074);
    }
    for(let i=-1;i<=1;i++){
      const finger=mesh(paw,new T.SphereGeometry(.032,9,6),leather,.045*i,-.01,.089);
      finger.scale.set(.78,1.9,1);
      mesh(paw,new T.ConeGeometry(.015,.046,6),silver,.045*i,-.064,.107).rotation.x=2.86;
      plate(leather,.047*i,-.006,.155,.015,.046,.011,0,boot);
    }
    for(const g of layers)bake(g);
    return layers;
  }
  function animate(t:number,speed:number,air:boolean){
    for(let i=0;i<tail.length;i++){
      tail[i].rotation.x=i===0?(air?.08:-.64):.214-.013*i+.033*Math.sin(t*4-i*.41);
      tail[i].rotation.y=(.13+speed*.004)*Math.sin(t*2.83-i*.36);
    }
  }
  return {jacket,dress,animate};
}
