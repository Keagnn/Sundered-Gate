// One cached accretion texture, plus bounded animated ribbons and particles.
// All geometry is deterministic so the preview and live game match.
const TAU=Math.PI*2, textures=new Map();
const clamp=v=>Math.max(0,Math.min(1,v));
function texture(key,size,paint){
 if(textures.has(key))return textures.get(key);
 let canvas=null;
 try{canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(size,size):document.createElement('canvas');canvas.width=size;canvas.height=size;const c=canvas.getContext('2d');if(!c)canvas=null;else{c.translate(size/2,size/2);paint(c);}}catch{canvas=null;}
 textures.set(key,canvas);return canvas;
}
function poly(c,pts,color){c.fillStyle=color;c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);c.closePath();c.fill();}
export function drawVoidArrow(ctx,x,y,angle,time=0,quality=2){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);
 const pulse=.85+.15*Math.sin(time*22);
 poly(ctx,[[-68,0],[-30,-12*pulse],[-4,-7],[13,0],[-4,7],[-30,12*pulse]],'#41228677');
 poly(ctx,[[-55,0],[-25,-5],[-7,-4],[12,0],[-7,4],[-25,5]],'#9c5dffb8');
 for(let i=0;i<(quality===2?5:3);i++){
  const a=time*18+i*TAU/5,d=12+i*9;ctx.fillStyle=i%2?'#7164ee':'#c1a4ff';
  ctx.fillRect(-d-13,Math.sin(a)*(.8*d/4+2),5+i%3,2);
 }
 // Black crystal arrowhead and contrasting bright, serrated edge.
 poly(ctx,[[-26,-3],[-4,-3],[-9,-11],[20,0],[-9,11],[-4,3],[-26,3]],'#d6a5ff');
 poly(ctx,[[-25,-1],[2,-1],[-4,-7],[16,0],[-4,7],[2,1],[-25,1]],'#452270');
 poly(ctx,[[2,-4],[16,0],[2,4],[6,0]],'#080413');
 ctx.fillStyle='#fff0ff';ctx.fillRect(10,-1,6,2);ctx.restore();
}
export function drawBlackHole(ctx,x,y,r,t,duration=2.4,quality=2){
 if(t<0||t>=duration)return;
 const sprite=texture('accretion',192,c=>{
  const glow=c.createRadialGradient(0,0,4,0,0,96);
  for(const [p,col] of [[0,'#05010d'],[.18,'#0a0419'],[.24,'#7142bf'],[.36,'#3b1664d9'],[.65,'#29113e99'],[1,'#130c2800']])glow.addColorStop(p,col);
  c.fillStyle=glow;c.fillRect(-96,-96,192,192);
 });
 const emergence=clamp(t/.16),collapse=clamp((duration-t)/.27),size=(.20+.80*(1-(1-emergence)**3))*(.12+.88*collapse);
 const R=r*size,fade=Math.min(1,t/.05+.1,collapse*2);
 ctx.save();ctx.translate(x,y);ctx.globalAlpha=fade;
 if(sprite)ctx.drawImage(sprite,-R,-R,2*R,2*R);
 else{ctx.fillStyle='#29113e99';ctx.beginPath();ctx.arc(0,0,R,0,TAU);ctx.fill();}
 // Offset rotating torn ribbons, thinning inward with visibly different speeds.
 const arms=quality===2?5:3,segments=quality===2?22:14,spin=t*3.8;
 for(let i=0;i<arms;i++){
  const a=i*TAU/arms+spin,phase=i*.9;
  const edge=(j,side)=>{const q=j/segments,d=R*(.96-.76*q),theta=a+q*2.9+.07*Math.sin(q*14+phase+t*7)+side*(.045+.10*Math.sin(q*Math.PI));return [Math.cos(theta)*d,Math.sin(theta)*d];};
  // One filled ribbon and one segmented highlight path per arm, rather
  // than dozens of individual fills for every black hole each frame.
  ctx.fillStyle=i%2?'#5c39b7b5':'#7c37c0c5';ctx.beginPath();ctx.moveTo(...edge(0,-1));
  for(let j=1;j<=segments;j++)ctx.lineTo(...edge(j,-1));
  for(let j=segments;j>=0;j--)ctx.lineTo(...edge(j,1));
  ctx.closePath();ctx.fill();
  ctx.strokeStyle=i%2?'#a4a2ffd0':'#e6a3ffcc';ctx.lineWidth=1.4;ctx.beginPath();
  for(let j=0;j<segments;j+=3){ctx.moveTo(...edge(j,0));ctx.lineTo(...edge(Math.min(segments,j+2),0));}
  ctx.stroke();
 }
 // Fragments stretch into the well; no particle objects or increasing draw count.
 const n=quality===2?34:16;
 for(let i=0;i<n;i++){
  const p=(t*.88+i/n)%1,d=R*(1-p*.79),a=i*2.399963+t*2.4+p*3.2;
  ctx.save();ctx.rotate(a);ctx.fillStyle=i%3===0?'#eac7ff':i%3===1?'#8c65ff':'#6bd0f0';ctx.fillRect(d,-1,3+5*p,2);ctx.restore();
 }
 // Pitch-black center and uneven turbulent high-contrast accretion arcs.
 const core=R*(.20+.016*Math.sin(t*15));
 ctx.fillStyle='#070311';ctx.beginPath();ctx.arc(0,0,core,0,TAU);ctx.fill();
 for(let i=0;i<4;i++){const a=-spin*.8+i*TAU/4;ctx.strokeStyle=i%2?'#c78aff':'#f1d5ff';ctx.lineWidth=Math.max(1,R*.026);ctx.beginPath();ctx.arc(0,0,core+R*.025,a,a+.91);ctx.stroke();}
 // Opening flare and final inward flash communicate the distinct lifecycle.
 const flash=t<.17?1-t/.17:collapse<.42?1-collapse/.42:0;
 if(flash>0){ctx.globalAlpha=fade*flash;poly(ctx,[[0,-R*.48],[R*.065,-R*.07],[R*.6,0],[R*.065,R*.07],[0,R*.48],[-R*.065,R*.07],[-R*.6,0],[-R*.065,-R*.07]],'#f4ddff');}
 ctx.restore();
}
