import * as T from 'three';
import {pixels} from './pixels.ts';
import type {EventJ} from './javi.ts';
const V=T.Vector3,ink=0x271939,skin=0x9981d3,rose=0xff5382,gold=0xffc11a,white=0xfff5d7,teal=0x0abbab;
const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(.5,20,14);
const mats=new Map<number,T.MeshStandardMaterial>();
function group(p:T.Object3D,x=0,y=0,z=0){
  const g=new T.Group();g.position.set(x,y,z);p.add(g);return g;
}
function part(p:T.Object3D,c:number,x:number,y:number,z:number,w:number,h:number,d:number,round=false){
  if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c}));
  const m=new T.Mesh(round?sphere:cube,mats.get(c));p.add(m);
  m.position.set(x,y,z);m.scale.set(w,h,d);return m;
}
function fruit(p:T.Object3D){
  const gun=group(p);
  // Stem below the fist. The upper curve turns into the horizontal barrel.
  const spine=new T.CatmullRomCurve3([
    new V(0,-.245,-.04),new V(0,-.105,-.018),new V(0,.038,.018),
    new V(0,.13,.1),new V(0,.161,.26),new V(0,.155,.43),new V(0,.142,.545)
  ]);
  for(let i=0;i<=44;i++){
    const f=i/44,{y,z}=spine.getPointAt(f);
    const r=.04+.049*Math.sin(Math.PI*f)**.65;
    part(gun,f<.1?0xd6aa16:0xffc515,0,y,z,2*r,2*r,2*r,true);
    if(f>.32){
      part(gun,0xffe331,0,y+.014,z,2*r+.004,1.8*r,1.94*r,true);
      part(gun,0xfff589,0,y+.042,z,1.29*r,1.31*r,1.51*r,true);
      if(i%9===0)for(const s of [-1,1])part(gun,0xae6519,s*r,y+.007,z,.011,.01,.016,true);
    }
  }
  part(gun,0x6b3e20,0,-.246,-.042,.091,.043,.083,true);
  part(gun,0x66361e,0,.143,.582,.072,.071,.055,true);
  part(gun,0x362233,0,.143,.603,.046,.042,.024,true);
  pixels(gun,.006,[],'banana');
  const flap=group(gun,0,.218,.45);
  for(let i=0;i<10;i++)part(flap,0xffd216,0,.014-i*i*.00031,-.035*i,.075,.023,.045);
  pixels(flap,.007,[],'peeling');
  // The first-person scene has no lights. Use a self-lit burst in both views.
  const flash=group(gun,0,.143,.61);
  const spike=new T.OctahedronGeometry(1);
  const core=new T.MeshBasicMaterial({color:0xfffce2,toneMapped:false});
  const goldFlame=new T.MeshBasicMaterial({color:0xffc328,toneMapped:false});
  const glow=new T.MeshBasicMaterial({color:0xff7316,transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,toneMapped:false});
  function flame(material:T.MeshBasicMaterial,r:number,length:number){
    const m=new T.Mesh(spike,material);
    m.scale.set(r,r,length/2);m.position.z=length/2;flash.add(m);return m;
  }
  flame(core,.047,.225);
  flame(glow,.094,.31);
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    const ray=flame(i%2?goldFlame:core,.021,i%2?.142:.185);
    ray.quaternion.setFromUnitVectors(new V(0,0,1),new V(Math.cos(a),Math.sin(a),.72).normalize());
    ray.position.set(0,0,.042).addScaledVector(new V(0,0,1).applyQuaternion(ray.quaternion),ray.scale.z);
  }
  return {gun,animate(age:number,peel:number){
    flash.visible=age>=0&&age<.065;
    if(flash.visible){
      const f=age/.065;
      flash.rotation.z=f*1.3;
      flash.scale.setScalar(.72*(1-f*f));
      glow.opacity=.81*(1-f);
    }
    flap.rotation.x=Math.PI*.95*Math.sin(Math.min(1,peel/.53)*Math.PI);
  }};
}
export function hippoModel(parent:T.Object3D){
  const root=group(parent),body=group(root),head=group(body,0,1.59),jaw=group(head,0,-.157,.221);
  part(head,skin,0,0,0,.688,.599,.555,true);
  part(head,rose,0,.18,0,.68,.128,.534,true);
  part(head,gold,0,.204,.25,.082,.076,.028).rotation.z=.78;
  part(head,ink,0,-.157,.225,.585,.16,.382,true);
  part(jaw,skin,0,-.048,0,.591,.147,.417,true);
  part(jaw,rose,0,-.004,.107,.332,.074,.201,true);
  part(head,0xd99abd,0,-.075,.273,.69,.265,.429,true);
  for(const s of [-1,1]){
    part(head,skin,s*.294,.228,-.036,.151,.16,.094,true);
    part(head,rose,s*.302,.233,0,.088,.095,.041,true);
    part(head,white,s*.153,.079,.221,.147,.15,.094,true);
    part(head,ink,s*.142,.079,.26,.081,.123,.045,true);
    part(head,white,s*.13,.102,.281,.035,.038,.019);
    part(head,ink,s*.167,.137,.247,.181,.033,.039).rotation.z=.18*s;
    part(head,ink,s*.25,.152,.24,.041,.025,.025).rotation.z=s*.69;
    part(head,0x633456,s*.164,-.045,.448,.076,.071,.055,true);
    part(head,rose,s*.277,-.082,.384,.049,.022,.019);
    part(head,white,s*.189,-.203,.392,.073,.088,.057);
    part(head,gold,s*.331,.143,.021,.054,.064,.056,true);
  }
  pixels(head,.009,[],'hippo-head');pixels(jaw,.01,[],'hippo-jaw');
  part(body,teal,0,.966,0,.744,.902,.632,true);
  part(body,ink,0,.706,0,.716,.377,.611,true);
  part(body,rose,0,.835,0,.762,.136,.641,true);
  part(body,gold,0,.83,.32,.149,.099,.047);
  part(body,rose,0,1.295,0,.661,.145,.537,true);
  for(const s of [-1,1])part(body,white,.16*s,1.15,.255,.056,.37,.055).rotation.z=-s*.47;
  for(let j=0;j<2;j++)part(body,gold,0,1.06,.327,.156,.156,.026).rotation.z=j*.785;
  part(body,rose,0,1.06,.35,.088,.088,.018);
  pixels(body,.012,[],'hippo-kit');
  const legs=[-1,1].map(s=>{
    const leg=group(root,.178*s,.59,0),arm=group(body,s*.36,1.182,0);
    part(leg,skin,0,-.216,0,.295,.539,.315,true);
    part(leg,teal,0,-.41,0,.316,.164,.327,true);
    part(leg,rose,0,-.49,.025,.324,.192,.421,true);
    part(leg,white,0,-.55,.023,.31,.061,.397);
    for(let j=-1;j<=1;j++)part(leg,gold,.073*j,-.482,.212,.055,.056,.049,true);
    part(arm,skin,0,-.159,.068,.26,.421,.292,true);
    part(arm,teal,0,-.221,.203,.242,.243,.135,true);
    part(arm,gold,0,-.22,.238,.238,.208,.052,true);
    part(arm,skin,0,-.211,.317,.223,.223,.234,true);
    for(let j=-1;j<=1;j++)part(arm,white,j*.054,-.212,.423,.043,.057,.04,true);
    pixels(leg,.012,[],'hippo-leg');pixels(arm,.012,[],'hippo-arm');
    return {s,leg,arm};
  });
  const banana=fruit(legs[0].arm);banana.gun.scale.setScalar(.87);
  banana.gun.position.set(0,-.161,.345);
  const ball=group(root,0,.56);
  part(ball,teal,0,0,0,1.12,1.12,1.12,true);
  for(let i=0;i<4;i++)part(ball,i%2?rose:gold,0,0,0,1.14,1.14,.32,true).rotation.y=i*Math.PI/4;
  for(const s of [-1,1])part(ball,white,0,s*.528,0,.383,.09,.383,true);
  pixels(ball,.021,[],'hippo-ball');
  let beam=-10,peel=-10,land=-10,rolling=false;
  function act(e:EventJ,t:number){
    if(e.act==='beam')beam=t;
    if(e.act==='peel')peel=t;
    if(e.act==='bounce'||e.act==='ball'){land=t;rolling=!!e.left}
    if(e.act==='end'){rolling=false;beam=peel=land=-10}
  }
  function update(t:number,phase=0,walk=0,air=false,pitch=0,age=10,loading=0,hide=false){
    ball.visible=rolling;body.visible=!rolling;
    const squeeze=1-.29*Math.max(0,1-(t-land)*6);
    ball.scale.set(1/Math.sqrt(squeeze),squeeze,1/Math.sqrt(squeeze));
    ball.rotation.set(t*6,t*2,0);
    const fire=Math.max(0,1-age*6),ray=Math.max(0,1-(t-beam)*3),rip=Math.sin(Math.PI*Math.min(1,(t-peel)*1.8));
    body.position.y=.014*Math.sin(t*3)+walk*.035*Math.abs(Math.sin(phase));
    head.rotation.set(-pitch*.7-ray*.24,.08*Math.sin(t*2),.05*Math.cos(t*2));
    jaw.position.y=-.157-ray*.131;
    const tilt=Math.sin(loading*Math.PI);
    for(const {s,leg,arm} of legs){
      leg.visible=!rolling;leg.rotation.x=s*(air?.49:walk*.69*Math.sin(phase));
      arm.rotation.x=-.38-pitch*.63+(s<0?-fire*.14:-rip*.71)+tilt*.52;
      arm.rotation.y=s>0?-.56*rip:.21;
    }
    banana.gun.visible=!hide;
    banana.gun.rotation.set(.38-.37*pitch-.49*fire+.08*tilt,-.21,-.4*rip);
    banana.animate(age,t-peel);
  }
  return {root,update,act};
}

export function hippoView(renderer:T.WebGLRenderer){
  const hand=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.01,6),banana=fruit(hand);
  banana.gun.scale.setScalar(.68);
  const grip=group(banana.gun);
  part(grip,skin,-.031,-.073,-.069,.238,.243,.17,true);
  for(let j=0;j<4;j++){
    const y=.018-j*.056,z=.065-j*.011;
    part(grip,0x7860ae,-.076,y,z-.045,.107,.067,.189,true);
    part(grip,skin,-.009,y,z+.019,.197-j*.01,.064,.082,true);
    part(grip,0xd6b8ed,.066-j*.007,y,z+.024,.04,.034,.054,true);
  }
  part(grip,skin,.076,-.025,-.023,.112,.139,.239,true).rotation.x=-.32;
  part(grip,0xe1c6f4,.109,.006,.057,.052,.062,.069,true);
  part(grip,skin,-.06,-.153,-.186,.198,.221,.316,true).rotation.x=-.49;
  part(grip,teal,-.091,-.191,-.235,.235,.25,.16,true).rotation.x=-.49;
  part(grip,gold,-.073,-.164,-.193,.232,.238,.067,true).rotation.x=-.49;
  pixels(grip,.006);
  const shell=group(hand,0,-.49,-.57);
  for(let j=0;j<32;j++){
    const angle=(j-16)*.165;
    part(shell,[teal,rose,gold,white][Math.floor(j/4)%4],.53*Math.sin(angle),.072*Math.cos(angle),-.2*Math.cos(angle),.108,.14,.086).rotation.y=-angle;
  }
  pixels(shell,.012);
  const peelModel=new T.Group();
  for(let i=0;i<4;i++){
    const strip=group(peelModel);strip.rotation.y=i*Math.PI/2;
    for(let j=0;j<5;j++){
      part(strip,gold,0,.186*Math.exp(-j),j*.075,.124,.06,.105).rotation.x=j===0?.99:.22;
      part(strip,0xfff085,0,.216*Math.exp(-j)+.01,j*.075,.076,.054,.088).rotation.x=j===0?.99:.22;
    }
    pixels(strip,.012,[],'skin-strip');
  }
  part(peelModel,0x693722,0,.27,0,.077,.081,.077);
  const pool=Array.from({length:14},()=>({mesh:peelModel.clone(),id:'',wall:0,start:new V(),offset:new V(),time:0,fall:0}));
  const colors=[0xff358b,0xffdb16,0x21ffda,0x9660ff,0xffffff].map(color=>new T.MeshBasicMaterial({color,side:T.DoubleSide}));
  const ring=new T.RingGeometry(.94,1,40);
  const particles=Array.from({length:192},()=>({m:new T.Mesh(cube,colors[0]),v:new V(),life:0}));
  const beams=Array.from({length:8},()=>({m:new T.Mesh<T.BufferGeometry>(cube,colors[2]),time:-20,kind:'',radius:0}));
  let cursor=0,slot=0,peel=-10,beam=-10;
  function reset(){
    peel=beam=-10;
    for(const a of pool){a.id='';a.mesh.removeFromParent()}
    for(const a of particles){a.life=0;a.m.removeFromParent()}
    for(const a of beams){a.time=-20;a.m.removeFromParent()}
  }
  function event(scene:T.Scene,t:number,e:EventJ,mine:boolean,boxes:T.Box3[],camera:T.Camera){
    const pos=new V().fromArray(e.pos),key=String(mine)+':'+e.id;
    if(e.act==='peel'){
      if(mine)peel=t;
      const a=pool.find(o=>!o.id);
      if(!a)return;
      a.id=key;a.wall=e.wall!;a.time=t;a.fall=e.fall!;a.start.fromArray(e.end!);
      a.offset.copy(pos).sub(boxes[a.wall].max);scene.add(a.mesh);pos.copy(a.start);
    }
    if(e.act==='burst'){
      const a=pool.find(o=>o.id===key);
      if(a){a.id='';a.mesh.removeFromParent()}
    }
    if(e.act==='beam'){
      if(mine)beam=t;
      const end=new V().fromArray(e.end!);
      if(mine)pos.copy(camera.position).add(new V(0,-.175,-.35).applyQuaternion(camera.quaternion));
      else pos.y-=.21;
      for(let i=0;i<2;i++){
        const b=beams[slot++%beams.length];b.time=t;b.kind='beam';
        b.m.geometry=cube;b.m.material=colors[i?4:2];
        b.m.position.copy(pos).lerp(end,.5);b.m.lookAt(end);
        b.m.scale.set(i?.032:.088,i?.085:.046,pos.distanceTo(end));scene.add(b.m);
      }
      pos.copy(end);
    }
    if(e.act==='bounce'||e.act==='ball'||e.act==='burst'){
      const b=beams[slot++%beams.length];b.time=t;b.kind='ring';b.radius=e.act==='bounce'?3:.85;
      b.m.geometry=ring;b.m.material=colors[e.act==='burst'?1:0];
      b.m.position.copy(pos);b.m.position.y+=.066;b.m.rotation.set(-Math.PI/2,0,0);scene.add(b.m);
    }
    for(let i=0;i<(e.act==='burst'?54:e.act==='peel'?9:24);i++){
      const a=particles[cursor++%particles.length],angle=i*2.4;
      a.life=.4+Math.random()*.36;a.m.material=colors[e.act==='beam'?2+i%3:i%5];
      a.m.position.copy(pos);a.m.scale.set(.048,.105,.018);
      const speed=e.act==='bounce'?5:1+Math.random()*2;
      a.v.set(Math.cos(angle)*speed,1+Math.random()*4,Math.sin(angle)*speed);
      scene.add(a.m);
    }
  }
  function update(t:number,dt:number,boxes:T.Box3[]){
    for(const a of pool)if(a.id){
      const f=Math.min(1,Math.max(0,t-a.time)/a.fall);
      a.mesh.position.copy(boxes[a.wall].max).add(a.offset).lerp(a.start,1-f*f);
      a.mesh.position.y+=Math.sin(f*Math.PI)*.36;
      a.mesh.rotation.set(6.283*f,.7+f*3,0);a.mesh.scale.setScalar(.48+.52*f);
    }
    for(const a of particles)if(a.life>0){
      a.v.y-=11*dt;a.m.position.addScaledVector(a.v,dt);a.m.rotation.x+=dt*9;a.m.rotation.z+=dt*5;
      if((a.life-=dt)<=0)a.m.removeFromParent();
    }
    for(const b of beams)if(b.m.parent){
      const f=(t-b.time)/(b.kind==='beam'?.185:.34);
      if(f>=1)b.m.removeFromParent();
      else if(b.kind==='ring')b.m.scale.setScalar(.1+(b.radius-.1)*Math.sqrt(Math.max(0,f)));
    }
  }
  function draw(t:number,aspect:number,age:number,progress:number,v:number,rolling:boolean){
    const kick=Math.max(0,1-age*7)**2,rip=Math.sin(Math.PI*Math.min(1,(t-peel)*1.8));
    const tilt=Math.sin(progress*Math.PI),ray=Math.max(0,1-(t-beam)*3);
    cam.aspect=aspect;cam.updateProjectionMatrix();
    banana.gun.position.set(.308+.009*Math.cos(9*t),-.207+.021*kick-.19*tilt-.16*ray+.012*Math.sin(10*t)*Math.min(v/10,1),-.665+kick*.065);
    banana.gun.rotation.set(-.01-.23*kick+.44*tilt,Math.PI+.52,-.07+.58*rip-.4*tilt,'YXZ');
    banana.animate(age,t-peel);
    shell.visible=rolling;banana.gun.visible=!rolling;
    shell.rotation.z=.12*Math.sin(t*6);shell.position.y=-.437+.022*Math.sin(t*12);
    renderer.clearDepth();renderer.render(hand,cam);
  }
  return {reset,event,update,draw};
}
