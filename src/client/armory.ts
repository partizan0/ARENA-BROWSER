import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
const pi=Math.PI;
const textures=new Map<string,T.CanvasTexture>();
export function finish(kind:'wood'|'metal'|'cloth'){
  const existing=textures.get(kind);if(existing)return existing;
  const c=document.createElement('canvas');
  c.width=1024;c.height=512;
  const ctx=c.getContext('2d')!,img=ctx.createImageData(1024,512);
  let seed=237;
  const rnd=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  const noise=Array.from({length:2048},()=>rnd());
  for(let j=0;j<512;j++)for(let i=0;i<1024;i++){
    const index=(j*1024+i)*4,u=i/1024*pi*2,v=j/512*pi*2;
    const grain=2*rnd()-1;
    let r,g,b;
    if(kind==='wood'){
      const wave=v+.14*Math.sin(1.5*Math.sin(u)+v*3)+.028*Math.cos(3*u+v*5)+.02*Math.sin(6*u+v);
      const fiber=wave*19+.85*Math.sin(9*wave+Math.sin(2*u));
      const w= .98 + .105*Math.sin(6*wave)+.082*Math.sin(fiber)+.046*Math.sin(fiber*4.24)
        -.18*Math.pow(Math.abs(Math.cos(fiber*.5)),18)+.15*(noise[(Math.round(wave*215)+2048)%2048]-.5)+grain*.053;
      const curl=9*Math.sin(fiber*.34+Math.sin(3*u))+5*Math.sin(fiber*8);
      r=165*w+curl;g=89*w*w+curl;b=45*w*w+curl*.5;
    }else if(kind==='cloth'){
      const weave=166+grain*13+20*Math.cos((i+j)*1.38)+16*Math.sin((i-j)*1.52);
      r=g=b=weave;
    }else{
      r=g=b=193+grain*28+noise[j]*18+15*Math.sin(v*5+Math.sin(u*4))+10*Math.sin(11*u+v*14);
    }
    img.data.set([r,g,b,255],index);
  }
  ctx.putImageData(img,0,0);
  if(kind!=='cloth')for(let k=0;k<950;k++){
    const x=rnd()*1024,y=rnd()*512;
    ctx.strokeStyle=rnd()>.6?'#ffe7cd39':'#140c061c';
    ctx.lineWidth=.2+rnd();ctx.beginPath();ctx.moveTo(x,y);
    ctx.lineTo(x+rnd()*rnd()*51,y+(rnd()-.5)*(kind==='wood'?3:17));ctx.stroke();
  }
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  t.wrapS=t.wrapT=T.RepeatWrapping;
  textures.set(kind,t);
  return t;
}

const studios=new WeakMap<T.WebGLRenderer,T.Texture>();
export function studioLight(renderer:T.WebGLRenderer,scene:T.Scene){
  let texture=studios.get(renderer);
  if(!texture){
    const studio=new RoomEnvironment(),pmrem=new T.PMREMGenerator(renderer);
    texture=pmrem.fromScene(studio,.045).texture;
    studios.set(renderer,texture);studio.dispose();pmrem.dispose();
  }
  scene.environment=texture;scene.environmentIntensity=.81;
  const sun=new T.DirectionalLight(0xffdbaf,3.15);sun.position.set(-4,6,-3);
  const rim=new T.DirectionalLight(0x8bcfff,3.9);rim.position.set(4,2,1);
  scene.add(sun,rim,new T.HemisphereLight(0xffefe2,0x514574,.8));
}

// Short, jagged flame with a hot core. Rotated independently per shot.
export function blast(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d')!;ctx.translate(128,128);
  for(let layer=0;layer<3;layer++){
    ctx.fillStyle=['#ff5118ba','#ffac30','#fffbd2'][layer];
    ctx.beginPath();
    for(let i=0;i<36;i++){
      const a=i*pi/18+layer*.07,r=(i%2?26:72+42*Math.sin(i*31.4+i*2.12))*(1-layer*.24);
      ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);
    }
    ctx.closePath();ctx.fill();
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  return new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}));
}
