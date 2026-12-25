export const NECROMANCER_KILLS=10000;
export const MAX_SKELETONS=20;
export function makeRaiseDead(){return {count:1,damage:18,minions:[],respawn:0,arena:null};}
const dist2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
// Bounded nearest-enemy scans, staggered across the army. No physics bodies.
export function advanceSkeletons(g,dt,hit,spawn,collapse){
 const a=g.raiseDead;if(!a)return;
 const p=g.player,arena=g.guardianArena||null;
 if(a.arena!==arena){a.arena=arena;a.minions.length=0;a.respawn=0;}
 a.respawn=Math.max(0,a.respawn-dt);
 if(a.minions.length<a.count&&a.respawn===0){
  const n=a.minions.length,angle=p.turn+Math.PI+n*2.4;
  const m={x:p.x+Math.cos(angle)*42,y:p.y+Math.sin(angle)*42,r:10,hp:65,maxHp:65,clock:0,scan:0,cooldown:.5,swing:0,facing:p.turn,moving:false,motion:0,vx:0,vy:0,hurt:0,target:null,attackTarget:null};
  a.minions.push(m);a.respawn=a.minions.length<a.count?.7:7;spawn(m);
 }
 for(let i=0;i<a.minions.length;i++){
  const m=a.minions[i];if(m.hp<=0)continue;
  m.clock+=dt;m.cooldown=Math.max(0,m.cooldown-dt);const priorSwing=m.swing;m.swing=Math.max(0,m.swing-dt);m.hurt=Math.max(0,m.hurt-dt);m.scan-=dt;
  const playerDistance=dist2(m,p);
  if(playerDistance>520**2){m.x=p.x-Math.cos(p.turn)*45;m.y=p.y-Math.sin(p.turn)*45;m.target=null;m.attackTarget=null;m.swing=0;m.vx=m.vy=0;m.scan=0;}
  if(m.scan<=0||(m.target&&(m.target.hp<=0||dist2(m.target,p)>370**2))){
   m.scan=.13+i*.004;let nearest=null,best=340**2;
   for(const e of g.enemies){if(e.hp<=0||dist2(e,p)>370**2)continue;const d=dist2(e,m);if(d<best){best=d;nearest=e;}}
   if(nearest!==m.target){m.target=nearest;if(nearest)m.slotAngle=Math.atan2(m.y-nearest.y,m.x-nearest.x)+(i%3-1)*.22;}
  }
  if(priorSwing>.16&&m.swing<=.16&&m.attackTarget){
   const e=m.attackTarget;m.attackTarget=null;if(e.hp>0&&dist2(m,e)<=(e.r+26)**2)hit(e,a.damage);
  }
  const target=m.target,theta=Math.PI+i*2.39996,ring=55+Math.floor(i/6)*20;
  const slot=target?target.r+12:0,angle=target?(m.slotAngle??theta):theta;
  const tx=target?target.x+Math.cos(angle)*slot:p.x+Math.cos(theta)*ring;
  const ty=target?target.y+Math.sin(angle)*slot:p.y+Math.sin(theta)*ring;
  const dx=tx-m.x,dy=ty-m.y,d=Math.hypot(dx,dy),reach=target?4:10;
  const speed=m.swing>0?70:target?185:Math.min(320,225+Math.sqrt(playerDistance)*.25);
  const desired=d>reach?Math.min(speed,(d-reach)*9):0,ease=1-Math.exp(-dt*12);
  m.vx+=(d>0?dx/d*desired-m.vx:-m.vx)*ease;m.vy+=(d>0?dy/d*desired-m.vy:-m.vy)*ease;
  m.x+=m.vx*dt;m.y+=m.vy*dt;
  const velocity=Math.hypot(m.vx,m.vy);m.moving=velocity>4;m.motion+=(Math.min(1,velocity/100)-m.motion)*ease;
  const face=m.swing>0&&m.attackTarget?Math.atan2(m.attackTarget.y-m.y,m.attackTarget.x-m.x):m.moving?Math.atan2(m.vy,m.vx):m.facing;
  const delta=Math.atan2(Math.sin(face-m.facing),Math.cos(face-m.facing));m.facing+=delta*Math.min(1,dt*15);
  if(target&&target.hp>0&&dist2(m,target)<=(target.r+22)**2&&m.cooldown===0){m.cooldown=1.35;m.swing=.32;m.attackTarget=target;}

 }
 for(let i=a.minions.length-1;i>=0;i--)if(a.minions[i].hp<=0){collapse?.(a.minions[i]);a.minions.splice(i,1);a.respawn=Math.max(a.respawn,7);}
}
// Only a subset of ordinary melee mobs are distracted, and only when a minion is nearby.
export function skeletonAggro(g,e){
 const a=g.raiseDead;if(!a||e.boss||e.elite||!['infernal','runner','brute','armored','shield'].includes(e.kind))return null;
 if(e.summonAggro===undefined)e.summonAggro=Math.random()<.35;
 if(!e.summonAggro)return null;
 let closest=null,best=Math.min(155**2,dist2(e,g.player)*1.35);
 for(const m of a.minions){if(m.hp<=0)continue;const d=dist2(e,m);if(d<best){closest=m;best=d;}}
 return closest;
}
