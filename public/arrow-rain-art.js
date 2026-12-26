// Shared Arrow Rain visual choreography. Four synchronized volleys; only
// combat advances damage. All arrow positions are deterministic visual samples.
export const ARROW_RAIN_VFX=Object.freeze({firstHit:.55,spacing:.35,volleys:4,duration:1.95,flight:.28,soundLead:.19});
export const arrowRainImpactTime=i=>ARROW_RAIN_VFX.firstHit+i*ARROW_RAIN_VFX.spacing;
const TAU=Math.PI*2,clamp=x=>Math.max(0,Math.min(1,x)),counts=[9,15,23];
let arrowSprite=null;
function paintArrow(c){
 // Tip anchored at (0,0). Stepped steel head, shaft, ochre feather vanes.
 c.fillStyle='#1a1820';c.fillRect(-26,-2,22,4);c.fillRect(-28,-4,7,8);
 c.fillStyle='#ab8051';c.fillRect(-25,-1,20,2);
 c.fillStyle='#e2c38e';c.fillRect(-24,-1,18,1);
 c.fillStyle='#765738';c.fillRect(-28,-3,6,2);c.fillRect(-28,2,6,2);
 c.fillStyle='#d7b47e';c.fillRect(-27,-3,4,1);c.fillRect(-27,2,4,1);
 c.fillStyle='#272731';c.beginPath();c.moveTo(-7,-4);c.lineTo(1,0);c.lineTo(-7,4);c.closePath();c.fill();
 c.fillStyle='#c5c9c8';c.beginPath();c.moveTo(-6,-3);c.lineTo(0,0);c.lineTo(-6,3);c.closePath();c.fill();
 c.fillStyle='#f3f1df';c.fillRect(-5,-1,4,1);
}
function arrow(c){
 if(!arrowSprite){
  try{const s=typeof OffscreenCanvas==='function'?new OffscreenCanvas(34,12):document.createElement('canvas');s.width=34;s.height=12;const sc=s.getContext('2d');if(sc){sc.translate(31,6);paintArrow(sc);arrowSprite=s;}}catch{/* canvas-free fallback */}
 }
 if(arrowSprite)c.drawImage(arrowSprite,-31,-6);else paintArrow(c);
}
function drawArrow(c,x,y,theta,scale,alpha=1,trail=0){
 if(alpha<=0)return;
 c.save();c.translate(Math.round(x),Math.round(y));c.rotate(theta);c.scale(scale,scale);c.globalAlpha=clamp(alpha);
 if(trail>0){c.fillStyle='#d9c19b50';c.fillRect(-trail-24,-2,trail,4);c.fillStyle='#f1dfb991';c.fillRect(-trail*.72-24,-.5,trail*.72,1);}
 arrow(c);c.restore();
}
// Visual seed varies by strike and volley, no random allocations while rendering.
const layouts=counts.map(n=>Array.from({length:ARROW_RAIN_VFX.volleys},(_,volley)=>Array.from({length:n},(_,i)=>{
 const angle=i*2.399963+volley*1.19,dist=.93*Math.sqrt((i+.5)/n);
 return {x:Math.cos(angle)*dist,y:Math.sin(angle)*dist,hit:arrowRainImpactTime(volley)+((i*17%13)/12-.5)*.08,
  slant:24+(i*11%29),height:132+(i*17%53),size:.71+(i%4)*.085};
})));
const active=z=>z&&z.t>=0&&z.t<ARROW_RAIN_VFX.duration&&z.r>0;
export function drawArrowRainGround(c,z,quality=2){
 if(!active(z))return;
 const layout=layouts[quality]??layouts[2],cs=Math.cos(z.seed||0),sn=Math.sin(z.seed||0),fade=clamp((ARROW_RAIN_VFX.duration-z.t)/.28);
 c.save();c.translate(z.x,z.y);
 // Broken perimeter notches make the affected patch readable without a flat ring.
 c.globalAlpha=.24*fade;
 for(let i=0;i<16;i++){
  const a=i*TAU/16+.15;c.save();c.translate(Math.cos(a)*z.r,Math.sin(a)*z.r);c.rotate(a);
  c.fillStyle='#ab895f';c.fillRect(-5,-1,7,2);c.fillStyle='#d8ba89';c.fillRect(-2,-1,3,1);c.restore();
 }
 for(let volley=0;volley<ARROW_RAIN_VFX.volleys;volley++){
  const dt=z.t-arrowRainImpactTime(volley);
  if(dt<-.30||dt>.37)continue;
  for(let i=0;i<layout[volley].length;i++){
   const a=layout[volley][i],age=z.t-a.hit,x=z.r*(a.x*cs-a.y*sn),y=z.r*(a.x*sn+a.y*cs);
   if(age<0){
    // Small shadows converge toward landing sites as the arrows approach.
    if(age<-.19)continue;
    const q=clamp(1+age/.19);
    c.globalAlpha=(.16+.34*q)*fade;c.fillStyle='#17151c';c.fillRect(Math.round(x)-3,Math.round(y)-1,6,3);
    continue;
   }
   if(age>.31)continue;
   const f=(1-age/.31)*fade;
   c.globalAlpha=.5*f;c.fillStyle='#392d25';c.fillRect(Math.round(x)-5,Math.round(y)-2,10,4);
   // Embedded shaft angles match the falling trajectory, with a damped wobble.
   const theta=Math.atan2(a.height,a.slant)+Math.sin(age*64)*Math.exp(-age*23)*.10;
   drawArrow(c,x,y,theta,.63*a.size,f*.83);
   if(age<.15&&i<(quality===0?5:10)){
    const q=age/.15;c.globalAlpha=(1-q)*fade*.85;
    for(let j=0;j<4;j++){
     const angle=j*TAU/4+i*.71,d=q*(8+(i+j)%5);
     c.fillStyle=j%2?'#b89974':'#e0c294';
     c.fillRect(Math.round(x+Math.cos(angle)*d),Math.round(y+Math.sin(angle)*d-q*3),2+(j%2),2);
    }
   }
  }
 }
 c.restore();
}
export function drawArrowRainFlight(c,z,quality=2){
 if(!active(z))return;
 const layout=layouts[quality]??layouts[2],cs=Math.cos(z.seed||0),sn=Math.sin(z.seed||0);
 c.save();c.translate(z.x,z.y);
 for(let volley=0;volley<ARROW_RAIN_VFX.volleys;volley++){
  const dt=z.t-arrowRainImpactTime(volley);
  if(dt<-.33||dt>.04)continue;
  for(let i=0;i<layout[volley].length;i++){
   const a=layout[volley][i],age=z.t-a.hit,x=z.r*(a.x*cs-a.y*sn),y=z.r*(a.x*sn+a.y*cs);
   if(age>=0||age<-ARROW_RAIN_VFX.flight)continue;
   const q=clamp(1+age/ARROW_RAIN_VFX.flight),fall=.26*q+.74*q*q,remaining=1-fall;
   const theta=Math.atan2(a.height,a.slant);
   drawArrow(c,x-a.slant*remaining,y-a.height*remaining,theta,a.size,clamp(q*7),14+q*27);
  }
 }
 c.restore();
}
export function drawArrowRainLaunch(c,z,quality=2){
 if(!active(z)||z.t>=.27||!Number.isFinite(z.ox)||!Number.isFinite(z.oy))return;
 const dx=z.x-z.ox,dy=z.y-z.oy,angle=Math.atan2(dy,dx),n=quality===0?3:5;
 const nx=Math.cos(angle),ny=Math.sin(angle);
 for(let i=0;i<n;i++){
  const q=clamp((z.t-i*.012)/.24);if(q<=0||q>=1)continue;
  const spread=(i-(n-1)/2)*.13,a=angle+spread,dist=16+Math.min(82,Math.hypot(dx,dy)*.42)*q;
  const x=z.ox+Math.cos(a)*dist,y=z.oy-16+Math.sin(a)*dist-95*q;
  const theta=Math.atan2(ny*70-95,nx*70);
  drawArrow(c,x,y,theta,.8,Math.min(1,q*8,(1-q)*5),18+q*20);
 }
}
