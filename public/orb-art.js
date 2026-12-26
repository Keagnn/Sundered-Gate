import {ORB_SPEC,orbStage,orbBlastDuration} from './arcane-orbs.js';
const TAU=Math.PI*2;
const colors=[
 ['#22436d','#408ff0','#95dfff','#efffff'],
 ['#4d286f','#a16aef','#e1a6ff','#fff0ff'],
 ['#49227e','#9864ff','#d8b6ff','#fff7dc']
];
const polar=(a,r)=>[Math.cos(a)*r,Math.sin(a)*r];
function polygon(ctx,r,n=12,phase=0){
 ctx.beginPath();for(let i=0;i<n;i++){const [x,y]=polar(phase+i*TAU/n,r);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);}ctx.closePath();
}
function core(ctx,x,y,r,stage,t,grow){
 const c=colors[stage-1],s=r*grow;if(s<.5)return;
 ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(s/16,s/16);
 ctx.globalAlpha=.22;ctx.fillStyle=c[1];polygon(ctx,21);ctx.fill();
 ctx.globalAlpha=.85;ctx.fillStyle=c[0];polygon(ctx,16);ctx.fill();
 ctx.globalAlpha=1;ctx.fillStyle=c[1];polygon(ctx,12,12,.1);ctx.fill();
 ctx.fillStyle=c[2];polygon(ctx,8,10,.2);ctx.fill();
 ctx.fillStyle=c[3];polygon(ctx,4,8);ctx.fill();
 // Two interlaced magical currents, moving around the faceted core.
 for(let i=0;i<2;i++){
  ctx.strokeStyle=c[i+2];ctx.globalAlpha=.8;ctx.lineWidth=i?1:1.8;ctx.beginPath();
  ctx.ellipse(0,0,14,5,t*(i?2.9:-2.4)+i*Math.PI/2,.3,4.9);ctx.stroke();
 }
 for(let i=0;i<4+(stage-1)*2;i++){
  const a=t*3+i*TAU/(4+(stage-1)*2),rr=17+2*Math.sin(t*6+i*2);
  ctx.fillStyle=i%2?c[2]:c[3];ctx.fillRect(Math.round(Math.cos(a)*rr)-1,Math.round(Math.sin(a)*rr)-1,2,2);
 }
 ctx.restore();
}
export function drawOrbBurst(ctx,b){
 const q=b.t/orbBlastDuration(b.stage);if(q<0||q>=1)return;
 const c=colors[Math.max(0,b.stage-1)],r=b.r*Math.min(1,1-(1-q)**3);
 ctx.save();ctx.translate(b.x,b.y);
 if(b.stage===1){
  ctx.globalAlpha=(1-q)*.9;ctx.fillStyle=c[3];
  for(let i=0;i<5;i++){const a=i*TAU/5+1;ctx.fillRect(Math.round(Math.cos(a)*r),Math.round(Math.sin(a)*r),2,2);}
  ctx.restore();return;
 }
 // A glowing shock front with jagged crests and fading arcane fragments.
 ctx.globalAlpha=(1-q)*.22;ctx.fillStyle=c[1];polygon(ctx,r,20);ctx.fill();
 ctx.globalAlpha=(1-q)*.8;ctx.strokeStyle=c[2];ctx.lineWidth=b.stage===3?3:2;
 ctx.beginPath();
 for(let i=0;i<=32;i++){const a=i*TAU/32,rr=r*(i%2? .9:1),x=Math.cos(a)*rr,y=Math.sin(a)*rr;if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);}ctx.stroke();
 ctx.globalAlpha=(1-q)*.7;ctx.strokeStyle=c[3];ctx.lineWidth=1.5;polygon(ctx,r*.67,16,.2);ctx.stroke();
 const count=b.stage===3?16:10;
 for(let i=0;i<count;i++){
  const a=i*TAU/count+.21,rr=r*(.6+.4*((i*7%11)/10));ctx.save();ctx.translate(Math.cos(a)*rr,Math.sin(a)*rr);ctx.rotate(a);
  ctx.fillStyle=i%2?c[2]:c[3];ctx.fillRect(-5*(1-q),-1,9*(1-q)+1,2);ctx.restore();
 }
 ctx.globalAlpha=Math.max(0,1-q*5)*.85;ctx.fillStyle=c[3];polygon(ctx,b.r*.26,12);ctx.fill();ctx.restore();
}
export function drawArcaneOrbField(ctx,g){
 const o=g.arcaneOrbs;if(!o)return;
 const p=g.player,stage=orbStage(o),c=colors[stage-1];
 for(let i=0;i<o.count;i++){
  const a=o.angle+i*TAU/o.count,remaining=o.recharge[i]-g.time;
  const x=p.x+Math.cos(a)*o.radius,y=p.y+Math.sin(a)*o.radius;
  if(remaining>0){
   if(remaining<.32){ctx.save();ctx.globalAlpha=.55;core(ctx,x,y,o.hitRadius,stage,g.time,Math.max(.05,1-remaining/.32));ctx.restore();}
   continue;
  }
  // Fixed tail length and particle count regardless of rotation upgrades.
  ctx.save();
  for(let j=6;j>=1;j--){
   const tail=a-j*.085,rr=o.hitRadius*(1-j/8);
   ctx.globalAlpha=.045+(7-j)*.048;ctx.fillStyle=c[j%2?1:2];ctx.beginPath();
   ctx.arc(p.x+Math.cos(tail)*o.radius,p.y+Math.sin(tail)*o.radius,rr*.76,0,TAU);ctx.fill();
  }
  ctx.restore();core(ctx,x,y,o.hitRadius,stage,g.time+i*.43,1);
 }
 for(const b of o.blasts)drawOrbBurst(ctx,b);
}
// Shared shop demo: displays evolution and the exact one-second recharge.
export function previewArcaneOrbs(t){
 const stage=t<.9?1:t<1.75?2:3,o={count:2,radius:ORB_SPEC.radius,hitRadius:ORB_SPEC.hitRadius,angle:t*ORB_SPEC.speed,ranks:stage===1?0:stage===2?3:6,recharge:[0,0],blasts:[]};
 for(const [at,s,r] of [[.45,1,16],[1.26,2,ORB_SPEC.novaRadius],[1.85,3,ORB_SPEC.burstRadius]]){
  if(t>=at&&t<at+orbBlastDuration(s))o.blasts.push({x:Math.cos(at*ORB_SPEC.speed)*o.radius,y:Math.sin(at*ORB_SPEC.speed)*o.radius,t:t-at,stage:s,r});
  if(s===3&&t>=at)o.recharge[0]=at+ORB_SPEC.recharge;
 }
 return o;
}
