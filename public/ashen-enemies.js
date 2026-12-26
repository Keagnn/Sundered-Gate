import {EXPANSION_ATTACKS,EXPANSION_KINDS,drawExpansionTell} from './ashen-expansion.js?v=detail2';
import {paintExpansion,expansionCanvas} from './ashen-expansion-art.js?v=detail2';
import {saintAttackSpec,SAINT_RING,DISCIPLE_BLAST,SAINT_HEAL_RADIUS,ringRadius} from './hollow-saint.js?v=ring2';
// Map-exclusive Ashen Wastes enemies and original directional pixel sprites.
export const ASHEN_ENEMY_SPECS=Object.freeze({ashbound_penitent:[148,62,17],shattered_oracle:[105,66,17],bellkeeper:[2400,57,24],hollow_priest:[90,42,16],hollow_saint:[1850,54,20],golden_disciple:[92,105,14],forsaken_seraph:[1350,65,19],ashling:[34,126,12],cinder_goliath:[155,53,23],ember_spitter:[65,62,15],cinder_hound:[76,110,16],fallen_seraph:[115,56,19],ash_revenant:[92,83,15]});
export const isAshenEnemy=kind=>Object.hasOwn(ASHEN_ENEMY_SPECS,kind);
export function chooseAshenEnemy(wave,roll=Math.random()){
 if(wave>=11){if(roll<.09)return 'shattered_oracle';roll-=.09;}
 if(wave>=6){if(roll<.10)return 'ashbound_penitent';roll-=.10;}
 if(wave>=12){if(roll<.06)return 'hollow_priest';roll-=.06;}
 if(wave>=9){if(roll<.12)return 'ash_revenant';roll-=.12;}
 if(wave>=7){if(roll<.13)return 'fallen_seraph';roll-=.13;}
 if(wave>=5){if(roll<.15)return 'cinder_hound';roll-=.15;}
 if(wave>=3){if(roll<.18)return 'ember_spitter';roll-=.18;}
 if(wave>=2&&roll<Math.min(.27,.14+wave*.018))return 'cinder_goliath';
 return 'ashling';
}
const baseAttacks={
 ...EXPANSION_ATTACKS,
 hollow_saint:{windup:1.18,recovery:.48,interval:3.2,reach:365,damage:0},
 golden_disciple:{windup:.44,recovery:.35,interval:1.6,reach:28,damage:12},
 hollow_priest:{windup:1.2,recovery:.65,interval:6,reach:180,damage:0},
 forsaken_seraph:{windup:1.15,recovery:.55,interval:3.4,reach:410,damage:28,radius:78},
 ashling:{windup:.26,recovery:.27,interval:1.05,reach:24,damage:9},
 cinder_goliath:{windup:.72,recovery:.40,interval:2.6,reach:54,damage:19},
 ember_spitter:{windup:.65,recovery:.34,interval:2.8,reach:315,damage:9},
 cinder_hound:{windup:.55,recovery:.82,interval:3.5,reach:205,damage:17},
 fallen_seraph:{windup:1.05,recovery:.44,interval:4.3,reach:410,damage:20,radius:55},
 ash_revenant:{windup:.40,recovery:.32,interval:1.35,reach:30,damage:12}
};
const eliteAttacks=Object.fromEntries(Object.entries(baseAttacks).map(([k,v])=>[k,{...v,damage:Math.round(v.damage*1.35),reach:k==='ashling'?28:k==='ash_revenant'?34:v.reach}]));
export function ashenAttackSpec(e){return e.kind==='hollow_saint'?saintAttackSpec(e):(e.elite?eliteAttacks:baseAttacks)[e.kind];}
const cache=new Map(),MAX_FRAMES=768,TAU=Math.PI*2,WALK_FRAMES=16,ATTACK_FRAMES=16;
let cachePixels=0;const MAX_CACHE_PIXELS=7_000_000;
const palettes={
 hollow_saint:['#1d171f','#504047','#89776a','#d9ccb1','#c99a46','#fff1bd'],
 golden_disciple:['#251a13','#6b411f','#a66b2d','#dfad4a','#ffda72','#fff4c3'],
 hollow_priest:['#17151c','#302b35','#5c5359','#a69a83','#c6a35e','#fff0bc'],
 forsaken_seraph:['#15141a','#30272d','#635657','#c5b9a0','#b78a42','#fff0b5'],
 ashling:['#211c20','#383135','#615751','#8b7b6d','#ca9061','#ffca83'],
 cinder_goliath:['#1d1b20','#302d31','#514b49','#756963','#b8663c','#ffc27b'],
 ember_spitter:['#231b22','#42302b','#77604d','#b18a65','#e07132','#ffe0a2'],
 cinder_hound:['#201b20','#43312d','#69534a','#996a50','#de713c','#ffcd8b'],
 fallen_seraph:['#151419','#29262e','#49454b','#746c61','#c9a459','#fff1c3'],
 ash_revenant:['#201e23','#38373d','#646064','#aaa39b','#ae693b','#e7bd91']
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrap=(v,n)=>((v%n)+n)%n;
function surface(w,h){
 try{const c=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')?c:null;}catch{return null;}
}
function paint(c,kind,dir,pose,frame){
 if(EXPANSION_KINDS.includes(kind)){paintExpansion(c,kind,dir,pose,frame);return;}
 const p=palettes[kind],large=kind==='cinder_goliath',back=dir>4,side=dir===0||dir===4,mirror=dir>=3&&dir<=5;
 const phase=frame/WALK_FRAMES*TAU,step=pose==='walk'?Math.sin(phase):0;
 const attack=pose==='attack'||pose==='sweep'||pose==='beam',progress=attack?frame/((kind==='forsaken_seraph'||kind==='hollow_saint')?47:ATTACK_FRAMES-1):0;
 const spec=baseAttacks[kind],wind=spec.windup/(spec.windup+spec.recovery);
 const windPhase=progress/wind;
 const lift=attack&&progress<wind?(windPhase<.8?Math.sin(windPhase/.8*Math.PI/2):clamp((1-windPhase)/.2,0,1)):0;
 const strike=attack?(progress<wind?clamp((windPhase-.85)/.15,0,1):Math.max(0,1-(progress-wind)/.24)):0;
 const bob=pose==='walk'?Math.round(Math.abs(step)*(large?2:3)):pose==='idle'?Math.round(Math.sin(phase)*.8):0;
 const bodyY=-bob+(pose==='hurt'?1:0)+(attack?Math.round(strike*3):0);
 const face=side?4:dir%2?2:0;
 const rect=(x,y,w,h,color)=>{x=Math.round(x);y=Math.round(y);if(w<=0||h<=0)return;c.fillStyle=color;c.fillRect(mirror?-x-w:x,y,w,h);};
 const block=(x,y,w,h,color=2)=>{rect(x,y,w,h,p[0]);rect(x+1,y+1,w-2,h-2,p[color]);rect(x+1,y+1,w-2,1,p[Math.min(color+1,4)]);rect(x+w-2,y+3,1,h-4,p[1]);};
 if(kind==='hollow_saint'){
  // A suspended reliquary-priest: segmented shattered halo, layered
  // embroidered vestments, articulated sleeves and a faceless bone mask.
  const ease=t=>t*t*(3-2*t),q=clamp(progress/wind,0,1),release=clamp((progress-wind)/(1-wind),0,1);
  const charge=attack?ease(q)*(1-ease(release)):0,hover=Math.sin(phase)*2.6,y=-13+hover-charge*3;
  const sway=Math.sin(phase-.8)*3,spread=charge*12;
  const poly=(points,color)=>{c.fillStyle=color;c.beginPath();points.forEach(([x,z],i)=>{x=Math.round(mirror?-x:x);z=Math.round(z+y);if(i)c.lineTo(x,z);else c.moveTo(x,z);});c.closePath();c.fill();};
  // Broken halo, independently floating behind the mitre.
  const hx=side?3:0,haloY=-44-Math.sin(phase+.4)*1.4;
  for(const [a,b] of [[.13,1.18],[1.42,2.82],[3.05,4.1],[4.45,5.82]]){
   const points=[];for(let i=0;i<=6;i++){const t=a+(b-a)*i/6;points.push([hx+Math.cos(t)*22,haloY+Math.sin(t)*9]);}
   for(let i=6;i>=0;i--){const t=a+(b-a)*i/6;points.push([hx+Math.cos(t)*18,haloY+Math.sin(t)*6]);}
   poly(points,p[0]);for(let i=0;i<6;i++){const t=a+(b-a)*(i+.5)/6;rect(hx+Math.cos(t)*20-1,y+haloY+Math.sin(t)*7-1,3,2,i%2?p[5]:p[4]);}
  }
  // Long layered robe, with staggered strips moving out of phase.
  poly([[-12,-24],[12,-24],[17,0],[21+sway,23],[12+sway,19],[7+sway,29],[0,23],[-7+sway,30],[-14+sway,22],[-21+sway,26],[-17,0]],p[0]);
  poly([[-10,-23],[10,-23],[14,-2],[18+sway,20],[10+sway,16],[6+sway,25],[0,20],[-7+sway,26],[-17+sway,22],[-14,-2]],p[2]);
  for(let i=0;i<5;i++){
   const x=(i-2)*5,tail=Math.sin(phase+i*.8)*3;
   poly([[x-3,-13],[x+3,-13],[x*1.5+tail+3,18+(i%2)*6],[x*1.5+tail-2,23+(i%2)*5]],i%2?p[3]:'#b1a491');
   poly([[x-1,-10],[x+1,-10],[x*1.5+tail+1,19+(i%2)*5],[x*1.5+tail-1,21+(i%2)*5]],p[4]);
  }
  poly([[-10,-30],[10,-30],[14,-19],[7,-12],[-7,-12],[-14,-19]],p[0]);
  poly([[-8,-29],[8,-29],[11,-20],[5,-15],[-5,-15],[-11,-20]],p[3]);
  poly([[-7,-28],[0,-23],[7,-28],[5,-20],[0,-17],[-5,-20]],p[4]);
  rect(-1,y-23,3,7,p[5]);rect(-7,y-14,14,2,p[4]);rect(-3,y-15,6,5,p[0]);rect(-1,y-14,2,3,p[5]);
  // Hanging stole with gilded borders and separate hems.
  for(const sign of [-1,1]){
   const x=sign*6,tail=Math.sin(phase+sign)*2;
   poly([[x-2,-25],[x+2,-25],[x+tail+sign*2,12],[x+tail,16],[x+tail-sign*2,12]],p[4]);
   poly([[x-1,-24],[x+1,-24],[x+tail,11],[x+tail-1,12]],p[5]);
   const handX=sign*(17+spread),handY=-9-charge*17+Math.sin(phase+sign)*1.5;
   poly([[sign*9,-26],[sign*15,-24],[sign*18,-14],[handX+sign*5,handY+6],[handX-sign*4,handY+6],[sign*13,-13]],p[0]);
   poly([[sign*10,-24],[sign*14,-22],[sign*16,-14],[handX+sign*3,handY+4],[handX-sign*3,handY+4],[sign*14,-15]],p[3]);
   poly([[handX-4,handY+1],[handX+4,handY+1],[handX+3,handY+5],[handX-3,handY+5]],p[4]);
   rect(handX-2,y+handY-4,4,5,p[0]);rect(handX-1,y+handY-4,2,4,p[5]);
   if(charge>.08){const r=2+charge*4;rect(handX-r,y+handY-8-r,r*2,r*2,p[4]);rect(handX-r/2,y+handY-8-r/2,r,r,p[5]);}
  }
  // High split mitre with engraved metal and deep shadowed mask.
  poly([[hx-10,-29],[hx-11,-39],[hx-6,-49],[hx,-45],[hx+5,-50],[hx+11,-39],[hx+10,-29],[hx+5,-25],[hx-5,-25]],p[0]);
  poly([[hx-8,-30],[hx-9,-39],[hx-5,-46],[hx,-42],[hx+5,-47],[hx+9,-39],[hx+8,-30],[hx,-27]],p[3]);
  poly([[hx-6,-37],[hx,-42],[hx+6,-37],[hx,-34]],p[4]);
  if(!back){poly([[hx-6,-35],[hx+6,-35],[hx+5,-29],[hx,-26],[hx-5,-29]],p[0]);rect(hx-4,y-33,3,1,p[5]);if(!side)rect(hx+2,y-33,3,1,p[5]);rect(hx-1,y-31,2,3,p[4]);}
  else rect(hx-1,y-42,2,12,p[4]);
  return;
 }
 if(kind==='golden_disciple'){
  const y=bodyY,reach=Math.round(lift*7-strike*4);
  for(const sign of [-1,1]){
   const x=sign<0?-8:2,dy=Math.round(sign*step*4);block(x,y+1+dy,6,13,2);rect(x,y+10+dy,7,3,p[4]);
   block(sign<0?-14:8,y-18+Math.round(sign*step*2)-reach,6,16,3);
  }
  polyDisciple();
  function polyDisciple(){
   const polygon=(points,col)=>{c.fillStyle=col;c.beginPath();points.forEach(([x,z],i)=>{x=Math.round(mirror?-x:x);z=Math.round(z+y);if(i)c.lineTo(x,z);else c.moveTo(x,z);});c.closePath();c.fill();};
   polygon([[-8,-22],[8,-22],[10,7],[3,11],[0,7],[-5,11],[-10,6]],p[0]);
   polygon([[-6,-20],[6,-20],[8,5],[0,8],[-8,5]],p[3]);rect(-1,y-19,2,22,p[5]);rect(-7,y-12,14,2,p[4]);
   polygon([[-8,-25],[-7,-34],[0,-39],[7,-34],[8,-25],[0,-22]],p[0]);polygon([[-6,-26],[-5,-33],[0,-36],[5,-33],[6,-26],[0,-24]],p[3]);
   if(!back){rect(-5,y-30,10,4,p[1]);rect(-4,y-29,3,1,p[5]);if(!side)rect(2,y-29,3,1,p[5]);}
   rect(-6,y-41,12,1,p[4]);rect(-2,y-42,4,1,p[5]);
  }
  return;
 }
 if(kind==='hollow_priest'){
  const y=-9+Math.sin(phase)*2,raise=attack?Math.sin(Math.PI*clamp(progress,0,1))*12:0;
  const poly=(pts,col)=>{c.fillStyle=col;c.beginPath();pts.forEach(([x,z],i)=>{x=Math.round(mirror?-x:x);z=Math.round(z+y);if(i)c.lineTo(x,z);else c.moveTo(x,z);});c.closePath();c.fill();};
  poly([[-9,-26],[9,-26],[12,-8],[15,15],[8,11],[4,17],[-2,12],[-8,16],[-14,10]],p[0]);
  poly([[-7,-24],[7,-24],[9,-7],[11,10],[4,7],[0,13],[-4,8],[-10,12]],p[1]);
  poly([[-4,-24],[3,-24],[5,8],[0,11],[-4,6]],p[2]);
  rect(-1,y-22,2,25,p[4]);rect(-8,y-17,16,2,p[4]);
  for(const sign of [-1,1]){
   const hx=sign*(16+raise*.45),hy=-9-raise;
   poly([[sign*7,-24],[sign*12,-22],[hx+sign*3,hy+4],[hx-sign*3,hy+5]],p[0]);
   poly([[sign*8,-22],[sign*11,-21],[hx,hy+3],[hx-sign*2,hy+2]],p[2]);
   rect(hx-2,y+hy-2,4,4,p[4]);rect(hx-1,y+hy-1,2,2,p[5]);
  }
  poly([[-11,-27],[-8,-40],[0,-46],[8,-40],[11,-27],[5,-24],[-5,-24]],p[0]);
  poly([[-8,-28],[-6,-39],[0,-43],[6,-39],[8,-28],[0,-25]],p[2]);
  if(!back){poly([[-5,-37],[5,-37],[6,-29],[0,-27],[-6,-29]],p[0]);rect(-1,y-30,2,1,p[4]);}
  rect(-5,y-26,10,2,p[4]);return;
 }
 if(kind==='ember_spitter'){
  // Low, hunched ember-caster with a glowing throat and oversized mouth.
  for(const sign of [-1,1]){const x=sign<0?-12:5,dy=Math.round(sign*step*3);block(x,1+bodyY+dy,7,11);rect(x-1,9+bodyY+dy,9,3,p[0]);}
  block(-14,-16+bodyY,28,22,2);block(-12,-22+bodyY,24,13,3);
  for(const sign of [-1,1]){const x=sign<0?-19:13,dy=Math.round(sign*step*3-lift*5);block(x,-13+bodyY+dy,7,16,2);rect(x,1+bodyY+dy,8,4,p[0]);}
  block(-10+face,-31+bodyY,20,17,2);rect(-9+face,-31+bodyY,5,5,p[0]);rect(5+face,-34+bodyY,5,7,p[0]);
  if(!back){rect(-8+face,-25+bodyY,16,8,p[0]);rect(-6+face,-22+bodyY,12,3+Math.round(lift*4),p[4]);rect(-3+face,-21+bodyY,6,2,p[5]);rect(-5+face,-27+bodyY,3,2,p[5]);if(!side)rect(4+face,-27+bodyY,3,2,p[5]);}
  rect(-4,-11+bodyY,8,6,p[4]);rect(-2,-10+bodyY,4,3,p[5]);
  return;
 }
 if(kind==='cinder_hound'){
  // Four-legged silhouette, pointed muzzle, fiery mane and tail.
  const broad=side||dir%2===1,bodyX=broad?-18:-12,bodyW=broad?32:24;
  for(const [x,offset] of [[bodyX,0],[bodyX+7,1],[bodyX+bodyW-13,1],[bodyX+bodyW-6,0]]){
   const dy=Math.round(Math.sin(phase+offset*Math.PI)*4);block(x,-1+bodyY+dy,5,13,2);rect(x-1,10+bodyY+dy,7,3,p[0]);
  }
  block(bodyX,-15+bodyY,bodyW,19,2);rect(bodyX+5,-14+bodyY,bodyW-10,4,p[3]);
  for(let i=0;i<5;i++){rect(bodyX+4+i*5,-12+bodyY,3,4,p[4]);rect(bodyX+4+i*5,-11+bodyY,1,2,p[5]);}
  const hx=broad?12:face-9,hy=-25+bodyY+Math.round(lift*3-strike*4);
  block(hx,hy,16,15,2);rect(hx-2,hy-7,5,9,p[0]);rect(hx+9,hy-5,5,7,p[0]);
  if(!back){block(hx+(broad?9:2),hy+8,broad?11:12,7,1);rect(hx+3,hy+5,3,2,p[5]);if(!side)rect(hx+10,hy+5,2,2,p[5]);}
  for(let i=0;i<5;i++){rect(bodyX-3-i*3,-10+bodyY-i+Math.round(Math.sin(phase+i)*2),5,4,i%2?p[4]:p[3]);}
  return;
 }
 if(kind==='forsaken_seraph'){
  // Dedicated airborne rig: articulated, uneven burnt feather fans, suspended legs.
  const q=clamp(progress/wind,0,1),release=clamp((progress-wind)/(1-wind),0,1),ease=t=>t*t*(3-2*t),sweep=pose==='sweep',beam=pose==='beam',charge=attack?ease(q)*(1-ease(release)):0,hover=Math.sin(phase)*2,y=-10+hover-charge*4+(beam?Math.sin(release*Math.PI)*4:0),fold=Math.sin(phase)*.10+charge*.24;
  const poly=(points,color)=>{c.fillStyle=color;c.beginPath();points.forEach(([x,z],i)=>{x=Math.round(mirror?-x:x);z=Math.round(z);if(i)c.lineTo(x,z);else c.moveTo(x,z);});c.closePath();c.fill();};
  for(const sign of [-1,1]){
   const reach=sign===1?.78:1;
   const wing=(pts,color)=>poly(pts.map(([x,z])=>[sign*(6+x*reach),y-20+z+x*fold]),color);
   wing([[0,5],[9,-8],[19,-16],[31,-12],[29,-3],[22,9],[12,17],[3,12]],p[0]);
   wing([[1,4],[10,-6],[19,-13],[28,-10],[22,2],[12,12],[4,10]],p[2]);
   for(let i=0;i<6;i++){
    const x=8+i*3.5,z=-5-i*1.2,len=(sign===1?[19,12,22,9,16,7]:[16,23,27,18,25,14])[i];
    wing([[x,z],[x+5,z-2],[x+9,z+len-6],[x+6,z+len-2],[x+4,z+len-7],[x+1,z+len]],p[0]);
    wing([[x+1,z],[x+4,z],[x+6,z+len-8],[x+3,z+len-5]],i%2?p[2]:p[1]);
    if(i%2===0)wing([[x+2,z],[x+3,z],[x+4,z+7],[x+2,z+5]],p[3]);
   }
  }
  // Long torn tabard and relaxed, dangling armored legs.
  poly([[-7,y-4],[7,y-4],[9,y+13],[4,y+18],[1,y+12],[-4,y+19],[-9,y+11]],p[0]);
  poly([[-5,y-3],[5,y-3],[6,y+11],[2,y+14],[-1,y+9],[-5,y+14]],p[1]);
  for(const sign of [-1,1]){
   const x=sign<0?-6:2,dy=sign===1?2:0;
   poly([[x,y+4],[x+4,y+4],[x+4+sign,y+16+dy],[x+2+sign,y+19+dy],[x+sign,y+15+dy]],p[0]);
   rect(x+1,y+7,2,7,p[2]);
  }
  poly([[-9,y-24],[9,y-24],[8,y-15],[5,y-7],[-5,y-7],[-8,y-15]],p[0]);
  poly([[-7,y-23],[7,y-23],[5,y-12],[0,y-9],[-5,y-12]],p[3]);
  poly([[-6,y-21],[0,y-16],[6,y-21],[4,y-14],[0,y-11],[-4,y-14]],p[2]);
  rect(-5,y-8,10,2,p[4]);rect(-1,y-20,2,7,p[4]);
  const swordAngle=sweep?(progress<wind?1.15-2.9*ease(clamp((q-.72)/.28,0,1)): -1.75+3.0*ease(release)):1.15;
  const arm=(sx,sy,ex,ey,hx,hy)=>{poly([[sx-3,sy-3],[sx+3,sy-3],[ex+3,ey],[ex-3,ey]],p[3]);poly([[ex-3,ey-2],[ex+3,ey-2],[hx+2,hy+2],[hx-2,hy+2]],p[0]);poly([[ex-1,ey],[ex+1,ey],[hx+1,hy],[hx-1,hy]],p[2]);rect(hx-2,hy-2,4,4,p[3]);};
  const handX=12+Math.cos(swordAngle)*10,handY=y-19+Math.sin(swordAngle)*10;
  arm(8,y-23,12,y-18,handX,handY);
  const castX=-12-charge*12,castY=y-12-charge*13;
  arm(-8,y-23,-13,y-18,castX,castY);
  if(beam&&charge>.05){rect(castX-3,castY-3,6,6,p[4]);rect(castX-1,castY-1,2,2,p[5]);}
  const hx=side?3:0;
  poly([[hx-6,y-36],[hx+4,y-37],[hx+7,y-31],[hx+5,y-25],[hx-4,y-25],[hx-7,y-30]],p[0]);
  poly([[hx-5,y-35],[hx+3,y-35],[hx+5,y-30],[hx+2,y-26],[hx-4,y-28]],p[3]);
  if(!back){rect(hx-4,y-31,8,3,p[0]);rect(hx-3,y-30,2,1,p[5]);if(!side)rect(hx+2,y-30,2,1,p[5]);}
  rect(hx-9,y-40,5,1,p[4]);rect(hx-5,y-42,7,1,p[4]);rect(hx+4,y-41,4,1,p[5]);rect(hx+8,y-39,2,1,p[4]);
  const dx=Math.cos(swordAngle),dy=Math.sin(swordAngle),blade=(l,w)=>[handX+dx*l-dy*w,handY+dy*l+dx*w];
  poly([blade(-5,-2),blade(30,-3),blade(36,0),blade(30,3),blade(-5,2)],p[0]);
  poly([blade(3,-1.5),blade(30,-1.5),blade(34,0),blade(30,1.5),blade(3,1.5)],p[3]);
  poly([blade(4,0),blade(33,0),blade(29,1),blade(4,1)],p[5]);
  poly([blade(2,-6),blade(4,-6),blade(4,6),blade(2,6)],p[4]);
  return;
 }
 if(kind==='fallen_seraph'){
  // Lesser celestial: narrow hooded silhouette, torn wings and empty casting hands.
  const y=-7+Math.sin(phase)*2-lift*2,flap=Math.sin(phase)*.16+lift*.18;
  const poly=(pts,col)=>{c.fillStyle=col;c.beginPath();pts.forEach(([x,z],i)=>{x=Math.round(mirror?-x:x);z=Math.round(z+y);if(i)c.lineTo(x,z);else c.moveTo(x,z);});c.closePath();c.fill();};
  for(const sign of [-1,1]){
   const span=sign===1?.72:1;
   const wing=(pts,col)=>poly(pts.map(([x,z])=>[sign*(5+x*span),z+x*flap]),col);
   wing([[0,-17],[9,-28],[20,-31],[29,-23],[22,-10],[9,-3],[0,-8]],p[0]);
   wing([[1,-17],[10,-25],[19,-28],[25,-23],[16,-13],[5,-8]],p[2]);
   for(let k=0;k<5;k++){
    const x=6+k*3.6,z=-21-k*.8,len=(sign===1?[16,9,18,7,12]:[19,24,16,22,13])[k];
    wing([[x,z],[x+5,z-2],[x+8,z+len-5],[x+5,z+len],[x+3,z+len-6],[x,z+len-2]],p[0]);
    wing([[x+1,z],[x+4,z],[x+5,z+len-7],[x+2,z+len-4]],p[1]);
    wing([[x+1,z],[x+3,z],[x+3,z+5]],p[3]);
   }
  }
  poly([[-7,-9],[7,-9],[9,9],[3,14],[0,8],[-5,15],[-9,7]],p[0]);
  poly([[-5,-8],[5,-8],[5,7],[1,10],[-2,5],[-5,10]],p[1]);
  for(const sign of [-1,1]){const x=sign*3;poly([[x-2,1],[x+2,1],[x+sign+2,13],[x+sign,16],[x+sign-2,12]],p[0]);rect(x-1,y+4,2,6,p[2]);}
  poly([[-8,-25],[8,-25],[6,-13],[4,-7],[-4,-7],[-6,-13]],p[0]);
  poly([[-6,-24],[6,-24],[4,-13],[0,-10],[-4,-13]],p[3]);
  poly([[-5,-22],[0,-18],[5,-22],[3,-15],[0,-13],[-3,-15]],p[2]);
  rect(-4,y-9,8,2,p[4]);
  for(const sign of [-1,1]){
   const hx=sign*(11+lift*7),hy=-9-lift*13+strike*3;
   poly([[sign*6,-24],[sign*11,-22],[sign*12,-17],[sign*8,-15]],p[3]);
   poly([[sign*9,-20],[sign*12,-19],[hx+2,hy],[hx-2,hy+2]],p[0]);
   rect(hx-2,y+hy-2,4,4,p[4]);if(attack&&lift>.2)rect(hx-1,y+hy-1,2,2,p[5]);
  }
  poly([[-7,-27],[-6,-36],[0,-40],[6,-36],[7,-27],[0,-24]],p[0]);
  poly([[-5,-28],[-4,-35],[0,-37],[4,-35],[5,-28],[0,-26]],p[2]);
  if(!back){rect(-4,y-33,8,4,p[0]);rect(-3,y-32,2,1,p[5]);rect(2,y-32,2,1,p[5]);}
  rect(-7,y-42,5,1,p[4]);rect(-2,y-43,6,1,p[4]);rect(5,y-41,2,1,p[4]);
  return;
 }
 if(kind==='ash_revenant'){
  // Bone mask, exposed ribs, ragged burial shroud and skeletal fingers.
  for(const sign of [-1,1]){const x=sign<0?-8:2,dy=Math.round(sign*step*3);block(x,0+bodyY+dy,6,13,2);rect(x+1,2+bodyY+dy,3,8,p[3]);rect(x-1,11+bodyY+dy,8,3,p[0]);}
  rect(-12,-25+bodyY,24,30,p[0]);rect(-10,-23+bodyY,20,26,p[1]);for(let i=0;i<5;i++)rect(-10+i*4,2+bodyY,3,7+(i%2?step*2:0),p[1]);
  block(-8,-20+bodyY,16,19,2);for(let i=0;i<4;i++)rect(-5,-17+bodyY+i*4,10,2,p[3]);
  for(const sign of [-1,1]){const x=sign<0?-17:11,dy=Math.round(sign*step*3-lift*8+strike*4);block(x,-22+bodyY+dy,6,19,2);rect(x+2,-17+bodyY+dy,2,11,p[3]);for(let i=0;i<3;i++)rect(x+i*2,-3+bodyY+dy,1,4,p[3]);}
  block(-10+face,-37+bodyY,20,20,1);rect(-7+face,-33+bodyY,14,13,p[3]);rect(-5+face,-21+bodyY,10,5,p[3]);
  if(!back){rect(-5+face,-29+bodyY,4,4,p[0]);rect(2+face,-29+bodyY,4,4,p[0]);rect(-4+face,-28+bodyY,2,1,p[4]);rect(3+face,-28+bodyY,2,1,p[4]);rect(-1+face,-25+bodyY,2,3,p[0]);for(let i=0;i<4;i++)rect(-4+face+i*2,-21+bodyY,1,3,p[1]);}
  return;
 }
 if(!large){
  // Loping burnt scavenger: narrow ribs, uneven spikes, long clawed hands.
  for(const sign of [-1,1]){
   const dx=sign<0?-7:2,dy=Math.round(sign*step*4);
   block(dx,4+bodyY+dy,5,9,2);rect(dx-1,10+bodyY+dy,7,4,p[0]);rect(dx,11+bodyY+dy,4,1,p[3]);
  }
  rect(-7,-4+bodyY,14,10,p[0]);rect(-6,-4+bodyY,12,8,p[1]);
  block(-8,-18+bodyY,16,17,2);rect(-5,-15+bodyY,10,3,p[1]);rect(-5,-10+bodyY,10,2,p[3]);rect(-4,-6+bodyY,8,1,p[3]);
  if(!back){rect(-1+face,-15+bodyY,2,12,p[4]);rect(-1+face,-13+bodyY,1,4,p[5]);}else{rect(-2,-16+bodyY,3,12,p[1]);}
  for(const sign of [-1,1]){
   const active=sign===1?1:.25,dy=Math.round(sign*step*3-8*lift*active+5*strike*active),dx=sign<0?-14:9;
   block(dx,-16+bodyY,6,7,2);block(dx-1*sign,-10+bodyY+dy,5,12,2);
   rect(dx-1*sign,-1+bodyY+dy,6,4,p[0]);for(let i=0;i<3;i++)rect(dx+i*2-1*sign,2+bodyY+dy,1,2,p[4]);
  }
  block(-7+face,-29+bodyY,14,13,2);
  rect(-9+face,-30+bodyY,4,5,p[0]);rect(-3+face,-33+bodyY,4,5,p[0]);rect(4+face,-31+bodyY,3,5,p[0]);
  rect(-5+face,-27+bodyY,10,2,p[3]);rect(-3+face,-18+bodyY,7,3,p[1]);
  if(!back){rect(-5+face,-24+bodyY,10,4,p[0]);rect(-4+face,-23+bodyY,3,2,p[5]);if(!side)rect(2+face,-23+bodyY,2,2,p[5]);rect(0+face,-19+bodyY,3,1,p[4]);}
 }else{
  // Immense charcoal elemental: broad layered rock body, ember fissures and heavy fists.
  for(const sign of [-1,1]){
   const x=sign<0?-17:4,dy=Math.round(sign*step*3);
   block(x,5+bodyY+dy,13,15,2);rect(x-2,16+bodyY+dy,16,6,p[0]);rect(x,17+bodyY+dy,10,2,p[3]);rect(x+4,10+bodyY+dy,2,4,p[4]);
  }
  block(-17,-17+bodyY,34,28,2);block(-19,-31+bodyY,38,22,2);
  rect(-12,-28+bodyY,24,6,p[3]);rect(-15,-14+bodyY,30,3,p[1]);rect(-12,-4+bodyY,24,3,p[1]);
  if(!back){
   rect(-2+face,-27+bodyY,4,10,p[4]);rect(0+face,-17+bodyY,9,3,p[4]);rect(7+face,-16+bodyY,3,9,p[4]);rect(0+face,-26+bodyY,1,8,p[5]);
   rect(-10,-11+bodyY,9,2,p[4]);rect(-3,-10+bodyY,2,6,p[4]);
  }else{rect(-2,-27+bodyY,3,21,p[4]);rect(-12,-18+bodyY,10,2,p[4]);}
  for(const sign of [-1,1]){
   const x=sign<0?-29:17,dy=Math.round(sign*step*3-14*lift+8*strike);
   block(x,-32+bodyY,13,12,3);rect(x+1,-35+bodyY,9,4,p[0]);rect(x+3,-34+bodyY,5,2,p[3]);
   block(x-2*sign,-20+bodyY+dy,15,18,2);block(x-3*sign,-8+bodyY+dy,17,12,2);
   rect(x+4-2*sign,-16+bodyY+dy,2,9,p[4]);rect(x+6-2*sign,-12+bodyY+dy,5,2,p[4]);rect(x+2-3*sign,0+bodyY+dy,11,2,p[3]);
  }
  block(-10+face,-44+bodyY,19,17,2);rect(-8+face,-46+bodyY,15,4,p[0]);rect(-6+face,-44+bodyY,11,2,p[3]);
  if(!back){rect(-8+face,-38+bodyY,15,5,p[0]);rect(-7+face,-37+bodyY,4,2,p[5]);if(!side)rect(3+face,-37+bodyY,3,2,p[5]);rect(-4+face,-31+bodyY,7,2,p[4]);}
  else{rect(-1+face,-40+bodyY,2,9,p[4]);}
 }
 if(pose==='hurt'){rect(-2+face,(large?-39:-26)+bodyY,3,3,'#fff0cb');}
}
function spriteFor(kind,dir,pose,frame){
 const key=[kind,dir,pose,frame].join(':');
 if(cache.has(key)){const s=cache.get(key);cache.delete(key);cache.set(key,s);return s;}
 const airborne=kind==='forsaken_seraph'||kind==='hollow_saint',d=EXPANSION_KINDS.includes(kind)?expansionCanvas(kind):{w:airborne?144:80,h:airborne?128:84,x:airborne?72:40,y:airborne?80:54},c=surface(d.w,d.h);if(!c)return null;const q=c.getContext('2d');q.translate(d.x,d.y);paint(q,kind,dir,pose,frame);
 cache.set(key,c);cachePixels+=c.width*c.height;while(cache.size>MAX_FRAMES||cachePixels>MAX_CACHE_PIXELS){const oldest=cache.keys().next().value,entry=cache.get(oldest);cachePixels-=entry.width*entry.height;cache.delete(oldest);}return c;
}
let shadow=null,ring=null;
function shadowFrame(){
 if(shadow)return shadow;shadow=surface(32,16);if(shadow){const q=shadow.getContext('2d');q.fillStyle='#09070b88';q.beginPath();q.ellipse(16,8,15,7,0,0,TAU);q.fill();}return shadow;
}
function ringFrame(){
 if(ring)return ring;ring=surface(128,128);if(ring){const q=ring.getContext('2d');q.fillStyle='#d8773330';q.strokeStyle='#ffc47a';q.lineWidth=3;q.beginPath();q.arc(64,64,61,0,TAU);q.fill();q.stroke();}return ring;
}
export function drawAshenTelegraph(c,e){
 const a=e.ashAttack;if(!a)return;
 if(EXPANSION_KINDS.includes(e.kind)){drawExpansionTell(c,e);return;}
 const s=ashenAttackSpec(e);
 if(e.kind==='hollow_saint'){
  const t=clamp(a.t/(a.windup||s.windup),0,1);
  if(a.hit)return;
  if(a.type==='ring'){
   drawSaintCastAura(c,e,t,a.gapAngle??a.angle??0);
   return;
  }
  const radius=a.type==='heal'?SAINT_HEAL_RADIUS:100;
  drawSaintCircle(c,e.x,e.y,radius,.3+.5*t,true);
  return;
 }
 if(e.kind==='hollow_priest'){
  const t=clamp(a.t/s.windup,0,1),f=clamp((a.t-s.windup)/s.recovery,0,1);
  c.save();c.translate(e.x,e.y);
  const radius=a.hit?28+152*f:22+14*t,opacity=a.hit?Math.pow(1-f,.65):.25+.45*t;
  c.globalAlpha=opacity;
  const glow=c.createRadialGradient(0,0,0,0,0,radius);
  glow.addColorStop(0,'rgba(255,240,181,.32)');
  glow.addColorStop(.45,'rgba(228,190,91,.18)');
  glow.addColorStop(.72,'rgba(244,210,123,.28)');
  glow.addColorStop(.87,'rgba(255,233,160,.65)');
  glow.addColorStop(1,'rgba(255,215,115,0)');
  c.fillStyle=glow;c.fillRect(-radius,-radius,radius*2,radius*2);
  for(let i=0;i<14;i++){
   const angle=i*TAU/14+a.t*.7,dist=radius*(.48+.38*Math.sin(i*2.4+a.t*3)**2),x=Math.cos(angle)*dist,y=Math.sin(angle)*dist;
   c.globalAlpha=opacity*(.35+.55*Math.sin(i+a.t*7)**2);c.fillStyle=i%3===0?'#fff6d4':'#e8cb85';const size=i%3===0?3:2;c.fillRect(x-size/2,y-size/2,size,size);
  }
  c.restore();return;
 }
 if(e.kind==='forsaken_seraph'&&a.type){
  const progress=clamp(a.t/s.windup,0,1),fade=a.hit?clamp(1-(a.t-s.windup)/s.recovery,0,1):1;
  c.save();c.translate(e.x,e.y);c.rotate(a.angle);
  if(a.type==='sweep'){
   if(a.hit){const t=clamp((a.t-s.windup)/.24,0,1),head=-1.25+2.5*Math.min(1,.25+t),tail=Math.max(-1.25,head-1.5);c.globalAlpha=fade*.8;c.fillStyle='#e6a84d';c.beginPath();c.arc(0,0,145,tail,head);c.arc(0,0,91,head,tail,true);c.closePath();c.fill();c.strokeStyle='#fff4c9';c.lineWidth=5;c.beginPath();c.arc(0,0,140,tail,head);c.stroke();}
   else{c.globalAlpha=.15+progress*.23;c.fillStyle='#efbd65';c.beginPath();c.moveTo(0,0);c.arc(0,0,145,-1.25,1.25);c.closePath();c.fill();}
  }else if(a.hit){
   const width=18*(.4+.6*fade);c.globalAlpha=fade*.35;c.fillStyle='#e9a942';c.fillRect(0,-width*1.7,520,width*3.4);c.globalAlpha=fade*.9;c.fillStyle='#ffe6a1';c.fillRect(0,-width,520,width*2);c.fillStyle='#fffdf0';c.fillRect(0,-width*.35,520,width*.7);for(let i=0;i<9;i++){const x=(i*67+a.t*900)%520;c.fillRect(x,Math.sin(i*3+a.t*20)*width,18,2);}
  }else{
   c.globalAlpha=.4+progress*.6;c.fillStyle='#ffdf8b';c.beginPath();c.arc(20,0,5+progress*10,0,TAU);c.fill();c.fillStyle='#fff8dd';c.beginPath();c.arc(20,0,3+progress*5,0,TAU);c.fill();
  }
  c.restore();return;
 }
 if(e.kind!=='cinder_goliath'&&e.kind!=='fallen_seraph'&&e.kind!=='forsaken_seraph')return;
 const seraph=e.kind==='fallen_seraph'||e.kind==='forsaken_seraph',r=seraph?s.radius:s.reach,x=seraph?a.x:e.x,y=seraph?a.y:e.y;
 if(a.hit){
  if(seraph){const q=clamp(1-(a.t-s.windup)/s.recovery,0,1);c.globalAlpha=q*.8;c.fillStyle='#f0c66e';c.fillRect(x-12,y-118*q,24,118*q);c.fillStyle='#fff3cc';c.fillRect(x-4,y-108*q,8,108*q);c.globalAlpha=1;}
  return;
 }
 c.globalAlpha=.55+.45*clamp(a.t/s.windup,0,1);const ring=ringFrame();
 if(ring)c.drawImage(ring,x-r,y-r,r*2,r*2);
 else{c.strokeStyle='#ffc47a';c.beginPath();c.arc(x,y,r,0,TAU);c.stroke();}
 c.globalAlpha=1;
}
export function drawAshenTrails(c,g,w,h){
 const p=g.player;
 for(const t of g.ashTrails){if(Math.abs(t.x-p.x)>w/2+35||Math.abs(t.y-p.y)>h/2+35)continue;
  const a=clamp((t.until-g.time)/1.6,0,1);c.globalAlpha=a*.65;c.fillStyle='#913e28';c.fillRect(t.x-14,t.y-8,28,16);c.fillStyle='#e09a4f';c.fillRect(t.x-7,t.y-5,14,6);c.globalAlpha=1;
 }
}
export function drawAshenEnemy(c,e,time,deathProgress=null){
 const large=e.kind==='cinder_goliath',dir=wrap(Math.round((e.facing??Math.PI/2)/(Math.PI/4)),8);
 const expansion=EXPANSION_KINDS.includes(e.kind);
 const pose=expansion&&e.ashAttack?'attack:'+e.ashAttack.type:e.ashAttack?(e.kind==='forsaken_seraph'?e.ashAttack.type||'sweep':'attack'):deathProgress!==null?'hurt':e.moving?'walk':e.flash>0?'hurt':'idle';
 const f=expansion?(e.ashAttack?Math.min(e.kind==='bellkeeper'?47:31,Math.floor(e.ashAttack.t/((e.ashAttack.windup||ashenAttackSpec(e).windup)+ashenAttackSpec(e).recovery)*(e.kind==='bellkeeper'?48:32))):pose==='walk'?Math.floor(wrap((e.ashStride||0)*2,32)):pose==='hurt'?0:Math.floor(wrap((time+(e.spin||0))*20,32))):(e.kind==='forsaken_seraph'||e.kind==='hollow_saint'||e.kind==='bellkeeper')&&e.ashAttack?Math.min(47,Math.floor(e.ashAttack.t/((e.ashAttack.windup||ashenAttackSpec(e).windup)+ashenAttackSpec(e).recovery)*48)):(e.kind==='forsaken_seraph'||e.kind==='hollow_saint'||e.kind==='bellkeeper'||e.kind==='shattered_oracle'&&!e.ashAttack||(e.kind==='hollow_priest'||e.kind==='fallen_seraph')&&!e.ashAttack)?Math.floor(wrap(time*12,WALK_FRAMES)):pose==='attack'?Math.min(ATTACK_FRAMES-1,Math.floor(e.ashAttack.t/(ashenAttackSpec(e).windup+ashenAttackSpec(e).recovery)*ATTACK_FRAMES)):pose==='walk'?Math.floor(wrap(e.ashStride||0,WALK_FRAMES)):pose==='idle'?Math.floor(wrap((time+(e.spin||0))*4,4))*4:0;
 const scale=e.r/ASHEN_ENEMY_SPECS[e.kind][2]*(e.kind==='fallen_seraph'?1.4:expansion&&e.kind!=='bellkeeper'?.85:1),x=Math.round(e.x),y=Math.round(e.y),sprite=spriteFor(e.kind,dir,e.bellEnraged?pose+'-enraged':pose,f),shade=shadowFrame();
 const fade=deathProgress===null?1:Math.max(0,1-deathProgress),collapse=deathProgress===null?(e.ashReviveProgress!==undefined?.25+.75*e.ashReviveProgress:1):Math.max(.12,1-deathProgress*.88);
 c.globalAlpha=fade;
 if(shade)c.drawImage(shade,x-e.r*1.1,y+e.r*.13,e.r*2.2,e.r*.72);
 if(sprite){const airborne=e.kind==='forsaken_seraph'||e.kind==='hollow_saint',d=expansion?expansionCanvas(e.kind):{x:airborne?72:40,y:airborne?80:54};c.drawImage(sprite,x-d.x*scale,y-d.y*scale*collapse,sprite.width*scale,sprite.height*scale*collapse);}
 else{c.save();c.translate(x,y);c.scale(scale,scale*collapse);paint(c,e.kind,dir,e.bellEnraged?pose+'-enraged':pose,f);c.restore();}
 c.globalAlpha=1;
 if(e.elite&&deathProgress===null){const w=e.r*2.2,yy=y-(large?49:36)*scale-7;c.fillStyle='#160f13';c.fillRect(x-w/2-1,yy-1,w+2,5);c.fillStyle='#d79a4d';c.fillRect(x-w/2,yy,w*clamp(e.hp/e.maxHp,0,1),3);}
}

let saintCircle=null,saintWarning=null;
function drawSaintCircle(c,x,y,r,alpha,warning=false){
 let img=warning?saintWarning:saintCircle;
 if(!img){img=surface(256,256);if(img){const q=img.getContext('2d');q.translate(128,128);
  if(warning){q.fillStyle='#d6a33e30';q.beginPath();q.arc(0,0,120,0,TAU);q.fill();}
  for(const [width,color] of [[warning?3:10,'#a65d22'],[warning?2:6,'#f8b64c'],[warning?1:2,'#fff1b2']]){q.lineWidth=width;q.strokeStyle=color;q.beginPath();q.arc(0,0,120,0,TAU);q.stroke();}
  for(let i=0;i<48;i++){const a=i*TAU/48,rr=116+(i%3)*3;q.fillStyle=i%3?'#ffcc70':'#fff8d2';q.fillRect(Math.round(Math.cos(a)*rr)-1,Math.round(Math.sin(a)*rr)-1,3,3);}
  if(warning)saintWarning=img;else saintCircle=img;
 }}
 c.save();c.globalAlpha=alpha;
 if(img){const size=r*256/120;c.drawImage(img,x-size/2,y-size/2,size,size);}
 else{c.strokeStyle='#ffce75';c.lineWidth=3;c.beginPath();c.arc(x,y,r,0,TAU);c.stroke();}
 c.restore();
}
// A compact ground-light warning and a bounded atlas of animated flame
// crests. Each active wave renders with one cached blit, never live particles,
// gradients or vector paths. The exact same angle still defines the safe gap.
const SAINT_AURA_RADIUS=64,SAINT_WAVE_RADIUS=164,SAINT_WAVE_FRAMES=8;
let saintCastAura=null;
const saintWaveFrames=new Array(SAINT_WAVE_FRAMES);
function drawSaintCastAura(c,e,t,angle){
 if(!saintCastAura){
  const img=surface(160,160);
  if(img){
   const q=img.getContext('2d'),r=SAINT_AURA_RADIUS,gap=SAINT_RING.gapHalfAngle;
   q.translate(80,80);
   const glow=q.createRadialGradient(0,0,4,0,0,r+12);
   glow.addColorStop(0,'#e2a94b20');glow.addColorStop(.55,'#dca44730');glow.addColorStop(.83,'#e5b75626');glow.addColorStop(1,'#dca44700');
   q.fillStyle=glow;q.fillRect(-80,-80,160,160);
   // The faint broken rim points out the gap without a separate safe-lane marker.
   q.strokeStyle='#a87939';q.lineWidth=3;q.beginPath();q.arc(0,0,r-3,gap,TAU-gap);q.stroke();
   q.strokeStyle='#e9c17d';q.lineWidth=1;q.beginPath();q.arc(0,0,r-2,gap,TAU-gap);q.stroke();
   q.strokeStyle='#b68a4a88';q.lineWidth=1;q.beginPath();q.arc(0,0,r-12,gap+.035,TAU-gap-.035);q.stroke();
   for(let i=0;i<13;i++){
    const a=gap+.045+(TAU-2*gap-.09)*i/12,rr=r-7;
    const x=Math.round(Math.cos(a)*rr),y=Math.round(Math.sin(a)*rr);
    q.fillStyle=i%3===0?'#edce8a':'#b99557';
    q.fillRect(x-1,y,3,1);q.fillRect(x,y-1,1,3);
   }
   saintCastAura=img;
  }
 }
 const r=(e.r||42)*1.49*(.9+.13*t),pulse=.9+.1*Math.sin(t*Math.PI*5);
 c.save();c.translate(e.x,e.y);c.rotate(angle);c.globalAlpha=(.42+.36*t)*pulse;
 if(saintCastAura){const size=r*160/SAINT_AURA_RADIUS;c.drawImage(saintCastAura,-size/2,-size/2,size,size);}
 else{c.strokeStyle='#c99a60';c.lineWidth=2;c.beginPath();c.arc(0,0,r,SAINT_RING.gapHalfAngle,TAU-SAINT_RING.gapHalfAngle);c.stroke();}
 c.restore();
}
function saintWaveFrame(frame){
 if(saintWaveFrames[frame])return saintWaveFrames[frame];
 const img=surface(384,384);if(!img)return null;
 const q=img.getContext('2d'),r=SAINT_WAVE_RADIUS,gap=SAINT_RING.gapHalfAngle,span=TAU-2*gap;
 const width=2*SAINT_RING.width*r/SAINT_RING.end,phase=frame/SAINT_WAVE_FRAMES*TAU;
 q.translate(192,192);
 const band=(radius,w,color,alpha=1,inset=0)=>{
  q.globalAlpha=alpha;q.strokeStyle=color;q.lineWidth=w;q.beginPath();q.arc(0,0,radius,gap+inset,TAU-gap-inset);q.stroke();
 };
 const flame=(a,points,color,alpha=1)=>{
  q.globalAlpha=alpha;q.fillStyle=color;q.beginPath();
  points.forEach(([offset,rr],i)=>{
   const x=Math.round(Math.cos(a+offset)*rr),y=Math.round(Math.sin(a+offset)*rr);
   if(i)q.lineTo(x,y);else q.moveTo(x,y);
  });
  q.closePath();q.fill();
 };
 // Dim receding ribbons intentionally sit behind the bright collision crest.
 band(r-width*.84,width*.45,'#dc8736',.18,.018);
 band(r-width*.59,1.3,'#f7b94e',.3,.012);
 // Broken afterimages dissipate unevenly rather than forming another solid ring.
 for(let i=0;i<25;i++){
  const a=gap+.075+(span-.15)*i/24,flight=((frame+i*5)%SAINT_WAVE_FRAMES)/SAINT_WAVE_FRAMES;
  q.globalAlpha=(1-flight)*.27;q.strokeStyle=i%3===0?'#ffca68':'#b76b2a';q.lineWidth=1.2+(1-flight)*1.8;
  q.beginPath();q.arc(0,0,r-width*.8-flight*17,a-.04,a+.04+(1-flight)*.025);q.stroke();
 }
 // Flame tongues ripple inward along the entire burning arc. Their scale
 // and phase vary per segment; none are placed inside the gap.
 for(let i=0;i<46;i++){
  const a=gap+.06+(span-.12)*i/45;
  const beat=.5+.5*Math.sin(phase+i*1.73),alt=.5+.5*Math.sin(phase*2+i*2.41);
  const w=.027+.017*alt,len=9+14*beat+(i%3===0?5:0);
  flame(a,[[-w,r+2],[-w*1.08,r-5],[-w*.72,r-9],[-w*.48,r-6],[-w*.16,r-len],[w*.28,r-9],[w*.52,r-len*.73],[w,r-5],[w*.72,r+2]],'#cf7829',.72);
  flame(a,[[-w*.62,r+1],[-w*.66,r-4],[-w*.24,r-6],[-w*.08,r-len*.77],[w*.33,r-7],[w*.61,r-3],[w*.52,r+1]],'#ffb54e',.86);
  if(i%2===0)flame(a,[[-w*.28,r-2],[-w*.13,r-len*.5],[w*.25,r-2],[w*.35,r+2]],'#ffe09a',.74);
 }
 // The brightest ridge follows the real radius/width, making contact clear.
 band(r,width,'#ad6124',.82);
 band(r,width*.68,'#ed9b3c',1);
 band(r,width*.42,'#ffce68',1);
 band(r,width*.18,'#fff1b1',1);
 for(let i=0;i<42;i++){
  const a=gap+.025+(span-.05)*i/41;
  const flicker=.5+.5*Math.sin(phase+i*2.17);
  const rr=r-width*.24+Math.sin(phase+i*1.13)*width*.18;
  q.globalAlpha=.68+.32*flicker;q.fillStyle=i%4===0?'#fff9da':'#ffe299';
  q.fillRect(Math.round(Math.cos(a)*rr)-1,Math.round(Math.sin(a)*rr)-1,i%4===0?3:2,2);
 }
 // A sparse second layer of drifting embers, behind the damaging crest.
 for(let i=0;i<38;i++){
  const flight=((frame+i*3)%SAINT_WAVE_FRAMES)/SAINT_WAVE_FRAMES;
  const a=gap+.075+(span-.15)*i/37+Math.sin(phase+i*2)*.012;
  const rr=r-width*.65-flight*(14+(i%4)*4),x=Math.round(Math.cos(a)*rr),y=Math.round(Math.sin(a)*rr);
  q.globalAlpha=(1-flight)*.7;q.fillStyle=i%3===0?'#ffe399':'#db8937';
  q.fillRect(x,y,i%3===0?2:1,i%3===0?3:2);
  if(i%5===0){q.globalAlpha=(1-flight)*.43;q.fillRect(x-2,y+2,1,1);}
 }
 q.globalAlpha=1;
 saintWaveFrames[frame]=img;return img;
}
function drawSaintOpenRing(c,x,y,r,angle,age){
 const frame=Math.floor(Math.max(0,age)*16)%SAINT_WAVE_FRAMES,img=saintWaveFrame(frame);
 c.save();c.translate(x,y);c.rotate(angle);
 if(img){const size=r*384/SAINT_WAVE_RADIUS;c.drawImage(img,-size/2,-size/2,size,size);}
 else{
  c.strokeStyle='#ffce75';c.lineWidth=2*SAINT_RING.width*r/SAINT_RING.end;
  c.beginPath();c.arc(0,0,r,SAINT_RING.gapHalfAngle,TAU-SAINT_RING.gapHalfAngle);c.stroke();
 }
 c.restore();
}
export function drawSaintHazards(c,g,w,h){
 for(const a of g.saintHazards){
  const r=a.kind==='ring'?ringRadius(a.t):DISCIPLE_BLAST.radius;
  if(Math.abs(a.x-g.player.x)>w/2+r+24||Math.abs(a.y-g.player.y)>h/2+r+24)continue;
  if(a.kind==='ring'){drawSaintOpenRing(c,a.x,a.y,r,a.gapAngle,a.t);continue;}
  if(!a.hit){const t=clamp(a.t/DISCIPLE_BLAST.windup,0,1);drawSaintCircle(c,a.x,a.y,r,.55+.4*t,true);drawSaintCircle(c,a.x,a.y,r*t,.8);continue;}
  const t=clamp((a.t-DISCIPLE_BLAST.windup)/DISCIPLE_BLAST.fade,0,1);drawSaintCircle(c,a.x,a.y,r*(.65+.35*t),1-t,true);
 }
}
