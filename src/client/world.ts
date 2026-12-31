import * as T from 'three';
import { solids, pads, type Solid } from './arena.ts';

const ivory=0xf5e6cd, sand=0xd3b996, stone=0xc4c1af, ink=0x233843, iron=0x46616a,
  sea=0x098790, rust=0xe55c29, gold=0xffb326, white=0xfff8e5, glass=0x17516a;
const tau=Math.PI*2;
export function makeWorld(scene:T.Scene,panels:T.Box3[]=[]){
  let seed=704;
  const rnd=()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
  const pick=(a:number[])=>a[Math.floor(rnd()*a.length)];
  const color=(s:number)=>s>0?sea:rust;
  scene.background=new T.Color(0x9adcf5);
  scene.fog=new T.FogExp2(0xb6dfeb,.009);
  const skyLight=new T.HemisphereLight(0xfffaff,0xc5dbe9,1.66);
  scene.add(skyLight);
  const sun=new T.DirectionalLight(0xffedcf,2.32);
  sun.position.set(-35,56,-29);
  sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-68,right:68,bottom:-63,top:63,near:1,far:160});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00028;sun.shadow.normalBias=.028;
  scene.add(sun);
  const skydome=new T.Mesh(new T.SphereGeometry(330,48,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 v;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
    void main(){
      vec3 d=normalize(v); float h=max(0.,d.y);
      vec3 c=mix(vec3(.94,.957,.88),vec3(.115,.58,.85),smoothstep(-.06,.33,h));
      c=mix(c,vec3(.025,.22,.57),smoothstep(.25,.92,h));
      vec2 p=d.xz/(h+.06)*1.7;
      float n=noise(p)*.54+noise(p*2.9)*.26+noise(p*6.)*.13+noise(p*14.)*.07;
      c=mix(c,vec3(1.,.985,.946),smoothstep(.53,.69,n)*smoothstep(.02,.16,h)*.86);
      c+=vec3(1.,.76,.48)*pow(max(dot(d,normalize(vec3(-35,56,-29))),0.),16.)*.6;
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
  }));
  skydome.renderOrder=-5;scene.add(skydome);
  function texture(w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void){
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    draw(canvas.getContext('2d')!);
    const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    return tex;
  }
  const paving=texture(1024,1024,c=>{
    c.fillStyle='#918778';c.fillRect(0,0,1024,1024);
    for(let j=0;j<4;j++)for(let i=0;i<4;i++){
      const x=i*256,y=j*256;
      c.fillStyle='hsl(36,20%,'+(76+rnd()*6)+'%)';c.fillRect(x+1,y+1,254,254);
      c.strokeStyle='#fff4dc';c.strokeRect(x+2,y+2,252,252);
      for(const a of [12,244])for(const b of [12,244]){
        c.fillStyle='#888479';c.fillRect(x+a,y+b,3,3);
      }
    }
    for(let i=0;i<72000;i++){
      c.fillStyle=rnd()>.5?'#66504219':'#ffffff30';
      c.fillRect(rnd()*1024,rnd()*1024,rnd()*4,1.6);
    }
  });
  paving.wrapS=paving.wrapT=T.RepeatWrapping;
  const shade=texture(128,128,c=>{
    for(let i=0;i<32;i++){c.fillStyle='rgba(35,24,17,.026)';c.fillRect(i,i,128-i*2,128-i*2);}
  });
  const unit=new T.BoxGeometry(), pipe=new T.CylinderGeometry(1,1,1,16),
    ball=new T.DodecahedronGeometry(1), rock=new T.IcosahedronGeometry(1), plane=new T.PlaneGeometry();
  const matte=new T.MeshLambertMaterial(), glow=new T.MeshBasicMaterial(),
    ao=new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false,opacity:.65}),
    tile=new T.MeshLambertMaterial({map:paving});
  const batches=new Map<string,{geo:T.BufferGeometry,mat:T.Material,matrices:T.Matrix4[],colors:number[],shadow:boolean}>();
  const node=new T.Object3D();
  function put(geo:T.BufferGeometry,mat:T.Material,col:number,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0,shadow=true){
    const key=geo.id+'-'+mat.uuid+'-'+shadow;
    if(!batches.has(key))batches.set(key,{geo,mat,matrices:[],colors:[],shadow});
    const b=batches.get(key)!;
    node.position.set(x,y,z);node.scale.set(w,h,d);node.rotation.set(rx,ry,rz);node.updateMatrix();
    b.matrices.push(node.matrix.clone());b.colors.push(col);
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,col:number,ry=0,mat:T.Material=matte){
    if(!ry&&Math.abs(x)<55&&Math.abs(z)<37&&y>=-1&&Math.max(w,h,d)>.15){
      panels.push(new T.Box3(new T.Vector3(x-w/2,y-h/2,z-d/2),new T.Vector3(x+w/2,y+h/2,z+d/2)));
    }
    put(unit,mat,col,x,y,z,w,h,d,0,ry,0,mat===matte && y>-2);
  }
  function cyl(x:number,y:number,z:number,r:number,h:number,col:number,rx=0,rz=0){
    put(pipe,matte,col,x,y,z,r,h,r,rx,0,rz);
  }
  function beam(a:number[],b:number[],r:number,col:number){
    const start=new T.Vector3(...a),end=new T.Vector3(...b);
    const dir=end.clone().sub(start),mid=start.lerp(end,.5);
    const angle=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.clone().normalize()));
    put(pipe,matte,col,mid.x,mid.y,mid.z,r,dir.length(),r,angle.x,angle.y,angle.z);
  }
  function occlude(x:number,y:number,z:number,w:number,d:number){
    put(plane,ao,0xffffff,x,y+.012,z,w+1.7,d+1.7,1,-Math.PI/2,0,0,false);
  }
  const tiled=new Map<string,T.PlaneGeometry>();
  function pave(x:number,y:number,z:number,w:number,d:number,col=0xffffff){
    const key=w+':'+d;
    if(!tiled.has(key)){
      const g=new T.PlaneGeometry(w,d),uv=g.attributes.uv;
      for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/8,uv.getY(i)*d/8);
      tiled.set(key,g);
    }
    put(tiled.get(key)!,tile,col,x,y+.003,z,1,1,1,-Math.PI/2,0,0,false);
  }
  const prints=new Map<string,T.Material>();
  function label(x:number,y:number,z:number,angle:number,txt:string,w:number,h:number,fg='#fff4cf',floor=false){
    const key=[txt,fg,w/h].join();
    if(!prints.has(key)){
      const map=texture(768,Math.max(64,Math.round(768*h/w)),c=>{
        c.font='1000 220px Arial';c.textBaseline='middle';c.textAlign='center';
        c.fillStyle=fg;c.scale(740/c.measureText(txt).width,c.canvas.height/188);
        c.fillText(txt,c.measureText(txt).width*.5+6,100);
      });
      prints.set(key,new T.MeshLambertMaterial({map,transparent:true,depthWrite:false,alphaTest:.2}));
    }
    put(plane,prints.get(key)!,0xffffff,x,y,z,w,h,1,floor?-Math.PI/2:0,floor?0:angle,floor?angle:0,false);
  }
  function shrub(x:number,y:number,z:number,r:number,flowers=false){
    for(let i=0;i<9;i++){
      const a=rnd()*tau,k=r*(.45+rnd()*.4);
      put(rock,matte,pick([0x326345,0x568237,0x829c32,0x427957]),x+Math.sin(a)*r*.64,y+r*rnd()*.52,z+Math.cos(a)*r*.57,k,k*.84,k,0,a,rnd());
    }
    if(flowers)for(let i=0;i<17;i++){
      const a=rnd()*tau;
      put(rock,matte,pick([0xff3675,0xed1064,0xfd7e8a,0xcc1875]),x+Math.cos(a)*r*.96,y+r*(.48+rnd()*.5),z+Math.sin(a)*r*.96,r*.3,r*.28,r*.31,0,a,rnd());
    }
  }
  function cypress(x:number,y:number,z:number,h:number){
    cyl(x,y+h*.23,z,h*.031,h*.46,0x644c34);
    for(let i=0;i<4;i++){
      const r=h*(.126-i*.019);
      put(ball,matte,[0x11493f,0x216049,0x427747,0x739546][i],x,y+h*(.37+.154*i),z,r,h*.24,r,0,i,.04);
    }
  }

  // Build architectural details in the local coordinates of each facade.
  function facade(b:Solid,side:number){
    const {kind,w,d,top,base,team}=b,h=top-base;
    const angle=side*Math.PI/2,normalX=Math.round(Math.sin(angle)),normalZ=Math.round(Math.cos(angle));
    const len=side%2?d:w, depth=(side%2?w:d)/2;
    const tint=color(team);
    function panel(u:number,v:number,width:number,height:number,col:number,thick=.04,out=0,mat:T.Material=matte){
      box(b.x+normalX*(depth+out)+normalZ*u,base+v,b.z+normalZ*(depth+out)-normalX*u,width,height,thick,col,angle,mat);
    }
    function text(u:number,v:number,txt:string,width:number,height:number,fg?:string){
      label(b.x+normalX*(depth+.083)+normalZ*u,base+v,b.z+normalZ*(depth+.083)-normalX*u,angle,txt,width,height,fg);
    }
    if(kind==='cargo'){
      panel(0,h/2,len-.16,h-.2,iron);
      for(let i=-len/2+.22;i<len/2-.15;i+=.26)panel(i,h/2,.12,h-.34,ink,.026,.026);
      for(const m of [-1,1]){
        panel(m*(len/2-.1),h/2,.17,h,stone,.085,.025);
        panel(0,h/2+m*(h/2-.083),len,.164,ink,.09,.02);
        panel(m*(len/2-.26),h-.18,.4,.22,gold,.04,.05);
      }
      panel(0,h*.54,1.12,.48,ivory,.04,.043);
      text(0,h*.54,'S / 07',.91,.29,'#273a40');
      return;
    }
    if(kind==='cabin'){
      panel(0,h/2,len-.12,h-.1,tint);
      panel(0,.26,len,.52,ink,.07);
      panel(0,h-.31,len,.38,ivory,.08);
      panel(0,h-.06,len,.12,ink,.09);
      if(len>6){
        const n=4;
        panel(.9,h-.96,len-2.12,1.14,ink,.055,.02);
        for(let j=0;j<n;j++){
          const u=.9+(j-(n-1)/2)*(len-2.12)/n;
          panel(u,h-.96,(len-2.12)/n-.075,.98,glass,.02,.052);
          panel(u,h-.69,(len-2.12)/n-.075,.28,0x4c95a4,.02,.063);
        }
        panel(.9,h-1.57,len-2,.085,white,.135,.04);
        text(-len/2+1,h*.59,team>0?'A':'B',1.36,1.65);
        text(-len/2+1,h*.28,'FARO   07',1.36,.22);
        for(let k=0;k<7;k++)panel(len/2-.88,.71+k*.085,1.24,.048,ink,.06,.02);
        text(.52,1.1,'CONTROL',1.72,.26);
      }else{
        panel(-.42,1.29,1.95,2.57,ink,.08);
        panel(-.42,1.21,1.72,2.39,iron,.02,.05);
        for(let k=0;k<8;k++)panel(-.42,.25+k*.245,1.68,.022,ink,.02,.064);
        panel(-.42,2.56,1.12,.074,0xffefc7,.07,.052,glow);
        text(1.23,1.8,'07',.91,.66);
        panel(1.23,1.31,.72,.06,gold);
      }
      return;
    }
    if(kind==='pier'){
      panel(0,h/2,len-.17,h-.18,iron);
      for(const m of [-1,1])panel(m*(len/2-.22),h/2,.2,h,ink,.09);
      panel(0,1,len,.4,gold,.06);
      return;
    }
    if(kind==='ledge'){
      panel(0,h-.22,len,.33,tint);
      panel(0,.23,len,.46,iron);
      if(h>2)for(let i=0;i<10;i++)panel(0,.74+i*.18,len-.46,.094,ink);
      return;
    }
    if(!['plant','deck','quay'].includes(kind))return;
    panel(0,.3,len,.6,0x857d6d);
    panel(0,.65,len,.08,ink);
    panel(0,h-.43,len,.72,tint);
    panel(0,h-.78,len,.06,ink);
    panel(0,h-.08,len,.16,white,.08);
    const bays=Math.max(1,Math.round(len/5));
    for(let j=0;j<bays;j++){
      const span=len/bays,u=(j+.5)*span-len/2;
      panel(u-span/2+.055,h/2,.1,h-.32,sand,.069);
      if(kind==='plant' || (j%3===0 && h>4)){
        const bottom=kind==='plant'?.79:.05,H=h-.97-bottom;
        panel(u,bottom+H/2,span-.65,H,ink,.06,.015);
        for(let k=0;k<Math.floor(H/.21);k++)panel(u,bottom+.105+k*.21,span-.86,.151,iron,.04,.044);
        panel(u,bottom+H-.05,span*.46,.084,0xffecae,.03,.059,glow);
        if(kind==='plant')panel(u,.45,span*.8,.114,gold,.064);
      }else{
        text(u,h*.54,team===1?'01':'02',Math.min(span*.54,2),1.45,'#827964');
        text(u,h*.54-1.09,'PUERTO',1.9,.29,'#827964');
      }
      for(const m of [-1,1])panel(u+m*(span/2-.24),h-.39,.24,.14,white,.08);
    }
  }
  for(const b of solids){
    const {kind,x,z,w,d,top:t,base:y,team:s}=b,H=t-y;
    if(kind==='bumper')continue;
    const tint=color(s);
    if(kind==='gantry'){
      box(x,7.75,0,1,5.3,2.2,ink);
      box(x,8.1,0,1.014,3.9,2.22,gold);
      for(const m of [1,-1]){
        box(x+.49*m,8.2,0,.05,3.48,1.54,iron);
        box(x+.525*m,8.2,0,.036,3.18,1.27,ink);
        for(const a of [-1,1])box(x+.55*m,8.2,a*.58,.03,3,.067,0x7cfbff,0,glow);
        label(x+.58*m,8.1,0,m*Math.PI/2,'07',.95,.78);
        box(x,5.71,1.103*m,.83,.69,.075,iron);
        box(x,9.8,1.128*m,.68,.16,.07,0xffed93,0,glow);
        for(let k=0;k<4;k++)box(x,6.46+k*.165,1.116*m,.78,.083,.078,ink);
      }
      occlude(x,y,z,w,d);
      continue;
    }
    if(kind==='rail'){
      box(0,10.9,0,w,1,d,ink);
      box(0,10.92,0,w+.014,.7,d+.014,gold);
      for(const m of [1,-1]){
        for(let k=-2;k<=2;k++)box(k,10.92,m*1.127,.12,.66,.05,iron);
        box(0,10.394,m*.8,2.42,.03,.13,0xcaffff,0,glow);
      }
      continue;
    }
    if(kind==='step'){
      box(x,t/2,z,w,t,d,sand);
      box(x,t-.1,z,w+.004,.19,d+.004,stone);
      const along=w<d;
      box(x-(along?s*(w/2-.06):0),t+.004,z-(along?0:s*(d/2-.06)),along?.065:w,.01,along?d:.065,ivory);
      for(const a of [-1,1])box(x+(along?0:a*(w/2-.15)),t+.01,z+(along?a*(d/2-.15):0),along?w:.17,.015,along?.17:d,gold);
      continue;
    }
    if(kind==='bridge'&&(x!==0||z!==0)){
      box(x,t-.18,z,w,.36,d,stone);
      box(x,y+(H-.36)/2,z,w-.08,H-.36,d-.08,ink);
      const long=w>d;
      for(const sign of [-1,1]){
        const dx=long?0:sign*(w/2-.11),dz=long?sign*(d/2-.11):0;
        box(x+dx,t-.33,z+dz,long?w:.23,.16,long?.23:d,gold);
        box(x+dx,t+.012,z+dz,long?w:.15,.018,long?.15:d,tint);
        for(let k=-(long?w:d)/2+.45;k<(long?w:d)/2;k+=1.15)
          box(x+dx+(long?k:0),t+.023,z+dz+(long?0:k),long?.49:.12,.009,long?.12:.49,white);
      }
      pave(x,t,z,w,d,0xa8bbc6);continue;
    }
    if(kind==='bridge'){
      box(x,t-.19,z,w,.38,d,stone);
      box(x,t-.64,z,w-.2,.52,d,ink);
      for(const m of [-1,1]){
        box(m*2.37,t-.51,0,.24,.47,d,gold);
        box(m*2.27,t+.009,0,.16,.01,d,white);
        cyl(m*1.72,4.43,0,.27,d,iron,Math.PI/2);
        for(let i=-9;i<=9;i++){
          box(m*2.39,t-.54,i,.21,.55,.08,iron);
          box(m*2,t+.012,i,.1,.025,.42,gold);
        }
      }
      pave(x,t,z,w,d,0xb2b5ac);
      label(0,t+.02,0,Math.PI/2,'07',3,2,'#ffefc6',true);
      continue;
    }
    if(kind==='rim'||kind==='wall'){
      box(x,y+H/2,z,w,H,d,ivory);
      box(x,t-.12,z,w+.02,.24,d+.02,iron);
      box(x,t-.28,z,w+.025,.066,d+.025,tint);
      for(let u=-Math.max(w,d)/2+.5;u<Math.max(w,d)/2;u+=2.5)
        box(x+(w>d?u:0),t-.52,z+(d>w?u:0),.54,1.04,.54,sand);
      continue;
    }
    box(x,y+H/2,z,w,H,d,kind==='cargo'?ink:kind==='floor'?sand:ivory);
    if(kind==='floor'||kind==='quay'||kind==='plant'||kind==='deck')pave(x,t,z,w,d);
    else if(kind!=='pier'){
      box(x,t-.066,z,w,.135,d,iron);
      for(let i=-w/2+.3;i<w/2;i+=.33)box(x+i,t+.006,z,.038,.013,d-.23,ink);
    }
    if(kind==='floor')continue;
    if(kind!=='pier')occlude(x,y,z,w,d);
    for(let i=0;i<4;i++)facade(b,i);
    if(kind==='plant'||kind==='quay'||kind==='deck'){
      for(let m of [-1,1]){
        box(x+m*(w/2-.2),t+.015,z,.14,.019,d-.24,tint);
        box(x,t+.014,z+m*(d/2-.2),w-.25,.013,.14,tint);
      }
    }
  }

  // Surface treatments stay flush with the collision mesh.
  for(const m of [1,-1]){
      box(0,.008,m*20.45,59,.014,.26,ink);
      box(m*19.51,.008,0,.22,.015,41,iron);
      for(let k=-29;k<=29;k++){
        box(k,.016,m*20.45,.05,.016,.28,stone);
      }
  }
  for(const s of [1,-1]){
    box(-20.45*s,6.425,0,.24,.012,31,ink);
    for(let k=-15;k<=15;k++)box(-20.45*s,6.435,k,.18,.012,.6,gold);
    label(-24*s,6.428,9.45*s,-s*Math.PI/2,'MUELLE    0'+(s===1?1:2),4.2,.72,'#465a57',true);
    label(-8*s,.02,-17.2*s,s===1?0:Math.PI,'FARO   /   07',5.4,.95,'#fff6d6',true);
    box(-9*s,.02,9.49*s,14,.018,.108,white);
    box(-4.2*s,.02,6.48*s,.14,.014,5.97,white);
    for(let i=0;i<9;i++){
      box(-5.2*s,.02,(.9*i-4)*s,.11,.025,.4,gold);
      box(-16.4*s,.02,(.9*i-8)*s,.095,.025,.5,white);
    }
    // Suspended service lines between the outboard masts.
    for(const z of [-17,17]){
      cyl(-55*s,7,z,.16,16,iron);
      cyl(-55*s,13.7,z,.24,1.8,white);
      box(-55*s,14.8,z,.84,.22,.6,ink);
    }
    for(let j=0;j<2;j++){
      const point=(k:number)=>[-55*s,14.8-j*.46-2.6*Math.sin(k*Math.PI/22),-17+k*34/22];
      for(let k=0;k<22;k++){
        beam(point(k),point(k+1),.031,ink);
        if(!j && k%2===0){
          const [x,y,z]=point(k);box(x,y-.29,z,.44,.58,.38,gold);
        }
      }
    }
    // Planters and trees grow on the outside of the retaining walls.
    for(let i=0;i<14;i++){
      const z=-15+i*2.25;
      if(i%4===0)cypress(-56.2*s,0,z,6+rnd()*5);
      shrub(-54.72*s,1.2,z,.93,true);
    }
    for(const x of [-25,-23,-21,-2,0,2,4,18,20,22,24,26]){
      const z=-37.1*s;
      shrub(x*s,1.12,z,1.25,x%3!==0);
      if(x===-23||x===2||x===20||x===26)cypress(x*s,0,z-1.8*s,7+rnd()*4);
    }
    // Perimeter quay supports.
    box(-55*s,-2,0,2,4,72,sand);
    box(0,-2,s*37.2,110,4,2.4,sand);
    label(-43*s,6.43,3*s,-s*Math.PI/2,'DIQUE   /   '+(s===1?'OESTE':'ESTE'),4.4,.66,'#29495b',true);
  }
  const rings:T.Mesh[]=[];
  const ringGeo=new T.TorusGeometry(1.09,.043,6,44);
  const ringMat=new T.MeshBasicMaterial({color:0x47faff,transparent:true,opacity:.78});
  for(const p of pads){
    const {x,z,tx,tz}=p,angle=Math.atan2(tx-x,tz-z);
    cyl(x,.035,z,1.49,.07,ink);
    cyl(x,.068,z,1.39,.03,gold);
    cyl(x,.092,z,1.23,.024,0x145164);
    for(let i=0;i<12;i++){
      const a=i*tau/12;
      box(x+1.32*Math.sin(a),.094,z+1.32*Math.cos(a),.22,.022,.17,ink,a);
    }
    for(let j=-1;j<=1;j++)for(const m of [-1,1]){
      const u=m*.264,v=j*.476;
      box(x+u*Math.cos(angle)+v*Math.sin(angle),.121,z-u*Math.sin(angle)+v*Math.cos(angle),.693,.035,.145,0x79ffff,angle+m*.56,glow);
    }
    const ring=new T.Mesh(ringGeo,ringMat);ring.rotation.x=-Math.PI/2;ring.position.set(x,.19,z);scene.add(ring);rings.push(ring);
  }
  // Sea and foam beyond the breakwater.
  const water=new T.Mesh(new T.PlaneGeometry(520,520),new T.MeshBasicMaterial({color:0x14b1c2}));
  water.rotation.x=-Math.PI/2;water.position.y=-3.9;scene.add(water);
  for(let i=0;i<1450;i++){
    const a=rnd()*tau,k=33+rnd()*95;
    box(Math.cos(a)*k,-3.82,Math.sin(a)*k,1+rnd()*4,.02,.075+rnd()*.16,pick([0x7ce6df,0xdafdf0,0x169cb5]),0,glow);
  }
  function island(x:number,z:number,r:number,h:number){
    for(let j=0;j<13;j++){
      const a=j*tau/13,rad=r*(.35+rnd()*.57);
      put(rock,matte,pick([0xaf917a,0x86786a,0xc2a78a,0xe8c5a3]),x+Math.cos(a)*rad,-4,z+Math.sin(a)*rad,r*.62,h*(.64+rnd()*.54),r*.59,.1,a,rnd()*.36,false);
    }
    put(ball,matte,0x75934a,x,h*.76-4,z,r,.28*h,r,.06,0,0,false);
  }
  for(let i=0;i<42;i++){
    const a=i*2.4,r=100+rnd()*56;
    put(rock,matte,pick([0x365475,0x375c72,0x52808e]),Math.cos(a)*r,-9,Math.sin(a)*r,20+rnd()*35,14+rnd()*32,24,0,a,.26,false);
  }
  // Red and ivory navigation lights on twin rocky headlands.
  for(const s of [1,-1]){
    const x=65*s,z=-48*s;
    island(x,z,12,10);
    cyl(x,6.8,z,5,4,ivory);
    cyl(x,8.83,z,5.3,.44,stone);
    put(new T.CylinderGeometry(2.35,3.62,16,28),matte,ivory,x,16.95,z,1,1,1);
    put(new T.CylinderGeometry(2.81,3.17,4.35,28),matte,0xef4726,x,17.67,z,1,1,1);
    for(const h of [13.3,22.1]){
      const rad=3.62-(h-8.95)*1.27/16;
      box(x-s*rad*.68,h,z+s*rad*.68,.88,1.64,.52,ink,-Math.PI/4);
    }
    cyl(x,24.84,z,3.46,.56,ink);cyl(x,25.21,z,3.25,.27,white);
    cyl(x,27,z,1.99,3.38,glass);cyl(x,27,z,2,1.02,0xffcf56);
    for(let j=0;j<16;j++){
      const a=j*tau/16;
      cyl(x+Math.cos(a)*3.18,25.87,z+Math.sin(a)*3.18,.057,1.28,ink);
      if(j%2===0)cyl(x+Math.cos(a)*2,27,z+Math.sin(a)*2,.132,3.6,iron);
    }
    cyl(x,26.52,z,3.25,.084,ink);cyl(x,28.69,z,2.48,.38,ink);
    put(new T.ConeGeometry(2.55,2.28,24),matte,0xe73c1d,x,30,z,1,1,1);
    cyl(x,32,z,.108,3.3,ink);
    for(let j=0;j<4;j++)cypress(x-6*s,3.9,z+j*1.8,5+rnd()*5);
    for(let j=0;j<3;j++){
      const X=(-48+j*23)*s,Z=(-56-9*j)*s;
      island(X,Z,14,11+j*3);
      for(let k=0;k<12;k++){
        const u=X+(rnd()-.5)*19,v=Z+(rnd()-.5)*12,h=7+rnd()*8+j*2;
        box(u,h*.5,v,4.45,h,4.6,pick([ivory,white,sand,0xeccca4]));
        box(u,h,v,4.56,.34,4.72,pick([rust,ivory,0xcb6841]));
        for(let f=0;f<3;f++)box(u-1.32+1.32*f,h-1.47,v+2.32*s,.68,1.44,.13,glass);
        if(k%3===0)cypress(u+2.5,h-5,v+3,7.5);
      }
    }
  }

  const blades:T.Group[]=[];
  const porcelain=new T.MeshLambertMaterial({color:white});
  for(const s of [1,-1])for(let j=0;j<3;j++){
    const x=s*(58+j*6),z=s*(-4+j*24),y=18+j*2;
    cyl(x,y/2-2,z,.62,y+4,white);
    cyl(x,0,z,.92,6,gold);
    const rotor=new T.Group();rotor.position.set(x-s*1.27,y,z);rotor.rotation.y=-s*Math.PI/2;
    box(x,y,z,3.35,1.25,1.27,white);
    for(let k=0;k<3;k++){
      const arm=new T.Mesh(new T.CylinderGeometry(.11,.53,10,6).translate(0,5,0),porcelain);
      arm.rotation.z=k*tau/3;rotor.add(arm);
    }
    rotor.add(new T.Mesh(ball,porcelain));scene.add(rotor);blades.push(rotor);
  }
  for(const b of batches.values()){
    const mesh=new T.InstancedMesh(b.geo,b.mat,b.matrices.length);
    b.matrices.forEach((matrix,i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(b.colors[i]));});
    mesh.castShadow=b.shadow;
    mesh.receiveShadow=!b.mat.transparent;
    scene.add(mesh);
  }
  batches.clear();
  const gulls=Array.from({length:13},()=>{
    const gull=new T.Group();
    for(const s of [-1,1]){
      const wing=new T.Mesh(new T.ConeGeometry(.139,.94,4).rotateZ(s*Math.PI/2).translate(-s*.42,0,0),porcelain);
      gull.add(wing);
    }
    scene.add(gull);return gull;
  });
  return (time:number)=>{
    blades.forEach((r,i)=>r.rotation.z=time*.47+i);
    rings.forEach((r,i)=>{
      const phase=(time*1.3+i*.2)%1;
      r.position.y=.17+phase*.36;
      r.scale.setScalar(1-phase*.21);
    });
    gulls.forEach((g,i)=>{
      const a=time*.105+i*.47,r=32+Math.sin(i*7)*14;
      g.position.set(Math.cos(a)*r,17+Math.sin(i*13)*4+Math.cos(a*3),Math.sin(a)*r);
      g.rotation.y=-a;g.children[0].rotation.z=Math.sin(time*4+i)*.32;g.children[1].rotation.z=-g.children[0].rotation.z;
    });
  };
}

