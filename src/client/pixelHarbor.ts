import * as T from 'three';
import {pads,type Solid} from './arena.ts';
import {phase,duration,period,type tide} from './tide.ts';

function art(w:number,h:number,paint:(ctx:CanvasRenderingContext2D)=>void){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  paint(canvas.getContext('2d')!);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  map.magFilter=map.minFilter=T.NearestFilter;map.generateMipmaps=false;
  return map;
}
function skyline(){
  let seed=707;
  const rand=(n:number)=>Math.floor(((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)*n);
  return art(2048,512,c=>{
    const rect=(color:string,x:number,y:number,w:number,h:number)=>{
      c.fillStyle=color;c.fillRect(Math.floor(x),Math.floor(y),w,h);
    };
    const sky=c.createLinearGradient(0,75,0,276);
    ['#24155e','#6236bf','#bc42c0','#ff577e','#ffab55','#ffe77d'].forEach((s,i)=>sky.addColorStop(i/5,s));
    c.fillStyle=sky;c.fillRect(0,0,2048,512);
    for(let i=0;i<610;i++){
      const x=rand(2048),y=rand(202);
      rect('#ffdbce',x,y,1,1);
      if(i%8===0){rect('#fffdd5',x-1,y,3,1);rect('#fffdd5',x,y-2,1,5)}
    }
    for(let i=0;i<64;i++){
      const x=rand(2048),y=128+rand(105);
      for(let j=0;j<6;j++){
        const width=22+rand(54),start=x+rand(52);
        rect('#ff93be',start,y-j*3,width,3);rect('#cf4fae',start,y-j*3+2,width,2);
      }
    }
    for(const x of [174,1198]){
      for(let y=-53;y<=53;y++){
        if(y>0&&y%9<y/13)continue;
        const r=Math.floor(Math.sqrt(53*53-y*y));
        rect(y< -18?'#ffffca':y<8?'#ffe862':y<30?'#ffb738':'#ff7458',x-r,197+y,2*r,1);
      }
    }
    for(let k=0;k<3;k++){
      for(let x=0;x<2048;x+=3){
        const y=237+k*16+Math.sin(x*.029+k*4)*11+Math.cos(x*.085)*5+Math.cos(x*.012)*14;
        rect(['#a447ac','#753498','#4c287b'][k],x,y,3,128);
      }
    }
    for(let i=0;i<220;i++){
      const x=rand(2048),h=rand(66)+17,w=rand(18)+5,y=299-h;
      rect('#302263',x,y,w,h);rect('#261951',x+2,y-4,w-4,5);
      if(i%5===0){rect('#291652',x+3,y-19,1,17);rect('#fff898',x+3,y-20,2,2)}
      for(let j=2;j<h;j+=4)for(let n=1;n<w-1;n+=3)
        if(rand(3)===1)rect(i%2?'#ff798b':'#3fe4fb',x+n,y+j,2,2);
    }
    rect('#231653',0,294,2048,218);
    for(let i=0;i<2600;i++)rect(i%2?'#5645be':'#1fa4d5',rand(2048),294+rand(215),rand(18)+2,1);
  });
}

export function pixelHarbor(scene:T.Scene,stage:ReturnType<typeof tide>){
  scene.background=new T.Color(0x24155e);
  scene.fog=new T.Fog(0x7547bf,55,148);
  scene.add(new T.HemisphereLight(0xffeaff,0x9e87ff,2.1));
  const key=new T.DirectionalLight(0xffe1a9,2.1);key.position.set(-12,40,20);scene.add(key);
  const skies=[0xffffff,0xffb78c,0x77cfff,0xff904a,0xb58aff].map(n=>new T.Color(n));
  const sky=new T.Mesh(new T.CylinderGeometry(165,165,260,128,1,true),
    new T.MeshBasicMaterial({map:skyline(),side:T.BackSide,fog:false,depthWrite:false}));
  sky.rotation.y=Math.PI*.5;sky.position.y=14;sky.renderOrder=-5;scene.add(sky);
  const palette=[
    [0x32ffe2,0xff4478,0xffbc36,0x7252ff],
    [0xffd145,0xff3567,0x57f6ff,0xfe7445],
    [0x63ffff,0x7684ff,0xb8ff59,0x159bff],
    [0xffad38,0xf953da,0xfff75a,0xff3958],
    [0xc484ff,0x56ffc8,0xff6acc,0x635fff]
  ].map(set=>set.map(n=>new T.Color(n).convertLinearToSRGB()));
  const colors=palette[0].map(c=>c.clone());
  const material=new T.ShaderMaterial({
    uniforms:{palette:{value:colors},clock:{value:0},warning:{value:false}},
    vertexShader:`
      attribute vec3 dims;
      attribute vec3 style;
      flat varying vec3 kind;varying vec3 world;
      varying vec2 p,size;
      varying float light,up;
      void main(){
        vec4 wp=modelMatrix*instanceMatrix*vec4(position,1.);
        world=wp.xyz;kind=style;up=normal.y;
        light=normal.y>.5?1.:normal.y<-.5?.23:abs(normal.x)>.5?.63:.8;
        size=abs(normal.y)>.5?dims.xz:abs(normal.x)>.5?dims.zy:dims.xy;
        p=uv*size;
        gl_Position=projectionMatrix*viewMatrix*wp;
      }`,
    fragmentShader:`
      uniform vec3 palette[4];uniform float clock;uniform bool warning;
      flat varying vec3 kind;varying vec3 world;varying vec2 p,size;varying float light,up;
      void main(){
        vec3 ink=vec3(.073,.06,.195),tint=palette[int(kind.x+.5)];
        vec2 cell=floor(p*12.)/12.;
        vec2 edge=min(p,size-p);
        float d=min(edge.x,edge.y);
        vec3 col;
        if(up>.5){
          vec2 grid=mod(cell,2.);
          float f=min(grid.x,grid.y);
          col=mix(vec3(.20,.18,.385),tint,kind.y==1.?.07:.28);
          if(mod(floor(cell.x/2.)+floor(cell.y/2.),2.)<1.)col*=.91;
          if(f<.03)col*=.66;
          if(max(grid.x,grid.y)<.18)col+=.15;
          if(d<.22)col=tint;
          if(d<.075)col=ink;
          if(kind.y==2.)col=d<.095?tint:vec3(.29,.24,.49);
        }else{
          float top=size.y-p.y;
          col=mix(ink,tint,.25)*light;
          vec2 tile=mod(cell,vec2(2.,1.5));
          if(tile.x<.09||tile.y<.09)col=ink;
          if(tile.x>.21&&tile.x<1.73&&tile.y>.32&&tile.y<1.18){
            col=mix(ink,tint,.4)*light;
            if(kind.y==3.)col=tile.y>.68?vec3(.98,.76,.29):vec3(.99,.39,.46);
            if(kind.y==4.&&mod(cell.x+cell.y,1.)<.28)col=tint*.83;
          }
          if(edge.x<.19)col=ink;
          if(edge.x>.19&&edge.x<.29)col=tint*.82;
          if(top<.43)col=ink;
          if(top<.24)col=tint*light;
          if(top<.082)col=min(vec3(1.),tint+.4);
          if(kind.z>.5&&top>.46&&top<.82)
            col=mod(cell.x+cell.y+floor(clock*5.)*.1,1.)<.49?palette[2]:ink;
          if(up<-.5)col=ink;
        }
        if(kind.z>.5&&d<.22&&d>.07&&warning)
          col=mix(col,vec3(1.,.95,.55),.5+.5*sin(clock*6.28318));
        float fog=smoothstep(38.,126.,distance(world,cameraPosition))*.66;
        gl_FragColor=vec4(mix(col,vec3(.43,.23,.69),fog),1.);
      }`
  });
  const geometry=new T.BoxGeometry(),count=stage.blocks.length;
  const dims=new T.InstancedBufferAttribute(new Float32Array(count*3),3);
  const style=new T.InstancedBufferAttribute(new Float32Array(count*3),3);
  geometry.setAttribute('dims',dims);geometry.setAttribute('style',style);
  const city=new T.InstancedMesh(geometry,material,count),matrix=new T.Matrix4();
  city.frustumCulled=false;scene.add(city);
  const moving=new Set(stage.parts.map(p=>p.i));
  function place(b:Solid,i:number){
    const h=Math.max(.001,b.top-b.base);
    dims.setXYZ(i,b.w,h,b.d);
    matrix.makeScale(b.w,h,b.d).setPosition(b.x,b.base+h*.5,b.z);city.setMatrixAt(i,matrix);
  }
  stage.blocks.forEach((b,i)=>{
    if(b.kind==='bumper'){city.setMatrixAt(i,matrix.makeScale(0,0,0));return}
    const accent=b.kind==='cargo'?2:b.kind==='floor'||b.kind==='plant'?3:b.team<0?1:0;
    style.setXYZ(i,accent,b.kind==='floor'?1:b.kind==='step'?2:b.kind==='cabin'?3:b.kind==='cargo'?4:0,Number(moving.has(i)));
    place(b,i);
  });
  const voxels:{x:number,y:number,z:number,w:number,h:number,d:number,color:number}[]=[];
  const cube=(x:number,y:number,z:number,w:number,h:number,d:number,color:number)=>voxels.push({x,y,z,w,h,d,color});
  const beacons:T.Group[]=[];
  for(const s of [-1,1]){
    const x=54*s,z=-45*s;
    for(let i=0;i<23;i++){
      const w=11-Math.floor(i/5);
      cube(x,i+.5,z,w,1,w,Math.floor(i/4)%2?0xff406c:0xffefc4);
    }
    cube(x,23,z,11,1,11,0x231751);cube(x,26,z,6,5,6,0xfff678);
    for(const a of [-1,1])for(const b of [-1,1])cube(x+a*3,26,z+b*3,.65,5,.65,0x2b1954);
    for(let i=0;i<5;i++)cube(x,29+i,z,10-i*2,1,10-i*2,0xfc356b);
    const lamp=new T.Group();lamp.position.set(x,26,z);scene.add(lamp);beacons.push(lamp);
    const beam=new T.Mesh(new T.ConeGeometry(5,57,5,1,true).rotateZ(Math.PI/2),new T.MeshBasicMaterial({
      color:0xfffe82,transparent:true,opacity:.18,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));
    beam.position.x=28;lamp.add(beam);
    for(let i=0;i<28;i++){
      const y=4+(i*37%15),xx=i*5-68;
      cube(xx,y*.5,s*52,4,y,5,0x342674);
      for(let j=1;j<y-1;j+=2)cube(xx,j,s*49.45,2,.51,.12,i%2?0x4ffbe6:0xff855c);
    }
  }
  const decor=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),voxels.length);
  voxels.forEach(({x,y,z,w,h,d,color},i)=>{
    decor.setMatrixAt(i,matrix.makeScale(w,h,d).setPosition(x,y,z));decor.setColorAt(i,new T.Color(color));
  });scene.add(decor);
  const arrows=art(32,32,c=>{
    c.fillStyle='#120f30';c.fillRect(0,0,32,32);
    c.strokeStyle='#fff64a';c.lineWidth=2;c.strokeRect(2,2,28,28);
    c.fillStyle='#48ffdf';
    for(let k=0;k<3;k++)for(let j=-8;j<=8;j++)c.fillRect(15+j,5+6*k+Math.floor(Math.abs(j)/2),2,3);
  });
  const markers=pads.map(p=>{
    const arrow=new T.Mesh(new T.PlaneGeometry(2.5,2.5),new T.MeshBasicMaterial({map:arrows}));
    arrow.rotation.order='YXZ';arrow.rotation.set(-Math.PI/2,Math.atan2(p.x-p.tx,p.z-p.tz),0);
    arrow.position.set(p.x,.024,p.z);scene.add(arrow);
    const r=new T.Mesh(new T.RingGeometry(1.43,1.53,8),new T.MeshBasicMaterial({color:0x56ffe1,side:T.DoubleSide}));
    r.rotation.x=-Math.PI/2;r.position.copy(arrow.position);scene.add(r);return r;
  });
  let revision=-1;
  return (time:number)=>{
    const {from,to,age}=phase(time),blend=T.MathUtils.smootherstep(age,0,duration);
    colors.forEach((c,i)=>c.lerpColors(palette[from][i],palette[to][i],blend));
    sky.material.color.lerpColors(skies[from],skies[to],blend);
    material.uniforms.clock.value=time;
    material.uniforms.warning.value=age>=period-4;
    if(stage.revision!==revision){
      for(const {i} of stage.parts)place(stage.blocks[i],i);
      city.instanceMatrix.needsUpdate=dims.needsUpdate=true;
      revision=stage.revision;
    }
    for(const lamp of beacons)lamp.rotation.y=time*.51;
    for(const ring of markers){ring.position.y=.06+.42*(time*2.5%1);ring.scale.setScalar(1-.23*(time*2.5%1))}
  };
}
