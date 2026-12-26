// Shared game/skill-preview fireball VFX. Finite low-resolution pixel frames;
// no per-frame emission, allocations, gradients, or unbounded particle growth.
const TAU=Math.PI*2,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const FIREBALL_VFX=Object.freeze({duration:.68,launchDuration:.24,gatherDuration:.24,cap:12});
const cache=new Map();
const specs={bolt:[84,48,58,24,12],ground:[144,144,72,72,16],plume:[116,132,58,105,16],launch:[84,58,42,29,8],gather:[64,64,32,32,8],burn:[44,42,22,31,8]};
function surface(w,h){try{const s=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas');s.width=w;s.height=h;return s;}catch{return null;}}
function poly(c,pts,col){c.fillStyle=col;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(Math.round(x),Math.round(y)):c.moveTo(Math.round(x),Math.round(y)));c.closePath();c.fill();}
function rect(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));}
function paint(c,k,q){
 c.save();
 if(k==='bolt'){
  const a=q*TAU,f=Math.sin(a),f2=Math.cos(a*2);
  // Turbulent multi-tongued comet tail with blackened outer edge, molten core and sparks.
  poly(c,[[-54,-2],[-32,-5-f*3],[-43,-12],[-19,-10],[-10,-15],[7,-16],[16,-8],[20,0],[16,9],[7,16],[-9,13],[-23,10],[-39,15],[-31,6]],'#70251d');
  poly(c,[[-48,-2],[-22,-4],[-34,-9],[-12,-8-f2*3],[-6,-12],[7,-12],[15,-6],[17,0],[12,9],[1,12],[-14,8],[-35,10],[-22,2]],'#e35b25');
  poly(c,[[-33,1],[-17,-5],[-24,-7],[-5,-7],[2,-10],[12,-5],[14,1],[8,8],[-5,9],[-14,5],[-25,7]],'#ffad37');
  poly(c,[[-15,0],[-4,-5],[6,-7],[11,-2],[10,4],[4,7],[-5,5]],'#ffe69b');
  rect(c,0,-3,7,6,'#fff7d2');rect(c,-8,-1,8,2,'#fff1ac');
  for(let i=0;i<7;i++){const t=(i*.137+q)%1;rect(c,-16-t*38,Math.sin(i*2.4+a)*(.5+t)*14,2+i%3,1+i%2,i%2?'#fda139':'#ffd778');}
 }else if(k==='ground'){
  const f=1-q,r=64*Math.min(1,.17+q*3.5);
  c.globalAlpha=.25*f;c.fillStyle='#bb4b22';c.beginPath();c.arc(0,0,r,0,TAU);c.fill();
  // Irregular flame crests propagate outward, with tapered ember ribbons.
  for(let i=0;i<16;i++){
   const a=i*TAU/16+q*.27,bend=.11*Math.sin(i*2.39+q*4),mid=r*(.82+.13*Math.sin(i*1.9)),tip=Math.min(68,r+3+Math.sin(i*2.7)*3),width=.11+.07*Math.sin(i*2.3)**2;
   const pt=(rr,off)=>[Math.cos(a+off)*rr,Math.sin(a+off)*rr];
   c.globalAlpha=f*.92;poly(c,[pt(mid-5,-width),pt(mid,-width*1.4),pt(tip,bend),pt(mid+4,width*.75),pt(mid-8,width*1.2)],'#ad431e');
   c.globalAlpha=f*.84;poly(c,[pt(mid-4,-width*.7),pt(mid,-width),pt(tip-2,bend),pt(mid+1,width*.57),pt(mid-6,width*.68)],i%3?'#ff922d':'#ffb54b');
   c.globalAlpha=f*.75;poly(c,[pt(mid-4,-width*.3),pt(mid,-width*.46),pt(tip-5,bend),pt(mid-1,width*.29)],'#ffe099');
  }
  for(let i=0;i<16;i++){const a=i*2.39996,d=r*(.4+.5*((i*7)%13)/13),x=Math.cos(a)*d,y=Math.sin(a)*d;c.globalAlpha=f*.75;rect(c,x,y,2+i%4,2,i%3?'#ff8f31':'#fff0b1');}
 }else if(k==='plume'){
  const f=1-q,t=Math.min(1,q*5),rise=q*34,spread=16+q*28;
  // Ash billows roll upward behind the hot core.
  for(let i=0;i<6;i++){const a=i*2.39996,x=Math.cos(a)*spread*.7,y=-rise-(i%3)*8,r=9+q*9;
   c.globalAlpha=f*.62;poly(c,[[x-r,y-3],[x-r*.7,y-r],[x+2,y-r-4],[x+r,y-5],[x+r,y+5],[x+5,y+r],[x-r*.8,y+r*.6]],i%2?'#534043':'#70504b');}
  // The explosion blooms from the center, with irregular tongues bending
  // outward; shorter front flames occlude the central hot column.
  const bloom=Math.sin(Math.PI*Math.min(.98,q+.12));
  for(let i=0;i<9;i++){
   const lane=[-3,3,-2,2,-1,1,0,-1.6,1.6][i],x=lane*(4+t*6),base=3+(i>6?6:0),
   h=(27+(3-Math.abs(lane))*14+(i%3)*5)*bloom*(i>6?.48:1),w=10+Math.abs(lane)*2,
   lean=lane*(5+q*4)+Math.sin(i*2.4+q*5)*7;
   c.globalAlpha=f*.97;
   poly(c,[[x-w,base],[x-w-2,base-h*.24],[x-w*.6,base-h*.49],[x+lean*.32,base-h*.68],[x+lean,base-h-5],[x+lean*.66+w*.3,base-h*.47],[x+w*.75,base-h*.29],[x+w+2,base-h*.07],[x+w*.6,base+3]],'#a43d21');
   poly(c,[[x-w*.7,base],[x-w*.5,base-h*.35],[x+lean*.35,base-h*.55],[x+lean*.8,base-h],[x+lean*.43+w*.35,base-h*.39],[x+w*.55,base-h*.24],[x+w*.65,base]],i%2?'#fa7727':'#ff9e32');
   poly(c,[[x-w*.36,base],[x-w*.32,base-h*.22],[x+lean*.26,base-h*.48],[x+lean*.52,base-h*.66],[x+w*.22,base-h*.26],[x+w*.42,base]],'#ffdf80');
  }
  c.globalAlpha=Math.max(0,1-q*4);poly(c,[[-19,0],[-13,-13],[-5,-25],[6,-24],[18,-13],[23,0],[7,9],[-8,8]],'#fff5c5');
  for(let i=0;i<18;i++){const a=i*2.39996,d=7+q*(28+i%6*4),x=Math.cos(a)*d,y=Math.sin(a)*d*.55-q*(18+i%4*10);c.globalAlpha=f*.92;rect(c,x,y,2+i%3,2+i%4,i%3?'#ff9b3e':'#fff3bd');}
 }else if(k==='launch'){
  const f=1-q,r=9+q*20;c.globalAlpha=f*.8;
  for(let i=0;i<8;i++){const a=i*TAU/8+q*1.4,x=Math.cos(a)*r,y=Math.sin(a)*r*.62;rect(c,x,y,3,2,'#e87b2b');rect(c,x+1,y-1,2,2,'#ffe2a2');}
  poly(c,[[-19,-3],[-5,-8],[4,-13],[12,-7],[25,0],[9,7],[0,10],[-5,4]],'#b94522');
  poly(c,[[-8,0],[3,-7],[16,-2],[20,0],[6,5]],'#ffc14a');rect(c,2,-2,9,4,'#fff1b0');
 }else if(k==='gather'){
  const r=23-q*13;
  c.globalAlpha=.4+.5*q;c.strokeStyle='#dc6c2c';c.lineWidth=2;
  for(let i=0;i<6;i++){const a=i*TAU/6+q*2;c.beginPath();c.arc(0,0,r,a,a+.52);c.stroke();rect(c,Math.cos(a)*r,Math.sin(a)*r,3,3,'#ffb755');}
  c.globalAlpha=.35+.65*q;const core=2+q*6;
  poly(c,[[-core,0],[-core*.6,-core],[0,-core-2],[core,-core*.4],[core,core*.5],[0,core],[-core*.8,core*.5]],'#e75f24');
  rect(c,-core*.45,-core*.45,core*.9,core*.9,'#ffe8a0');
 }else if(k==='burn'){
  for(let i=0;i<3;i++){const x=(i-1)*11,wave=Math.sin(q*TAU+i*2.4),h=10+i%2*4+wave*4;
   poly(c,[[x-5,0],[x-4,-h*.6],[x+wave*4,-h],[x+5,-h*.32],[x+4,0]],'#a53b23');
   poly(c,[[x-3,0],[x-2,-h*.45],[x+wave*2,-h*.76],[x+3,0]],'#ff922e');
   rect(c,x-1,-4,2,4,'#ffe399');
   rect(c,x+wave*3,-h-4,2,2,'#f5b75a');
  }
 }
 c.restore();
}
function sprite(c,k,q){
 const [w,h,x,y,n]=specs[k],i=Math.min(n-1,Math.floor(clamp(q,0,1)*n)),key=k+':'+i;let s=cache.get(key);
 if(!s){s=surface(w,h);if(s){const ctx=s.getContext('2d');ctx.translate(x,y);paint(ctx,k,i/(n-1));cache.set(key,s);}}
 if(s)c.drawImage(s,-x,-y);else paint(c,k,q);
}
export function drawFireball(c,b,time=0){
 c.save();c.translate(Math.round(b.x),Math.round(b.y));c.rotate(b.angle||0);sprite(c,'bolt',((time*2.7)%1+1)%1);c.restore();
}
export function drawFireballBurst(c,b){
 const q=clamp(b.t/FIREBALL_VFX.duration,0,1);
 c.save();c.translate(b.x,b.y);c.save();c.scale(b.r/64,b.r/64);sprite(c,'ground',q);c.restore();
 const scale=clamp(b.r/95,.7,1.55);c.scale(scale,scale);sprite(c,'plume',q);c.restore();
}
export function drawFireballLaunch(c,b){
 if(!b||b.t>=FIREBALL_VFX.launchDuration)return;
 c.save();c.translate(b.x,b.y);c.rotate(b.angle||0);sprite(c,'launch',b.t/FIREBALL_VFX.launchDuration);c.restore();
}
export function drawFireballGather(c,p,angle,q){
 c.save();c.translate(p.x+Math.cos(angle)*18,p.y+Math.sin(angle)*18);sprite(c,'gather',clamp(q,0,1));c.restore();
}
export function drawFireballBurn(c,e,time){
 c.save();c.translate(Math.round(e.x),Math.round(e.y-e.r*.4));const s=clamp(e.r/15,.7,1.6);c.scale(s,s);sprite(c,'burn',((time*2.8+e.x*.013)%1+1)%1);c.restore();
}
export function addFireballBurst(g,x,y,r){
 if(g.fireBursts.length>=FIREBALL_VFX.cap)g.fireBursts.shift();
 g.fireBursts.push({x,y,r,t:0});
}
