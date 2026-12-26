import {ironWardenFamiliar,familiarSpec} from './familiar-catalog.js?v=realmFamiliars1';
const sq=(ax,ay,bx,by)=>(ax-bx)**2+(ay-by)**2;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const angleDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const turnToward=(a,b,rate,dt)=>a+clamp(angleDelta(a,b),-rate*dt,rate*dt);
const isLoot=d=>d&&!d.collected&&(d.type==='gold'||d.type==='xp');
const lootNearby=(d,p,s)=>isLoot(d)&&sq(p.x,p.y,d.x,d.y)<=s.leash**2;
export function createFamiliar(id=ironWardenFamiliar.id){
 const s=familiarSpec(id);
 return {id:s.id,archon:s.id==='familiar_archon',x:-s.followDistance,y:0,clock:0,facing:Math.PI/2,moving:false,vx:0,vy:0,walkClock:0,gaitBlend:0,followHeading:null,
  lastPlayerX:null,lastPlayerY:null,lootTarget:null,scanTimer:0,arena:null};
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
export function advanceFamiliar(g,dt){
 const f=g.familiar;if(!f||dt<=0)return;
 const p=g.player,s=familiarSpec(f.id),arena=g.guardianArena||null;
 f.clock+=dt;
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
  f.vx=f.vy=0;f.arena=arena;f.lootTarget=null;f.scanTimer=0;
  f.moving=false;f.gaitBlend=0;
  f.lastPlayerX=p.x;f.lastPlayerY=p.y;return;
 }
 const playerVX=f.lastPlayerX===null?0:clamp((p.x-f.lastPlayerX)/dt,-750,750);
 const playerVY=f.lastPlayerY===null?0:clamp((p.y-f.lastPlayerY)/dt,-750,750);
 f.lastPlayerX=p.x;f.lastPlayerY=p.y;
 f.scanTimer-=dt;
 if(f.scanTimer<=0||f.lootTarget&&!lootNearby(f.lootTarget,p,s)){
  f.scanTimer=.15;f.lootTarget=nearestLoot(g,f,s);
 }
 const loot=lootNearby(f.lootTarget,p,s)?f.lootTarget:null;
 let tx=followX,ty=followY,following=true;
 if(loot&&sq(p.x,p.y,f.x,f.y)<=s.leash**2){tx=loot.x;ty=loot.y;following=false;}
 const leashDx=tx-p.x,leashDy=ty-p.y,leashDist=Math.hypot(leashDx,leashDy);
 if(leashDist>s.leash){tx=p.x+leashDx/leashDist*s.leash;ty=p.y+leashDy/leashDist*s.leash;}
 if(arena){tx=clamp(tx,-344,344);ty=clamp(ty,-344,344);}
 // Acceleration and braking are independent of the hero's movement. A follow
 // dead zone prevents idle shuffling; velocity feed-forward keeps up at speed.
 const dx=tx-f.x,dy=ty-f.y,dist=Math.hypot(dx,dy);
 const movingPlayer=Math.hypot(playerVX,playerVY)>8;
 const gain=following?7:13,deadZone=following&&!movingPlayer?14:2,desired=Math.max(0,dist-deadZone);
 let vx=dist>0?dx/dist*desired*gain:0,vy=dist>0?dy/dist*desired*gain:0;
 if(following){vx+=playerVX*.65;vy+=playerVY*.65;}
 // A soft comfort buffer keeps the familiar off the player's heels, including
 // when turning around, while still letting it briefly pass to collect loot.
 const px=f.x-p.x,py=f.y-p.y,pd=Math.hypot(px,py),comfort=following?57:22;
 if(pd<comfort&&pd>1e-6){const push=(comfort-pd)*(following?9:6);vx+=px/pd*push;vy+=py/pd*push;}
 const maxSpeed=Math.max(320,(p.speed||210)*1.28);
 const speed=Math.hypot(vx,vy);
 if(speed>maxSpeed){vx*=maxSpeed/speed;vy*=maxSpeed/speed;}
 const easing=1-Math.exp(-dt*(following?9:15));
 f.vx+=(vx-f.vx)*easing;f.vy+=(vy-f.vy)*easing;
 const oldX=f.x,oldY=f.y;f.x+=f.vx*dt;f.y+=f.vy*dt;
 if(arena){f.x=clamp(f.x,-344,344);f.y=clamp(f.y,-344,344);}
 const travelled=Math.hypot(f.x-oldX,f.y-oldY),actualSpeed=travelled/dt;
 f.moving=actualSpeed>4;f.walkClock+=travelled/4.4;
 f.gaitBlend+=(clamp(actualSpeed/115,0,1)-f.gaitBlend)*(1-Math.exp(-dt*10));
 if(f.moving)f.facing=turnToward(f.facing,Math.atan2(f.y-oldY,f.x-oldX),9,dt);
}
