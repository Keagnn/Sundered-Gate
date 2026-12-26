// Warrior Knockback: cached earth, pressure and dust layers, with a bounded
// set of directional impact streaks. Artwork is independent of hit resolution.
const TAU=Math.PI*2,clamp=x=>Math.max(0,Math.min(1,x));
export const KNOCKBACK_VFX=Object.freeze({duration:.62,reachTime:.16,maxImpacts:10});
const cache=new Map();
const pt=(r,a)=>[Math.cos(a)*r,Math.sin(a)*r];
function poly(c,pts,fill){
 c.fillStyle=fill;c.beginPath();
 for(let i=0;i<pts.length;i++){const [x,y]=pts[i];if(i)c.lineTo(Math.round(x),Math.round(y));else c.moveTo(Math.round(x),Math.round(y));}
 c.closePath();c.fill();
}
function line(c,pts,color,width){
 c.strokeStyle=color;c.lineWidth=width;c.beginPath();
 for(let i=0;i<pts.length;i++){const [x,y]=pts[i];if(i)c.lineTo(Math.round(x),Math.round(y));else c.moveTo(Math.round(x),Math.round(y));}c.stroke();
}
function paint(c,kind){
 if(kind==='fracture'){
  // Ground fissures spread outward in irregular branches, never a solid decal.
  for(let i=0;i<12;i++){
   const a=i*TAU/12+.07*Math.sin(i*3),r=43+(i*17%21),bend=i%2?.09:-.09;
   const path=[pt(9,a),pt(r*.34,a+bend),pt(r*.49,a-bend*.5),pt(r*.76,a+bend*.6),pt(r,a)];
   line(c,path,'#211b1b',3.4);line(c,path,'#886747',.9);
   const branch=[path[2],pt(r*.64,a+bend*2),pt(r*.77,a+bend*2.4)];
   line(c,branch,'#32251f',1.8);
   if(i%2===0)line(c,[path[3],pt(r*.87,a-bend*1.6)],'#513a2a',1.6);
  }
 }else if(kind==='pressure'){
  // A pale compression crest over a thick scalloped bronze dust front.
  for(let i=0;i<20;i++){
   const a=i*TAU/20,span=TAU/20,r=60+(i*13%5),tip=a+(i%2?.04:-.04);
   poly(c,[pt(r-22,a-span*.55),pt(r-13,a-span*.62),pt(r-5,a-span*.45),pt(r,tip),pt(r-5,a+span*.53),pt(r-13,a+span*.62),pt(r-24,a+span*.12)],'#68452c99');
   poly(c,[pt(r-14,a-span*.50),pt(r-6,a-span*.48),pt(r,tip),pt(r-4,a+span*.47),pt(r-11,a+span*.48),pt(r-17,a+.02)],i%3===0?'#b8946d':'#9f7455');
   poly(c,[pt(r-5,a-span*.4),pt(r,tip),pt(r-4,a+span*.34),pt(r-7,a+.015)],'#eed8b3');
   if(i%2===0)line(c,[pt(r-15,a-span*.35),pt(r-9,a+.02),pt(r-16,a+span*.3)],'#ddbd8b',1.6);
  }
 }else if(kind==='dust'){
  // Low trailing dust banks with irregular silhouette; varied hues add depth.
  for(let i=0;i<18;i++){
   const a=i*TAU/18+.07,span=.16,r=51+(i*7%12);
   poly(c,[pt(r-14,a-span),pt(r-4,a-span*1.35),pt(r+2,a-span*.47),pt(r-2,a+span*.22),pt(r+3,a+span*.85),pt(r-7,a+span*1.45),pt(r-19,a+span*.35)],i%3===0?'#95714e99':'#634b3f9c');
   poly(c,[pt(r-7,a-span*.6),pt(r+1,a-span*.22),pt(r-2,a+span*.42),pt(r-11,a+span*.74)],'#c9a87b99');
  }
 }else if(kind==='center'){
  // Short physical blast flash and radial streaks, not a magical seal.
  for(let i=0;i<12;i++){
   const a=i*TAU/12,far=35+(i*11%25);
   poly(c,[pt(8,a-.12),pt(28,a-.06),pt(far,a+.015),pt(27,a+.11),pt(10,a+.15)],'#d5b58c');
   poly(c,[pt(9,a-.045),pt(far*.87,a+.015),pt(17,a+.055)],'#fff0d7');
  }
  poly(c,Array.from({length:12},(_,i)=>pt(i%2?10:21,i*TAU/12)),'#f9e2bb');
  poly(c,Array.from({length:8},(_,i)=>pt(i%2?5:11,i*TAU/8)),'#fff6e2');
 }
}
function sprite(c,kind){
 let img=cache.get(kind);
 if(!img){
  try{const s=typeof OffscreenCanvas==='function'?new OffscreenCanvas(144,144):document.createElement('canvas');s.width=144;s.height=144;const cc=s.getContext('2d');if(cc){cc.translate(72,72);paint(cc,kind);img=s;cache.set(kind,s);}}catch{/* Canvas-free test fallback. */}
 }
 if(img)c.drawImage(img,-72,-72);else paint(c,kind);
}
function layer(c,kind,scale,angle,alpha){
 if(scale<=0||alpha<=0)return;
 c.save();c.globalAlpha=clamp(alpha);c.rotate(angle);c.scale(scale,scale);sprite(c,kind);c.restore();
}
const active=b=>b&&b.t>=0&&b.t<KNOCKBACK_VFX.duration&&b.r>0;
function progress(b){return 1-(1-clamp(b.t/KNOCKBACK_VFX.reachTime))**2;}
export function drawKnockbackGround(c,b,quality=2){
 if(!active(b))return;
 const q=b.t/KNOCKBACK_VFX.duration,ease=progress(b),s=b.r/64,fade=(1-q)**1.3;
 c.save();c.translate(b.x,b.y);
 layer(c,'fracture',s*(.18+.82*ease),0,fade*.78);
 layer(c,'dust',s*(.2+.8*ease),-.04,fade*.64);
 if(quality>0)layer(c,'dust',s*(.12+.66*ease),.12,fade*.25);
 layer(c,'center',Math.min(.78,s*.48)*(.45+ease*.65),0,Math.max(0,1-b.t/.15)*.85);
 c.restore();
}
export function drawKnockbackWave(c,b,quality=2){
 if(!active(b))return;
 const q=b.t/KNOCKBACK_VFX.duration,ease=progress(b),s=b.r/64,fade=(1-q)**1.15;
 c.save();c.translate(b.x,b.y);
 // Front rapidly reaches the damage radius; the trailing wave dissipates.
 const front=s*(.10+.90*ease);
 layer(c,'pressure',front,0,fade*.96*Math.max(.2,1-q*.65));
 if(quality>0)layer(c,'pressure',front*.78,.095,fade*.32);
 // Ballistic debris: a fixed budget, no per-frame spawned particles.
 const n=quality===0?12:quality===1?20:30;
 for(let i=0;i<n;i++){
  const a=i*2.399963,travel=.38+(i*7%13)/24,d=b.r*(.09+(ease*.75+q*.14)*travel);
  const x=Math.cos(a)*d,y=Math.sin(a)*d-Math.sin(q*Math.PI)*Math.min(21,b.r*.1)*(1+i%3*.3);
  const size=(2+i%3)*(1-q*.55);
  c.save();c.translate(Math.round(x),Math.round(y));c.rotate(a+q*4*(i%2?1:-1));c.globalAlpha=fade*(.48+i%3*.2);
  c.fillStyle=i%3===0?'#d7b891':'#8b6b50';c.fillRect(-size,-size*.7,size*2,size*1.4);
  c.fillStyle='#edd4b0';c.fillRect(-size,-size*.7,size*1.3,Math.max(1,size*.4));c.restore();
 }
 // Local impact streaks follow the real direction/distance of displaced foes.
 // No additional combat movement or hit effects are caused by this artwork.
 if(b.t<.30)for(let i=0;i<Math.min(b.impacts?.length||0,KNOCKBACK_VFX.maxImpacts);i++){
  const h=b.impacts[i];
  const age=clamp(b.t/.30),distance=Math.min(h.push,105),along=distance*(.25+.75*(1-(1-age)**2));
  c.save();c.translate(h.x-b.x+Math.cos(h.angle)*along,h.y-b.y+Math.sin(h.angle)*along);c.rotate(h.angle);
  c.globalAlpha=(1-age)**1.5*.85;
  const r=Math.max(6,Math.min(23,h.r)),length=Math.min(36,12+distance*.24);
  for(let i=-1;i<=1;i++){
   const yy=i*r*.65;
   poly(c,[[-length,yy],[-2,yy-2],[r*.6,yy],[0,yy+2]],i===0?'#f7e0bb':'#c2a07d');
  }
  c.restore();
 }
 c.restore();
}
