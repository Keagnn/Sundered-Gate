// Original cached pixel art: spectral roots spread across the ground, then
// luminous tendrils spiral around actual enemies. No skeletal hands.
import {GRASP} from './grasp-of-the-dead.js';
const TAU=Math.PI*2,clamp=v=>Math.max(0,Math.min(1,v)),cache=new Map();
const ease=q=>1-(1-clamp(q))**3;
const FRAMES=12;
function poly(c,p,color){c.fillStyle=color;c.beginPath();for(let i=0;i<p.length;i++){const [x,y]=p[i];if(i)c.lineTo(Math.round(x),Math.round(y));else c.moveTo(Math.round(x),Math.round(y));}c.closePath();c.fill();}
function line(c,p,color,w=1){if(p.length<2)return;c.strokeStyle=color;c.lineWidth=w;c.beginPath();for(let i=0;i<p.length;i++){const [x,y]=p[i];if(i)c.lineTo(Math.round(x),Math.round(y));else c.moveTo(Math.round(x),Math.round(y));}c.stroke();}
function pt(r,a){return [Math.cos(a)*r,Math.sin(a)*r];}
function rect(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
function ribbon(c,p,w=4,bright=true){
 // Deep green silhouette, translucent aura, luminous interior and narrow
 // mint-white ridge. All designed as fixed pixel layers, not shadows.
 line(c,p,'#0f633e56',w+8);
 line(c,p,'#123e2bc7',w+4);
 line(c,p,bright?'#29c478':'#21885a',w);
 line(c,p,bright?'#a0ffca':'#5bdd94',Math.max(1,w*.32));
}
function rootPath(i,reach=1){
 const a=i*TAU/9+.13,seed=i*2.19,count=18,p=[];
 for(let j=0;j<=count;j++){
  const q=j/count,r=(7+q*(51+(i%3)*2))*reach,angle=a+Math.sin(q*5.8+seed)*(.24*(.35+q));
  p.push(pt(r,angle));
 }
 return p;
}
function paintGround(c){
 // Branching wisps follow organic curves, rather than a flat magic circle.
 for(let i=0;i<9;i++){
  const path=rootPath(i);
  ribbon(c,path,4+(i%3===0?1:0),true);
  const a=i*TAU/9+.13,side=i%2?1:-1,start=path[8],bend=path[12];
  const branch=[start,[bend[0]+Math.cos(a+side*1.2)*7,bend[1]+Math.sin(a+side*1.2)*7],pt(48,a+side*.35),pt(61,a+side*.48)];
  ribbon(c,branch,2,false);rect(c,branch[3][0],branch[3][1],2,2,'#bdffd4');
  for(const j of [5,11,15]){
   const [x,y]=path[j],sgn=(j+i)%2?1:-1;
   poly(c,[[x,y],[x+Math.cos(a+sgn*1.6)*6,y+Math.sin(a+sgn*1.6)*6],[x+Math.cos(a)*2,y+Math.sin(a)*2]],'#5ae9a4bd');
  }
 }
 for(let i=0;i<12;i++){const a=i*2.39996,r=10+(i*17)%46,[x,y]=pt(r,a);rect(c,x,y,i%3?2:3,2,i%3?'#2fbf82aa':'#aeffd2');}
}
function helixPoint(q,offset,length){
 const turn=offset+q*TAU*2.30,rad=(16.5-2.8*q)*(1-.35*clamp((q-.88)/.12));
 return {x:Math.cos(turn)*rad,y:6-q*length+Math.sin(turn)*4,front:Math.sin(turn)>=0};
}
function paintBind(c,growth,front){
 // Two asymmetric coils grow upward around the legs and torso. Splitting
 // the near/far portions lets the actual enemy sprite occlude the back
 // of each coil, making the vines look wrapped rather than pasted on.
 for(let vine=0;vine<2;vine++){
  const offset=vine?Math.PI*.93:Math.PI*.14,length=vine?28:37,
   extent=Math.min(1,growth*(vine?.91:1)),steps=54;
  let run=[],segments=[];
  for(let i=0;i<=steps;i++){
   const u=Math.min(extent,i/steps),p=helixPoint(u,offset,length);
   if(p.front===front){
    if(!run.length&&i>0){const prev=helixPoint(Math.min(extent,(i-1)/steps),offset,length);run.push([(prev.x+p.x)*.5,(prev.y+p.y)*.5]);}
    run.push([p.x,p.y]);
   }else if(run.length){const prev=run.at(-1);run.push([(prev[0]+p.x)*.5,(prev[1]+p.y)*.5]);segments.push(run);run=[];}
   if(u>=extent)break;
  }
  if(run.length)segments.push(run);
  for(const p of segments)ribbon(c,p,vine?3:4,front);
  // Discrete hooked thorns and bright moving tips; never leaf or finger shapes.
  for(let j=0;j<6;j++){
   const u=.12+j*.135;if(u>extent)continue;
   const p=helixPoint(u,offset,length);if(p.front!==front)continue;
   const side=p.x>=0?1:-1;
   poly(c,[[p.x,p.y],[p.x+side*5,p.y-4],[p.x+side*2,p.y+2]],front?'#76f5ad':'#35af78');
  }
  const tip=helixPoint(extent,offset,length);
  if(tip.front===front&&extent>.05){
   const side=tip.x>=0?1:-1;
   ribbon(c,[[tip.x,tip.y],[tip.x+side*2,tip.y-3],[tip.x+side,tip.y-6]],2,front);
   rect(c,tip.x+side-1,tip.y-7,2,2,'#d4ffe7');
  }
 }
}
const specs={ground:[144,144,72,72,1],back:[60,66,30,48,FRAMES],front:[60,66,30,48,FRAMES]};
function sprite(c,kind,q=0){
 const [w,h,x,y,n]=specs[kind],i=Math.min(n-1,Math.round(clamp(q)*(n-1))),key=kind+':'+i;let image=cache.get(key);
 if(!image){try{const s=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas');s.width=w;s.height=h;const sc=s.getContext('2d');if(sc){sc.translate(x,y);if(kind==='ground')paintGround(sc);else paintBind(sc,(i+1)/n,kind==='front');image=s;cache.set(key,s);}}catch{}}
 if(image)c.drawImage(image,-x,-y);else if(kind==='ground')paintGround(c);else paintBind(c,(i+1)/n,kind==='front');
}
function visible(a){return a&&a.t>=0&&a.t<GRASP.windup+a.duration+GRASP.release;}
export function drawGraspGround(c,a){
 if(!visible(a))return;
 const q=clamp(a.t/GRASP.windup),fade=1-clamp((a.t-GRASP.windup-a.duration)/GRASP.release);
 const r=a.r/64*(.12+.88*ease(q))*(.8+.2*fade);
 c.save();c.translate(a.x,a.y);c.scale(r,r);c.globalAlpha=fade*(.40+.54*q);sprite(c,'ground');c.restore();
}
export function drawGraspVines(c,a,quality=2){
 if(!visible(a))return;
 const rise=ease(a.t/GRASP.windup),fade=1-clamp((a.t-GRASP.windup-a.duration)/GRASP.release),scale=a.r/64;
 // Traveling green motes trace the roots and drift away as they dissolve.
 c.save();c.translate(a.x,a.y);const count=quality===0?9:18;
 for(let i=0;i<count;i++){
  const branch=i%9,phase=(a.t*1.7+i*.137)%1,q=phase*rise;
  const angle=branch*TAU/9+.13+Math.sin(q*5.8+branch*2.19)*(.24*(.35+q)),r=(7+q*(51+(branch%3)*2))*scale;
  const x=Math.cos(angle)*r,y=Math.sin(angle)*r-(1-fade)*22;
  c.globalAlpha=fade*rise*Math.sin(phase*Math.PI)*.9;
  rect(c,x-1,y,3,2,'#8effbd');rect(c,x,y-1,1,1,'#e4ffe8');
 }
 c.restore();
}
function drawBindLayer(c,e,time,front){
 if(e.hp<=0||e.airborne||e.boss||e.miniBoss||e.guardian||!(e.graspRootUntil>time))return;
 const remaining=e.graspRootUntil-time,age=Math.max(0,(e.graspRootDuration||GRASP.duration)-remaining);
 const scale=Math.max(.65,Math.min(2.15,(e.r||14)/14)),growth=Math.min(ease(age/.28),.22+.78*clamp(remaining/.27));
 c.save();c.translate(e.x,e.y+e.r*.38);c.scale(scale,scale);
 c.globalAlpha=Math.min(1,remaining/.14)*(.86+.14*Math.sin(time*7+e.x*.05)**2);
 sprite(c,front?'front':'back',growth);c.restore();
}
export function drawGraspBindBack(c,e,time){drawBindLayer(c,e,time,false);}
export function drawGraspBind(c,e,time){drawBindLayer(c,e,time,true);}
