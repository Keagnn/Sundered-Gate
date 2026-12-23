/* Shared, gesture-triggered UI audio. No assets or continuous playback. */
(()=>{
 let ctx,buffer,last=-Infinity;
 const selector='button,a[href],[role="button"],[role="tab"],summary,input[type="checkbox"],input[type="radio"]';
 function play(){
  try{
   const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
   ctx=ctx||new Audio();
   if(ctx.state==='suspended')ctx.resume().catch(()=>{});
   if(ctx.currentTime-last<.045)return;
   if(!buffer){
    const rate=ctx.sampleRate,n=Math.ceil(rate*.095);
    buffer=ctx.createBuffer(1,n,rate);const out=buffer.getChannelData(0);
    let low=0;
    for(let i=0;i<n;i++){
     const t=i/rate;low+=.35*(Math.random()*2-1-low);
     const attack=Math.min(1,t/.002),tail=Math.min(1,(n-i)/(rate*.008));
     out[i]=attack*tail*(.32*low*Math.exp(-t*150)+.46*Math.sin(2*Math.PI*(640*t-900*t*t))*Math.exp(-t*48)+.17*Math.sin(2*Math.PI*1120*t)*Math.exp(-t*80));
    }
   }
   const source=ctx.createBufferSource(),gain=ctx.createGain();
   source.buffer=buffer;gain.gain.value=.095;source.connect(gain);gain.connect(ctx.destination);
   source.onended=()=>{source.disconnect();gain.disconnect();};source.start();last=ctx.currentTime;
  }catch{}
 }
 document.addEventListener('click',event=>{
  if(!event.isTrusted||event.button!==0)return;
  const el=event.target instanceof Element?event.target.closest(selector):null;
  if(!el||el.matches(':disabled,[aria-disabled="true"],.locked')||el.closest('[inert]'))return;
  play();
  // Give ordinary same-origin page links time to finish the short click.
  if(el instanceof HTMLAnchorElement&&!event.defaultPrevented&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey&&!el.download&&(!el.target||el.target==='_self')&&el.origin===location.origin&&el.pathname!==location.pathname){
   event.preventDefault();setTimeout(()=>{location.assign(el.href);},85);
  }
 },false);
 document.addEventListener('change',event=>{if(event.isTrusted&&event.target instanceof HTMLSelectElement)play();});
})();
