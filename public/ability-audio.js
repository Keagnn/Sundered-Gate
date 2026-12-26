// Shared combat and preview sound assets. Sources are decoded once per context.
export function makeSpellBuffers(ctx){
 let spellBuffers;


 spellBuffers={};
 for(const [kind,duration] of [['arcane',.18],['fire',.38],['fire_impact',.62],['impact',.46],['echo_cast',.28],['echo_impact',.38]]){
  spellBuffers[kind]=Array.from({length:3},(_,variant)=>{
   const rate=ctx.sampleRate,b=ctx.createBuffer(1,Math.ceil(rate*duration),rate),data=b.getChannelData(0);
   let phase=0,phase2=0,low=0,mid=0;
   for(let i=0;i<data.length;i++){
    const t=i/rate,u=t/duration,n=Math.random()*2-1;
    low+=.035*(n-low);mid+=.22*(n-mid);
    const attack=Math.min(1,t/.008),tail=Math.min(1,(duration-t)/.025);
    let v=0;
    if(kind==='arcane'){
     const hz=(920+variant*65)*Math.exp(-t*9)+210;phase+=2*Math.PI*hz/rate;phase2+=2*Math.PI*hz*1.51/rate;
     v=(Math.sin(phase)*.55+Math.sin(phase2)*.19+(n-mid)*.10)*Math.exp(-t*20);
    }else if(kind==='echo_cast'){
     const hz=(640+variant*35)*Math.exp(t*4);phase+=2*Math.PI*hz/rate;phase2+=2*Math.PI*hz*1.49/rate;
     v=(Math.sin(phase)*.32+Math.sin(phase2)*.21+(n-mid)*.08)*Math.exp(-t*7);
    }else if(kind==='echo_impact'){
     const hz=220*Math.exp(-t*8)+52;phase+=2*Math.PI*hz/rate;phase2+=2*Math.PI*(780+variant*55)*Math.exp(-t*2)/rate;
     v=Math.sin(phase)*.45*Math.exp(-t*12)+Math.sin(phase2)*.25*Math.exp(-t*14)+mid*.33*Math.exp(-t*16)+(n-mid)*.11*Math.exp(-t*50);
    }else if(kind==='fire'){
     // Combustion ignition, rushing air, and a low flame roar in one bounded cue.
     const hz=140+360*Math.exp(-t*12);phase+=2*Math.PI*hz/rate;phase2+=2*Math.PI*(185+variant*17)*Math.exp(-t*3)/rate;
     const rush=Math.sin(Math.PI*Math.min(.999,u))**.68,crackle=(n-mid)*Math.exp(-t*34);
     v=mid*.9*rush+low*.7*rush+Math.sin(phase)*.23*Math.exp(-t*8)+Math.sin(phase2)*.19*rush+crackle*.28;
    }else if(kind==='fire_impact'){
     // Sharp initial crack, deep pressure wave, then a falling crackling ember tail.
     const hz=125*Math.exp(-t*15)+42;phase+=2*Math.PI*hz/rate;phase2+=2*Math.PI*(83+variant*5)*Math.exp(-t*3)/rate;
     const sparks=(n-mid)*(.28+.32*Math.max(0,Math.sin(t*83+variant)))*Math.exp(-t*9);
     v=Math.sin(phase)*.66*Math.exp(-t*9)+Math.sin(phase2)*.22*Math.exp(-t*7)+mid*.94*Math.exp(-t*13)+low*.7*Math.exp(-t*6)+sparks+(n-mid)*.28*Math.exp(-t*75);
    }else{
     const hz=105*Math.exp(-t*12)+36;phase+=2*Math.PI*hz/rate;
     v=Math.sin(phase)*.43*Math.exp(-t*13)+mid*.85*Math.exp(-t*9)+(n-mid)*.24*Math.exp(-t*65)+low*.5*Math.exp(-t*6);
    }
    data[i]=Math.tanh(v*1.4)*attack*tail;
   }
   return b;
  });
 }

 return spellBuffers;
}
export function makeMaulBuffers(ctx){
 let maulBuffers;


 maulBuffers=Array.from({length:3},(_,variant)=>{
  const rate=ctx.sampleRate,buffer=ctx.createBuffer(1,Math.ceil(rate*.32),rate),data=buffer.getChannelData(0);
  let low=0,previous=0;
  for(let i=0;i<data.length;i++){
   const t=i/rate,n=Math.random()*2-1;low+=.12*(n-low);
   const crack=(n-previous)*Math.exp(-t*95)*.17;previous=n;
   const rubble=low*Math.exp(-t*17)*.65;
   const thud=Math.sin(2*Math.PI*((85+variant*7)*t-65*t*t))*Math.exp(-t*23)*.55;
   const stone=Math.sin(2*Math.PI*197*t)*Math.exp(-t*38)*.12;
   data[i]=Math.tanh((crack+rubble+thud+stone)*1.4)*Math.min(1,t/.0015);
  }
  return buffer;
 });

 return maulBuffers;
}
export function rewardTone(ctx,output,frequency,start,duration,volume){
  const oscillator=ctx.createOscillator(),gain=ctx.createGain();
  oscillator.type='sine';
  oscillator.frequency.value=frequency;
  gain.gain.setValueAtTime(.00001,start);
  gain.gain.exponentialRampToValueAtTime(volume,start+.008);
  gain.gain.exponentialRampToValueAtTime(.00001,start+duration);
  oscillator.connect(gain);gain.connect(output);
  oscillator.onended=()=>{oscillator.disconnect();gain.disconnect();};
  oscillator.start(start);oscillator.stop(start+duration+.01);return oscillator;
}

export const spellGain=kind=>kind==='arcane'?.15:kind==='echo_cast'?.19:kind==='echo_impact'?.24:kind==='fire'?.25:kind==='fire_impact'?.30:.36;
export function createStormAudio(ctx,output){
 const buffers={},loading={},active={wind:new Set(),lightning:new Set()},last={wind:-Infinity,lightning:-Infinity};
 const assets={wind:'/audio/storm-wind.mp3',lightning:'/audio/storm-lightning.mp3'};
 function preload(){
  return Promise.all(Object.entries(assets).map(([kind,url])=>{
   if(buffers[kind])return Promise.resolve();
   if(!loading[kind])loading[kind]=fetch(url).then(r=>{if(!r.ok)throw Error('Storm audio unavailable');return r.arrayBuffer();}).then(bytes=>ctx.decodeAudioData(bytes)).then(buffer=>{buffers[kind]=buffer;}).catch(()=>{}).finally(()=>{delete loading[kind];});
   return loading[kind];
  }));
 }
 function play(kind,attenuation=1){
  if(!buffers[kind]||ctx.state!=='running'||attenuation<=0)return;
  const now=ctx.currentTime,voices=active[kind];
  // One wind layer and one thunder layer globally, never stacked copies.
  if(voices.size>=1||now-last[kind]<(kind==='wind'?1.4:1.8))return;
  try{
   const source=ctx.createBufferSource(),gain=ctx.createGain();
   source.buffer=buffers[kind];gain.gain.value=(kind==='wind'?.28:.32)*Math.min(1,attenuation);
   source.playbackRate.value=kind==='lightning'?.95+Math.random()*.10:1;
   source.connect(gain);gain.connect(typeof output==='function'?output():output);
   source.onended=()=>{voices.delete(source);source.disconnect();gain.disconnect();};
   source.start();voices.add(source);last[kind]=now;
  }catch{}
 }
 function stop(){for(const voices of Object.values(active)){for(const source of voices){try{source.stop();}catch{}}voices.clear();}last.wind=last.lightning=-Infinity;}
 return {preload,play,stop};
}
// Times match the three-second visual demonstrations; only trigger crossed cues.
export const previewCues={
 stormcaller:[[.35,'wind'],[.35,'lightning'],[2.25,'wind']],
 firebolt:[[.4,'fire'],[1.05,'fire_impact']],arcane_orbs:[[2.2,'impact']],
 arrowrain:[[.85,'bow']],knockback:[[.8,'maul']],energy_burst:[[.8,'energy']],aegis:[[.4,'arcane']]
};
