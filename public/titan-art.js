// Titan's Wrath: shared gameplay/preview timing and a cached original spectral blade.
export const TITAN_TIMING=Object.freeze({windup:.42,swing:.28,spacing:.36,trail:.60,recovery:.12});
const TAU=Math.PI*2,clamp=n=>Math.max(0,Math.min(1,n));
export const titanProgress=age=>clamp(age/TITAN_TIMING.swing);
export const titanBladeAngle=(s,p=titanProgress(s.age))=>s.angle+s.dir*(p-.5)*s.arc*Math.PI/180;
let bladeSprite;
function poly(c,pts,color){c.fillStyle=color;c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);c.closePath();c.fill();}
function paintBlade(c){
 // Large, angular blackened-iron core, crimson spectral facets and an ivory edge.
 poly(c,[[0,15],[15,15],[22,4],[28,0],[34,8],[96,8],[126,20],[96,32],[34,32],[28,40],[22,36],[15,25],[0,25]],'#70223b');
 poly(c,[[3,16],[18,16],[25,8],[31,11],[98,11],[124,20],[98,29],[31,29],[25,32],[18,24],[3,24]],'#a62945');
 poly(c,[[30,12],[96,12],[122,20],[96,28],[30,28],[38,20]],'#ef4757');
 poly(c,[[37,14],[98,14],[119,20],[98,20],[44,20]],'#ffc48e');
 poly(c,[[39,21],[119,21],[98,26],[44,26]],'#9c253c');
 poly(c,[[42,17],[95,17],[116,20],[42,20]],'#fff0c7');
 poly(c,[[19,9],[26,6],[30,12],[27,20],[30,28],[26,34],[19,31],[22,20]],'#241b2c');
 poly(c,[[21,11],[26,9],[27,15],[25,20],[27,25],[26,31],[21,29],[24,20]],'#dfa165');
 c.fillStyle='#78616b';c.fillRect(4,17,16,6);c.fillStyle='#f7c676';c.fillRect(1,16,5,8);
 for(let i=0;i<4;i++){c.fillStyle=i%2?'#fff0cc':'#e8a46f';c.fillRect(47+i*11,21,3,3);}
}
function blade(c,reach,alpha){
 if(bladeSprite===undefined){
  try{const s=typeof OffscreenCanvas==='function'?new OffscreenCanvas(128,40):document.createElement('canvas');s.width=128;s.height=40;const b=s.getContext('2d');if(b){paintBlade(b);bladeSprite=s;}else bladeSprite=null;}catch{bladeSprite=null;}
 }
 const width=Math.max(38,Math.min(90,reach*.23));
 c.globalAlpha=clamp(alpha);c.imageSmoothingEnabled=false;
 if(bladeSprite)c.drawImage(bladeSprite,-reach*.08,-width/2,reach*1.08,width);
 else{c.save();c.translate(-reach*.08,-width/2);c.scale(reach*1.08/128,width/40);paintBlade(c);c.restore();}
}
function visible(s,bounds){
 if(!bounds)return true;const r=s.reach+100;
 return s.x+r>=bounds.minX&&s.x-r<=bounds.maxX&&s.y+r>=bounds.minY&&s.y-r<=bounds.maxY;
}
function sector(c,inner,outer,a,b,color,alpha){
 if(Math.abs(a-b)<.001)return;
 const lo=Math.min(a,b),hi=Math.max(a,b);c.globalAlpha=clamp(alpha);c.fillStyle=color;c.beginPath();
 c.arc(0,0,outer,lo,hi);c.arc(0,0,inner,hi,lo,true);c.closePath();c.fill();
}
export function drawTitanCharge(c,g,quality=2){
 const cast=g.riftCast,r=g.rift;if(!cast||!r||cast.t<0||cast.t>=TITAN_TIMING.windup)return;
 const q=clamp(cast.t/TITAN_TIMING.windup),p=g.player,a=cast.angle-r.arc*Math.PI/360;
 c.save();c.translate(p.x,p.y);c.rotate(a);
 // Materializing blade and converging red-hot runic fragments.
 blade(c,r.reach,.18+.72*q);
 for(let i=0;i<(quality===2?12:6);i++){const v=i*2.39996+q*1.6,d=16+(1-q)*(34+(i%3)*12);c.globalAlpha=q;c.fillStyle=i%3?'#e7564b':'#ffdf9b';c.fillRect(Math.cos(v)*d,Math.sin(v)*d,3+i%2,3);}
 c.restore();
}
export function drawTitanTrail(c,g,quality=2,bounds){
 for(const s of g.titanSweeps||[]){
  if(s.age<0||s.age>=TITAN_TIMING.trail||!visible(s,bounds))continue;
  const p=titanProgress(s.age),fade=clamp(1-Math.max(0,s.age-TITAN_TIMING.swing)/(TITAN_TIMING.trail-TITAN_TIMING.swing));
  const end=titanBladeAngle(s,p),start=titanBladeAngle(s,Math.max(0,p-.72));
  c.save();c.translate(s.x,s.y);
  sector(c,s.reach*.14,s.reach,start,end,'#541b31',fade*.24);
  sector(c,s.reach*.68,s.reach,start,end,'#b52743',fade*.56);
  sector(c,s.reach*.88,s.reach,start,end,'#ff694e',fade*.76);
  sector(c,s.reach*.96,s.reach,start,end,'#ffe5a7',fade*.85);
  const n=quality===2?16:8;
  for(let i=0;i<n;i++){const f=(i+.5)/n,a=start+(end-start)*f,d=s.reach*(.73+(i%4)*.07);c.globalAlpha=fade*(.3+.6*f);c.fillStyle=i%3?'#e95b47':'#ffe1a6';c.fillRect(Math.cos(a)*d,Math.sin(a)*d,3+i%3,2+i%2);}
  c.restore();
 }
}
export function drawTitanBlade(c,g,quality=2,bounds){
 for(const s of g.titanSweeps||[]){
  if(s.age<0||s.age>=TITAN_TIMING.swing||!visible(s,bounds))continue;
  const p=titanProgress(s.age),a=titanBladeAngle(s,p);c.save();c.translate(s.x,s.y);c.rotate(a);
  blade(c,s.reach,Math.min(1,(1-p)*5+.1));c.restore();
 }
}

// Unbreakable Fury: persistent steel/gold stance, with bounded pixel accents.
// The old spectral blade above is retained as unused art for a possible future class.
export function drawFuryGround(c,g,quality=2){
 const f=g.rift;if(!f||!(f.remaining>0))return;
 const p=g.player,t=f.age||0,fade=Math.min(1,f.remaining/.25),q=Math.min(1,t/.22);
 c.save();c.translate(Math.round(p.x),Math.round(p.y+8));c.scale(1,.42);
 c.globalAlpha=fade*.55;c.strokeStyle='#b89c65';c.lineWidth=3;
 c.beginPath();c.arc(0,0,29+4*(1-q),0,Math.PI*2);c.stroke();
 c.globalAlpha=fade*.9;c.strokeStyle='#ffe5a1';c.lineWidth=2;
 for(let i=0;i<6;i++){const a=i*Math.PI/3;c.beginPath();c.arc(0,0,26,a,a+.37);c.stroke();}
 if(t<.36){const r=28+t*95;c.globalAlpha=(1-t/.36)*.55;c.strokeStyle='#dbc69a';c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();}
 c.restore();
}
export function drawFuryArmor(c,g,quality=2){
 const f=g.rift;if(!f||!(f.remaining>0))return;
 const p=g.player,t=f.age||0,fade=Math.min(1,f.remaining/.25);
 c.save();c.translate(Math.round(p.x),Math.round(p.y));c.globalAlpha=fade*(.55+.2*Math.sin(t*9));
 c.fillStyle='#ffe3a0';
 for(const sign of [-1,1]){c.fillRect(sign*11-2,-21,4,2);c.fillRect(sign*14-1,-17,2,5);c.fillRect(sign*8-1,-11,3,2);}
 // A compact shower of dry dust and armor sparks, not a magical weapon.
 for(let i=0;i<(quality===0?4:8);i++){const q=(t*.85+i*.19)%1,a=i*2.399963+t*.35,r=15+q*13;c.globalAlpha=fade*(1-q)*.65;c.fillStyle=i%2?'#c6a472':'#fff1bf';c.fillRect(Math.round(Math.cos(a)*r),Math.round(5+Math.sin(a)*r*.5-q*27),2,2);}
 c.restore();
}
