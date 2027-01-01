import type {Cue} from './presence.ts';
import {output} from './mixer.ts';
import type {Vector3,Camera} from 'three';
// One short burst of filtered noise per layer, all local and non-musical.
export function weaponAudio(){
  let ctx:AudioContext,noise:AudioBuffer,out:GainNode;
  let bus:AudioNode;
  function unlock(){
    if(!window.AudioContext)return;
    if(!ctx){
      ctx=new AudioContext();
      out=ctx.createGain();out.gain.value=.38;
      const limiter=ctx.createDynamicsCompressor();
      limiter.threshold.value=-10;limiter.ratio.value=6;limiter.attack.value=.002;
      out.connect(limiter).connect(output(ctx));bus=out;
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
    source.connect(filter).connect(env).connect(bus);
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
  function spatial(pos:Vector3,camera:Camera,play:()=>void,range=55){
    if(!ctx||ctx.state!=='running')return;
    const local=pos.clone().sub(camera.position).applyQuaternion(camera.quaternion.clone().invert());
    const distance=local.length();

    const balance=ctx.createStereoPanner(),gain=ctx.createGain(),air=ctx.createBiquadFilter();
    balance.pan.value=.91*local.x/Math.max(1,Math.hypot(local.x,local.z));
    gain.gain.value=.14+.86*Math.exp(-2.6*distance/range);
    air.type='lowpass';air.frequency.value=1300+(local.z>0?6100:14200)/(1+distance*.075);
    gain.connect(air).connect(balance).connect(out);
    bus=gain;
    try{play()}finally{bus=out}
  }
  // Short pitch sweeps give each action a recognizable attack and decay.
  function sweep(delay:number,length:number,start:number,end:number,volume:number,wave:OscillatorType='sine'){
    const osc=ctx.createOscillator(),env=ctx.createGain(),at=ctx.currentTime+delay;
    osc.type=wave;osc.frequency.setValueAtTime(start,at);osc.frequency.exponentialRampToValueAtTime(end,at+length);
    env.gain.setValueAtTime(0,at);env.gain.linearRampToValueAtTime(volume,at+.004);
    env.gain.exponentialRampToValueAtTime(.0001,at+length);
    osc.connect(env).connect(bus);osc.start(at);osc.stop(at+length);
  }
  function cue(name:Cue){
    if(!ctx)return;
    const jitter=.87+Math.random()*.26;
    switch(name){
      case 'step':layer(0,.105,174*jitter,.89);layer(.008,.075,1060*jitter,.41);layer(.049,.09,2820,.13);break;
      case 'jump':layer(0,.125,225,.82);layer(.025,.25,1290*jitter,.35);break;
      case 'land':layer(0,.26,109,1.86);layer(.012,.145,528,.88);layer(.044,.16,2100,.24);break;
      case 'salmon':sweep(0,.19,320,82,.47);layer(.02,.24,1380,1.02);layer(.063,.14,4510,.53);break;
      case 'slap':layer(0,.096,740,2.25);layer(.007,.125,3720,1.12);sweep(.003,.18,245,43,.95);
        for(let i=0;i<5;i++)sweep(.023*i,.087,650+i*170,1240+i*215,.24);break;
      case 'rush':sweep(0,.49,115,1680,.62,'triangle');layer(.055,.46,3600,.62);break;
      case 'cat':sweep(0,.18,1350,310,.38);sweep(.115,.33,470,1910,.44);layer(.16,.33,4120,.36,6);break;
      case 'guard':sweep(0,.25,150,590,.67);sweep(.052,.62,1300,1318,.24);layer(0,.39,2560,.6,5);break;
      case 'lower':sweep(0,.23,870,125,.36);layer(.017,.18,640,.52);break;
      case 'bomb':sweep(0,.15,498,95,.75);sweep(.036,.2,530,948,.26);layer(0,.13,1550,.65);break;
      case 'pop':sweep(0,.32,294,43,1.06);layer(.006,.52,220,2.45);layer(.019,.23,2400,1.05);break;
      case 'shock':for(let i=0;i<4;i++)sweep(i*.041,.096,1350,235,.25,'triangle');layer(0,.34,3350,.78);break;
      case 'dodge':layer(0,.27,301,1.36);layer(.06,.13,3420,.84);layer(.14,.11,917,1.1);break;
      case 'dash':sweep(0,.18,680,75,.52);layer(0,.22,338,1.5);layer(.034,.28,1840,.81);layer(.117,.22,685,.38);break;
      case 'pad':layer(0,.38,108,2);layer(.016,.48,870,.9);layer(.12,.31,2740,.36);break;
      case 'climb':sweep(.028,.32,336,1330,.29,'triangle');layer(0,.26,2700,.48,3);layer(.08,.26,1680,.44,4);break;
      case 'mount':sweep(0,.21,153,365,.62,'triangle');sweep(.115,.28,301,128,.44);layer(0,.23,513,1.3,5);layer(.076,.24,780,.88,6);break;
      case 'wing':layer(0,.21,395,.62);layer(.068,.14,1360,.22);break;
      case 'scope':layer(0,.049,3210,.46,2);layer(.032,.084,1060,.36);break;
      case 'hook':sweep(0,.26,130,792,.55,'triangle');layer(0,.31,476,1,2);layer(.08,.36,1415,.52);break;
      case 'claw':sweep(.015,.19,1400,213,.37,'triangle');layer(0,.19,1750,.71);layer(.038,.12,4480,.36);layer(.058,.15,376,.85);break;
      case 'ram':layer(0,.36,111,2.2);layer(.013,.18,1210,1);break;
      case 'reload':action();layer(.032,.12,456,.67,2);break;
      case 'pickup':layer(0,.16,2450,.56,7);layer(.074,.22,3230,.47,6);break;
      case 'catch':layer(0,.16,227,1.25);layer(.016,.148,966,.72);break;
      case 'hit':layer(0,.095,3250,.46,3);layer(.013,.076,730,.56);break;
      case 'hurt':layer(0,.25,126,1.66);layer(.01,.09,1200,.51);break;
    }
  }
  function accent(level:number){
    if(!ctx)return;
    if(level===1){
      sweep(.002,.33,2260,2030,.31);sweep(.012,.2,3630,3220,.19);
      layer(0,.082,5870,.97,3);layer(.004,.115,825,.98);
      layer(.009,.33,2670,1.85,42);layer(.013,.205,4210,1.29,36);
    }else{
      sweep(0,.43,210,42,1.06);
      for(let i=0;i<level;i++){
        sweep(.064*i,.21,280+i*159,176+i*127,.56,'triangle');
        layer(.064*i,.08,1800+i*370,.74);
      }
      sweep(.064*level,.48,level*195,level===4?1780:level*178,.47);
      layer(0,.37,92,2.4);layer(.013,.31,510,.85);
      layer(.02,.39,level*557,.86,4);
      for(let i=1;i<level;i++)layer(.039*i,.106,1780+i*310,.46);
    }
  }
  function damage(hero:string,amount:number){
    if(!ctx)return;
    cue('hurt');
    sweep(0,.27,171,48,.54+Math.min(amount,10)*.039);
    if(hero==='cadete'){layer(0,.26,3730,.94,9);sweep(.014,.149,1400,425,.32,'triangle')}
    else if(hero==='tocon'){layer(.016,.31,328,1.23);layer(.05,.16,670,.84)}
    else {layer(.014,.168,1970,.82);layer(.035,.126,3920,.62,7)}
  }
  function bow(){
    if(!ctx)return;
    layer(0,.047,4860,.82,1.5);layer(.002,.145,285,1.58,1.7);
    layer(.009,.132,1630,.72,4);layer(.018,.19,720,.66,8);
    layer(.087,.17,3080,.21);layer(.235,.064,1070,.52,1.4);
    layer(.252,.042,3600,.38,2.2);
  }
  return {get context(){return ctx},unlock,accent,damage,action,shot,rocket,spatial,cue,bow};
}
