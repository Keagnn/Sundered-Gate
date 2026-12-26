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

// Unbreakable Fury: body-sized heat surge, flying grit and armor sparks.
// No persistent ring, expensive shadows, or per-frame particle allocations.
const clamp01=v=>Math.max(0,Math.min(1,v));
export function drawFuryGround(c,g,quality=2){
 const f=g.rift;if(!f||!(f.remaining>0))return;
 const p=g.player,t=f.age||0,fade=clamp01(f.remaining/.25);
 c.save();c.translate(Math.round(p.x),Math.round(p.y+8));
 // Grounded boot-stomp: broken earth, shock dust and angular flying debris.
 if(t<.58){
  const q=clamp01(t/.58),r=12+q*88,n=quality===0?8:quality===1?12:18;
  for(let i=0;i<n;i++){
   const a=i*2.399963,d=r*(.52+(i%5)*.12),x=Math.cos(a)*d,y=Math.sin(a)*d*.45;
   c.globalAlpha=(1-q)*fade*.62;c.fillStyle=i%2?'#8e5d43':'#c29b76';
   c.fillRect(Math.round(x-4-q*5),Math.round(y-2),Math.ceil(8+q*10),3+(i%3));
   c.globalAlpha=(1-q)*fade;c.fillStyle=i%3?'#a48162':'#efcb97';
   c.fillRect(Math.round(x),Math.round(y-Math.sin(q*Math.PI)*(8+i%4*5)),3+i%3,3);
  }
 }
 c.restore();
}
// Draw immediately behind the character so the charge wraps their body, not the ground.
export function drawFurySurge(c,g,quality=2){
 const f=g.rift;if(!f||!(f.remaining>0))return;
 const p=g.player,t=f.age||0,fade=clamp01(f.remaining/.30),ignite=clamp01(t/.16);
 c.save();c.translate(Math.round(p.x),Math.round(p.y));
 const pulse=.88+.12*Math.sin(t*15),n=quality===0?6:quality===1?9:12;
 // Staggered pixel-shaped tongues of heat climb from boots past the helmet.
 const flare=1.16+Math.max(0,1-t/.38)*.32;
 const alpha=fade*ignite;
 for(let i=0;i<n;i++){
  const q=(t*(1.6+(i%3)*.21)+i*.183)%1,a=i*2.399963;
  const x=Math.round(Math.cos(a)*(18+q*14)*flare),y=Math.round(9-q*52*flare+Math.sin(a)*5);
  const w=(i%3+3)*2,h=Math.round((18+i%4*7)*(1-.35*q)*flare),lean=Math.round(Math.sin(a+t*6)*7);
  const opacity=alpha*(.45+.55*Math.sin(Math.PI*q))*pulse;
  c.globalAlpha=opacity*.72;c.fillStyle='#8f341e';
  c.fillRect(x-w,y-h*.55,w*2,h);
  c.globalAlpha=opacity*.92;c.fillStyle='#e26328';
  c.fillRect(x-Math.floor(w/2),y-h*.75,w,h);
  c.fillRect(x+lean-2,y-h-4,4,Math.round(h*.55));
  c.globalAlpha=opacity;c.fillStyle='#ff9c43';
  c.fillRect(x-2,y-h*.55,4,Math.round(h*.75));
  c.fillStyle='#ffdf9c';c.fillRect(x-1,y-h*.35,2,5);
 }
 // Side plumes frame the helmet and shoulders, leaving the actual sprite readable.
 for(const side of [-1,1]){
  const lift=Math.round(Math.sin(t*17+side*1.7)*5),x=side*23;
  c.globalAlpha=alpha*.65;c.fillStyle='#972e20';
  c.fillRect(x-5,-29+lift,10,22);c.fillRect(x+side*4-3,-43+lift,6,21);c.fillRect(x+side*6-1,-52+lift,3,13);
  c.globalAlpha=alpha*.88;c.fillStyle='#f18838';
  c.fillRect(x-2,-26+lift,4,16);c.fillRect(x+side*4-1,-36+lift,3,12);
  c.fillStyle='#ffda8c';c.fillRect(x-1,-19+lift,2,8);
 }
 // The initial pressure burst sends angular rays upward/outward for a split second.
 if(t<.32){
  const q=clamp01(t/.32);c.globalAlpha=(1-q)*fade*.65;c.fillStyle='#ffd394';
  for(let i=0;i<7;i++){const x=(i-3)*8*(1+q),y=-12-Math.sin(i*Math.PI/6)*(25+q*22);c.fillRect(Math.round(x),Math.round(y),2,Math.round(11*(1-q)+2));}
 }
 c.restore();
}
export function drawFuryArmor(c,g,quality=2){
 const f=g.rift;if(!f||!(f.remaining>0))return;
 const p=g.player,t=f.age||0,fade=clamp01(f.remaining/.25);
 c.save();c.translate(Math.round(p.x),Math.round(p.y));
 const count=quality===0?7:quality===1?12:18;
 // Front-layer turbulent hot embers; rising sparks drift behind moving characters.
 for(let i=0;i<count;i++){
  const q=(t*(.85+(i%3)*.19)+i*.173)%1,a=i*2.399963+t*.24,r=15+q*22;
  const x=Math.round(Math.cos(a)*r-(p.moving?Math.cos(p.turn||0)*q*15:0));
  const y=Math.round(8+Math.sin(a)*r*.32-q*59);
  c.globalAlpha=fade*Math.sin(q*Math.PI)*.72;c.fillStyle=i%3?'#f16b27':'#fff1bd';
  c.fillRect(x,y,i%4===0?3:2,i%3===0?4:2);
 }
 c.restore();
}
