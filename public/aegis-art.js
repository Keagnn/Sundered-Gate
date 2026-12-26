// Arcane Aegis: shared cached pixel-art layers, with bounded animated
// refraction, runes and shatter fragments. All state is cosmetic.
const TAU=Math.PI*2,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export const AEGIS_VFX=Object.freeze({rise:.24,impact:.18,shatter:.38});
const cache=new Map();
const outline=[[-12,-43],[12,-43],[25,-35],[34,-23],[38,-7],[38,10],[29,28],[15,39],[0,43],[-15,39],[-29,28],[-38,10],[-38,-7],[-34,-23],[-25,-35]];
function poly(c,pts,color){c.fillStyle=color;c.beginPath();for(let i=0;i<pts.length;i++){const [x,y]=pts[i];if(i)c.lineTo(Math.round(x),Math.round(y));else c.moveTo(Math.round(x),Math.round(y));}c.closePath();c.fill();}
function line(c,pts,color,width=1,close=false){c.strokeStyle=color;c.lineWidth=width;c.beginPath();for(let i=0;i<pts.length;i++){const [x,y]=pts[i];if(i)c.lineTo(Math.round(x),Math.round(y));else c.moveTo(Math.round(x),Math.round(y));}if(close)c.closePath();c.stroke();}
const facet=(c,x,y,size,color)=>poly(c,[[x,y-size],[x+size*.66,y],[x,y+size],[x-size*.66,y]],color);
function ring(c,r,color,width){c.strokeStyle=color;c.lineWidth=width;c.beginPath();for(let i=0;i<=32;i++){const a=i*TAU/32,x=Math.round(Math.cos(a)*r),y=Math.round(Math.sin(a)*r);if(i)c.lineTo(x,y);else c.moveTo(x,y);}c.closePath();c.stroke();}
function paint(c,kind){
 if(kind==='shell'){
  // Dark sapphire edge, translucent crystal facets, clear center.
  poly(c,outline,'#245e9d22');
  line(c,outline,'#224b9f88',7,true);
  line(c,outline,'#559fe5bd',3,true);
  line(c,outline,'#b4eaffb0',1,true);
  for(const side of [-1,1]){
   const s=x=>x*side;
   poly(c,[[s(12),-43],[s(25),-35],[s(34),-23],[s(23),-16],[s(17),-32]],'#62d6fc35');
   poly(c,[[s(34),-23],[s(38),-7],[s(38),10],[s(29),28],[s(24),11],[s(29),-8]],'#277ada38');
   poly(c,[[s(29),28],[s(15),39],[0,43],[s(13),32],[s(21),21]],'#7fdfff38');
   line(c,[[s(25),-35],[s(23),-16],[s(29),-8],[s(24),11],[s(29),28]],'#89d9ff66',1);
   line(c,[[s(12),-40],[s(24),-32],[s(31),-21]],'#c6f3ffde',2);
   line(c,[[s(37),-2],[s(37),9],[s(29),25]],'#57c3f7ce',2);
   facet(c,s(34),-20,5,'#72d2ff');facet(c,s(34),-20,2,'#f2fdff');
   facet(c,s(28),29,4,'#72d2ff');facet(c,s(28),29,1.5,'#e8fbff');
  }
  poly(c,[[-8,-43],[0,-49],[8,-43],[0,-37]],'#367bc8');
  poly(c,[[-4,-43],[0,-47],[4,-43],[0,-39]],'#d8f8ff');
  line(c,[[-14,36],[0,43],[14,36]],'#c0f4ffbb',2);
 }else if(kind==='seal'){
  ring(c,36,'#2455b4b0',5);ring(c,36,'#89d9ff',1.5);ring(c,29,'#64a8e2aa',1);ring(c,22,'#356bbb99',1);
  for(let i=0;i<8;i++){
   c.save();c.rotate(i*TAU/8);
   line(c,[[0,-35],[-5,-30],[0,-25],[5,-30],[0,-35]],'#b5ecff',1.5);
   line(c,[[0,-25],[0,-22]],'#79c9ff',1.5);
   c.fillStyle='#effaff';c.fillRect(-1,-31,2,2);
   c.restore();
  }
 }else if(kind==='fracture'){
  for(const side of [-1,1]){
   line(c,[[side*36,-9],[side*26,-4],[side*29,8],[side*16,19],[side*23,30]],'#e6f9ff',1.5);
   line(c,[[side*26,-4],[side*17,-16],[side*21,-24]],'#99d9ff',1);
   line(c,[[side*29,8],[side*18,5],[side*12,13]],'#8acfff',1);
  }
 }
}
function sprite(c,kind){
 let image=cache.get(kind);
 if(!image){
  try{const canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(112,112):document.createElement('canvas');canvas.width=112;canvas.height=112;const sc=canvas.getContext('2d');if(sc){sc.translate(56,56);paint(sc,kind);image=canvas;cache.set(kind,image);}}catch{/* Headless renderers use the same bounded vector layer. */}
 }
 if(image)c.drawImage(image,-56,-56);else paint(c,kind);
}
function active(a){return a&&a.remaining>0&&a.hp>0;}
function opacity(a){return (.64+.36*clamp(a.hp/Math.max(1,a.capacity)))*(.68+.32*clamp(a.remaining/.32));}
export function drawAegisGround(c,g){
 const a=g.aegis;if(!active(a))return;
 const p=g.player,age=a.visualAge??0,t=g.time??0,rise=clamp(age/AEGIS_VFX.rise);
 c.save();c.translate(p.x,p.y+5);c.scale(.84+.16*rise,.29+.055*rise);c.rotate(t*.8);
 c.globalAlpha=opacity(a)*(.70+.25*Math.sin(t*4)**2);sprite(c,'seal');
 c.restore();
}
export function drawAegis(c,g){
 const a=g.aegis;if(!a||(!active(a)&&!(a.visualBreak>0)))return;
 const p=g.player,t=g.time??0;
 c.save();c.translate(p.x,p.y-17);
 if(!active(a)){
  // The shield is already broken mechanically; only dissipating fragments remain.
  const q=clamp(1-a.visualBreak/AEGIS_VFX.shatter),fade=(1-q)**1.1;
  for(let i=0;i<14;i++){
   const angle=i*TAU/14,dist=31+q*(20+i%3*6),x=Math.cos(angle)*dist,y=Math.sin(angle)*dist*1.1+q*q*14;
   c.save();c.translate(x,y);c.rotate(angle+q*2*(i%2?1:-1));c.globalAlpha=fade*.83;
   poly(c,[[-3,-5],[4,-2],[2,5],[-4,2]],i%3?'#70c9ff':'#d8f7ff');
   line(c,[[-3,-5],[4,-2],[2,5]],'#ebfaff',1);c.restore();
  }
  c.restore();return;
 }
 const age=a.visualAge??0,rise=clamp(age/AEGIS_VFX.rise),ease=1-(1-rise)**3,health=clamp(a.hp/Math.max(1,a.capacity)),alpha=opacity(a);
 c.scale(.88+.12*ease,.88+.12*ease);
 c.globalAlpha=alpha*(.75+.25*ease);sprite(c,'shell');
 if(health<.62){c.globalAlpha=alpha*clamp((.65-health)/.40)*.88;sprite(c,'fracture');}
 // Orbiting light refraction gives the shell volume without obscuring the hero.
 for(let i=0;i<10;i++){
  const angle=t*1.7+i*TAU/10,depth=Math.sin(angle),x=Math.cos(angle)*37,y=depth*38;
  c.globalAlpha=alpha*(.36+.52*(depth+1)/2);
  c.fillStyle=i%3===0?'#effcff':'#8cdbff';c.fillRect(Math.round(x)-1,Math.round(y)-1,i%3===0?3:2,2);
 }
 if(rise<1){
  const q=ease;c.globalAlpha=(1-rise)*.78;c.save();c.scale(1.02+q*.20,1.16+q*.23);ring(c,38,'#c5f5ff',2);c.restore();
 }
 if(a.flash>0){
  const q=clamp(1-a.flash/AEGIS_VFX.impact);c.globalAlpha=(1-q)*.92;
  c.save();c.scale(1+q*.24,1.16+q*.27);ring(c,38,'#ecfbff',3-q*2);c.restore();
  c.globalAlpha=(1-q)*.3;sprite(c,'shell');
 }
 c.restore();
}
