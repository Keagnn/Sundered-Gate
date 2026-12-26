// A low-altitude charge across the sanctuary. Each pass locks its lane and
// checks the swept segment, not the end position or the entire warning strip.
const EDGE=360,START=430,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=t=>t*t*(3-2*t);
export const ARCHON_SWEEP=Object.freeze({warning:.92,travel:.78,recover:.48,halfWidth:70,damage:40,passes:2,height:34});
const mix=(a,b,t)=>a+(b-a)*t;
export function makeArchonSweepLane(p,axis,sign){
 const cross=axis==='x'?'y':'x',velocity=cross==='x'?'moveVX':'moveVY';
 const limit=Math.max(0,EDGE-p.r-ARCHON_SWEEP.halfWidth-p.r*.6-5);
 const offset=clamp(p[cross]+clamp((p[velocity]||0)*.22,-48,48),-limit,limit);
 return {axis,cross,sign,offset,start:{[axis]:-sign*START,[cross]:offset},end:{[axis]:sign*START,[cross]:offset}};
}
export function sweepSegmentHits(lane,from,to,p){
 return Math.abs(p[lane.cross]-lane.offset)<=ARCHON_SWEEP.halfWidth+p.r*.6&&
 p[lane.axis]>=Math.min(from,to)-p.r*.6&&p[lane.axis]<=Math.max(from,to)+p.r*.6;
}
function setupPass(b,p,s,axis,sign){
 s.lane=makeArchonSweepLane(p,axis,sign);s.from={x:s.x,y:s.y,height:s.height};
 s.stage='warning';s.age=0;s.hit=false;s.progress=0;
 b.facing=axis==='x'?(sign>0?0:Math.PI):(sign>0?Math.PI/2:-Math.PI/2);
 b.audioCues.push('sweepcharge');
}
export function beginArchonSweep(b,p){
 if(!b?.archon||b.form!==2||b.hp<=0||b.phase==='transforming'||b.flight||b.sweep)return false;
 const s=b.sweep={x:b.x,y:b.y,height:0,pass:1,progress:0};
 const axis=Math.abs(p.moveVX||0)>Math.abs(p.moveVY||0)?'y':Math.abs(p.moveVY||0)>20?'x':b.attackStep%2?'x':'y';
 setupPass(b,p,s,axis,b[axis]>0?-1:1);
 b.airborne=true;b.phase='sweeping';b.tell=null;b.impact=null;b.comboLeft=0;b.comboIndex=0;b.elapsed=0;
 return true;
}
export function advanceArchonSweep(b,p,dt,onHit){
 const s=b.sweep;if(!s)return false;s.age+=dt;
 const l=s.lane;
 if(s.stage==='warning'){
  const t=clamp(s.age/ARCHON_SWEEP.warning,0,1),q=ease(t);
  s.x=mix(s.from.x,l.start.x,q);s.y=mix(s.from.y,l.start.y,q);
  s.height=mix(s.from.height,ARCHON_SWEEP.height,q)+Math.sin(Math.PI*t)*70;
  if(t===1){s.stage='charge';s.age=0;b.audioCues.push('sweepdash');}
 }else if(s.stage==='charge'){
  const t=clamp(s.age/ARCHON_SWEEP.travel,0,1),previous=s[l.axis];
  s.x=mix(l.start.x,l.end.x,t);s.y=mix(l.start.y,l.end.y,t);s.progress=t;
  if(!s.hit&&sweepSegmentHits(l,previous,s[l.axis],p)){s.hit=true;onHit(ARCHON_SWEEP.damage);}
  if(t===1){
   if(s.pass<ARCHON_SWEEP.passes){s.pass++;const axis=l.cross;setupPass(b,p,s,axis,s[axis]>0?-1:1);}
   else{s.stage='return';s.age=0;s.from={x:s.x,y:s.y,height:s.height};s.target={x:clamp(s.x,-220,220),y:clamp(s.y,-220,220)};}
  }
 }else{
  const t=clamp(s.age/ARCHON_SWEEP.recover,0,1),q=ease(t);
  s.x=mix(s.from.x,s.target.x,q);s.y=mix(s.from.y,s.target.y,q);s.height=ARCHON_SWEEP.height*(1-q);
  if(t===1){b.moveTo(s.target.x,s.target.y);b.sweep=null;b.airborne=false;b.phase='recover';b.elapsed=0;}
 }
 return true;
}
export function drawArchonSweep(c,b){
 const s=b.sweep;if(!s)return;
 const {lane:l}=s,w=ARCHON_SWEEP.halfWidth,angle=l.axis==='x'?(l.sign>0?0:Math.PI):(l.sign>0?Math.PI/2:-Math.PI/2);
 c.save();c.translate(l.start.x,l.start.y);c.rotate(angle);
 const length=START*2,t=s.stage==='warning'?clamp(s.age/ARCHON_SWEEP.warning,0,1):s.progress;
 const rect=(x,y,a,h,col,alpha)=>{c.globalAlpha=alpha;c.fillStyle=col;c.fillRect(x,y,a,h);};
 if(s.stage==='warning'){
  // Faint illuminated lane edges, segmented rune-chevron pulses, no giant arrow.
  rect(0,-w,length,w*2,'#b98336',.07+.13*t*t);
  for(const y of [-w,w-2])for(let i=0;i<18;i++)rect(i*50,y,27,2,'#ffe0a0',.22+.50*t);
  for(let i=0;i<9;i++){const x=(i*102+t*58)%length;
   c.globalAlpha=.15+.45*t;c.strokeStyle='#f7d68e';c.lineWidth=2;c.beginPath();c.moveTo(x-11,-10);c.lineTo(x+2,0);c.lineTo(x-11,10);c.stroke();
  }
 }else if(s.stage==='charge'){
  // Moving crest with tapered wake; only the crest is dangerous, never the trail.
  const front=t*length,tail=Math.max(0,front-220);
  const span=front-tail;
  for(let i=0;i<3;i++){
   const width=w*(1-i*.22),length=span*(1-i*.2);
   c.globalAlpha=.16+i*.12;c.fillStyle=['#be7730','#f9c36c','#ffedb0'][i];
   c.beginPath();c.moveTo(front-length,0);c.quadraticCurveTo(front-length*.35,-width*.32,front-13,-width);c.quadraticCurveTo(front+22,0,front-13,width);c.quadraticCurveTo(front-length*.35,width*.32,front-length,0);c.fill();
  }
  for(const side of [-1,1]){
   c.globalAlpha=.82;c.strokeStyle='#ffda86';c.lineWidth=3;
   c.beginPath();c.moveTo(tail+span*.14,side*w*.18);c.quadraticCurveTo(front-span*.32,side*w*.46,front-13,side*w);c.stroke();
   c.globalAlpha=.72;c.strokeStyle='#fff3ca';c.lineWidth=2;c.beginPath();c.moveTo(front-span*.52,side*w*.16);c.quadraticCurveTo(front-25,side*w*.35,front+2,side*w*.60);c.stroke();
  }
  c.globalAlpha=.95;c.strokeStyle='#fff0b7';c.lineWidth=4;c.beginPath();c.moveTo(front-17,-w);c.quadraticCurveTo(front+18,0,front-17,w);c.stroke();
  for(let i=0;i<18;i++){const a=i/18,x=front-12-a*205,y=Math.sin(i*2.39996+t*19)*w*(.85-.4*a);rect(x,y,5+(i%4)*3,2+i%2,i%3?'#e8aa4a':'#fff4ce',(1-a)*.92);}
 }
 c.restore();
}
