import * as T from 'three';
const pi=Math.PI;
export function studioLight(scene:T.Scene){
  const sun=new T.DirectionalLight(0xffdbaf,3.15);sun.position.set(-4,6,-3);
  const rim=new T.DirectionalLight(0x8bcfff,3.9);rim.position.set(4,2,1);
  scene.add(sun,rim,new T.HemisphereLight(0xffefe2,0x514574,.8));
}

// Short, jagged flame with a hot core. Rotated independently per shot.
export function blast(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
  const ctx=canvas.getContext('2d')!;ctx.scale(.25,.25);ctx.translate(128,128);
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
  map.magFilter=T.NearestFilter;map.minFilter=T.NearestFilter;map.generateMipmaps=false;
  return new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}));
}
