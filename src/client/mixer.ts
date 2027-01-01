let master:GainNode|undefined,music:GainNode|undefined;
let level=1,songLevel=.7;

export function setVolume(key:string,value:number){
  const gain=Math.max(0,Math.min(1,value/100));
  if(key==='volume')level=gain;
  else if(key==='music')songLevel=gain;
  else return;
  const node=key==='volume'?master:music;
  if(node)node.gain.setTargetAtTime(gain,node.context.currentTime,.012);
}
export function output(context:AudioContext,song=false){
  if(!master){
    master=context.createGain();master.gain.value=level;
    master.connect(context.destination);
    music=context.createGain();music.gain.value=songLevel;
    music.connect(master);
  }
  return song?music!:master;
}
