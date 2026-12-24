// Background music for the death summary, sharing the already-unlocked combat context.
export function createDeathMusic({getContext,getVolume,isVisible,load=()=>fetch('/death-elegy.mp3').then(r=>{if(!r.ok)throw new Error('Death music unavailable');return r.arrayBuffer();})}){
 let wanted=false,buffer=null,loading=null,voice=null,gain=null;
 function volume(){return Math.max(0,Math.min(1,Number(getVolume())||0))*.5;}
 function halt(){
  if(!voice)return;
  const previous=voice,previousGain=gain;voice=null;gain=null;
  try{previous.stop();}catch{}
  try{previous.disconnect();previousGain.disconnect();}catch{}
 }
 function sync(){
  const ctx=getContext();
  if(!wanted||!isVisible()){halt();return;}
  if(!ctx||ctx.state!=='running'||!buffer)return;
  const level=volume();
  if(!level){halt();return;}
  if(voice){gain.gain.setTargetAtTime(level,ctx.currentTime,.08);return;}
  try{
   const source=ctx.createBufferSource(),bus=ctx.createGain();
   source.buffer=buffer;source.loop=true;bus.gain.value=0;
   source.connect(bus);bus.connect(ctx.destination);
   voice=source;gain=bus;source.start();
   bus.gain.setTargetAtTime(level,ctx.currentTime,.35);
  }catch{halt();}
 }
 function preload(){
  const ctx=getContext();
  if(buffer||!ctx)return Promise.resolve(buffer);
  if(!loading)loading=Promise.resolve().then(load).then(bytes=>ctx.decodeAudioData(bytes)).then(decoded=>{buffer=decoded;sync();return buffer;}).catch(()=>null).finally(()=>{loading=null;});
  return loading;
 }
 function start(){wanted=true;sync();void preload();}
 function stop(){wanted=false;halt();}
 return {preload,start,stop,sync};
}
