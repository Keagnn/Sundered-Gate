export const NECROMANCER_KILLS=10000;
export const MAX_SKELETONS=20;
export function makeRaiseDead(){return {count:1,damage:18,minions:[],respawn:0,arena:null};}
const dist2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
// At most twenty minions, each searches only five times per second. No projectiles or physics bodies.
export function advanceSkeletons(g,dt,hit,spawn,collapse){
 const a=g.raiseDead;if(!a)return;
 const p=g.player,arena=g.guardianArena||null;
 if(a.arena!==arena){a.arena=arena;a.minions.length=0;a.respawn=0;}
 a.respawn=Math.max(0,a.respawn-dt);
 if(a.minions.length<a.count&&a.respawn===0){
  const n=a.minions.length,angle=p.turn+Math.PI+n*2.4;
  const m={x:p.x+Math.cos(angle)*42,y:p.y+Math.sin(angle)*42,r:10,hp:65,maxHp:65,clock:0,scan:0,cooldown:.5,swing:0,facing:p.turn,moving:false,hurt:0,target:null};
  a.minions.push(m);a.respawn=a.minions.length<a.count?.7:7;spawn(m);
 }
 for(let i=0;i<a.minions.length;i++){
  const m=a.minions[i];if(m.hp<=0)continue;
  m.clock+=dt;m.cooldown=Math.max(0,m.cooldown-dt);m.swing=Math.max(0,m.swing-dt);m.hurt=Math.max(0,m.hurt-dt);m.scan-=dt;
  if(dist2(m,p)>420**2){m.x=p.x-Math.cos(p.turn)*45;m.y=p.y-Math.sin(p.turn)*45;m.target=null;}
  if(m.scan<=0||m.target?.hp<=0){m.scan=.2+i*.025;m.target=null;let best=260**2;for(const e of g.enemies){if(e.hp<=0||dist2(e,p)>310**2)continue;const d=dist2(e,m);if(d<best){best=d;m.target=e;}}}
  const theta=p.turn+Math.PI+i*2.4,target=m.target;
  const ring=55+Math.floor(i/6)*20;
  const tx=target?target.x:p.x+Math.cos(theta)*ring,ty=target?target.y:p.y+Math.sin(theta)*ring;
  const slot=target?target.r+12:0;
  let dx=tx+Math.cos(i*2.39996)*slot-m.x,dy=ty+Math.sin(i*2.39996)*slot-m.y,d=Math.hypot(dx,dy),reach=target?5:12;
  m.moving=d>reach;if(m.moving){const speed=Math.min(d-reach,175*dt);m.x+=dx/d*speed;m.y+=dy/d*speed;m.facing=Math.atan2(dy,dx);}
  if(target&&target.hp>0&&dist2(m,target)<=(target.r+22)**2&&m.cooldown===0){m.cooldown=1.35;m.swing=.3;hit(target,a.damage);}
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
