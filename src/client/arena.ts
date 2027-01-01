export const halfX = 54, halfZ = 36;
export const arenaPeriod=60;
export type Kind = 'floor'|'wall'|'quay'|'deck'|'plant'|'pier'|'bridge'|'step'|'cabin'|'cargo'|'ledge'|'rim'|'bumper'|'gantry'|'rail';
export type Solid = {kind:Kind,x:number,z:number,w:number,d:number,base:number,top:number,team:number};
export const solids: Solid[] = [];
export const pads: {x:number,z:number,tx:number,tz:number,height:number}[] = [];
export const spawns = [{x:-21.45,y:6.4,z:9.15}, {x:21.45,y:6.4,z:-9.15}];
function block(kind:Kind,x:number,z:number,w:number,d:number,top:number,base=0,team=0){
  solids.push({ kind,x,z,w,d,top,base,team });
}
block('floor',0,0,halfX*2,halfZ*2,0,-1);
block('bridge',0,0,5,19,5.1,4.15);
block('rail',0,0,5,2.2,11.4,10.4);
for (const s of [1,-1]) {
  // Rotational symmetry. Positive side index starts at the west quay.
  const part = (k:Kind,x:number,z:number,w:number,d:number,t:number,b=0) =>
    block(k,x*s,z*s,w,d,t,b,s);
  part('quay',-25,0,10,32,6.4);
  part('cabin',-26.8,3.3,6.4,5,10.2,6.4);
  part('cargo',-21.5,3.8,2.6,2.5,8.1,6.4);
  part('cargo',-27,-11.2,4.2,2.6,8.35,6.4);
  part('ledge',-21.5,-2,3,2.7,7.45,6.4);
  part('pier',0,-6.65,4.4,2.1,4.15);
  part('gantry',-2,0,1,2.2,10.4,5.1);
  part('deck',0,-13.5,11,8,5.1);
  part('cabin',1.9,-15,6.6,4.6,8.5,5.1);
  part('cargo',-3,-14.6,2.6,2.6,6.8,5.1);
  part('ledge',-4.8,-10.15,1.4,1.3,6.1,5.1);
  part('plant',-13,0,6,5,3.6);
  part('ledge',-8.65,0,2.7,3.6,4.2);
  part('cargo',-12,3.85,3.6,2.7,1.8);
  part('cargo',-7,13.8,3.4,2.6,2.65);
  part('cargo',-10.1,14,2.8,2.6,1.5);
  part('cargo',-20,-18.7,4,2.8,2.6);
  part('cargo',-23.4,-18.7,2.8,2.8,1.3);
  part('cargo',-7.8,-5,2.8,2.8,2);
  // Three stair runs per side. Each tread is also the collision surface.
  function stair(x:number,z:number,alongX:boolean,n:number,h:number,width:number){
    for(let i=0;i<n;i++){
      const run=(i+.5)*.5;
      part('step',x+(alongX?run:0),z+(alongX?0:run),alongX?.5:width,alongX?width:.5,h*(i+1)/n);
    }
  }
  stair(-18,1.5,false,26,6.4,4);
  part('step',-18,15.25,4,1.5,6.4);
  stair(-15.5,-12,true,20,5.1,3.6);
  stair(-13,-9,false,13,3.6,3.6);
  // Padded takeoffs have clear corridors, including headroom at the destination.
  pads.push({x:-7.7*s,z:6.4*s,tx:0,tz:2.5*s,height:5.1},
            {x:-16.65*s,z:-5.8*s,tx:-22*s,tz:-7*s,height:6.4},
            {x:-10.8*s,z:18.8*s,tx:-2*s,tz:15*s,height:8.5});
  part('wall',-halfX+.25,0,.5,halfZ*2,1.25);
  part('wall',0,-halfZ+.25,halfX*2,.5,1.25);
  part('bumper',-halfX-.25,0,.5,halfZ*2+1,60,-2);
  part('bumper',0,-halfZ-.25,halfX*2+1,.5,60,-2);
}

export type Arena='faro'|'caldera';
function outskirts(id:Arena){
  const hell=id==='caldera';
  for(const s of [-1,1]){
    const put=(k:Kind,x:number,z:number,w:number,d:number,h:number,b=0)=>block(k,x*s,z*s,w,d,h,b,s);
    // Continue the original quays across an open underpass to the outer towers.
    const crossing=hell?-1:0;
    put('bridge',-34.5,crossing,9,4,6.4,5.55);
    put('deck',-44,0,10,12,6.4);
    put('cabin',-47,1,4,5,hell?11.2:10,6.4);
    put('cargo',-41,-4,3,2.5,8.1,6.4);
    put('bridge',-43,13,4,14,6.4,5.55);
    put('pier',-43,13,3,2,5.55);
    put('deck',-43,24,10,8,6.4);
    put('plant',-46,26,4,4,9.6,6.4);
    put('cargo',-40,22,3,3,8.1,6.4);
    put('bridge',-33,25,10,4,6.4,5.55);
    put('deck',-24,26,8,8,6.4);
    put('cargo',-25,28,4,3,8.2,6.4);
    put('bridge',-24,19,4,6,6.4,5.55);
    // A lower path in the opposite corner climbs back to the high route.
    put('plant',-43,-24,11,9,hell?5.6:4.8);
    put('ledge',-43,-17.5,6,4,3.5);
    put('cargo',-43,-14,4,3,1.75);
    put('cargo',-47,-26,3,3,hell?7.4:6.6,hell?5.6:4.8);
    put('cargo',-35,-27,4,5,2.2);
    put('plant',-30,-21,4,6,4.1);
    put('cargo',-35,-10,4,4,2.3);
    put('cargo',-49,13,4,6,3.7);
    put('plant',-32,18,5,4,3.25);
    put('cargo',-37,6,3,3,1.65);
    // Two staggered terraces flank the north and south armor stations.
    put('deck',0,28,10,8,4.5);
    put('cabin',2,30,5,4,8,4.5);
    put('bridge',-12.5,27,15,3.6,4.5,3.7);
    put('pier',-12,27,2,3.5,3.7);
    put('cargo',-18,27,3.6,3.4,6.4,4.5);
    put('plant',16,26,7,6,hell?5:3.7);
    put('cargo',11,26,3,4,1.9);
    put('cargo',23,29,4,4,2.4);
    put('cargo',29,27,4,5,4.4);
    put('cargo',-9,31,4,3,2.2);
    if(hell)for(let i=0;i<18;i++)put('step',.5,15.25+i*.5,3.5,.5,(i+1)*.25);
    else put('bridge',2.7,20.75,3,6.5,5.1,4.25);
    pads.push({x:-34*s,z:11*s,tx:-43*s,tz:3*s,height:6.4},
      {x:-34*s,z:-17*s,tx:-42*s,tz:-23*s,height:hell?5.6:4.8},
      {x:-15*s,z:21*s,tx:-23*s,tz:25*s,height:6.4},
      {x:8*s,z:21*s,tx:0,tz:26*s,height:4.5});
  }
}
const faro={blocks:solids.slice(),pads:pads.slice()};
// Keep the exported arrays stable for physics and switch both at a round boundary.
export function chooseArena(id:Arena){
  solids.splice(0,solids.length,...faro.blocks);
  pads.splice(0,pads.length,...faro.pads);
  if(id==='faro')return outskirts(id);
  solids.length=pads.length=0;
  solids.push(...faro.blocks.filter(b=>['floor','bumper','wall','rim'].includes(b.kind)));
  block('bridge',0,0,10,9,4.5,3.65);
  for(const s of [-1,1]){
    const put=(k:Kind,x:number,z:number,w:number,d:number,h:number,b=0)=>block(k,x*s,z*s,w,d,h,b,s);
    put('quay',-25,0,10,32,6.4);
    put('gantry',-26,4,4,4,11);
    put('ledge',-22,-6,4,5,8.1);
    put('deck',-12,-13.5,11,8,5);
    put('gantry',-15,-15,3,3,9);
    put('ledge',-8,-16,3,3,6.65);
    put('bridge',-3.25,-12,6.5,3.6,5,4.2);
    put('pier',-3,-2.6,2,2,3.65);
    put('gantry',-3,-2.6,1.9,1.9,8.4,4.5);
    put('plant',-11,-3.3,4,5,2.65);
    put('ledge',-15,-4,4,3,1.55);
    put('plant',-11,12,4,5,3.25);
    put('ledge',-7.5,12,3,4,1.6);
    put('cargo',-6,6.9,2.5,3,2.25);
    for(let i=0;i<18;i++)put('step',0,13.25-i*.5,4,.5,.25*(i+1));
    for(let i=0;i<26;i++)put('step',-18,2.75+i*.5,4,.5,6.4*(i+1)/26);
    for(let i=0;i<20;i++)put('step',-6.25+i*.5,-16,.5,3,5-i*.25);
    pads.push({x:-15*s,z:.3*s,tx:-22*s,tz:1*s,height:6.4},
      {x:-8*s,z:-7.5*s,tx:-10*s,tz:-12*s,height:5},
      {x:-8*s,z:2.6*s,tx:-2*s,tz:1.1*s,height:4.5});
  }
  outskirts(id);
}
chooseArena('faro');
