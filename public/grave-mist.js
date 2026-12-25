// A single persistent aura. Cached art avoids per-frame gradients and particles.
export function createGraveMist(){return {interval:8,timer:0,duration:3.5,remaining:0,radius:120,damage:8,pulse:.5,age:0};}
export function insideGraveMist(g,e){
 const a=g.graveMist,p=g.player;
 return !!a&&a.remaining>0&&(e.x-p.x)**2+(e.y-p.y)**2<=(a.radius+e.r)**2;
}
export function graveMistSpeed(g,e){return insideGraveMist(g,e)?e.boss?.9:.7:1;}
export function advanceGraveMist(g,dt,hit,cast){
 const a=g.graveMist;if(!a)return;
 a.timer=Math.max(0,a.timer-dt);
 if(a.timer<=0&&a.remaining<=0){a.timer=a.interval;a.remaining=a.duration;a.age=0;a.pulse=.5;cast();}
 if(a.remaining<=0)return;
 const elapsed=Math.min(dt,a.remaining);a.age+=elapsed;a.pulse-=elapsed;
 // Evaluate only on damage ticks, not every animation frame.
 if(a.pulse<=1e-7){a.pulse+=.5;for(const e of g.enemies)if(e.hp>0&&insideGraveMist(g,e))hit(e,a.damage);}
 a.remaining=Math.max(0,a.remaining-elapsed);
}
let texture;
function mistTexture(){
 if(texture)return texture;
 const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.translate(128,128);
 const fade=x.createRadialGradient(0,0,8,0,0,128);
 fade.addColorStop(0,'rgba(16,58,38,.12)');fade.addColorStop(.48,'rgba(40,145,78,.18)');fade.addColorStop(.79,'rgba(75,230,116,.26)');fade.addColorStop(1,'rgba(20,100,50,0)');
 x.fillStyle=fade;x.fillRect(-128,-128,256,256);
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6;x.save();x.rotate(a);
  x.strokeStyle=i%3===0?'rgba(133,255,174,.45)':'rgba(55,179,102,.30)';x.lineWidth=3+(i%3)*2;
  x.beginPath();x.moveTo(42,-13);x.quadraticCurveTo(94,-42,112,6);x.quadraticCurveTo(117,31,100,39);x.stroke();x.restore();
 }
 for(let i=0;i<38;i++){const a=i*2.39996,r=42+((i*17)%75);x.fillStyle=i%4===0?'#b1ffc6aa':'#53d88b66';x.fillRect(Math.round(Math.cos(a)*r),Math.round(Math.sin(a)*r),i%4===0?3:2,2);}
 texture=c;return c;
}
export function drawGraveMist(ctx,p,a){
 if(!a||a.remaining<=0)return;
 const opacity=Math.min(1,a.age*5,a.remaining*3),r=a.radius;
 ctx.save();ctx.translate(p.x,p.y);ctx.globalAlpha=opacity*.9;ctx.rotate(a.age*.55);
 ctx.drawImage(mistTexture(),-r,-r,r*2,r*2);ctx.restore();
 // Brief opening blast radiates from the player; the field afterwards follows them.
 if(a.age<.42){const progress=a.age/.42;ctx.save();ctx.translate(p.x,p.y);ctx.globalAlpha=(1-progress)*.75;ctx.strokeStyle='#90ffb1';ctx.lineWidth=2+4*(1-progress);ctx.beginPath();ctx.arc(0,0,r*Math.min(1,.15+progress),0,Math.PI*2);ctx.stroke();ctx.restore();}
}
