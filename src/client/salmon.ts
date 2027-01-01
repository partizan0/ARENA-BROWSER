import {pixels} from './pixels.ts';
import * as T from 'three';
const V=T.Vector3;
export const melee={reach:2.2,damage:5,stun:.5,cooldown:1,duration:.48};
export function inReach(eye:T.Vector3,forward:T.Vector3,center:T.Vector3,walls:T.Box3[]){
  const delta=center.clone().sub(eye),distance=delta.length();
  if(distance>melee.reach||forward.dot(delta.normalize())<.49)return false;
  const ray=new T.Ray(eye,delta),point=new V();
  return !walls.some(w=>ray.intersectBox(w,point)&&point.distanceTo(eye)<distance-.01);
}

// The tail is the grip. Rotate the body around it so the head leads the slap.
export function salmon(parent:T.Object3D){
  const root=new T.Group(),fish=new T.Group();parent.add(root);root.add(fish);
  root.visible=false;
  const mat=(color:number)=>new T.MeshStandardMaterial({color,metalness:.24,roughness:.36});
  const coral=mat(0xfc705d),silver=mat(0xc9ded7),navy=mat(0x113349),gold=mat(0xfdb535);
  function oval(p:T.Group,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number){
    const obj=new T.Mesh(new T.SphereGeometry(1,20,12),m);p.add(obj);obj.position.set(x,y,z);obj.scale.set(w,h,d);return obj;
  }
  const skin=new T.SphereGeometry(1,32,20),attr=skin.getAttribute('position'),colors=[];
  for(let i=0;i<attr.count;i++){
    const y=attr.getY(i),x=attr.getX(i),c=new T.Color(y>.54?0x155567:y>.21?0x4b989f:y>-.04?0xfe8473:y>-.23?0xf8af9e:0xe2f5e8);
    colors.push(c.r,c.g,c.b);
    attr.setXYZ(i,x*.415+.394,y*.152*(1+x*.32),attr.getZ(i)*.092*(1+x*.24));
  }
  skin.setAttribute('color',new T.Float32BufferAttribute(colors,3));skin.computeVertexNormals();
  fish.add(new T.Mesh(skin,new T.MeshStandardMaterial({vertexColors:true,metalness:.27,roughness:.41})));
  oval(fish,silver,.701,.004,0,.147,.121,.094);
  oval(fish,navy,.785,-.034,0,.069,.011,.072).rotation.z=.12;
  oval(fish,silver,.768,-.057,0,.081,.028,.067);
  for(const s of [-1,1]){
    oval(fish,coral,-.079,s*.058,0,.138,.049,.023).rotation.z=-s*.55;
    oval(fish,gold,.744,.042,s*.086,.034,.034,.011);
    oval(fish,navy,.75,.042,s*.096,.021,.021,.01);
    oval(fish,silver,.756,.051,s*.104,.007,.007,.005);
    oval(fish,coral,.515,-.055,s*.091,.11,.034,.016).rotation.z=.32;
    oval(fish,navy,.634,0,s*.089,.009,.084,.008).rotation.z=.23;
    for(let i=0;i<12;i++){
      const x=.15+i*.035,y=.053+.023*Math.sin(i*4);
      const z=.092*(1+.24*(x-.394)/.415)*Math.sqrt(Math.max(0,1-((x-.394)/.415)**2-(y/.152)**2));
      oval(fish,navy,x,y,s*z,.009,.007,.005);
    }
  }
  oval(fish,navy,.315,.147,0,.118,.051,.017).rotation.z=-.39;
  oval(fish,coral,.244,-.13,0,.082,.03,.013).rotation.z=.47;
  oval(root,navy,.023,0,0,.081,.094,.077);
  for(let j=0;j<3;j++)oval(root,silver,j*.035-.013,.017,.047,.016,.069,.034);
  for(const s of [-1,1]){
    for(let j=0;j<3;j++)for(let i=0;i<9;i++){
      const x=.225+i*.036+(j%2)*.018,y=.016-j*.035;
      const z=.092*(1+.24*(x-.394)/.415)*Math.sqrt(Math.max(0,1-((x-.394)/.415)**2-(y/.152)**2));
      oval(fish,j===0?gold:silver,x,y,s*(z+.002),.011,.005,.004).rotation.z=.4;
    }
    for(let i=0;i<4;i++)oval(fish,navy,-.072-i*.021,s*(.05+i*.011),s*.022,.021,.006,.004).rotation.z=-s*.54;
    oval(fish,coral,.594,-.021,s*.094,.01,.059,.007).rotation.z=.44;
  }
  pixels(fish,.005,[],'salmon');pixels(root,.006,[],'grip');
  return {root,swing(age:number,first:boolean,small=false){
    root.visible=age>=0&&age<melee.duration;
    if(!root.visible)return;
    const smooth=T.MathUtils.smootherstep;
    const cut=smooth(age,.044,.209),recover=smooth(age,.235,.48);
    const drop=1-smooth(age,0,.052)+recover,arc=Math.sin(cut*Math.PI);
    root.scale.setScalar(first?.79:small?.63:1);
    root.position.set(first?.422-.53*cut:-.37+.55*cut,first?-.21+.15*arc-.59*drop:(small?.32:1.06)+.14*arc,
      first?-.62-.073*arc:.36+.32*arc);
    root.rotation.set(0,first?2.23+.58*cut:-.46-cut*2.12,.51-cut*.86+recover*.78,'YXZ');
    fish.rotation.z=-.19*Math.sin(age*26);fish.rotation.x=.31*Math.sin(age*16);
  }};
}
export function salmonView(renderer:T.WebGLRenderer){
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(68,1,.01,5),model=salmon(scene);
  const sleeve=new T.Mesh(new T.CylinderGeometry(.067,.101,1,12),new T.MeshStandardMaterial({color:0x29223e}));
  const cuff=new T.Mesh(new T.CylinderGeometry(.078,.079,.038,16),new T.MeshStandardMaterial({color:0xffb450}));
  scene.add(sleeve,cuff);
  const elbow=new V(.32,-.59,-.26),up=new V(0,1,0);
  const light=new T.DirectionalLight(0xffecd1,2.5);light.position.set(2,4,2);
  scene.add(light,new T.HemisphereLight(0xe0ffff,0x957acc,2));
  return (age:number,aspect:number)=>{
    cam.aspect=aspect;cam.updateProjectionMatrix();model.swing(age,true);
    const axis=model.root.position.clone().sub(elbow);
    sleeve.position.copy(elbow).addScaledVector(axis,.5);
    cuff.position.copy(model.root.position).addScaledVector(axis,-.14);
    sleeve.scale.y=axis.length();sleeve.quaternion.setFromUnitVectors(up,axis.normalize());
    cuff.quaternion.copy(sleeve.quaternion);
    renderer.clearDepth();renderer.render(scene,cam);
  };
}
