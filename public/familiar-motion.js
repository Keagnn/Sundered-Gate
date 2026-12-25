import {ironWardenFamiliar as spec} from './familiar-catalog.js';
const sq=(ax,ay,bx,by)=>(ax-bx)**2+(ay-by)**2;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const isLoot=d=>d&&!d.collected&&(d.type==='gold'||d.type==='xp');
const lootNearby=(d,p)=>isLoot(d)&&sq(p.x,p.y,d.x,d.y)<=spec.leash**2;
const threatNearby=(e,p)=>e&&!e.dead&&e.hp>0&&!e.shellClosed&&sq(p.x,p.y,e.x,e.y)<=spec.aggroRadius**2;
export function createFamiliar(){
 return {x:-42,y:0,clock:0,facing:Math.PI/2,moving:false,attackCooldown:0,attackRemaining:0,lootTarget:null,enemyTarget:null,scanTimer:0,strikeScan:0,arena:null};
}
export function familiarCollectsDrop(f,d){
 return !!f&&isLoot(d)&&sq(f.x,f.y,d.x,d.y)<=(spec.lootRadius+d.r)**2;
}
function nearestLoot(g,f){
 const p=g.player;let best=Infinity,target=null;
 for(const d of g.drops){
  if(!lootNearby(d,p))continue;
  const distance=sq(f.x,f.y,d.x,d.y);
  if(distance<best){best=distance;target=d;}
 }
 return target;
}
function nearestThreat(g,f){
 const p=g.player;let best=Infinity,target=null;
 for(const e of g.enemies){
  if(!threatNearby(e,p))continue;
  // Prefer nearby enemies without crossing the entire leash for a distant target.
  const score=Math.max(0,Math.hypot(e.x-f.x,e.y-f.y)-e.r)+.25*Math.hypot(e.x-p.x,e.y-p.y);
  if(score<best){best=score;target=e;}
 }
 return target;
}
function pathDistance(e,x0,y0,x1,y1){
 const dx=x1-x0,dy=y1-y0,L=dx*dx+dy*dy;
 const t=L?clamp(((e.x-x0)*dx+(e.y-y0)*dy)/L,0,1):0;
 return sq(e.x,e.y,x0+dx*t,y0+dy*t);
}
function tryStrike(g,f,onHit,oldX=f.x,oldY=f.y){
 if(f.attackCooldown>0)return;
 const p=g.player, inRange=e=>threatNearby(e,p)&&pathDistance(e,oldX,oldY,f.x,f.y)<=(spec.attackRange+e.r)**2;
 let target=inRange(f.enemyTarget)?f.enemyTarget:null;
 // Look for opportunistic swings while travelling for loot, without scanning
 // the entire mob list every frame. The tracked target is checked each frame.
 if(!target&&f.strikeScan<=0){
  f.strikeScan=.10;let best=Infinity;
  for(const e of g.enemies){
   if(!inRange(e))continue;
   const d=sq(f.x,f.y,e.x,e.y);
   if(d<best){best=d;target=e;}
  }
 }
 if(!target)return;
 f.attackCooldown=spec.attackInterval;f.attackRemaining=.32;f.facing=Math.atan2(target.y-f.y,target.x-f.x);
 onHit(target,spec.damage*(1+.02*Math.max(0,g.level-1)));
}
export function advanceFamiliar(g,dt,onHit){
 const f=g.familiar;if(!f)return;
 const p=g.player,arena=g.guardianArena||null;
 f.clock+=dt;f.attackCooldown=Math.max(0,f.attackCooldown-dt);f.attackRemaining=Math.max(0,f.attackRemaining-dt);f.strikeScan=Math.max(0,f.strikeScan-dt);
 const heading=p.turn??Math.PI/2;
 const followX=p.x-Math.cos(heading)*46,followY=p.y-Math.sin(heading)*46;
 const reset=f.arena!==arena||!Number.isFinite(f.x)||!Number.isFinite(f.y)||sq(p.x,p.y,f.x,f.y)>360**2;
 if(reset){f.x=arena?clamp(followX,-344,344):followX;f.y=arena?clamp(followY,-344,344):followY;f.arena=arena;f.lootTarget=null;f.enemyTarget=null;f.scanTimer=0;f.strikeScan=0;f.moving=false;f.attackRemaining=0;return;}
 f.scanTimer-=dt;
 if(f.scanTimer<=0||f.lootTarget&&!lootNearby(f.lootTarget,p)||f.enemyTarget&&!threatNearby(f.enemyTarget,p)){
  f.scanTimer=.15;f.lootTarget=nearestLoot(g,f);f.enemyTarget=nearestThreat(g,f);
 }
 // Strike immediately if a threat is already within the full sword reach,
 // then use the attack cooldown to collect loot instead of waiting in place.
 tryStrike(g,f,onHit);
 const enemy=threatNearby(f.enemyTarget,p)?f.enemyTarget:null;
 const loot=lootNearby(f.lootTarget,p)?f.lootTarget:null;
 let tx=followX,ty=followY;
 if(sq(p.x,p.y,f.x,f.y)<=spec.aggroRadius**2){
  if(loot&&(!enemy||f.attackCooldown>0)){
   tx=loot.x;ty=loot.y;
  }else if(enemy){
   // Approach to a comfortable stand-off distance, not inside the enemy.
   const dx=enemy.x-f.x,dy=enemy.y-f.y,d=Math.hypot(dx,dy);
   const distance=enemy.r+spec.attackRange*.78;
   const a=d>1e-6?Math.atan2(dy,dx):f.facing;
   tx=enemy.x-Math.cos(a)*distance;ty=enemy.y-Math.sin(a)*distance;
  }else if(loot){
   tx=loot.x;ty=loot.y;
  }
 }
 // Keep movement within the protection radius and the guardian arena.
 const leashDx=tx-p.x,leashDy=ty-p.y,leashDist=Math.hypot(leashDx,leashDy);
 if(leashDist>spec.aggroRadius){tx=p.x+leashDx/leashDist*spec.aggroRadius;ty=p.y+leashDy/leashDist*spec.aggroRadius;}
 if(arena){tx=clamp(tx,-344,344);ty=clamp(ty,-344,344);}
 const oldX=f.x,oldY=f.y,dx=tx-oldX,dy=ty-oldY,dist=Math.hypot(dx,dy);
 const speed=Math.max(300,(p.speed||210)*1.2),step=Math.min(dist,speed*dt);
 f.moving=dist>2;
 if(f.moving){f.x+=dx/dist*step;f.y+=dy/dist*step;if(!f.attackRemaining)f.facing=Math.atan2(dy,dx);}
 if(arena){f.x=clamp(f.x,-344,344);f.y=clamp(f.y,-344,344);}
 tryStrike(g,f,onHit,oldX,oldY);
}
