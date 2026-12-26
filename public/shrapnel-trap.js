// Shared physical trap timing and bounded effects.
export const SHRAPNEL={interval:8,range:320,radius:105,damage:80,flight:.38,arm:.24,blast:.55,maxRadius:360,minInterval:2};
export function createShrapnel(){return {interval:SHRAPNEL.interval,timer:1,radius:SHRAPNEL.radius,damage:SHRAPNEL.damage,casts:[]};}
export function advanceShrapnel(g,dt,hit,cue){
 const a=g.shrapnel;if(!a)return;
 a.timer=Math.max(0,a.timer-dt);
 if(a.timer<=0&&a.casts.length<3){
  const p=g.player;let target=null,best=SHRAPNEL.range**2;
  // A single pass; prioritize the nearest threat, not a quadratic cluster search.
  for(const e of g.enemies){
   if(e.hp<=0||e.airborne)continue;
   const d=(e.x-p.x)**2+(e.y-p.y)**2;if(d<=best){target=e;best=d;}
  }
  if(target){
   a.casts.push({ox:p.x,oy:p.y,x:target.x,y:target.y,r:a.radius,damage:a.damage,t:0,armed:false,detonated:false});
   a.timer=a.interval;cue('trap_throw');
  }else a.timer=.2;
 }
 const impact=SHRAPNEL.flight+SHRAPNEL.arm;
 for(const z of a.casts){
  z.t+=dt;
  if(!z.armed&&z.t>=SHRAPNEL.flight){z.armed=true;cue('trap_arm');}
  if(!z.detonated&&z.t>=impact){
   z.detonated=true;cue('trap_blast');
   for(const e of g.enemies){
    if(e.hp<=0||e.airborne||(e.x-z.x)**2+(e.y-z.y)**2>(z.r+e.r)**2)continue;
    hit(e,z.damage);
   }
  }
 }
 a.casts=a.casts.filter(z=>z.t<impact+SHRAPNEL.blast);
}
const TAU=Math.PI*2;
const clamp=v=>Math.max(0,Math.min(1,v));
function polygon(c,pts,color){c.fillStyle=color;c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);c.closePath();c.fill();}
function device(c,open){
 // Riveted octagonal steel jaw, brass pin, orange fuse, folded steel teeth.
 polygon(c,[[-12,-7],[-7,-12],[7,-12],[12,-7],[12,7],[7,12],[-7,12],[-12,7]],'#201c1b');
 polygon(c,[[-10,-6],[-6,-10],[6,-10],[10,-6],[10,6],[6,10],[-6,10],[-10,6]],'#777771');
 c.fillStyle='#363b3d';c.fillRect(-7,-7,14,14);c.fillStyle='#b6a477';c.fillRect(-3,-3,6,6);
 c.fillStyle='#f3cf85';c.fillRect(-2,-3,4,2);
 for(let i=0;i<6;i++){c.save();c.rotate(i*TAU/6);const d=7+open*6;polygon(c,[[d,-4],[d+7,0],[d,4]],'#29282a');polygon(c,[[d,-2],[d+5,0],[d,2]],'#c5c0ae');c.restore();}
}
export function drawShrapnelTrap(c,z,quality=2){
 const t=z.t,impact=SHRAPNEL.flight+SHRAPNEL.arm;if(t<0||t>=impact+SHRAPNEL.blast)return;
 c.save();
 if(t<SHRAPNEL.flight){
  const q=clamp(t/SHRAPNEL.flight),x=z.ox+(z.x-z.ox)*q,y=z.oy+(z.y-z.oy)*q,h=34*Math.sin(Math.PI*q);
  c.fillStyle='#17121388';c.fillRect(x-9,y-3,18,6);c.translate(x,y-h);c.rotate(q*TAU*1.5);device(c,0);c.restore();return;
 }
 c.translate(z.x,z.y);
 if(t<impact){
  const q=clamp((t-SHRAPNEL.flight)/SHRAPNEL.arm);c.scale(1+Math.sin(q*Math.PI)*.08,1+Math.sin(q*Math.PI)*.08);device(c,q);
  c.fillStyle=q>.65?'#fff0b1':'#f48235';c.fillRect(-2,-2,4,4);
  c.restore();return;
 }
 const a=clamp((t-impact)/SHRAPNEL.blast),r=z.r,ease=1-(1-a)**3;
 // Separate muzzle flash, ballistic fragments, rolling dust and hot steel.
 if(a<.18){const flash=1-a/.18;c.globalAlpha=flash;polygon(c,Array.from({length:16},(_,i)=>{const b=i*TAU/16,d=r*(i%2?.12:.37)*(1+a*2);return [Math.cos(b)*d,Math.sin(b)*d];}),'#ee9a42');c.fillStyle='#fff4b9';c.fillRect(-9,-9,18,18);}
 c.globalAlpha=(1-a)*.65;const dustCount=quality===2?12:7;
 for(let i=0;i<dustCount;i++){const b=i*TAU/dustCount+.28,d=r*(.18+ease*.44),s=12+16*a;c.fillStyle=i%2?'#796651':'#b28b60';c.fillRect(Math.cos(b)*d-s/2,Math.sin(b)*d-s/2,s,s*.65);}
 c.globalAlpha=1-a*.82;const shards=quality===2?20:12;
 for(let i=0;i<shards;i++){const b=i*2.399963,d=r*ease*(.62+.38*((i*7)%11)/10);c.save();c.rotate(b);const len=7+((i*3)%8);c.fillStyle='#5a4b39';c.fillRect(d-len-3,-2,len+5,5);c.fillStyle=i%3?'#d2c9aa':'#f7b95b';c.fillRect(d-len,-1,len,2);c.fillStyle='#fff0ca';c.fillRect(d-2,-1,3,2);c.restore();}
 c.globalAlpha=1-a;c.fillStyle='#685747';for(let i=0;i<6;i++){const b=i*TAU/6; c.fillRect(Math.cos(b)*14-2,Math.sin(b)*14-2,4,4);}
 c.restore();
}
