// One short burst of filtered noise per layer, all local and non-musical.
export function weaponAudio(){
  let ctx:AudioContext,noise:AudioBuffer,out:GainNode;
  function unlock(){
    if(!window.AudioContext)return;
    if(!ctx){
      ctx=new AudioContext();
      out=ctx.createGain();out.gain.value=.38;out.connect(ctx.destination);
      noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
      const data=noise.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    }
    if(ctx.state==='suspended')void ctx.resume();
  }
  function layer(delay:number,duration:number,hz:number,vol:number,q=.65){
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),env=ctx.createGain();
    source.buffer=noise;
    const t=ctx.currentTime+delay;
    filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=q;
    env.gain.setValueAtTime(0,t);
    env.gain.linearRampToValueAtTime(vol,t+.0015);
    env.gain.exponentialRampToValueAtTime(.0001,t+duration);
    source.connect(filter).connect(env).connect(out);
    source.start(t,Math.random()*(1-duration),duration);
  }
  function action(){
    if(!ctx)return;
    layer(0,.08,2340,.25,3);
    layer(.021,.09,710,.27);
  }
  function shot(scoped:boolean,triple=false){
    if(!ctx)return;
    if(triple){
      layer(0,.105,2400,.88);
      layer(.004,.26,452,1.9);
      layer(.013,.55,96,3.45);
      layer(.062,.71,231,.89);
      layer(.151,.79,610,.43);
      layer(.36,.085,1420,.21,3);
      return;
    }
    const v=scoped?1.28:1;
    layer(0,.082,3300,.66*v);
    layer(.002,.19,720+Math.random()*90,1.35*v);
    layer(.004,scoped?.56:.27,scoped?107:155,2.85*v);
    layer(.047,.13,3900,.16,3);
    layer(.083,scoped?.87:.39,680,.34*v);
    layer(.15,scoped?.74:.43,310,.28*v);
  }
  function rocket(impact=false){
    if(!ctx)return;
    layer(0,.49,impact?82:154,3.6);
    layer(.01,.27,impact?410:1350,1.35);
    layer(.05,.66,impact?204:590,.9);
  }
  return {unlock,action,shot,rocket};
}
