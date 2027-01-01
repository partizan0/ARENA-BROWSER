import * as T from 'three';
import {solids,pads,halfX,halfZ} from './arena.ts';
import {flood,submerged,waveAge} from './lava.ts';

export function caldera(scene:T.Scene,panels:T.Box3[]){
  const pi=Math.PI,tau=2*pi;
  let seed=909;
  const random=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  const time={value:0};
  scene.fog=new T.FogExp2(0xa53427,.0125);
  const sun=new T.DirectionalLight(0xffce92,2.33);
  sun.position.set(-24,44,-20);sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-68,right:68,top:64,bottom:-64,near:1,far:160});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00032;
  scene.add(sun,new T.HemisphereLight(0xffb7cb,0xfc5523,1.62));
  const sky=new T.Mesh(new T.SphereGeometry(300,48,24),new T.ShaderMaterial({
    side:T.BackSide,uniforms:{t:time},
    vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 v; uniform float t;
    float hash(vec2 p){return fract(sin(dot(p,vec2(41.,173.)))*1758.73);}
    float n(vec2 p){vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);}
    void main(){
      vec3 d=normalize(v);vec2 uv=d.xz/(abs(d.y)+.18)*2.+vec2(t*.021,0.);
      float cloud=.56*n(uv)+.26*n(uv*2.5)+.13*n(uv*5.)+.05*n(uv*11.);
      vec3 col=mix(vec3(1.4,.21,.023),vec3(.045,.009,.067),smoothstep(-.06,.66,d.y+cloud*.28));
      col+=vec3(.67,.068,.008)*smoothstep(.43,.77,cloud);
      float r=length(d-normalize(vec3(.87,.28,-.52)));
      col+=vec3(1.,.43,.053)*(.61*exp(-9.*r)+2.*exp(-110.*abs(r-.112)));
      col=mix(vec3(.052,.006,.023),col,smoothstep(.102,.112,r));
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`
  }));scene.add(sky);
  const stone=0x52485d,night=0x252135,trim=0xb77947,edge=0xf59b45,red=0xff4814;
  const cube=new T.BoxGeometry(),spire=new T.ConeGeometry(1,1,7),pillar=new T.CylinderGeometry(.85,1,1,7);
  const plain=new T.MeshLambertMaterial(),glow=new T.MeshBasicMaterial();
  const batches=new Map<string,{geo:T.BufferGeometry,mat:T.Material,items:T.Matrix4[],colors:number[]}>();
  const dummy=new T.Object3D();
  function put(geo:T.BufferGeometry,c:number,x:number,y:number,z:number,w:number,h:number,d:number,lit=false,ry=0,rz=0){
    const mat=lit?glow:plain,key=geo.uuid+mat.uuid;
    if(!batches.has(key))batches.set(key,{geo,mat,items:[],colors:[]});
    const b=batches.get(key)!;
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,ry,rz);dummy.updateMatrix();
    b.items.push(dummy.matrix.clone());b.colors.push(c);
  }
  function box(c:number,x:number,y:number,z:number,w:number,h:number,d:number,lit=false){
    put(cube,c,x,y,z,w,h,d,lit);
    if(Math.abs(x)<55&&Math.abs(z)<37)panels.push(new T.Box3(new T.Vector3(x-w/2,y-h/2,z-d/2),new T.Vector3(x+w/2,y+h/2,z+d/2)));
  }
  // Interlocking basalt slabs and inlaid incandescent joints.
  for(let i=0;i<36;i++)for(let j=0;j<24;j++){
    const x=-52.5+i*3,z=-34.5+j*3;
    box([0x625162,0x695869,0x76606a,0x685364][Math.floor(random()*4)],x,-.082,z,2.978,.164,2.975);
    if(random()<.13)box(red,x,-.022,z+1.5,2.96,.035,.025,true);
  }
  box(night,0,-.33,0,108,.55,72);
  for(const b of solids){
    const {x,z,w,d,top:h,base,kind}=b;
    if(kind==='bumper'||kind==='floor')continue;
    const y=(base+h)/2,H=h-base;
    if(kind==='step'){
      box(stone,x,y,z,w,H,d);
      box(trim,x,h-.049,z,w+.008,.09,d+.008);
      continue;
    }
    const tall=kind==='gantry'||kind==='pier',small=kind==='rim'||kind==='wall';
    box(tall?night:stone,x,y,z,w,H,d);
    box(tall?trim:0x90747a,x,h-.097,z,w+.075,.196,d+.075);
    box(night,x,h-.273,z,w+.112,.16,d+.112);
    box(small?red:edge,x,h-.203,z,w+.124,.043,d+.124,true);
    box(night,x,base+.15,z,w+.05,.29,d+.05);
    if(w>=3&&d>=3){
      for(const s of [-1,1]){
        box(trim,x+s*(w/2-.24),h+.004,z,.046,.009,d-.43);
        box(trim,x,h+.004,z+s*(d/2-.24),w-.43,.009,.046);
      }
      const cols=Math.ceil(w/2.5),rows=Math.ceil(d/2.5);
      for(let i=1;i<cols;i++)box(stone,x-w/2+i*w/cols,h+.003,z,.018,.006,d-.54);
      for(let i=1;i<rows;i++)box(stone,x,h+.003,z-d/2+i*d/rows,w-.54,.006,.018);
      if(w>5&&d>5){
        for(let k=0;k<8;k++)put(cube,trim,x+1.41*Math.sin(k*pi/4),h+.009,z+1.41*Math.cos(k*pi/4),1.17,.012,.062,false,k*pi/4);
        put(cube,trim,x,h+.01,z,1.41,.018,1.41,false,pi/4);
        put(cube,night,x,h+.022,z,1.13,.017,1.13,false,pi/4);
        put(cube,edge,x,h+.034,z,.64,.016,.64,true,pi/4);
      }
    }
    if(small||H<1)continue;
    for(const s of [-1,1]){
      for(const u of [-1,1]){
        box(trim,x+s*(w/2-.09),y,z+u*(d/2-.09),.242,H-.3,.242);
      }
      for(const axis of [0,1]){
        const length=axis?d:w,count=Math.max(1,Math.round(length/3));
        for(let k=0;k<count;k++){
          const off=length*((k+.5)/count-.5),a=axis?x+s*w/2:x+off,bz=axis?z+off:z+s*d/2;
          const panel=(col:number,ww:number,hh:number,depth:number,lit=false)=>box(col,a,y,bz,axis?depth:ww,hh,axis?ww:depth,lit);
          panel(night,length/count*.69,H*.72,.055);
          panel(tall?0x933338:0x3f344a,length/count*.57,H*.64,.067);
          panel(tall?0xff6b23:trim,.065,H*.45,.081,tall);
          if(H>2.1)put(cube,edge,a,y,bz,.43,.43,.095,true,axis?pi/2:0,pi/4);
        }
      }
    }
  }
  const rings:{ring:T.Mesh<T.TorusGeometry,T.MeshBasicMaterial>,pad:typeof pads[number],pulse:boolean}[]=[];
  for(const pad of pads){
    for(const r of [1.28,.99,.47]){
      const ring=new T.Mesh(new T.TorusGeometry(r,.045,8,42),new T.MeshBasicMaterial({color:r<1?0xffe48c:0xff5420}));
      ring.rotation.x=pi/2;ring.position.set(pad.x,.061,pad.z);scene.add(ring);
      rings.push({ring,pad,pulse:r===.99});
    }
    for(let i=0;i<8;i++)put(cube,edge,pad.x+1.13*Math.sin(i*pi/4),.025,pad.z+1.13*Math.cos(i*pi/4),.12,.045,.16,true,i*pi/4);
  }
  const surge=new T.Mesh(new T.PlaneGeometry(halfX*2,halfZ*2),new T.ShaderMaterial({
    uniforms:{t:time,age:{value:0},travel:{value:flood.travel},duration:{value:flood.duration}},
    vertexShader:`
      varying vec2 p,grid;
      void main(){
        p=position.xy;grid=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 p,grid;
      uniform float t,age,travel,duration;
      void main(){
        float local=age-travel*(1.-max(abs(grid.x),abs(grid.y)));
        if(local<0.||local>=duration)discard;
        vec2 flow=p*.96+sin(p.yx*.65+t*.73)+.21*sin(p*3.1-t);
        float crust=abs(sin(flow.x)*cos(flow.y)+.37*sin(flow.y*3.+flow.x+t)+.16*cos(flow.x*7.-t));
        float hot=exp(-crust*4.8);
        vec3 col=mix(vec3(.23,.008,.002),vec3(1.4,.13,.003),hot);
        col+=vec3(1.,.62,.08)*smoothstep(.68,1.,hot);
        float edge=1.-smoothstep(0.,.13,min(local,duration-local));
        gl_FragColor=vec4(mix(col,vec3(1.,.82,.29),edge),1.);
        #include <colorspace_fragment>
      }`
  }));
  surge.rotation.x=-pi/2;surge.position.y=flood.level;scene.add(surge);
  // A sea of lava outside the battlements.
  const lava=new T.Mesh(new T.PlaneGeometry(236,236),new T.ShaderMaterial({
    uniforms:{t:time},vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;uniform float t;
      void main(){vec2 v=p*.81+sin(p.yx*.56+t*.61);
      float h=abs(sin(v.x)*cos(v.y)+.39*sin(v.y*3.+v.x+t)+.17*cos(v.x*7.-t));
      gl_FragColor=vec4(mix(vec3(.34,.009,.003),vec3(1.8,.42,.015),exp(-h*4.)),1.);
      #include <colorspace_fragment>
    }`
  }));lava.rotation.x=-pi/2;lava.position.y=-2;scene.add(lava);
  for(let i=0;i<117;i++){
    const a=i*tau/117,r=76+random()*35,x=r*Math.cos(a),z=r*Math.sin(a),h=7+random()*31,w=2+random()*5;
    put(spire,0x351c32,x,h/2-6,z,w,h,w,false,a,.23*Math.sin(i));
    if(i%4===0){
      put(pillar,night,x,h*.39-3,z,2.8,h*.78,2.8);
      put(spire,night,x,h*.78+2,z,3.1,11,3.1);
      for(let j=0;j<6;j++)put(pillar,red,x,h*.78-4-j*1.6,z,2.62,.16,2.62,true);
    }
  }
  for(const s of [-1,1]){
    for(let j=-3;j<=3;j++){
      const x=j*10,z=46*s,h=11+4*Math.cos(j*pi);
      box(night,x,h*.5-3,z,2.7,h+2,2.7);
      put(spire,night,x,h+1,z,2.55,6,2.55);
      box(red,x,h-3,z,2.83,.26,2.83,true);
      if(j===3)continue;
      for(let k=0;k<23;k++){
        const f=k/22;
        put(cube,night,x+10*f,h-2-8*f*Math.cos(j*pi)-2*Math.sin(f*pi),z,.58,.23,.32);
      }
    }
  }
  for(const {geo,mat,items,colors} of batches.values()){
    const mesh=new T.InstancedMesh(geo,mat,items.length);
    items.forEach((m,i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(colors[i]))});
    mesh.castShadow=mesh.receiveShadow=mat===plain;scene.add(mesh);
  }
  // Horned giants with articulated arms and wings silhouetted against the fire.
  const demons:T.Group[]=[],limbs:{arm:T.Group,wing:T.Group,s:number,i:number}[]=[];
  const flesh=new T.MeshLambertMaterial({color:0x411226}),horn=new T.MeshLambertMaterial({color:0x211323});
  const blaze=new T.MeshBasicMaterial({color:0xffc039});
  const rock=new T.IcosahedronGeometry(1,1);
  function part(g:T.Group,geo:T.BufferGeometry,mat:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,r=0){
    const mesh=new T.Mesh(geo,mat);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.rotation.z=r;g.add(mesh);
  }
  const locations=[[63,-3],[-63,3],[63,22],[-63,-22],[6,43],[-6,-43]];
  locations.forEach(([x,z],i)=>{
    const demon=new T.Group();demon.position.set(x,2,z);demon.lookAt(0,2,0);demon.scale.setScalar(1.43);scene.add(demon);demons.push(demon);
    part(demon,rock,flesh,0,2,0,2.68,4,1.64);
    part(demon,rock,flesh,0,4,0,3.36,2,1.71);
    part(demon,rock,horn,0,6.38,.48,1.67,1.79,1.31);
    part(demon,rock,blaze,0,5.8,1.64,.65,.33,.18);
    for(const s of [-1,1]){
      part(demon,rock,blaze,s*.68,6.77,1.65,.51,.14,.15,s*.34);
      part(demon,pillar,horn,s*1.68,7.65,.35,.54,2.25,.57,-s*.74);
      part(demon,spire,horn,s*2.23,9.36,.35,.54,2.5,.52,s*.18);
      for(let j=0;j<3;j++)part(demon,rock,blaze,s*.84,4.42-j*.49,1.61,.73,.078,.12,s*.39);
      const arm=new T.Group(),wing=new T.Group();demon.add(arm,wing);
      arm.position.set(s*2.71,4.13,0);wing.position.set(s*1.5,3.7,-1.25);
      part(arm,rock,flesh,s*1.04,.72,0,1.04,2.09,1.04,-s*.94);
      part(arm,rock,horn,s*2.46,2.74,.1,.71,2.1,.8,-s*.22);
      for(let j=-1;j<=1;j++)part(arm,spire,horn,s*(2.85+j*.47),4.97,.22,.23,1.79,.19,-s*j*.34);
      const shape=new T.Shape();
      shape.moveTo(0,0);shape.lineTo(s*4,5.6);shape.lineTo(s*8.6,7.3);
      shape.quadraticCurveTo(s*6,3.4,s*9,-1.6);
      for(let j=3;j>0;j--)shape.quadraticCurveTo(s*(j*3-1.5),1.56,s*(j*3-3),-1.6);
      const membrane=new T.Mesh(new T.ShapeGeometry(shape),new T.MeshLambertMaterial({color:0x611328,side:T.DoubleSide}));
      wing.add(membrane);limbs.push({arm,wing,s,i});
    }
  });
  const flames=new T.InstancedMesh(new T.ConeGeometry(1,1,6,4).translate(0,.5,0),new T.MeshBasicMaterial(),locations.length*44);
  scene.add(flames);
  const tongues=Array.from({length:flames.count},(_,i)=>{
    const [x,z]=locations[Math.floor(i/44)],a=i*2.4,r=1+random()*4.8;
    flames.setColorAt(i,new T.Color([0xff3a08,0xff7812,0xffb627,0xff5020][i%4]));
    return {x:x+r*Math.cos(a),z:z+r*Math.sin(a),h:9+random()*7,w:.48+random()*1.1};
  });
  flames.frustumCulled=false;
  const sparks=new T.BufferGeometry();
  const pos=new Float32Array(1800);
  for(let j=0;j<pos.length;j++)pos[j]=(random()-.5)*80;
  sparks.setAttribute('position',new T.BufferAttribute(pos,3));
  const ash=new T.Points(sparks,new T.PointsMaterial({color:0xffb956,size:.069,transparent:true,opacity:.85}));
  ash.frustumCulled=false;scene.add(ash);
  return (t:number)=>{
    demons.forEach((d,i)=>{d.position.y=6.5+.78*Math.sin(t*2.8+i);d.rotation.z=.099*Math.sin(t*2+i)});
    for(const {arm,wing,s,i} of limbs){
      arm.rotation.z=s*(.2+.46*Math.sin(t*3.4+i+s));wing.rotation.y=s*(.55+.27*Math.sin(t*2.3+i));
    }
    tongues.forEach(({x,z,h,w},i)=>{
      dummy.position.set(x,-2,z);dummy.rotation.set(.13*Math.cos(t*4+i),i+t,.22*Math.sin(t*5+i));
      dummy.scale.set(w,h*(.9+.27*Math.sin(t*6+i)+.13*Math.cos(t*11+i)),w);dummy.updateMatrix();
      flames.setMatrixAt(i,dummy.matrix);
    });
    flames.instanceMatrix.needsUpdate=true;
    for(let j=1;j<pos.length;j+=3)pos[j]=(t*(1+j%7*.4)+j)%25;
    sparks.attributes.position.needsUpdate=true;
    time.value=t;
    const age=waveAge(t);
    surge.visible=age>=0&&age<flood.duration+flood.travel;
    surge.material.uniforms.age.value=age;
    for(const {ring,pad,pulse} of rings){
      const wet=surge.visible&&submerged(t,{x:pad.x,y:0,z:pad.z});
      ring.position.y=(wet?flood.level:0)+(pulse?.12+.19*(1+Math.sin(t*5)):.061);
      ring.material.color.setHex(wet?0x64ffef:ring.geometry.parameters.radius<1?0xffe48c:0xff5420);
    }
  };
}

