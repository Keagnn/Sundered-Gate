import {ironWardenFamiliar,familiarSpec} from './familiar-catalog.js';
const sq=(ax,ay,bx,by)=>(ax-bx)**2+(ay-by)**2;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const angleDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const turnToward=(a,b,rate,dt)=>a+clamp(angleDelta(a,b),-rate*dt,rate*dt);
const isLoot=d=>d&&!d.collected&&(d.type==='gold'||d.type==='xp');
const lootNearby=(d,p,s)=>isLoot(d)&&sq(p.x,p.y,d.x,d.y)<=s.leash**2;
const threatNearby=(e,p,s)=>e&&!e.dead&&e.hp>0&&!e.shellClosed&&sq(p.x,p.y,e.x,e.y)<=s.aggroRadius**2;
export function createFamiliar(id=ironWardenFamiliar.id){
 const s=familiarSpec(id);
 return {id:s.id,x:-s.followDistance,y:0,clock:0,facing:Math.PI/2,moving:false,vx:0,vy:0,walkClock:0,gaitBlend:0,followHeading:null,
  lastPlayerX:null,lastPlayerY:null,attackCooldown:0,attackRemaining:0,attackAngle:0,attackTarget:null,attackHit:false,
  lootTripUntil:0,lootTarget:null,enemyTarget:null,scanTimer:0,strikeScan:0,arena:null};
}
export function familiarCollectsDrop(f,d){
 return !!f&&isLoot(d)&&sq(f.x,f.y,d.x,d.y)<=(familiarSpec(f.id).lootRadius+d.r)**2;
}
function nearestLoot(g,f,s){
 const p=g.player;let best=Infinity,target=null;
 for(const d of g.drops){
  if(!lootNearby(d,p,s))continue;
  const distance=sq(f.x,f.y,d.x,d.y);
  if(distance<best){best=distance;target=d;}
 }
 return target;
}
function nearestThreat(g,f,s){
 const p=g.player;let best=Infinity,target=null;
 for(const e of g.enemies){
  if(!threatNearby(e,p,s))continue;
  const score=Math.max(0,Math.hypot(e.x-f.x,e.y-f.y)-e.r)+.25*Math.hypot(e.x-p.x,e.y-p.y);
  if(score<best){best=score;target=e;}
 }
 return target;
}
function withinSword(f,e,p,s,tolerance=0){
 return threatNearby(e,p,s)&&sq(f.x,f.y,e.x,e.y)<=(s.attackRange+e.r+tolerance)**2;
}
function tryStrike(g,f,s){
 if(f.attackCooldown>0||f.attackRemaining>0)return;
 const p=g.player;
 let target=withinSword(f,f.enemyTarget,p,s)?f.enemyTarget:null;
 if(!target&&f.strikeScan<=0){
  f.strikeScan=.10;let best=Infinity;
  for(const e of g.enemies){
   if(!withinSword(f,e,p,s))continue;
   const d=sq(f.x,f.y,e.x,e.y);
   if(d<best){best=d;target=e;}
  }
 }
 if(!target)return;
 f.attackCooldown=s.attackInterval;f.attackRemaining=s.attackDuration;f.attackTarget=target;f.attackHit=false;
 f.attackAngle=Math.atan2(target.y-f.y,target.x-f.x);
}
// A sword strike has anticipation, contact and recovery. Damage lands once,
// at the visible middle of the swing rather than at the first animation frame.
function advanceStrike(g,f,s,dt,onHit){
 if(f.attackRemaining<=0)return;
 const p=g.player,elapsed=s.attackDuration-f.attackRemaining;
 if(!f.attackHit&&threatNearby(f.attackTarget,p,s)){
  const a=Math.atan2(f.attackTarget.y-f.y,f.attackTarget.x-f.x);
  f.attackAngle=turnToward(f.attackAngle,a,9,dt);
 }
 f.attackRemaining=Math.max(0,f.attackRemaining-dt);
 if(!f.attackHit&&elapsed+dt>=s.hitTime){
  f.attackHit=true;f.lootTripUntil=f.clock+.90;
  const hit=e=>withinSword(f,e,p,s,4)&&Math.abs(angleDelta(f.attackAngle,Math.atan2(e.y-f.y,e.x-f.x)))<=s.swingHalfAngle+.12;
  let target=hit(f.attackTarget)?f.attackTarget:null;
  if(!target){
   let best=Infinity;for(const e of g.enemies){if(!hit(e))continue;const d=sq(f.x,f.y,e.x,e.y);if(d<best){best=d;target=e;}}
  }
  if(target)onHit(target,s.damage*(1+.02*Math.max(0,g.level-1)));
 }
 if(f.attackRemaining<=0){f.attackRemaining=0;f.attackTarget=null;}
}
export function advanceFamiliar(g,dt,onHit){
 const f=g.familiar;if(!f||dt<=0)return;
 const p=g.player,s=familiarSpec(f.id),arena=g.guardianArena||null;
 f.clock+=dt;f.attackCooldown=Math.max(0,f.attackCooldown-dt);f.strikeScan=Math.max(0,f.strikeScan-dt);
 const heading=p.turn??Math.PI/2;
 // Slow heading changes and a small lateral drift let the companion trail
 // independently rather than mirroring every character input.
 f.followHeading=f.followHeading===null?heading:turnToward(f.followHeading,heading,4,dt);
 const side=s.followSide+Math.sin(f.clock*.85)*7;
 const followX=p.x-Math.cos(f.followHeading)*s.followDistance-Math.sin(f.followHeading)*side;
 const followY=p.y-Math.sin(f.followHeading)*s.followDistance+Math.cos(f.followHeading)*side;
 const reset=f.arena!==arena||!Number.isFinite(f.x)||!Number.isFinite(f.y)||sq(p.x,p.y,f.x,f.y)>360**2;
 if(reset){
  f.x=arena?clamp(followX,-344,344):followX;f.y=arena?clamp(followY,-344,344):followY;
  f.vx=f.vy=0;f.arena=arena;f.lootTarget=f.enemyTarget=f.attackTarget=null;f.scanTimer=f.strikeScan=0;
  f.moving=false;f.gaitBlend=0;f.attackRemaining=0;f.attackHit=false;f.lootTripUntil=0;
  f.lastPlayerX=p.x;f.lastPlayerY=p.y;return;
 }
 const playerVX=f.lastPlayerX===null?0:clamp((p.x-f.lastPlayerX)/dt,-750,750);
 const playerVY=f.lastPlayerY===null?0:clamp((p.y-f.lastPlayerY)/dt,-750,750);
 f.lastPlayerX=p.x;f.lastPlayerY=p.y;
 f.scanTimer-=dt;
 if(f.scanTimer<=0||f.lootTarget&&!lootNearby(f.lootTarget,p,s)||f.enemyTarget&&!threatNearby(f.enemyTarget,p,s)){
  f.scanTimer=.15;f.lootTarget=nearestLoot(g,f,s);f.enemyTarget=nearestThreat(g,f,s);
 }
 advanceStrike(g,f,s,dt,onHit);tryStrike(g,f,s);
 const winding=f.attackRemaining>0&&!f.attackHit;
 const enemy=threatNearby(f.enemyTarget,p,s)?f.enemyTarget:null;
 const loot=lootNearby(f.lootTarget,p,s)?f.lootTarget:null;
 let tx=followX,ty=followY,following=true;
 if(sq(p.x,p.y,f.x,f.y)<=s.aggroRadius**2){
  const strikeTarget=winding&&threatNearby(f.attackTarget,p,s)?f.attackTarget:null;
  const focus=strikeTarget||enemy;
  if(!winding&&loot&&(!enemy||f.attackCooldown>0||f.clock<f.lootTripUntil)){
   tx=loot.x;ty=loot.y;following=false;
  }else if(focus){
   const dx=focus.x-f.x,dy=focus.y-f.y,d=Math.hypot(dx,dy);
   const distance=focus.r+s.attackRange*.76,a=d>1e-6?Math.atan2(dy,dx):f.facing;
   tx=focus.x-Math.cos(a)*distance;ty=focus.y-Math.sin(a)*distance;following=false;
  }else if(loot){tx=loot.x;ty=loot.y;following=false;}
 }
 const leashDx=tx-p.x,leashDy=ty-p.y,leashDist=Math.hypot(leashDx,leashDy);
 if(leashDist>s.aggroRadius){tx=p.x+leashDx/leashDist*s.aggroRadius;ty=p.y+leashDy/leashDist*s.aggroRadius;}
 if(arena){tx=clamp(tx,-344,344);ty=clamp(ty,-344,344);}
 // Acceleration and braking are independent of the hero's movement. A follow
 // dead zone prevents idle shuffling; velocity feed-forward keeps up at speed.
 const dx=tx-f.x,dy=ty-f.y,dist=Math.hypot(dx,dy);
 const movingPlayer=Math.hypot(playerVX,playerVY)>8;
 const gain=following?7:13,deadZone=following&&!movingPlayer?14:2,desired=Math.max(0,dist-deadZone);
 let vx=dist>0?dx/dist*desired*gain:0,vy=dist>0?dy/dist*desired*gain:0;
 if(following){vx+=playerVX*.65;vy+=playerVY*.65;}
 // A soft comfort buffer keeps the familiar off the player's heels, including
 // when turning around, while still letting it briefly pass for combat loot.
 const px=f.x-p.x,py=f.y-p.y,pd=Math.hypot(px,py),comfort=following?57:22;
 if(pd<comfort&&pd>1e-6){const push=(comfort-pd)*(following?9:6);vx+=px/pd*push;vy+=py/pd*push;}
 const maxSpeed=winding?150:Math.max(320,(p.speed||210)*1.28);
 const speed=Math.hypot(vx,vy);
 if(speed>maxSpeed){vx*=maxSpeed/speed;vy*=maxSpeed/speed;}
 const easing=1-Math.exp(-dt*(following?9:15));
 f.vx+=(vx-f.vx)*easing;f.vy+=(vy-f.vy)*easing;
 const oldX=f.x,oldY=f.y;f.x+=f.vx*dt;f.y+=f.vy*dt;
 if(arena){f.x=clamp(f.x,-344,344);f.y=clamp(f.y,-344,344);}
 const travelled=Math.hypot(f.x-oldX,f.y-oldY),actualSpeed=travelled/dt;
 f.moving=actualSpeed>4;f.walkClock+=travelled/4.4;
 f.gaitBlend+=(clamp(actualSpeed/115,0,1)-f.gaitBlend)*(1-Math.exp(-dt*10));
 if(f.attackRemaining>0)f.facing=turnToward(f.facing,f.attackAngle,12,dt);
 else if(f.moving)f.facing=turnToward(f.facing,Math.atan2(f.y-oldY,f.x-oldX),9,dt);
 tryStrike(g,f,s);
}
