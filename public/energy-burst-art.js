// Shared, original Energy Burst artwork. The wave expands continuously using
// three reusable pixel sprites; no particle allocation or gradients per frame.
const TAU=Math.PI*2,clamp=v=>Math.max(0,Math.min(1,v));
const cache=new Map();
export const ENERGY_BURST_VFX=Object.freeze({duration:.45,reachTime:.18});
const point=(r,a)=>[Math.cos(a)*r,Math.sin(a)*r];
function poly(c,pts,color){c.fillStyle=color;c.beginPath();for(let i=0;i<pts.length;i++){const [x,y]=pts[i];if(i)c.lineTo(Math.round(x),Math.round(y));else c.moveTo(Math.round(x),Math.round(y));}c.closePath();c.fill();}
function line(c,pts,color,width=1){c.strokeStyle=color;c.lineWidth=width;c.beginPath();for(let i=0;i<pts.length;i++){const [x,y]=pts[i];if(i)c.lineTo(Math.round(x),Math.round(y));else c.moveTo(Math.round(x),Math.round(y));}c.stroke();}
function arc(c,r,a,b,color,width){const n=7,pts=Array.from({length:n+1},(_,i)=>point(r,a+(b-a)*i/n));line(c,pts,color,width);}
function paint(c,kind){
 if(kind==='wave'){
  // Broken, interlocking tongues of energy along the full damage perimeter.
  for(let i=0;i<24;i++){
   const a=i*TAU/24,span=TAU/24,twist=i%2?.035:-.035,r=60+i%3;
   poly(c,[point(r-15,a-span*.49),point(r-5,a-span*.58),point(r,a-span*.26),point(64,a+twist),point(r-2,a+span*.43),point(r-9,a+span*.57),point(r-19,a+span*.13)],'#324eae88');
   poly(c,[point(r-8,a-span*.5),point(r-2,a-span*.44),point(63,a+twist),point(r-1,a+span*.44),point(r-6,a+span*.3),point(r-12,a+span*.02)],i%3===0?'#6589e9da':'#35c4ded9');
   poly(c,[point(r-3,a-span*.38),point(63,a+twist),point(r-3,a+span*.37),point(r-4,a+span*.02)],'#aff7ff');
   if(i%2===0)line(c,[point(44,a-span*.25),point(49,a+span*.20),point(54,a-span*.13)],'#76cfe9a6',1.5);
  }
  for(let i=0;i<12;i++){const a=i*TAU/12+.06;arc(c,53,a,a+.26,'#6ba0ed96',1);}
 }else if(kind==='wake'){
  for(let i=0;i<12;i++){
   const a=i*TAU/12;
   arc(c,62,a+.03,a+.38,'#6d77d7',3);
   arc(c,60,a+.05,a+.30,'#9be9ff',1);
   line(c,[point(61,a+.24),point(56,a+.27),point(51,a+.36)],'#46c6e4',1.5);
  }
 }else if(kind==='core'){
  // Bright prismatic discharge under the player, with radiating lightning.
  for(let i=0;i<12;i++){
   const a=i*TAU/12,span=.16,d=39+(i%3)*8;
   poly(c,[point(7,a-span),point(20,a-.08),point(d,a+.03),point(28,a+.17),point(19,a+.08),point(7,a+span)],'#4f6acaad');
   poly(c,[point(8,a-.06),point(22,a-.025),point(d-5,a+.03),point(23,a+.07),point(8,a+.08)],'#88f2f7');
  }
  for(let i=0;i<8;i++){const a=i*TAU/8;arc(c,23,a+.04,a+.50,'#c9fcff',2);}
  poly(c,Array.from({length:16},(_,i)=>point(i%2?10:19,i*TAU/16)),'#abf8ff');
  poly(c,Array.from({length:8},(_,i)=>point(i%2?6:11,i*TAU/8)),'#f4ffff');
 }
}
function sprite(c,kind){
 let image=cache.get(kind);
 if(!image){
  try{const s=typeof OffscreenCanvas==='function'?new OffscreenCanvas(136,136):document.createElement('canvas');s.width=136;s.height=136;const sc=s.getContext('2d');if(sc){sc.translate(68,68);paint(sc,kind);image=s;cache.set(kind,s);}}catch{/* Canvas-free test fallback. */}
 }
 if(image)c.drawImage(image,-68,-68);else paint(c,kind);
}
function layer(c,kind,scale,angle,alpha){
 if(alpha<=0||scale<=0)return;
 c.save();c.rotate(angle);c.scale(scale,scale);c.globalAlpha=alpha;sprite(c,kind);c.restore();
}
export function drawEnergyPulse(c,p){
 if(!p||p.t<0||p.t>=ENERGY_BURST_VFX.duration||p.r<=0)return;
 const q=clamp(p.t/ENERGY_BURST_VFX.duration),reach=clamp(p.t/ENERGY_BURST_VFX.reachTime),ease=1-(1-reach)**2,fade=(1-q)**.8;
 const r=p.r/64,base=r*(.07+.93*ease);
 c.save();c.translate(p.x,p.y);
 // Multiple staggered wave fronts with different thickness and rotation.
 layer(c,'wake',base*.88,-q*.26,fade*.52);
 layer(c,'wave',base,q*.12,fade*.98);
 layer(c,'wake',base*.61,q*.30,fade*.36);
 layer(c,'core',Math.min(.65,r*.48)*(.75+q*.75),-q*.2,Math.max(0,1-q*3)*.9);
 // A fixed number of motes drift through the dissipating wake.
 for(let i=0;i<24;i++){
  const a=i*2.39996,dist=p.r*Math.min(.98,ease*(.48+(i%7)*.075)+q*.12),x=Math.cos(a)*dist,y=Math.sin(a)*dist;
  c.globalAlpha=fade*(.45+i%3*.17);c.fillStyle=i%4?'#6eeaf1':'#e5ffff';
  const size=2+(i%3===0?1:0);c.fillRect(Math.round(x),Math.round(y),size,size);
 }
 c.restore();
}
