import assert from 'node:assert/strict';
import {Box3} from 'three';
import {pads,solids} from '../src/client/arena.ts';
import {tide,phase} from '../src/client/tide.ts';
assert.equal(phase(59.99).to,0);
assert.equal(phase(60).to,1);
assert.equal(phase(120).to,2);
assert.equal(phase(300).to,0);
import {createPlayer,move,tick,over,height} from '../src/client/motion.ts';
const boxes=solids.map(()=>new Box3());
const a=tide('faro',solids,boxes),b=tide('faro',solids,boxes);
assert.equal(tide('caldera',solids,boxes).parts.length,0);
const initial=structuredClone(b.blocks);
const stay={x:0,z:0,jump:false,dash:false};
for(let n=0;n<=5;n++){
  const t=60*n;
  a.update(t);
  for(const {i} of a.parts){
    const s=a.blocks[i];
    const p={...createPlayer(),x:s.x,z:s.z,y:s.top,ground:true};
    a.update(t,p);
    for(let j=1;j<=100;j++){
      a.update(t+j/10,p);
      assert.ok(Math.abs(p.y-s.top)<.001&&Math.abs(p.x-s.x)<.001);
      assert.equal(a.walls[i].max.y,s.top);
      assert.ok(!a.blocks.some(w=>w.top>p.y+.001&&w.base<p.y+height&&over(p,w)),JSON.stringify(s));
    }
    a.update(t);
  }
  a.update(t+10);
  for(const pad of pads){
    for(let k=0;k<=16;k++){
      const r=k===16?0:1.24;
      const p={...createPlayer(),x:pad.x+r*Math.cos(k*Math.PI/8),z:pad.z+r*Math.sin(k*Math.PI/8),y:0};
      for(let i=0;i<195;i++)move(p,stay,a.blocks);
      assert.ok(p.ground&&Math.abs(p.y-pad.height)<.01,JSON.stringify({n,pad,k,y:p.y}));
    }
  }
}
assert.deepEqual(b.blocks,initial);
console.log('Faro 07',a.parts.length,'plataformas, 5 transiciones y rutas de salto OK');
