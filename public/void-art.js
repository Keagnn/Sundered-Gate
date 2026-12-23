// Shared, bounded procedural effects: one cached texture per effect; no image assets or particle allocations.
const TAU=Math.PI*2, textures=new Map();
function texture(key,size,paint){
 if(textures.has(key))return textures.get(key);
 let canvas=null;
 try{canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(size,size):document.createElement('canvas');canvas.width=size;canvas.height=size;const c=canvas.getContext('2d');if(!c)canvas=null;else{c.translate(size/2,size/2);paint(c);}}catch{canvas=null;}
 textures.set(key,canvas);return canvas;
}
export function drawVoidArrow(ctx,x,y,angle){
 const sprite=texture('arrow',64,c=>{
   c.shadowColor='#896aff';c.shadowBlur=10;c.fillStyle='#613eb4';c.fillRect(-23,-3,24,6);
   c.fillStyle='#d8c2ff';c.fillRect(-22,-1,23,2);c.fillStyle='#9c7cff';c.fillRect(-22,-4,5,8);
   c.beginPath();c.moveTo(7,0);c.lineTo(-2,-5);c.lineTo(-2,5);c.closePath();c.fillStyle='#cbb7ff';c.fill();c.shadowBlur=0;c.fillStyle='#faf1ff';c.fillRect(0,-1,5,2);
 });
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);
 if(sprite)ctx.drawImage(sprite,-32,-32);else{ctx.fillStyle='#b7a0ff';ctx.fillRect(-23,-2,29,4);}
 ctx.restore();
}
export function drawBlackHole(ctx,x,y,r,t,duration=2.4,quality=2){
 const sprite=texture('vortex',160,c=>{
   const glow=c.createRadialGradient(0,0,5,0,0,78);
   glow.addColorStop(0,'#020108');glow.addColorStop(.14,'#08051b');glow.addColorStop(.22,'#e2c9ff');glow.addColorStop(.29,'#8945dd');glow.addColorStop(.45,'#472386a6');glow.addColorStop(1,'#1b0b3800');
   c.fillStyle=glow;c.fillRect(-80,-80,160,160);
   for(let i=0;i<4;i++){
     c.save();c.rotate(i*TAU/4);c.strokeStyle=i%2?'#9971ffb0':'#79d8ff9c';c.lineWidth=2;
     c.beginPath();for(let j=0;j<=28;j++){const q=j/28,a=q*2.6,d=67-49*q;const px=Math.cos(a)*d,py=Math.sin(a)*d;if(!j)c.moveTo(px,py);else c.lineTo(px,py);}c.stroke();c.restore();
   }
   c.fillStyle='#03020a';c.beginPath();c.arc(0,0,13,0,TAU);c.fill();
 });
 const fade=Math.min(1,t/.16+.15,(duration-t)/.28);
 if(fade<=0)return;
 ctx.save();ctx.translate(x,y);ctx.globalAlpha=Math.max(0,fade);
 ctx.strokeStyle='#9c72e8a0';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.stroke();
 ctx.save();ctx.rotate(t*2.8);if(sprite)ctx.drawImage(sprite,-r,-r,r*2,r*2);else{ctx.fillStyle='#25144799';ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.fill();ctx.fillStyle='#05020c';ctx.beginPath();ctx.arc(0,0,r*.17,0,TAU);ctx.fill();}ctx.restore();
 const n=[10,18,28][quality]||18;
 for(let i=0;i<n;i++){
   const p=(t*.92+i/n)%1,dist=r*(1-p*.87),a=i*2.399963+t*3.2+p*3;
   const xx=Math.cos(a)*dist,yy=Math.sin(a)*dist;
   ctx.fillStyle=i%3===0?'#e1caff':i%3===1?'#785dff':'#7ad6ff';ctx.fillRect(Math.round(xx),Math.round(yy),p>.7?3:2,p>.7?3:2);
 }
 ctx.restore();
}
