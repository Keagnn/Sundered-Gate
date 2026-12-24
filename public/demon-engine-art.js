// Art-only rig for the Demon Engine. The combat simulation owns movement,
// attack angles, timings and hitboxes; these poses are just their presentation.
const TAU=Math.PI*2,clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const blendAngle=(a,b,t)=>a+turn(a,b)*t;
const vec=(a,r)=>({x:Math.cos(a)*r,y:Math.sin(a)*r});
const add=(a,b)=>({x:a.x+b.x,y:a.y+b.y});
const distance=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
const point=(x,y)=>({x,y});

export function enginePose(b){
 const facing=b.visualFacing??b.facing??Math.PI/2,clock=b.animClock??0;
 const stride=b.gaitBlend??0,phase=(b.walkClock||0)*Math.PI/4;
 const sway=Math.sin(phase)*stride*2.4,bob=(Math.cos(phase*2)*2-2)*stride+Math.sin(clock*3)*.6;
 const idleAngle=Math.atan2(.82,Math.cos(facing)*1.25+.52)+Math.sin(phase)*stride*.13;
 let angle=idleAngle,reach=156,extension=0,lean=0,gripRadius=43;
 const tell=b.tell,impact=b.impact;
 if(tell?.type==='overload'){
  // Drive the blade point down into the floor and hold it like a lightning rod.
  const q=tell.active?1:smooth((1-tell.remaining/tell.duration)*4);
  angle=blendAngle(idleAngle,Math.PI/2,q);reach=mix(156,71,q);gripRadius=mix(43,29,q);lean=3*q;
 }else if(tell?.type==='chargedSlam'){
  // The sword rises from its planted pose to a slow, unmistakable overhead windup.
  const progress=clamp(1-tell.remaining/tell.duration,0,1);
  const q=smooth(progress/.85),hit=smooth((progress-.85)/.15);
  angle=blendAngle(blendAngle(Math.PI/2,-Math.PI/2,q),tell.angle,hit);
  reach=mix(mix(71,172,q),176,hit);gripRadius=mix(mix(29,39,q),57,hit);lean=mix(-11*q,15,hit);
 }else if(impact?.type==='chargedSlam'){
  const q=clamp(1-impact.remaining/impact.duration,0,1),recover=smooth((q-.40)/.60);
  angle=blendAngle(impact.angle,idleAngle,recover);
  reach=mix(176,156,recover);gripRadius=mix(57,43,recover);lean=mix(15,0,recover);
 }else if(tell?.type==='sweep'){
  const q=smooth((1-tell.remaining/tell.duration)*1.6);
  angle=blendAngle(idleAngle,tell.angle-tell.halfAngle,q);
  reach=mix(156,tell.radius,q);gripRadius=mix(43,49,q);lean=-5*q;
 }else if(impact?.type==='sweep'){
  const q=clamp(1-impact.remaining/impact.duration,0,1);
  if(q<.70){angle=impact.angle-impact.halfAngle+2*impact.halfAngle*smooth(q/.70);reach=impact.radius;lean=7*Math.sin(q/.70*Math.PI);}
  else {const r=smooth((q-.70)/.30);angle=blendAngle(impact.angle+impact.halfAngle,idleAngle,r);reach=mix(impact.radius,156,r);}
  gripRadius=mix(49,43,smooth((q-.70)/.30));
 }else if(tell?.type==='thrust'){
  const q=smooth(1-tell.remaining/tell.duration);
  angle=blendAngle(idleAngle,tell.angle,Math.min(1,2*q));reach=mix(156,130,q);gripRadius=mix(43,26,q);lean=-6*q;
 }else if(impact?.type==='thrust'){
  const q=clamp(1-impact.remaining/impact.duration,0,1);
  extension=1-smooth((q-.36)/.64);
  angle=blendAngle(impact.angle,idleAngle,smooth((q-.76)/.24));
  reach=mix(156,impact.length,extension);gripRadius=mix(43,60,extension);lean=10*extension;
 }
 const forward=vec(facing,1),right=vec(facing+Math.PI/2,1);
 const torso={x:sway+Math.cos(angle)*lean,y:-54+bob+Math.sin(angle)*lean*.36};
 // A shoulder at either side of the torso; the weapon grip is a true
 // endpoint of the articulated arm, not an unrelated rotating sprite.
 const shoulderAxis={x:Math.tanh(Math.cos(angle)*2.4),y:Math.sin(angle)};
 const shoulder={x:torso.x+shoulderAxis.x*37,y:torso.y-17+shoulderAxis.y*10};
 const opposite={x:torso.x-shoulderAxis.x*37,y:torso.y-17-shoulderAxis.y*10};
 const target=add(vec(angle,gripRadius),point(0,-18+bob*.5));
 const grip=reachable(shoulder,target,84);
 const tip=add(vec(angle,reach),point(0,-9));
 const bladeAngle=Math.atan2(tip.y-grip.y,tip.x-grip.x);
 const elbow=joint(shoulder,grip,44,42,shoulderAxis.x>=0?-1:1);
 const freeHand=add(opposite,point(-shoulderAxis.x*16+forward.x*stride*Math.cos(phase)*8,53+stride*Math.cos(phase)*7));
 const freeElbow=joint(opposite,freeHand,34,31,shoulderAxis.x>=0?1:-1);
 const legs=[-1,1].map(sign=>{
  const p=phase+(sign===1?Math.PI:0),travel=Math.cos(p)*stride*22;
  const lift=Math.max(0,Math.sin(p))*stride*12;
  const hip=point(torso.x+sign*19+right.x*sign*3,torso.y+37+sign*right.y*4);
  const foot=point(sign*32+forward.x*travel*.8,51+forward.y*travel*.65-lift+sign*right.y*6);
  const knee=joint(hip,foot,38,37,-sign);
  return {hip,knee,foot,lift};
 });
 return {torso,shoulder,opposite,grip,elbow,freeHand,freeElbow,legs,bladeAngle,bladeLength:distance(grip,tip),tip,extension,angle,clock,facing};
}
function reachable(a,b,max){
 const d=distance(a,b);return d>max?add(a,vec(Math.atan2(b.y-a.y,b.x-a.x),max)):b;
}
// Two bone IK with a stable bend and a limited stretch for perspective.
function joint(a,b,l1,l2,sign){
 const dx=b.x-a.x,dy=b.y-a.y,raw=Math.hypot(dx,dy),d=clamp(raw,.1,l1+l2-.01);
 const along=clamp((l1*l1-l2*l2+d*d)/(2*d),0,l1),side=Math.sqrt(Math.max(0,l1*l1-along*along));
 const ux=raw>.001?dx/raw:1,uy=raw>.001?dy/raw:0;
 return {x:a.x+ux*along-uy*side*sign,y:a.y+uy*along+ux*side*sign};
}
function surface(w,h){
 try{const s=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas');s.width=w;s.height=h;return s;}catch{return null;}
}
function poly(c,points,color,edge){
 c.beginPath();for(let i=0;i<points.length;i++){const [x,y]=points[i];if(i)c.lineTo(x,y);else c.moveTo(x,y);}c.closePath();c.fillStyle=color;c.fill();
 if(edge){c.strokeStyle=edge;c.lineWidth=1;c.stroke();}
}
const ink='#16131a',steel='#41434d',light='#98959a',copper='#a4784a',gold='#d9af76';
const atlas=new Map();
function sprite(key,w,h,draw){
 if(atlas.has(key))return atlas.get(key);
 const s=surface(w,h),c=s?.getContext('2d');if(!c)return null;
 c.imageSmoothingEnabled=false;draw(c);atlas.set(key,s);return s;
}
function torsoSprite(p,enraged){
 const view=Math.round(Math.cos(p.facing)*2),key='torso'+view+Number(enraged);
 return sprite(key,66,68,c=>{
  c.translate(33,34);
  // Engine housing: long angular carapace, waist and layered steel plating.
  poly(c,[[-15,15],[-20,5],[-22,-14],[-17,-25],[-8,-31],[8,-31],[17,-25],[22,-14],[20,5],[15,15],[10,26],[-10,26]],steel,ink);
  poly(c,[[-16,-25],[-8,-31],[8,-31],[16,-25],[12,-21],[-12,-21]],'#79767a',ink);
  poly(c,[[-20,-12],[-13,-20],[-9,4],[-15,15],[-21,5]],'#646371',ink);
  poly(c,[[20,-12],[13,-20],[9,4],[15,15],[21,5]],'#646371',ink);
  // Recessed cockpit beneath the armored hood; tiny pilot in a seat.
  const offset=view*2;
  poly(c,[[-12+offset,-21],[10+offset,-21],[14+offset,-14],[12+offset,1],[-12+offset,1],[-14+offset,-14]],'#14131b',copper);
  c.fillStyle='#352431';c.fillRect(-8+offset,-14,16,12);
  c.fillStyle='#683c41';c.fillRect(-6+offset,-7,12,6);
  // Small demon head, narrow horns, shoulders and hands reaching the controls.
  poly(c,[[-5+offset,-12],[-7+offset,-20],[-3+offset,-16],[3+offset,-16],[7+offset,-20],[5+offset,-12]],'#ba5942',ink);
  poly(c,[[-5+offset,-13],[5+offset,-13],[6+offset,-8],[2+offset,-5],[-2+offset,-5],[-6+offset,-8]],'#a74339',ink);
  c.fillStyle='#ffdc91';c.fillRect(-4+offset,-11,2,1);c.fillRect(2+offset,-11,2,1);
  c.fillStyle='#5f302d';c.fillRect(-2+offset,-7,4,1);
  c.fillStyle='#a94e3e';c.fillRect(-8+offset,-4,3,3);c.fillRect(5+offset,-4,3,3);
  c.fillStyle='#332731';c.fillRect(-12+offset,-1,24,5);
  c.fillStyle=enraged?'#fc6839':'#d48c49';c.fillRect(-8+offset,0,4,1);c.fillRect(5+offset,0,4,1);
  // Narrow furnace channels, two ridges above the waist, armored abdominal plates.
  for(const side of [-1,1]){
   c.fillStyle='#302e38';c.fillRect(side*17-2,-9,4,12);
   c.fillStyle=enraged?'#f67b42':'#bb8150';c.fillRect(side*17-1,-7,2,8);
   c.fillStyle=light;c.fillRect(side*16-1,6,3,2);
  }
  poly(c,[[-14,5],[14,5],[12,12],[-12,12]],'#77727a',ink);
  poly(c,[[-11,13],[11,13],[10,19],[-10,19]],'#4e4b56',ink);
  poly(c,[[-10,20],[10,20],[13,25],[8,29],[-8,29],[-13,25]],'#6f6063',ink);
  c.fillStyle=gold;c.fillRect(-2,21,4,3);
  c.fillStyle='#1d1b23';c.fillRect(-8,14,16,2);
  // Twin compact shoulder-mounted rocket ports.
  for(const side of [-1,1]){
   const x=side*26;
   poly(c,[[x-5,-26],[x+3,-28],[x+7,-21],[x+5,-9],[x-6,-9],[x-8,-18]],'#54545e',ink);
   c.fillStyle='#17161e';c.fillRect(x-4,-24,8,6);
   c.fillStyle='#aaa2a1';c.fillRect(x-3,-25,6,1);c.fillStyle=copper;c.fillRect(x-4,-13,8,2);
  }
 });
}
function limbSprite(type){
 const width=type==='thigh'?24:type==='shin'?20:type==='upper'?22:20;
 return sprite('limb'+type,36,width,c=>{
  const m=width/2;
  poly(c,[[1,m-3],[5,2],[22,1],[32,m-4],[35,m+3],[30,width-3],[7,width-2],[1,m+4]],'#302d36',ink);
  poly(c,[[5,m-4],[9,3],[21,3],[30,m-4],[24,m+1],[7,m+1]],'#747580',ink);
  poly(c,[[7,m+2],[25,m+2],[29,m+5],[24,width-4],[9,width-4]],steel,ink);
  c.fillStyle=light;c.fillRect(11,4,9,1);
  c.fillStyle='#201e28';c.fillRect(11,m+1,11,3);
  c.fillStyle=copper;c.fillRect(12,m+2,8,1);
  c.fillStyle='#a0a0a2';c.fillRect(27,m-2,4,4);
 });
}
function jointSprite(){
 return sprite('joint',14,14,c=>{
  poly(c,[[4,1],[10,1],[13,5],[13,9],[9,13],[4,13],[1,9],[1,5]],steel,ink);
  c.fillStyle='#28242d';c.fillRect(4,4,6,6);c.fillStyle=gold;c.fillRect(5,5,4,2);
 });
}
function bootSprite(){
 return sprite('boot',21,16,c=>{
  poly(c,[[5,1],[14,1],[17,7],[20,11],[17,15],[2,15],[1,12],[4,7]],steel,ink);
  poly(c,[[6,2],[13,2],[15,7],[5,7]],'#89858b',ink);
  c.fillStyle=ink;c.fillRect(4,12,13,2);c.fillStyle=copper;c.fillRect(7,8,7,2);
 });
}
function bladeSprite(frame){
 return sprite('blade'+frame,74,35,c=>{
  c.translate(0,17);
  // Animated pixel flame silhouette, bright root fading to ember tips.
  for(const sign of [-1,1]){
   const pts=[[0,sign*3]];
   for(let x=4;x<69;x+=5){
    const wave=(x*7+frame*11)%19,spike=5+wave%7;
    pts.push([x,sign*(spike+3)],[x+2,sign*(spike+(wave%3)*3)],[x+5,sign*5]);
   }
   pts.push([73,0],[0,0]);
   poly(c,pts,'#a6341d');
   const inner=[[1,sign*2]];
   for(let x=3;x<68;x+=6){const h=4+((x*5+frame*7)%7);inner.push([x,sign*h],[x+3,sign*(h+2)],[x+6,sign*3]);}
   inner.push([73,0],[0,0]);poly(c,inner,'#ff7c28');
  }
  const blade=[[0,-5],[5,-7],[13,-7],[16,-10],[20,-6],[27,-7],[31,-11],[35,-6],[42,-6],[47,-10],[51,-5],[62,-5],[73,0],[62,5],[52,5],[48,10],[43,6],[36,6],[32,11],[27,7],[20,6],[16,10],[13,7],[5,7],[0,5]];
  poly(c,blade,'#4d3439','#713124');
  poly(c,[[2,-3],[58,-3],[70,0],[58,3],[2,3]],'#f18341');
  poly(c,[[4,-1],[59,-1],[69,0],[59,1],[4,1]],'#fff0a6');
  for(let x=9;x<61;x+=11){c.fillStyle='#ffe5a1';c.fillRect(x,-2,3,4);}
 });
}
function hiltSprite(){
 return sprite('hilt',27,23,c=>{
  c.translate(10,11);poly(c,[[-10,-3],[6,-3],[7,3],[-10,3]],'#594336',ink);
  for(let x=-8;x<5;x+=3){c.fillStyle='#c2a175';c.fillRect(x,-2,1,4);}
  poly(c,[[3,-8],[8,-11],[12,-8],[9,-4],[9,4],[12,8],[8,11],[3,8],[5,3],[5,-3]],copper,ink);
  c.fillStyle='#f1c57f';c.fillRect(8,-7,2,14);
  c.fillStyle='#d39657';c.fillRect(-10,-4,3,8);
 });
}
function handSprite(){
 return sprite('hand',13,12,c=>{
  poly(c,[[2,1],[10,1],[12,4],[11,9],[7,11],[2,9],[1,5]],'#6e6b75',ink);
  c.fillStyle='#a5a0a1';c.fillRect(3,2,7,2);
  c.fillStyle='#423e49';c.fillRect(3,6,7,2);c.fillStyle=copper;c.fillRect(4,4,2,2);
 });
}
function extensionSprite(frame){
 return sprite('extension'+frame,24,18,c=>{
  c.translate(0,9);poly(c,[[0,-3],[4,-6],[9,-4],[13,-8],[18,-4],[24,-4],[24,4],[19,7],[14,4],[9,6],[0,3]],'#b74720');
  c.fillStyle='#6e4a40';c.fillRect(0,-3,24,6);c.fillStyle='#e28c48';c.fillRect(0,-2,24,4);
  c.fillStyle='#ffcf70';c.fillRect(0,-1,24,2);c.fillStyle='#2d232c';c.fillRect((frame*3)%18,-3,3,6);
 });
}
function image(c,s,x,y,w,h){if(s)c.drawImage(s,x,y,w,h);}
function link(c,a,b,type,width){
 const length=distance(a,b);c.save();c.translate(a.x,a.y);c.rotate(Math.atan2(b.y-a.y,b.x-a.x));
 image(c,limbSprite(type),-4,-width/2,length+8,width);c.restore();
}
function hinge(c,p,size=20){image(c,jointSprite(),p.x-size/2,p.y-size/2,size,size);}
function drawLeg(c,leg,facing){
 link(c,leg.hip,leg.knee,'thigh',22);hinge(c,leg.knee,17);
 link(c,leg.knee,leg.foot,'shin',17);
 c.save();c.translate(leg.foot.x,leg.foot.y);c.rotate(Math.sin(facing-Math.PI/2)*.27);
 image(c,bootSprite(),-17,-7,34,27);c.restore();
}
function drawSword(c,p){
 const frame=Math.floor(p.clock*14)%8,length=Math.max(24,p.bladeLength),bladeStart=14;
 const bladeLength=Math.min(length-bladeStart,137),shaft=Math.max(0,length-bladeStart-bladeLength);
 c.save();c.translate(p.grip.x,p.grip.y);c.rotate(p.bladeAngle);
 image(c,hiltSprite(),-20,-22,54,46);
 if(shaft>0.1){
  const start=bladeStart,end=start+shaft;
  for(let x=start;x<end;x+=40){const w=Math.min(40,end-x);image(c,extensionSprite(frame),x,-14,w,28);}
 }
 image(c,bladeSprite(frame),bladeStart+shaft,-31,bladeLength,62);
 // The gauntlet sits OVER the leather grip so it reads as a held weapon.
 image(c,handSprite(),-12,-11,26,24);c.restore();
}
export function drawDemonEngine(c,b){
 const p=enginePose(b);
 c.save();c.imageSmoothingEnabled=false;
 c.fillStyle='#100d1680';c.beginPath();c.ellipse(0,29,53,23,0,0,TAU);c.fill();
 const legs=[...p.legs].sort((a,z)=>a.foot.y-z.foot.y);
 for(const leg of legs)drawLeg(c,leg,p.facing);
 link(c,p.opposite,p.freeElbow,'upper',23);hinge(c,p.freeElbow,17);link(c,p.freeElbow,p.freeHand,'fore',21);
 image(c,handSprite(),p.freeHand.x-11,p.freeHand.y-9,22,20);
 image(c,torsoSprite(p,b.enraged),p.torso.x-58,p.torso.y-60,116,120);
 hinge(c,p.shoulder,26);link(c,p.shoulder,p.elbow,'upper',23);hinge(c,p.elbow,19);link(c,p.elbow,p.grip,'fore',21);
 drawSword(c,p);
 c.restore();
}
