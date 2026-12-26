// Phase-II aerial judgment. Each wave owns fixed ground marks, a warning
// interval and a single damage beat. The boss is absent and non-colliding
// until the landing completes. No timers or asynchronous work in combat.
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),edge=360;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const ARCHON_FLIGHT=Object.freeze({takeoff:.82,warning:.80,interval:.88,volleys:8,maxMarks:9,damage:26,landing:1.08,landingRadius:130,landingDamage:30,height:1150});
const point=(x,y,r)=>({x:clamp(x,-edge+r+4,edge-r-4),y:clamp(y,-edge+r+4,edge-r-4),r});
export function flightBeamHits(m,p){return distance(m,p)<m.r+p.r*.6;}
export function makeFlightVolley(p,index,seed=1){
 const h=Math.hypot(p.moveVX||0,p.moveVY||0),angle=h>20?Math.atan2(p.moveVY||0,p.moveVX||0):index*2.39996;
 // Two targeted columns cut off the current path, a third alternates sides.
 const marks=[point(p.x,p.y,43),point(p.x+Math.cos(angle)*86,p.y+Math.sin(angle)*86,43),
  point(p.x+Math.cos(angle+(index%2?1:-1)*Math.PI/2)*84,p.y+Math.sin(angle+(index%2?1:-1)*Math.PI/2)*84,39)];
 const limit=edge-p.r,needed=p.r*.6+9;
 // Find a reachable endpoint before adding scattered columns. This is an
 // internal escape witness, not a displayed refuge or forced movement.
 const choose=()=>{
  let best=null,bestScore=-Infinity;
  for(const r of [105,90,70])for(let i=0;i<24;i++){
   const a=i*TAU/24+index*.13,x=clamp(p.x+Math.cos(a)*r,-limit,limit),y=clamp(p.y+Math.sin(a)*r,-limit,limit),q={x,y};
   if(marks.some(m=>distance(m,q)<m.r+needed))continue;
   const d=distance(p,q),score=Math.min(105,d)-Math.abs(d-96)*.2;
   if(score>bestScore){bestScore=score;best=q;}
  }
  return best;
 };
 let escape=choose();while(!escape&&marks.length>1){marks.pop();escape=choose();}
 // For valid positions even corner escape is possible; defensive fallback
 // avoids assigning a beam to a player with malformed coordinates.
 if(!escape){marks.length=0;escape={x:p.x,y:p.y};}
 let rng=(seed+Math.imul(index+1,2654435761))>>>0;
 const rand=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296;};
 // Stratified coverage of the whole chamber, rather than a blob around the
 // player. Reject columns near the escape witness or too close to each other.
 const cells=Array.from({length:16},(_,i)=>i);
 for(let i=cells.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[cells[i],cells[j]]=[cells[j],cells[i]];}
 for(const cell of cells){
  if(marks.length>=ARCHON_FLIGHT.maxMarks)break;
  const r=35+Math.floor(rand()*9),x=-270+(cell%4)*180+(rand()-.5)*70,y=-270+Math.floor(cell/4)*180+(rand()-.5)*70,m=point(x,y,r);
  if(distance(m,escape)<r+needed||marks.some(n=>distance(m,n)<n.r+r+10))continue;
  marks.push(m);
 }
 return {marks,escape,index,age:0,fired:false};
}
export function beginArchonFlight(b){
 if(!b?.archon||b.form!==2||b.hp<=0||b.phase==='transforming'||b.flight||b.sweep)return false;
 b.flight={stage:'takeoff',age:0,height:0,emitted:0,nextAt:0,volleys:[],seed:(Math.floor(b.clock*100)+b.attackStep*977)>>>0};
 b.airborne=true;b.phase='airborne';b.tell=null;b.impact=null;b.comboLeft=0;b.comboIndex=0;b.elapsed=0;b.audioCues.push('ascend');
 return true;
}
export function advanceArchonFlight(b,p,dt,onHit){
 const f=b.flight;if(!f)return false;f.age+=dt;
 if(f.stage==='takeoff'){
  const t=clamp(f.age/ARCHON_FLIGHT.takeoff,0,1);f.height=ARCHON_FLIGHT.height*t*t*t;
  if(t===1){f.stage='barrage';f.age=0;f.height=ARCHON_FLIGHT.height;}
  return true;
 }
 if(f.stage==='barrage'){
  // Age pre-existing marks before adding new warnings so no mark loses time.
  let live=0;
  for(const volley of f.volleys){
   volley.age+=dt;
   if(!volley.fired&&volley.age>=ARCHON_FLIGHT.warning){
    volley.fired=true;if(volley.marks.some(m=>flightBeamHits(m,p)))onHit(ARCHON_FLIGHT.damage);
    b.audioCues.push('lightfall');
   }
   if(volley.age<ARCHON_FLIGHT.warning+.36)f.volleys[live++]=volley;
  }
  f.volleys.length=live;
  // At normal fixed-step timing the list has at most two active volleys.
  if(f.emitted<ARCHON_FLIGHT.volleys&&f.age>=f.nextAt){
   f.volleys.push(makeFlightVolley(p,f.emitted,f.seed));f.emitted++;f.nextAt=f.age+ARCHON_FLIGHT.interval;
  }
  if(f.emitted===ARCHON_FLIGHT.volleys&&!f.volleys.length){
   f.stage='landing';f.age=0;f.landing={x:0,y:0,r:ARCHON_FLIGHT.landingRadius};b.moveTo(0,0);b.audioCues.push('cast');
  }
  return true;
 }
 if(f.stage==='landing'){
  const t=clamp(f.age/ARCHON_FLIGHT.landing,0,1);f.height=ARCHON_FLIGHT.height*(1-t)**3;
  if(t===1){
   if(flightBeamHits(f.landing,p))onHit(ARCHON_FLIGHT.landingDamage);
   b.impact={type:'wings',x:b.x,y:b.y,r:ARCHON_FLIGHT.landingRadius,age:0};
   b.flight=null;b.airborne=false;b.phase='recover';b.elapsed=0;b.audioCues.push('land');
  }return true;
 }
 return false;
}
const cache=new Map();
function surface(w,h){try{const c=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas');c.width=w;c.height=h;return c;}catch{return null;}}
const SIZE={w:120,h:232,x:60,y:184};
function paintBeam(c,hit,q){
 const fade=1-q,r=43;
 const P=(pts,color)=>{c.fillStyle=color;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();};
 c.save();
 if(!hit){
  c.globalAlpha=.11+q*q*.29;c.fillStyle='#ddb65e';c.beginPath();c.arc(0,0,r,0,TAU);c.fill();
  c.globalAlpha=.38+q*.50;c.strokeStyle='#ffe1a0';c.lineWidth=2;
  for(let i=0;i<8;i++){const a=i*TAU/8+q*.18;c.beginPath();c.arc(0,0,r-1,a,a+.51);c.stroke();c.fillStyle='#ffe9a4';c.fillRect(Math.cos(a)*r-1,Math.sin(a)*r-1,3,3);}
  const inner=r*(.9-.72*q);c.globalAlpha=.28+q*.56;c.strokeStyle='#efd49a';c.beginPath();c.arc(0,0,inner,0,TAU);c.stroke();
  c.fillStyle='#ffe5a4';c.fillRect(-1,-6,2,12);c.fillRect(-6,-1,12,2);
 }else{
  // A luminous multi-layer column, bright core and broken radial shock crest.
  const h=170*(.72+.28*fade),w=14+fade*11;
  c.globalAlpha=fade*.28;P([[-w-12,0],[-w*.65,-h],[w*.65,-h],[w+12,0]],'#d6a049');
  c.globalAlpha=fade*.70;P([[-w,0],[-w*.33,-h],[w*.33,-h],[w,0]],'#facf77');
  c.globalAlpha=fade*.96;P([[-w*.38,0],[-w*.12,-h],[w*.12,-h],[w*.38,0]],'#fff6d6');
  for(let j=0;j<2;j++){c.globalAlpha=fade*(.85-j*.3);c.strokeStyle=j?'#edaf44':'#fff0ba';c.lineWidth=3-j;const rr=r*(.55+.45*q)-j*6;for(let i=0;i<8;i++){const a=i*TAU/8+q*.35;c.beginPath();c.arc(0,0,Math.max(1,rr),a,a+.48);c.stroke();}}
  for(let i=0;i<12;i++){const a=i*2.39996,d=r*(.28+.72*q),x=Math.cos(a)*d,y=Math.sin(a)*d-q*(14+i%4*14);c.globalAlpha=fade*.8;c.fillStyle=i%3?'#ebad4a':'#fff3c2';c.fillRect(x,y,2+i%3,3+i%4);}
 }
 c.restore();
}
function beamSprite(hit,q){
 const frame=Math.min(15,Math.floor(clamp(q,0,1)*16)),key=(hit?'i':'w')+frame;
 if(cache.has(key))return cache.get(key);const s=surface(SIZE.w,SIZE.h);if(!s)return null;
 const c=s.getContext('2d');c.translate(SIZE.x,SIZE.y);paintBeam(c,hit,frame/15);cache.set(key,s);return s;
}
export function drawArchonFlight(c,b){
 const f=b.flight;if(!f)return;
 for(const v of f.volleys){const hit=v.fired,q=hit?(v.age-ARCHON_FLIGHT.warning)/.36:v.age/ARCHON_FLIGHT.warning,s=beamSprite(hit,q);
  for(const m of v.marks){const scale=m.r/43;c.save();c.translate(m.x,m.y);c.scale(scale,scale);if(s)c.drawImage(s,-SIZE.x,-SIZE.y);else paintBeam(c,hit,clamp(q,0,1));c.restore();}
 }
 if(f.stage==='takeoff'||f.stage==='landing'){
  const land=f.stage==='landing',q=clamp(f.age/(land?ARCHON_FLIGHT.landing:ARCHON_FLIGHT.takeoff),0,1),r=land?ARCHON_FLIGHT.landingRadius:42+q*24;
  c.save();c.translate(b.x,b.y);c.globalAlpha=land?.17+q*q*.25:.65*(1-q);c.fillStyle='#e1ac4b';c.beginPath();c.arc(0,0,r,0,TAU);c.fill();
  c.globalAlpha=land?.35+q*.48:.8*(1-q);c.strokeStyle='#ffdf9b';c.lineWidth=3;
  for(let i=0;i<12;i++){const a=i*TAU/12+q*.3;c.beginPath();c.arc(0,0,r,a,a+.36);c.stroke();c.fillStyle='#fff1c5';const x=Math.cos(a)*r,y=Math.sin(a)*r;c.fillRect(x-2,y-2,4,4);}
  if(!land){c.globalAlpha=.42*(1-q);c.fillStyle='#ffebbd';c.fillRect(-6,-Math.max(40,f.height),12,Math.max(40,f.height));}
  c.restore();
 }
}
