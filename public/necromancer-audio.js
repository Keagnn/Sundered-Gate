// Original compact, synthesized effects. Build once, then replay mono buffers.
const RATE=22050;
function makeBuffer(ctx,duration,render){
 const buffer=ctx.createBuffer(1,Math.ceil(RATE*duration),RATE),data=buffer.getChannelData(0);
 let seed=173,low=0,phase=0;
 for(let i=0;i<data.length;i++){
  const t=i/RATE,u=t/duration;
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const noise=seed/2147483648-1;low+=(noise-low)*.12;
  const sample=render(t,u,noise,low,phase);
  phase+=2*Math.PI*sample[1]/RATE;
  data[i]=Math.max(-1,Math.min(1,sample[0]))*Math.min(1,t/.007)*Math.min(1,(duration-t)/.018);
 }
 return buffer;
}
function rattle(t,times,noise,low){
 let v=0;for(const start of times){const age=t-start;if(age>=0&&age<.09)v+=Math.exp(-age*75)*(.55*noise+.26*Math.sin(age*2*Math.PI*900)+.2*Math.sin(age*2*Math.PI*410));}return v;
}
export function createNecromancerAudio(ctx,output){
 const buffers={
  bolt:makeBuffer(ctx,.31,(t,u,n,l,p)=>[(Math.sin(p)*.55+Math.sin(p*1.49+.7*Math.sin(t*45))*.17+l*.95+(n-l)*.13)*Math.sin(Math.PI*u)**.7*(1-u*.55),420-285*u]),
  impact:makeBuffer(ctx,.12,(t,u,n,l,p)=>[(Math.sin(p)*.38+l*.6+n*.13)*Math.exp(-u*4),180-95*u]),
  aura:makeBuffer(ctx,.78,(t,u,n,l,p)=>[(Math.sin(p)*.38+Math.sin(p*1.51)*.18+l*1.1+(n-l)*.12)*Math.sin(Math.PI*u)**.8,105+35*Math.sin(u*Math.PI)-40*u]),
  summon:makeBuffer(ctx,.64,(t,u,n,l,p)=>[(Math.sin(p)*.43+Math.sin(p*1.51)*.2+l*.75)*Math.sin(Math.PI*u)**1.4+rattle(t,[.29,.36,.44],n,l)*.24,73+92*u]),
  strike:makeBuffer(ctx,.17,(t,u,n,l,p)=>[(n-l)*.23*Math.sin(Math.PI*Math.min(1,u*2))+rattle(t,[.045,.076],n,l)*.75+Math.sin(p)*.09*Math.exp(-u*5),260-150*u]),
  collapse:makeBuffer(ctx,.32,(t,u,n,l,p)=>[rattle(t,[.018,.055,.105,.17,.23],n,l)*.65+Math.sin(p)*.15*(1-u)**3,125-58*u])
 };
 const gain={bolt:.15,impact:.07,summon:.20,aura:.17,strike:.105,collapse:.13};
 const interval={bolt:.21,impact:.25,summon:.62,aura:.78,strike:.24,collapse:.48};
 const last=Object.create(null);let voices=0;
 return {play(kind){
  const now=ctx.currentTime;
  if(ctx.state!=='running'||!buffers[kind]||voices>=3||now-(last[kind]??-Infinity)<interval[kind])return;
  try{
   const source=ctx.createBufferSource(),volume=ctx.createGain();
   source.buffer=buffers[kind];source.playbackRate.value=.91+Math.random()*.18;volume.gain.value=gain[kind];
   source.connect(volume);volume.connect(output());source.onended=()=>{voices=Math.max(0,voices-1);source.disconnect();volume.disconnect();};
   source.start();voices++;last[kind]=now;
  }catch{}
 }};
}
