import * as T from 'three';

// Each rigid section has its own pixel grid, in its pivot's coordinates.
// Only exposed square faces are uploaded. Motors, hands and magazines retain their pivots.
const material=new T.ShaderMaterial({
  vertexShader:`
    attribute vec4 paint;
    varying vec3 pigment,grid;
    varying float kind;
    void main(){
      vec3 N=normalize(normalMatrix*normal);
      float sun=dot(N,normalize(vec3(-.53,.85,.62)));
      float rim=max(0.,dot(N,normalize(vec3(.92,.41,-.15))));
      float shine=max(0.,dot(N,normalize(vec3(-.36,.5,1.))));
      float light=.68+.52*sun;
      light=floor(light*6.+.5)/6.;
      kind=paint.a*3.;
      vec3 tone=paint.rgb*light+vec3(.037,.026,.092)*(1.-sun);
      tone+=vec3(.05,.24,.30)*floor(rim*rim*5.)*.2;
      tone+=vec3(.15,.12,.085)*step(.91,shine);
      if(kind>2.5)tone+=vec3(.35,.37,.42)*(step(.96,shine)+.47*step(.86,rim));
      pigment=abs(kind-1.)<.1?paint.rgb:tone;
      grid=position*.5;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader:`
    varying vec3 pigment,grid;
    varying float kind;
    void main(){
      vec3 p=floor(grid+.501);
      vec3 q=fract(p*.1031);
      q+=dot(q,q.zyx+33.33);
      float grain=fract((q.x+q.y)*q.z);
      vec3 c=pigment;
      if(abs(kind-1.)>.1){
        c*=1.+.06*step(.88,grain)-.11*step(grain,.09);
        if(abs(kind-2.)<.1)c*=.92+.18*step(.0,sin(1.4*p.y+.77*sin(p.z*.18+p.x*.3)));
        if(kind>2.5)c+=.14*step(.983,grain);
      }
      gl_FragColor=vec4(floor(c*32.+.5)/32.,1.);
    }`
});
const stride=1024,sheet=stride*stride,center=512*(1+stride+sheet);
const steps=[1,-1,stride,-stride,sheet,-sheet];
const cache=new Map<string,T.BufferGeometry>();
// Raised enamel motifs, centred on the selected face of the model.
export function inlay(parent:T.Object3D,pattern:string[],palette:number[],size:number,
  x:number,y:number,z:number,plane:'front'|'left'|'back'|'top'='front'){
  const tiles=new T.Group();
  parent.add(tiles);
  const paints=palette.map(color=>new T.MeshBasicMaterial({color}));
  const block=new T.BoxGeometry(.8,.8,.8);
  pattern.forEach((row,i)=>{
    for(let j=0;j<row.length;j++){
      const paint=paints[Number(row[j])-1];if(!paint)continue;
      const u=j-Math.floor(row.length/2),v=Math.floor(pattern.length/2)-i;
      const tile=new T.Mesh(block,paint);
      if(plane==='left')tile.position.set(0,v,u);
      else if(plane==='top')tile.position.set(u,0,-v);
      else tile.position.set(plane==='back'?-u:u,v,0);
      tiles.add(tile);
    }
  });
  pixels(tiles,1);
  tiles.position.set(x,y,z);tiles.scale.setScalar(size);
}
export function pixels(group:T.Object3D,unit:number,keep:T.Object3D[]=[],key=''){
  const meshes=group.children.filter((m):m is T.Mesh=>m instanceof T.Mesh&&m.geometry instanceof T.BufferGeometry&&
    !Array.isArray(m.material)&&m.material.color&&!m.material.transparent&&m.material!==material&&!keep.includes(m));
  if(!meshes.length)return;
  let geo=key?cache.get(key):undefined;
  if(!geo){
    geo=bake(meshes,unit);
    if(key)cache.set(key,geo);
  }
  for(const m of meshes)group.remove(m);
  const skin=new T.Mesh(geo,material);
  skin.name='Pixel relief';skin.scale.setScalar(unit*.5);group.add(skin);
  return skin;
}
function bake(meshes:T.Mesh[],unit:number){
  const field=new Map<number,number>();
  const a=new T.Vector3(),b=a.clone(),c=a.clone(),mat=new T.Matrix4();
  const cross=new T.Vector3(),edge=new T.Vector3();
  let color=0,face=0;
  function stamp(x:number,y:number,z:number){
    const i=Math.round(x),j=Math.round(y),k=Math.round(z);
    field.set(center+i+stride*j+sheet*k,face);
  }
  // Sweep the longest edges in sub-voxel increments, then fill between them.
  function triangle(){
    const bx=b.x-a.x,by=b.y-a.y,bz=b.z-a.z,cx=c.x-a.x,cy=c.y-a.y,cz=c.z-a.z;
    const dx=c.x-b.x,dy=c.y-b.y,dz=c.z-b.z;
    const rows=Math.ceil(Math.max(Math.abs(bx),Math.abs(by),Math.abs(bz),Math.abs(cx),Math.abs(cy),Math.abs(cz))*1.42)||1;
    const cols=Math.max(Math.abs(dx),Math.abs(dy),Math.abs(dz))*1.42;
    for(let r=0;r<=rows;r++){
      const v=r/rows,n=Math.ceil(cols*v)||1;
      const x=a.x+bx*v,y=a.y+by*v,z=a.z+bz*v;
      for(let j=0;j<=n;j++){
        const u=v*j/n;stamp(x+dx*u,y+dy*u,z+dz*u);
      }
    }
  }
  for(const mesh of meshes){
    mesh.updateMatrix();
    mat.makeScale(1/unit,1/unit,1/unit).multiply(mesh.matrix);
    const g=mesh.geometry,idx=g.index,pos=g.attributes.position;
    const m=mesh.material as T.MeshStandardMaterial;
    const base=m.color.clone();
    if(m.name==='wood')base.multiply(new T.Color(0xc76e43));
    if(m.name==='cloth')base.multiplyScalar(.72);
    const flag=m instanceof T.MeshBasicMaterial?1:m.name==='wood'?2:m.metalness>.3?3:0;
    color=base.getHex()+flag*0x1000000;
    const read=(v:T.Vector3,i:number)=>v.fromBufferAttribute(pos,idx?idx.getX(i):i).applyMatrix4(mat);
    for(let i=0;i<(idx?.count??pos.count);i+=3){
      read(a,i);read(b,i+1);read(c,i+2);
      if(g.attributes.color)color=new T.Color().fromBufferAttribute(g.attributes.color,idx?idx.getX(i):i).getHex();
      cross.subVectors(b,a).cross(edge.subVectors(c,a)).normalize();
      if(cross.lengthSq()===0)continue;
      const packed=Math.round(cross.x*7)+7+16*(Math.round(cross.y*7)+7+16*(Math.round(cross.z*7)+7));
      face=color+67108864*packed;
      triangle();
    }
  }
  // Project the occupied volume from six sides. Sealed interior layers never draw.
  let xmin=512,ymin=512,zmin=512,xmax=-512,ymax=-512,zmax=-512;
  for(const id of field.keys()){
    const x=(id&1023)-512,y=((id>>10)&1023)-512,z=(id>>20)-512;
    xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);
    ymin=Math.min(ymin,y);ymax=Math.max(ymax,y);
    zmin=Math.min(zmin,z);zmax=Math.max(zmax,z);
  }
  const w=xmax-xmin+3,h=ymax-ymin+3,d=zmax-zmin+3,area=w*h;
  const occupied=new Uint8Array(area*d);
  const base=xmin-1+w*(ymin-1)+area*(zmin-1);
  for(const id of field.keys()){
    occupied[(id&1023)-512+(((id>>10)&1023)-512)*w+((id>>20)-512)*area-base]=1;
  }
  function scan(start:number,delta:number){
    for(let j=start;occupied[j]!==1&&j>=0&&j<occupied.length;j+=delta){
      occupied[j]=2;
      if(delta===1&&j%w===w-1||delta===-1&&j%w===0||
        delta===w&&j%area>=area-w||delta===-w&&j%area<w)break;
    }
  }
  for(let z=0;z<d;z++){
    for(let y=0;y<h;y++){const i=z*area+w*y;scan(i,1);scan(i+w-1,-1)}
    for(let x=0;x<w;x++){const i=z*area+x;scan(i,w);scan(i+area-w,-w)}
  }
  for(let i=0;i<area;i++){scan(i,area);scan(i+(d-1)*area,-area)}
  const stride3=[1,w,area],sides=[1,-1,w,-w,area,-area];
  const mask=new Uint8Array(occupied.length);
  let count=0;
  for(const id of field.keys()){
    const x=(id&1023)-512,y=((id>>10)&1023)-512,z=(id>>20)-512;
    const k=x+w*y+area*z-base;
    for(let f=0;f<6;f++){
      const adj=k+sides[f];
      if(occupied[adj]===1)continue;
      if(occupied[adj]===2||sides.some(s=>occupied[adj+s]===2)){mask[k]|=1<<f;count++}
    }
  }
  const positions=new Int16Array(count*12),paint=new Uint8ClampedArray(count*16),normals=new Int8Array(count*12);
  const indices=new Uint32Array(count*6);
  let faces=0;
  const corners=[0,1,1,0],heights=[0,0,1,1];
  const p=[0,0,0],n=[0,0,0],coord=[0,0,0];
  // Combine contiguous coplanar pixels into strips. The shader restores their grain.
  for(const [id,code] of field){
    const x=(id&1023)-512,y=((id>>10)&1023)-512,z=(id>>20)-512;
    const k=x+w*y+area*z-base;
    if(!mask[k])continue;
    const flag=(code>>>24)&3;
    const packed=Math.floor(code/67108864);
    const nx=(packed&15)-7,ny=((packed>>4)&15)-7,nz=(packed>>8)-7;
    p[0]=x;p[1]=y;p[2]=z;
    for(let f=0;f<6;f++){
      const bit=1<<f;
      if(!(mask[k]&bit))continue;
      const dir=f>>1,u=(dir+1)%3,v=(dir+2)%3,sign=f%2?-1:1;
      const du=stride3[u],dv=stride3[v],su=steps[2*u],sv=steps[2*v];
      let width=1,height=1;
      while((mask[k+du*width]&bit)&&field.get(id+su*width)===code)width++;
      more:while(mask[k+dv*height]&bit){
        for(let j=0;j<width;j++)if(!(mask[k+dv*height+du*j]&bit)||field.get(id+sv*height+su*j)!==code)break more;
        height++;
      }
      for(let j=0;j<height;j++)for(let i=0;i<width;i++)mask[k+j*dv+i*du]&=~bit;
      n[0]=nx;n[1]=ny;n[2]=nz;
      if(n[dir]*sign<0){n[0]*=-1;n[1]*=-1;n[2]*=-1}
      n[dir]+=sign*2;
      coord[dir]=2*p[dir]+sign;
      for(let j=0;j<4;j++){
        coord[u]=2*p[u]-1+2*width*(sign>0?corners[j]:1-corners[j]);
        coord[v]=2*p[v]-1+2*height*heights[j];
        const i=faces*4+j;
        for(let m=0;m<3;m++){positions[i*3+m]=coord[m];normals[i*3+m]=n[m]*13}
        paint[i*4]=code>>16&255;paint[i*4+1]=code>>8&255;paint[i*4+2]=code&255;paint[i*4+3]=flag*85;
      }
      const j=faces*6,i=faces*4;
      indices[j]=i;indices[j+1]=i+1;indices[j+2]=i+2;
      indices[j+3]=i;indices[j+4]=i+2;indices[j+5]=i+3;
      faces++;
    }
  }
  const g=new T.BufferGeometry();
  g.setIndex(new T.BufferAttribute(indices.slice(0,faces*6),1));
  g.setAttribute('position',new T.BufferAttribute(positions.slice(0,faces*12),3));
  g.setAttribute('normal',new T.BufferAttribute(normals.slice(0,faces*12),3,true));
  g.setAttribute('paint',new T.BufferAttribute(new Uint8Array(paint.buffer.slice(0,faces*16)),4,true));
  return g;
}
