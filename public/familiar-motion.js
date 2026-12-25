import {ironWardenFamiliar as spec} from './familiar-catalog.js';
const sq=(ax,ay,bx,by)=>(ax-bx)**2+(ay-by)**2;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const isLoot=d=>d&&!d.collected&&(d.type==='gold'||d.type==='xp');
export function createFamiliar(){
 return {x:-42,y:0,clock:0,facing:Math.PI/2,moving:false,attackCooldown:0,attackRemaining:0,lootTarget:null,scanTimer:0,arena:null};
}
export function familiarCollectsDrop(f,d){
 return !!f&&isLoot(d)&&sq(f.x,f.y,d.x,d.y)<=(spec.lootRadius+d.r)**2;
}
function nearestLoot(g,f){
 const p=g.player;let best=spec.leash**2,target=null;
 for(const d of g.drops){
  if(!isLoot(d)||sq(p.x,p.y,d.x,d.y)>spec.leash**2)continue;
  const distance=sq(f.x,f.y,d.x,d.y);
  if(distance<best){best=distance;target=d;}
 }
 return target;
}
function pathDistance(e,x0,y0,x1,y1){
 const dx=x1-x0,dy=y1-y0,L=dx*dx+dy*dy;
 const t=L?clamp(((e.x-x0)*dx+(e.y-y0)*dy)/L,0,1):0;
 return sq(e.x,e.y,x0+dx*t,y0+dy*t);
}
export function advanceFamiliar(g,dt,onHit){
 const f=g.familiar;if(!f)return;
 const p=g.player,arena=g.guardianArena||null;
 f.clock+=dt;f.attackCooldown=Math.max(0,f.attackCooldown-dt);f.attackRemaining=Math.max(0,f.attackRemaining-dt);
 const heading=p.turn??Math.PI/2;
 const followX=p.x-Math.cos(heading)*46,followY=p.y-Math.sin(heading)*46;
 const reset=f.arena!==arena||!Number.isFinite(f.x)||!Number.isFinite(f.y)||sq(p.x,p.y,f.x,f.y)>360**2;
 if(reset){f.x=arena?clamp(followX,-344,344):followX;f.y=arena?clamp(followY,-344,344):followY;f.arena=arena;f.lootTarget=null;f.scanTimer=0;f.moving=false;f.attackRemaining=0;return;}
 f.scanTimer-=dt;
 if(f.scanTimer<=0||f.lootTarget&&(!isLoot(f.lootTarget)||sq(p.x,p.y,f.lootTarget.x,f.lootTarget.y)>spec.leash**2)){
  f.scanTimer=.18;f.lootTarget=nearestLoot(g,f);
 }
 let tx=f.lootTarget?.x??followX,ty=f.lootTarget?.y??followY;
 // Stay in the Warden's chamber and don't travel beyond the player leash for loot.
 if(arena){tx=clamp(tx,-344,344);ty=clamp(ty,-344,344);}
 const oldX=f.x,oldY=f.y,dx=tx-oldX,dy=ty-oldY,dist=Math.hypot(dx,dy);
 const speed=Math.max(275,(p.speed||210)*1.2),step=Math.min(dist,speed*dt);
 f.moving=dist>2;
 if(f.moving){f.x+=dx/dist*step;f.y+=dy/dist*step;if(!f.attackRemaining)f.facing=Math.atan2(dy,dx);}
 if(arena){f.x=clamp(f.x,-344,344);f.y=clamp(f.y,-344,344);}
 if(f.attackCooldown>0)return;
 // One bounded melee target per cooldown; swept distance also catches fast passes.
 let target=null,best=Infinity;
 for(const e of g.enemies){
  if(e.dead||e.hp<=0||e.shellClosed)continue;
  const d=pathDistance(e,oldX,oldY,f.x,f.y);
  if(d<best&&d<=(20+e.r)**2){best=d;target=e;}
 }
 if(target){
  f.attackCooldown=spec.attackInterval;f.attackRemaining=.32;f.facing=Math.atan2(target.y-f.y,target.x-f.x);
  onHit(target,spec.damage*(1+.02*Math.max(0,g.level-1)));
 }else f.attackCooldown=.12; // avoid scanning the enemy list every frame between encounters
}
