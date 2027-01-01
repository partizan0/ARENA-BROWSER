import assert from 'node:assert/strict';
import {Vector3 as V, Ray} from 'three';
import {hitZones,trace,tracking,track} from '../src/client/hitbox.ts';
for(const hero of ['anarcogato','tocon']){
  const p=tracking(),pos=new V(8,3,-2);
  const fire=(x,y,ride=false)=>{
    const ray=new Ray(pos.clone().add(new V(x,y,-5)),new V(0,0,1));
    const hit=trace(ray,hitZones(hero,pos,p,1,ride));
    return !isFinite(hit.distance)?'miss':hit.head?'head':'body';
  };
  assert.equal(fire(0,1.62),'head');
  assert.equal(fire(0,1.86),'miss');
  assert.equal(fire(.39,1.2),'body');
  assert.equal(fire(.32,.55),'miss');
  assert.equal(fire(0,.24),'miss');
  assert.equal(fire(.153,.08),'body');
  assert.equal(fire(.153,.43),'body');
  assert.equal(fire(0,.99),'body');
  assert.equal(fire(0,1.745),hero==='tocon'?'miss':'head');
  p.yaw=Math.PI/2;
  assert.equal(fire(0,1.56),'head');
  p.yaw=0;p.frame.ground=false;
  assert.equal(fire(.153,.08),'miss');
  assert.equal(fire(0,.46,true),'body');
  p.frame.dash=true;
  assert.equal(fire(-.29,1.52),'head');
  track(p,{...p.frame,dash:false,ground:true,speed:10},0,new V(-1.17,0,0),.117,1);
  assert.equal(fire(.37,.08),'body');
  assert.equal(fire(.153,.08),'miss');
}
console.log('OK: head, decorations, limbs, gaps, jump, ride, dash, lateral stride and rotation.');
