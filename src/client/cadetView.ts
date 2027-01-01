import {inlay,pixels} from './pixels.ts';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as T from 'three';
const V=T.Vector3,pi=Math.PI;
const white=0xe2e6ff,ink=0x20163c,iris=0x6740aa,gold=0xffac47,volt=0x52ffee,pink=0xff4889;
const mats=new Map<number,T.Material>();
function group(parent:T.Object3D,x=0,y=0,z=0){
  const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
}
function mesh(g:T.Object3D,geo:T.BufferGeometry,c:number,x:number,y:number,z:number){
  if(!mats.has(c))mats.set(c,c===volt||c===pink?new T.MeshBasicMaterial({color:c}):
    new T.MeshStandardMaterial({color:c,metalness:.32,roughness:.35}));
  const m=new T.Mesh(geo,mats.get(c));g.add(m);m.position.set(x,y,z);return m;
}
function orb(g:T.Object3D,c:number,x:number,y:number,z:number,w:number,h=w,d=w){
  const m=mesh(g,new T.SphereGeometry(1,16,12),c,x,y,z);m.scale.set(w,h,d);return m;
}
function box(g:T.Object3D,c:number,x:number,y:number,z:number,w:number,h:number,d:number){
  return mesh(g,new T.BoxGeometry(w,h,d),c,x,y,z);
}
function link(g:T.Object3D,c:number,r:number,r2=r){
  return mesh(g,new T.CylinderGeometry(r2,r,1,10),c,0,0,0);
}
function joint(o:T.Object3D,a:T.Vector3,b:T.Vector3){
  const d=b.clone().sub(a);o.position.lerpVectors(a,b,.5);
  o.scale.y=d.length();o.quaternion.setFromUnitVectors(new V(0,1,0),d.normalize());
}
const ease=T.MathUtils.smootherstep;
function bow(g:T.Object3D,first=false){
  const root=group(g),bolt=group(root),mag=group(root);
  const gunmetal=0x25273a,steel=0x656885,carbon=0x101120;
  function shell(p:T.Object3D,c:number,x:number,y:number,z:number,w:number,h:number,d:number){
    return mesh(p,new RoundedBoxGeometry(w,h,d,2,.012),c,x,y,z);
  }
  function spar(p:T.Group,c:number,a:T.Vector3,b:T.Vector3,w:number,h:number){
    const m=shell(p,c,0,0,0,w,h,a.distanceTo(b));
    m.position.lerpVectors(a,b,.5);m.quaternion.setFromUnitVectors(new V(0,0,1),b.clone().sub(a).normalize());
  }
  shell(root,carbon,0,0,0,.127,.101,.76);
  shell(root,steel,0,.041,.023,.098,.025,.707);
  shell(root,carbon,0,.056,.017,.043,.012,.719);
  shell(root,ink,0,-.115,-.189,.077,.174,.092).rotation.x=.24;
  shell(mag,iris,0,-.108,.061,.115,.156,.164);
  shell(mag,gold,0,-.187,.061,.12,.025,.168);
  shell(root,gunmetal,0,.064,-.31,.153,.084,.177);
  shell(root,steel,0,.106,-.31,.114,.012,.132);
  shell(root,carbon,0,.114,-.31,.094,.008,.117);
  // Rear sight with a raised serpent crest and a split gold bezel.
  box(root,steel,0,.064,-.399,.136,.072,.011);
  box(root,carbon,0,.064,-.406,.121,.058,.008);
  inlay(root,['111000111','011101110','002111200','002222200','000121000','000010000'],[volt,gold],.008,0,.064,-.413,'back');
  for(const s of [-1,1]){
    box(root,gold,s*.065,.065,-.41,.009,.067,.009);
    for(let j=0;j<3;j++){
      box(root,iris,s*.043,.062+j*.015,-.414,.018,.006,.005);
      box(root,volt,s*.048,.022+j*.014,-.386,.014,.005,.008);
    }
    for(let j=0;j<6;j++)box(root,j%2?ink:gold,s*.087,.006,-.258+j*.027,.008,.072,.011).rotation.x=.36;
  }
  for(let i=0;i<3;i++)box(root,volt,0,.119,-.274-i*.032,.056-.012*i,.003,.013);
  for(const s of [-1,1]){
    shell(root,iris,s*.076,.077,-.314,.016,.052,.118);
    for(let j=0;j<4;j++)box(root,gunmetal,s*.064,.106,-.27-j*.026,.012,.007,.012);
  }
  const shaft=link(bolt,steel,.011);joint(shaft,new V(0,.078,-.245),new V(0,.078,.335));
  mesh(bolt,new T.ConeGeometry(.024,.102,5),gold,0,.078,.386).rotation.x=pi/2;
  const limbs:{arm:T.Group,axle:T.Group,s:number,cord:T.Mesh,end:T.Vector3}[]=[];
  for(const s of [-1,1]){
    shell(root,white,s*.061,.014,.104,.029,.084,.435);
    shell(root,iris,s*.068,.004,-.193,.036,.104,.249);
    shell(root,gold,s*.039,.06,.029,.008,.01,.62);
    shell(root,volt,s*.08,.02,.117,.005,.011,.269);
    shell(bolt,volt,s*.013,.085,-.193,.005,.028,.099).rotation.z=-s*.56;
    for(let i=0;i<6;i++)box(root,gunmetal,s*.057,.058,-.091+i*.035,.017,.006,.018);
    const arm=group(root,s*.061,-.009,-.094);
    const bend=new V(s*.359,.013,.074),end=new V(s*.291,.078,.372);
    spar(arm,iris,new V(),bend,.067,.081);
    for(let j=0;j<7;j++){
      const k=.17+j*.115,x=bend.x*k,z=bend.z*k;
      box(arm,ink,x,0,z-.035,.026,.063,.014).rotation.z=-s*.41;
      box(arm,j<4?volt:gold,x,.008,z-.043,.009,.044,.007).rotation.z=-s*.41;
      box(arm,gold,x,.052,z,.012,.006,.059);
    }
    spar(arm,white,new V(0,.042,0),bend.clone().add(new V(0,.041,0)),.047,.017);
    for(const y of [-.027,.027]){
      const off=new V(0,y,0);
      spar(arm,gunmetal,bend.clone().add(off),end.clone().add(off),.049,.023);
    }
    spar(arm,volt,bend,end,.01,.008);
    const axle=group(arm,end.x,end.y,end.z);
    for(const [r,h,c,y] of [[.075,.028,carbon,0],[.072,.007,volt,.015],[.062,.012,steel,.022],[.048,.013,ink,.031],[.019,.018,gold,.041]]){
      mesh(axle,new T.CylinderGeometry(r,r,h,24),c,0,y,0);
    }
    for(let i=0;i<3;i++)box(axle,white,0,.039,0,.095,.005,.007).rotation.y=i*pi/3;
    for(const v of [bend,new V(s*.072,0,.015)]){
      mesh(arm,new T.CylinderGeometry(.029,.029,.093,12),gunmetal,v.x,v.y,v.z);
      mesh(arm,new T.CylinderGeometry(.016,.016,.012,6),gold,v.x,v.y+.048,v.z);
    }
    limbs.push({arm,axle,s,cord:link(root,volt,.0027),end});
  }
  const px=first?.0034:.007;
  for(const {axle,arm} of limbs){pixels(axle,px);pixels(arm,px)}
  pixels(mag,px);pixels(bolt,px);
  pixels(root,px,limbs.map(l=>l.cord));
  return {root,update(age:number,load:number){
    const release=ease(age,0,.026),rearm=ease(age,.076,.267);
    const tension=(1-release+rearm)*(1-ease(load,.08,.26)+ease(load,.61,.86));
    bolt.visible=load?load>.76:age<.026||age>.229;
    bolt.position.z=age<.026?.55*release:0;
    bolt.position.y=-.065*(1-(load?ease(load,.76,.94):ease(age,.229,.295)));
    mag.position.y=-.45*(ease(load,.19,.41)-ease(load,.5,.69));
    for(const {arm,axle,s,cord,end} of limbs){
      arm.rotation.y=s*.117*(1-tension);
      axle.rotation.y=s*(1-tension)*2.2;
      const edge=end.clone().applyQuaternion(arm.quaternion).add(arm.position);
      edge.x-=s*.069;
      joint(cord,edge,new V(0,.078,.254-.502*tension));
    }
  }};
}
function barrier(parent:T.Object3D){
  const g=group(parent);
  const pane=new T.Mesh(new T.CircleGeometry(.88,6),new T.MeshBasicMaterial({color:volt,transparent:true,opacity:.14,side:T.DoubleSide,depthWrite:false}));
  g.add(pane);
  for(const r of [.88,.81])mesh(g,new T.RingGeometry(r-.012,r,6),volt,0,0,0).material.side=T.DoubleSide;
  g.rotation.z=pi/6;return g;
}
export function automaton(parent:T.Object3D,portrait=false){
  const root=group(parent),chest=group(root),head=group(chest,0,1.56);
  orb(chest,ink,0,.99,0,.194,.327,.163);
  orb(chest,iris,0,.766,0,.241,.135,.184);
  orb(chest,white,0,1.174,0,.289,.191,.205);
  orb(chest,gold,0,1.155,.182,.088,.109,.039);
  orb(chest,volt,0,1.155,.215,.055,.076,.018);
  for(let i=0;i<3;i++)orb(chest,i===0?gold:iris,0,.846+i*.059,0,.192-i*.008,.036,.166);
  orb(head,iris,0,.035,-.04,.223,.245,.207);
  orb(head,white,0,-.042,.025,.198,.206,.192);
  orb(head,ink,0,.001,.094,.201,.118,.151);
  orb(head,pink,0,-.157,.161,.039,.009,.012);
  mesh(head,new T.OctahedronGeometry(.049),gold,0,.111,.211).scale.y=1.53;
  for(const s of [-1,1]){
    for(let j=0;j<3;j++)box(chest,iris,s*(.235+j*.032),1.21,.119,.016,.075,.012).rotation.z=-s*.29;
    for(let j=0;j<3;j++)orb(head,gold,s*(.119+j*.021),.123-j*.018,.163,.012);
  }
  const snakes:T.Group[]=[];
  for(const s of [-1,1]){
    orb(head,volt,s*.09,.004,.237,.068,.021,.018).rotation.z=s*.27;
    orb(head,gold,s*.204,-.019,0,.047,.089,.082);
    mesh(head,new T.OctahedronGeometry(.032),pink,s*.208,-.139,.025).scale.y=2;
    orb(chest,white,s*.281,1.212,0,.119,.114,.132);
    for(let i=0;i<4;i++){
      const g=group(head,s*(.038+.043*i),.183-.049*i,-.051);snakes.push(g);
      const end=new V(s*(.119+.052*i),.236-.116*i,.155-i*.029);
      const curve=new T.CatmullRomCurve3([new V(),new V(s*.06,.17,-.093),
        new V(end.x*1.19,end.y+.113,-.023),end]);
      mesh(g,new T.TubeGeometry(curve,18,.038,8,false),i%2?iris:ink,0,0,0);
      for(const u of [.38,.78]){const v=curve.getPoint(u);orb(g,gold,v.x,v.y,v.z,.042)}
      const h=group(g,end.x,end.y,end.z);h.rotation.y=s*.28;
      orb(h,i%2?white:iris,0,0,0,.065,.052,.083);
      for(const k of [-1,1]){
        orb(h,ink,k*.034,.012,.068,.022,.016,.013);
        orb(h,volt,k*.034,.012,.08,.014,.009,.009);
        mesh(h,new T.ConeGeometry(.007,.029,5),white,k*.029,-.028,.066).rotation.x=pi;
      }
      orb(h,gold,0,.047,.023,.017,.008,.036);
      for(let j=1;j<=5;j++){
        const v=curve.getPoint(.12*j);
        orb(g,j%2?gold:volt,v.x,v.y,v.z+.035,.013,.014,.009);
      }
      box(h,pink,0,-.021,.098,.009,.006,.055);
      for(const k of [-1,1])box(h,pink,k*.006,-.021,.136,.005,.005,.025).rotation.y=k*.52;
    }
  }
  for(const s of [-1,1]){
    box(head,iris,s*.149,-.105,.161,.039,.088,.032).rotation.z=-s*.51;
    box(head,gold,s*.175,-.083,.164,.012,.059,.022).rotation.z=-s*.51;
    for(let j=0;j<3;j++){
      box(head,ink,s*(.047+.026*j),-.131+j*.009,.193-j*.003,.012,.028,.014).rotation.z=s*.31;
      box(chest,iris,s*(.246+.035*j),1.223,.128,.024,.085,.022).rotation.z=-s*.32;
      box(chest,gold,s*(.251+.035*j),1.245,.144,.018,.026,.015);
    }
    orb(head,ink,s*.087,.007,.258,.011,.022,.006);
    orb(head,white,s*.106,.01,.257,.009);
    orb(chest,ink,s*.182,1.148,.161,.044,.062,.032);
    orb(chest,volt,s*.182,1.148,.196,.021,.034,.009);
  }
  inlay(chest,['00100','01210','12221','01210','00100'],[gold,volt],.023,0,1.131,-.211,'back');
  for(const snake of snakes){
    for(const h of snake.children)if(h instanceof T.Group)pixels(h,.004);
    pixels(snake,.007);
  }
  pixels(head,.0046,[],'visor');pixels(chest,.008,[],'cadet');
  function limb(leg:boolean){
    const a=group(root),b=group(root);
    for(const part of [a,b]){
      const lower=part===b;
      const r=leg?(lower?.088:.095):(lower?.076:.066);
      link(part,lower?white:iris,r,leg?.077:.051);
      for(const y of [-.36,-.27,.31]){
        mesh(part,new T.CylinderGeometry(r+.003,r+.003,.057,10),y===-.27?gold:ink,0,y,0);
      }
      for(const s of [-1,1]){
        box(part,ink,0,.022,r*s,.049,.427,.012);
        box(part,lower?volt:gold,0,.053,(r+.009)*s,.017,.238,.009);
      }
      pixels(part,.012,[],'joint'+Number(leg)+Number(lower));
    }
    const hinge=group(root),tip=group(root),cuff=group(root);
    orb(hinge,ink,0,0,0,leg?.085:.064);
    orb(hinge,gold,0,0,leg?.069:.052,.047,.043,.026);
    orb(hinge,pink,0,0,leg?.093:.075,.022,.019,.008);
    orb(cuff,gold,0,0,0,.061,.024,.061);
    orb(tip,ink,0,0,0,.074,.069,leg?.144:.089);
    for(let i=-1;i<=1;i++){
      orb(tip,leg?iris:white,.041*i,-.013,leg?.113:.073,.021,.031,.039);
      box(tip,volt,.041*i,.008,leg?.141:.101,.014,.012,.014);
    }
    if(leg){
      box(tip,ink,0,-.05,.018,.153,.036,.242);
      box(tip,gold,0,-.033,.058,.158,.016,.133);
    }
    pixels(hinge,.009,[],'hinge'+leg);pixels(tip,.008,[],'tip'+leg);pixels(cuff,.008,[],'cuff');
    return (start:T.Vector3,mid:T.Vector3,end:T.Vector3)=>{
      joint(a,start,mid);joint(b,mid,end);hinge.position.copy(mid);tip.position.copy(end);
      cuff.position.lerpVectors(mid,end,.74);cuff.quaternion.copy(b.quaternion);
    };
  }
  const legs=[limb(true),limb(true),limb(true)],arms=Array.from({length:4},()=>limb(false));
  const weapon=bow(chest),shield=barrier(root);shield.position.set(0,1,.95);
  function update(t:number,phase=0,walk=0,air=false,pitch=0,age=10,load=0,guard=false,rocket=false,grip?:T.Vector3){
    chest.position.y=.013*Math.sin(t*3)+walk*.031*Math.abs(Math.sin(phase));
    head.rotation.x=-pitch*.55;shield.visible=guard;
    snakes.forEach((g,i)=>{g.rotation.z=.14*Math.sin(2.7*t+i*1.7);g.rotation.y=.23*Math.cos(t*2+i)});
    weapon.root.visible=!rocket;weapon.root.position.set(-.08,1.153,.443-.092*Math.exp(-age*16));
    weapon.root.rotation.x=-pitch+.62*Math.sin(pi*load)-.13*Math.exp(-age*13);
    weapon.root.rotation.z=.53*Math.sin(pi*load);
    weapon.update(age,load);
    for(let i=0;i<3;i++){
      const s=i-1,step=Math.sin(phase+i*2*pi/3)*walk,lift=air?.18+.051*s:Math.max(0,Math.cos(phase+i*2*pi/3))*walk*.155;
      const x=s*.177,z=(s?0:-.292)+step*.23;
      const spread=portrait?s*.109:0;
      legs[i](new V(x,.76,0),new V(x+spread*.74,.403+lift*.5,z*.5+(s?.124:-.114)),new V(x+spread,.077+lift,z));
    }
    for(let i=0;i<4;i++){
      const s=i%2?1:-1,upper=i<2;
      const tip=upper?new V(0,-.078,s*.169).applyQuaternion(weapon.root.quaternion).add(weapon.root.position):
        new V(s*(guard?.347:.481),guard?1.02:.778+.073*Math.sin(t*3+i),guard?.72:.217);
      if(grip&&upper)tip.copy(grip).add(new V(s*.054,0,0));
      else if(upper&&s>0&&load>0){
        const reach=ease(load,.06,.21)-ease(load,.7,.93);
        tip.lerp(new V(.045,-.17-.34*(ease(load,.19,.41)-ease(load,.5,.69)),.061)
          .applyQuaternion(weapon.root.quaternion).add(weapon.root.position),reach);
      }
      const start=new V(s*.252,upper?1.202:1.009,0);
      const mid=start.clone().lerp(tip,.5);mid.x+=s*.12;mid.y-=upper?.151:.096;
      arms[i](start,mid,tip);
    }
  }
  update(0);return {root,update};
}
export function kitten(parent:T.Object3D){
  const root=group(parent),head=group(root,0,.45,.205);
  orb(root,iris,0,.272,-.076,.199,.182,.31);
  orb(head,white,0,0,0,.202,.184,.19);
  orb(head,ink,0,0,.097,.187,.109,.104);
  orb(head,pink,0,-.069,.186,.042,.027,.022);
  const feet:T.Mesh[]=[];
  for(const s of [-1,1]){
    mesh(head,new T.ConeGeometry(.103,.195,4),iris,s*.126,.153,0).rotation.z=-s*.3;
    orb(head,volt,s*.086,.012,.193,.032,.044,.014);
    for(const z of [-.2,.12])feet.push(orb(root,white,.118*s,.111,z,.063,.111,.067));
  }
  for(const s of [-1,1]){
    box(head,pink,.127*s,.147,.067,.042,.066,.021).rotation.z=-s*.31;
    for(let j=-1;j<=1;j++)box(head,gold,s*.176,-.048+.023*j,.162,.116,.007,.008).rotation.z=s*.24*j;
    orb(root,gold,s*.14,.29,-.039,.063,.067,.057);
    orb(root,volt,s*.181,.29,-.039,.038,.039,.029);
  }
  pixels(head,.006);pixels(root,.008,feet);
  const shield=barrier(root);shield.position.set(0,.41,.65);shield.scale.setScalar(.55);
  const tail=link(root,gold,.033);joint(tail,new V(0,.25,-.301),new V(0,.594,-.508));
  return {root,update(t:number,walk:number,age:number,guard=false){
    shield.visible=guard;
    feet.forEach((f,i)=>f.position.z=(i%2?.12:-.2)+walk*.11*Math.sin(t*19+(i===1||i===2?pi:0)));
    head.rotation.x=-.51*Math.exp(-age*14);tail.rotation.z=.41*Math.sin(t*5);
  }};
}
export function cadetView(renderer:T.WebGLRenderer){
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(68,1,.01,6);
  scene.add(new T.HemisphereLight(0xfffaff,0xa785ff,2));
  const sun=new T.DirectionalLight(0xffedca,2.7);sun.position.set(3,4,1);scene.add(sun);
  const weapon=bow(scene,true),shield=barrier(scene),paws=group(scene);
  shield.position.z=-1.38;shield.scale.set(1.65,1.13,1);
  for(const s of [-1,1]){
    orb(paws,white,s*.214,-.293,-.418,.092,.096,.143);
    for(let j=-1;j<=1;j++)orb(paws,iris,s*.214+j*.041,-.253,-.53,.022,.029,.047);
    const arm=link(weapon.root,white,.065,.047);
    joint(arm,new V(s*.246,-.28,-.41),new V(s*.043,-.09,s*.158));
    orb(weapon.root,ink,s*.043,-.09,s*.158,.071);
  }
  pixels(paws,.005);pixels(weapon.root,.006,weapon.root.children.filter(m=>m instanceof T.Mesh&&m.geometry instanceof T.CylinderGeometry&&m.geometry.parameters.radiusTop<.01));
  let sway=0,lift=0,step=0;
  return (t:number,aspect:number,age:number,load:number,walk:number,small:boolean,guard:boolean,launcher:boolean,
    dt=.016,turnX=0,turnY=0,vy=0)=>{
    cam.aspect=aspect;cam.updateProjectionMatrix();
    const kick=Math.exp(-age*16);
    weapon.root.visible=!small&&!launcher;shield.visible=guard;paws.visible=small;
    paws.position.y=.013*Math.sin(t*12)+kick*.048;
    const snap=ease(age,0,.033)*(1-ease(age,.033,.17))-.14*(ease(age,.13,.19)-ease(age,.19,.303));
    const roll=ease(load,0,.24)-ease(load,.72,.99);
    sway=T.MathUtils.damp(sway,T.MathUtils.clamp(turnX,-.034,.034),14,dt);
    lift=T.MathUtils.damp(lift,T.MathUtils.clamp(turnY-vy*.002,-.035,.035),12,dt);
    step+=dt*walk*9;
    weapon.root.scale.setScalar(Math.min(1,aspect/1.46));
    weapon.root.position.set(.263+.011*walk*Math.sin(step)+sway-.05*roll,
      -.325+.009*walk*Math.cos(2*step)+lift-.028*roll+.011*snap,-.773+.069*snap);
    weapon.root.rotation.set(.082+.074*snap+.14*roll-lift,pi+.207+sway,-.082+.032*snap-.64*roll,'YXZ');
    weapon.update(age,load);renderer.clearDepth();renderer.render(scene,cam);
  };
}
export function cadetFX(){
  const root=new T.Group();
  const bombs=Array.from({length:14},()=>{
    const g=group(root);orb(g,iris,0,0,0,.114);
    mesh(g,new T.TorusGeometry(.115,.018,6,14),pink,0,0,0);
    mesh(g,new T.TorusGeometry(.115,.018,6,14),volt,0,0,0).rotation.y=pi/2;
    return g;
  });
  const paths=[0,1].map(()=>{
    const geo=new T.BufferGeometry(),attr=new T.BufferAttribute(new Float32Array(192*3),3);
    geo.setAttribute('position',attr);
    const strip=new T.Mesh(geo,new T.MeshBasicMaterial({color:volt,side:T.DoubleSide,transparent:true,opacity:.56,depthWrite:false}));
    const indices=[];
    for(let i=0;i<190;i+=2)indices.push(i,i+1,i+2,i+1,i+3,i+2);
    geo.setIndex(indices);strip.frustumCulled=false;root.add(strip);
    return {geo,attr};
  });
  const pops=Array.from({length:12},()=>{
    const m=new T.Mesh(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial({color:pink,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    root.add(m);return {m,start:-10};
  });
  let index=0;
  function draw(scene:T.Scene,t:number,points:T.Vector3[],trails:T.Vector3[][]){
    for(const {m,start} of pops){
      const u=(t-start)/.32;m.visible=u<1;
      if(m.visible){m.scale.setScalar(2.5*Math.sqrt(u));m.material.opacity=.69*(1-u)}
    }
    if(root.parent!==scene)scene.add(root);
    bombs.forEach((g,i)=>{
      g.visible=!!points[i];if(!g.visible)return;
      g.position.copy(points[i]);g.rotation.set(t*5,t*7,0);g.scale.setScalar(1+.15*Math.sin(t*18));
    });
    paths.forEach(({geo,attr},i)=>{
      const path=trails[i],n=Math.min(path.length,96);
      for(let j=0;j<n;j++){
        const p=path[j];attr.setXYZ(j*2,p.x,p.y-.27,p.z);attr.setXYZ(j*2+1,p.x,p.y+.27,p.z);
      }
      geo.setDrawRange(0,Math.max(0,n-1)*6);attr.needsUpdate=true;
    });
  }
  return Object.assign(draw,{pop(pos:T.Vector3,t:number){
    const p=pops[index++%pops.length];p.m.position.copy(pos);p.start=t;
  }});
}
