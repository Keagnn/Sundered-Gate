// Map-exclusive Ashen Wastes enemies and original directional pixel sprites.
export const ASHEN_ENEMY_SPECS=Object.freeze({ashling:[34,126,12],cinder_goliath:[155,53,23]});
export const isAshenEnemy=kind=>kind==='ashling'||kind==='cinder_goliath';
export function chooseAshenEnemy(wave,roll=Math.random()){
 return wave>=2&&roll<Math.min(.36,.14+wave*.018)?'cinder_goliath':'ashling';
}
const attacks={ashling:{windup:.26,recovery:.27,interval:1.05,reach:24,damage:9},ashlingElite:{windup:.26,recovery:.27,interval:1.05,reach:28,damage:14},cinder_goliath:{windup:.72,recovery:.40,interval:2.6,reach:54,damage:19},cinder_goliathElite:{windup:.72,recovery:.40,interval:2.6,reach:54,damage:25}};
export function ashenAttackSpec(e){return e.elite?attacks[e.kind+'Elite']:attacks[e.kind];}
const cache=new Map(),MAX_FRAMES=608,TAU=Math.PI*2,WALK_FRAMES=16,ATTACK_FRAMES=16;
const palettes={
 ashling:['#211c20','#383135','#615751','#8b7b6d','#ca9061','#ffca83'],
 cinder_goliath:['#1d1b20','#302d31','#514b49','#756963','#b8663c','#ffc27b']
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrap=(v,n)=>((v%n)+n)%n;
function surface(w,h){
 try{const c=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')?c:null;}catch{return null;}
}
function paint(c,kind,dir,pose,frame){
 const p=palettes[kind],large=kind==='cinder_goliath',back=dir>4,side=dir===0||dir===4,mirror=dir>=3&&dir<=5;
 const phase=frame/WALK_FRAMES*TAU,step=pose==='walk'?Math.sin(phase):0;
 const attack=pose==='attack',progress=attack?frame/(ATTACK_FRAMES-1):0;
 const wind=large?.72/(.72+.40):.26/(.26+.27);
 const windPhase=progress/wind;
 const lift=attack&&progress<wind?(windPhase<.8?Math.sin(windPhase/.8*Math.PI/2):clamp((1-windPhase)/.2,0,1)):0;
 const strike=attack?(progress<wind?clamp((windPhase-.85)/.15,0,1):Math.max(0,1-(progress-wind)/.24)):0;
 const bob=pose==='walk'?Math.round(Math.abs(step)*(large?2:3)):pose==='idle'?Math.round(Math.sin(phase)*.8):0;
 const bodyY=-bob+(pose==='hurt'?1:0)+(attack?Math.round(strike*3):0);
 const face=side?4:dir%2?2:0;
 const rect=(x,y,w,h,color)=>{x=Math.round(x);y=Math.round(y);if(w<=0||h<=0)return;c.fillStyle=color;c.fillRect(mirror?-x-w:x,y,w,h);};
 const block=(x,y,w,h,color=2)=>{rect(x,y,w,h,p[0]);rect(x+1,y+1,w-2,h-2,p[color]);rect(x+1,y+1,w-2,1,p[Math.min(color+1,4)]);rect(x+w-2,y+3,1,h-4,p[1]);};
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
 const c=surface(80,84);if(!c)return null;const q=c.getContext('2d');q.translate(40,54);paint(q,kind,dir,pose,frame);
 cache.set(key,c);if(cache.size>MAX_FRAMES)cache.delete(cache.keys().next().value);return c;
}
let shadow=null,ring=null;
function shadowFrame(){
 if(shadow)return shadow;shadow=surface(32,16);if(shadow){const q=shadow.getContext('2d');q.fillStyle='#09070b88';q.beginPath();q.ellipse(16,8,15,7,0,0,TAU);q.fill();}return shadow;
}
function ringFrame(){
 if(ring)return ring;ring=surface(128,128);if(ring){const q=ring.getContext('2d');q.fillStyle='#d8773330';q.strokeStyle='#ffc47a';q.lineWidth=3;q.beginPath();q.arc(64,64,61,0,TAU);q.fill();q.stroke();}return ring;
}
export function drawAshenTelegraph(c,e){
 if(e.kind!=='cinder_goliath'||!e.ashAttack||e.ashAttack.hit)return;
 const s=ashenAttackSpec(e),r=s.reach,ring=ringFrame();
 c.globalAlpha=.55+.45*clamp(e.ashAttack.t/s.windup,0,1);
 if(ring)c.drawImage(ring,e.x-r,e.y-r,r*2,r*2);
 else{c.strokeStyle='#ffc47a';c.beginPath();c.arc(e.x,e.y,r,0,TAU);c.stroke();}
 c.globalAlpha=1;
}
export function drawAshenEnemy(c,e,time,deathProgress=null){
 const large=e.kind==='cinder_goliath',dir=wrap(Math.round((e.facing??Math.PI/2)/(Math.PI/4)),8);
 const pose=e.ashAttack?'attack':deathProgress!==null?'hurt':e.moving?'walk':e.flash>0?'hurt':'idle';
 const f=pose==='attack'?Math.min(ATTACK_FRAMES-1,Math.floor(e.ashAttack.t/(ashenAttackSpec(e).windup+ashenAttackSpec(e).recovery)*ATTACK_FRAMES)):pose==='walk'?Math.floor(wrap(e.ashStride||0,WALK_FRAMES)):pose==='idle'?Math.floor(wrap((time+(e.spin||0))*4,4))*4:0;
 const scale=e.r/(large?23:12),x=Math.round(e.x),y=Math.round(e.y),sprite=spriteFor(e.kind,dir,pose,f),shade=shadowFrame();
 const fade=deathProgress===null?1:Math.max(0,1-deathProgress),collapse=deathProgress===null?1:Math.max(.12,1-deathProgress*.88);
 c.globalAlpha=fade;
 if(shade)c.drawImage(shade,x-e.r*1.1,y+e.r*.13,e.r*2.2,e.r*.72);
 if(sprite)c.drawImage(sprite,x-40*scale,y-54*scale*collapse,80*scale,84*scale*collapse);
 else{c.save();c.translate(x,y);c.scale(scale,scale*collapse);paint(c,e.kind,dir,pose,f);c.restore();}
 c.globalAlpha=1;
 if(e.elite&&deathProgress===null){const w=e.r*2.2,yy=y-(large?49:36)*scale-7;c.fillStyle='#160f13';c.fillRect(x-w/2-1,yy-1,w+2,5);c.fillStyle='#d79a4d';c.fillRect(x-w/2,yy,w*clamp(e.hp/e.maxHp,0,1),3);}
}
