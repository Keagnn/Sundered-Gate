import {drawDemonEngine} from './demon-engine-art.js?v=20261224overload';
// The Iron Warden: a contained, stationary encounter with deterministic tells.
// All coordinates are world-space. Keep the same combat engine and run rewards.
export const GUARDIAN_HALF_SIZE=360;
export const GUARDIAN_NAME='THE IRON WARDEN';
export const WAR_MACHINE_HP=65000;
const MACHINE_NAME='THE IRON WARDEN · DEMON ENGINE',TRANSFORM_TIME=1.8;
const MACHINE_PATTERN=['missiles','sweep','overload','thrust','missiles','thrust','sweep'];
const ENRAGED_PATTERN=['missiles','overload','sweep','thrust','overload','missiles'];
// The dangerous field disappears before the melee warning starts. The
// player never has to escape one hazard while the other is still live.
const OVERLOAD={warning:2.1,enragedWarning:1.9,duration:1.8,radius:150,enragedRadius:136,damage:42,slamRadius:270,slamCharge:1.12,enragedCharge:.92,slamDamage:118,safeRadius:36,enragedSafeRadius:32,safeOffset:112};
const PHASES=['sealed','opening','exposed','closing'];
const PHASE_LENGTHS={sealed:6.6,opening:.45,exposed:6.8,closing:.45};
const phaseDuration=b=>b.enraged?(b.phase==='sealed'?5.9:b.phase==='exposed'?5.4:PHASE_LENGTHS[b.phase]):PHASE_LENGTHS[b.phase];
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));

export function createGuardian(){
 const boss={kind:'guardian',guardian:true,boss:true,bossIndex:4,bossName:GUARDIAN_NAME,form:1,r:54,speed:0,maxHp:42000,phase:'sealed',elapsed:0,attackStep:0,enraged:false,flash:0,spin:0,moveVX:0,moveVY:0,tell:null,impact:null,audioCues:[]};
 let hp=boss.maxHp,x=0,y=0;
 // All damage goes through this gate. Neither form is displaced by player
 // knockback/pulls; the second form moves only under its own locomotion.
 Object.defineProperties(boss,{
  hp:{enumerable:true,get:()=>hp,set:value=>{if(!Number.isFinite(value))return;if(boss.shellClosed&&value<hp)return;hp=clamp(value,0,boss.maxHp);}},
  x:{enumerable:true,get:()=>x,set:()=>{}},y:{enumerable:true,get:()=>y,set:()=>{}},
  shellClosed:{enumerable:true,get:()=>boss.form===1?boss.phase!=='exposed':boss.phase==='transforming'},
  moveTo:{value:(nx,ny)=>{if(boss.form!==2)return;const edge=GUARDIAN_HALF_SIZE-boss.r-35;x=clamp(nx,-edge,edge);y=clamp(ny,-edge,edge);}}
 });
 return boss;
}

function cue(b,name){if(b.audioCues.length<16)b.audioCues.push(name);}
export function drainGuardianCues(b){return b.audioCues.splice(0);}

export function beginGuardianPhaseTwo(b){
 if(!b||b.form!==1||b.hp>0)return false;
 Object.assign(b,{form:2,phase:'transforming',bossName:MACHINE_NAME,maxHp:Math.round(WAR_MACHINE_HP*(b.entryHealthScale||1)),r:66,speed:155,
   elapsed:0,enraged:false,tell:null,impact:null,attackStep:0,moveVX:0,moveVY:0,walkClock:0,facing:Math.PI/2,visualFacing:Math.PI/2,animClock:0,gaitBlend:0,
   missiles:[],missileImpacts:[],patternIndex:0,routeIndex:0,moveTarget:null,attackType:null,missileCount:0,nextMissileAt:0});
 b.hp=b.maxHp;cue(b,'transform');return true;
}

export function enterGuardianArena(g){
 if(g.guardianArena)return false;
 const boss=createGuardian();
 // Freeze scaling on entry; only time spent outside after portal creation counts.
 const minutes=Math.max(0,(g.time-(g.portal?.openedAt??g.time))/60);
 boss.entryHealthScale=1+.12*minutes+.008*minutes*minutes;
 boss.maxHp=Math.round(boss.maxHp*boss.entryHealthScale);boss.hp=boss.maxHp;
 g.guardianArena={boss,defeated:false};
 g.portal=null;g.enemies=[boss];
 // Leave old combat objects and uncollected loot in the previous realm.
 for(const id of ['bullets','hostileShots','drops','chests','particles','floaters','meteors','magmaBursts','rainZones','fireBursts','riftWaves','voidHoles','energyPulses'])g[id]=[];
 g.encounter=null;g.encounterNotice=null;g.lavaExposure=0;
 g.attackState=null;g.rapidAttackPose=null;g.skillState=null;g.riftCast=null;
 if(g.knockback)g.knockback.burst=null;
 if(g.arcaneOrbs){g.arcaneOrbs.blasts=[];g.arcaneOrbs.lastScan=null;}
 if(g.arcaneBeam){g.arcaneBeam.target=null;g.arcaneBeam.remaining=0;}
 // Keep current HP, stats, skill upgrades, run level, XP, gold, and cooldowns.
 Object.assign(g.player,{x:0,y:245,lastValidX:0,lastValidY:245,turn:-Math.PI/2,moveVX:0,moveVY:0,moving:false,frostSlow:0});
 return true;
}

// A repeatable, disposable level-35 build for testing without a 15-wave run.
export function prepareGuardianPlaytest(g,classId,upgradeCatalog,phase=1,attack=''){
 const ranged=classId!=='warrior',weapon=g.player.weaponId;
 Object.assign(g,{level:35,xp:0,xpRequired:201,wave:15,bossSpawned:3,time:0,gold:0,runGold:0,runMasteryXp:0,basicAttackDamage:360,attackCooldown:ranged?.52:.42,meleeRange:ranged?390:135,abilityDamageMultiplier:1.35,performanceAttackFloor:.025,arrowCount:1,arrowPierce:1,cleaveAngle:Math.PI*2/3,blastRadius:48,pickupRange:90});
 Object.assign(g.player,{maxHp:280,hp:280,speed:235,outfit:'default'});
 g.passives=Object.fromEntries(Object.keys(g.passives||{}).map(key=>[key,0]));
 const weaponSkill={warrior_sword:'whirlwind',warrior_maul:'rift',ranger_void_bow:'void_arrow',sorcerer_staff:'arcane_beam'}[weapon]||'arrowrain';
 const skills=[weaponSkill,'firebolt','aegis'];
 g.runAbilities=new Set();g.unlockedAbilities=skills;
 for(const id of skills){
  const upgrade=upgradeCatalog.find(u=>u.id===id);
  if(upgrade&&upgrade.eligible(g)){upgrade.apply(g,1);g.runAbilities.add(id);}
 }
 enterGuardianArena(g);
 if(phase===2){jumpToGuardianPhaseTwo(g.guardianArena.boss);if(attack==='overload')g.guardianArena.boss.patternIndex=MACHINE_PATTERN.indexOf('overload');}
 return g;
}

// This is used only in the disposable developer playtest.
export function jumpToGuardianPhaseTwo(b){
 if(!b||b.form!==1)return false;
 b.phase='exposed';b.hp=0;return beginGuardianPhaseTwo(b);
}

export function constrainGuardianPlayer(p,boss){
 const limit=GUARDIAN_HALF_SIZE-p.r;
 p.x=clamp(p.x,-limit,limit);p.y=clamp(p.y,-limit,limit);
 if(boss.hp<=0||boss.airborne)return;
 const dx=p.x-boss.x,dy=p.y-boss.y,d=Math.hypot(dx,dy),min=boss.r+p.r;
 if(d<min){const a=d>0?Math.atan2(dy,dx):Math.PI/2;p.x=clamp(boss.x+Math.cos(a)*min,-limit,limit);p.y=clamp(boss.y+Math.sin(a)*min,-limit,limit);}
}

// Telegraphs resolve a single time and use exactly the shape rendered on screen.
export function guardianAttackHits(t,p){
 if(t.type==='overload')return Math.hypot(p.x-t.x,p.y-t.y)+p.r*.7>t.radius;
 if(t.type==='chargedSlam'&&t.safeSpot){
  const s=t.safeSpot;
  if(Math.hypot(p.x-s.x,p.y-s.y)+p.r*.7<=s.radius)return false;
 }
 if(t.type==='cross'){
  const c=Math.cos(t.angle),s=Math.sin(t.angle);
  const x=p.x*c+p.y*s,y=-p.x*s+p.y*c;
  return Math.min(Math.abs(x),Math.abs(y))<=t.width+p.r*.7;
 }
 if(t.type==='thrust'){
  const dx=p.x-t.x,dy=p.y-t.y,c=Math.cos(t.angle),s=Math.sin(t.angle),along=dx*c+dy*s,across=-dx*s+dy*c;
  // Rectangle (the exact red telegraph) expanded by the player's hit radius.
  const nearestX=clamp(along,0,t.length),nearestY=clamp(across,-t.width,t.width);
  return Math.hypot(along-nearestX,across-nearestY)<=p.r*.7;
 }
 if(t.type==='sweep'){
  const dx=p.x-t.x,dy=p.y-t.y,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx)-t.angle,relative=Math.atan2(Math.sin(a),Math.cos(a));
  if(d>t.radius+p.r*.7)return false;
  if(d<=p.r*.7)return true;
  return Math.abs(relative)<=t.halfAngle+Math.asin(Math.min(1,p.r*.7/d));
 }
 return Math.hypot(p.x-t.x,p.y-t.y)<=t.radius+p.r*.7;
}
function makeTell(b,p,type){
 const duration=b.enraged?1.12:1.35;
 if(type==='cross')return {type,angle:Math.atan2(p.y,p.x),width:30,duration,remaining:duration,damage:46,label:'CROSS BEAMS — MOVE BETWEEN LINES'};
 if(type==='slam')return {type,x:0,y:0,radius:154,duration,remaining:duration,damage:52,label:'SHELL SLAM — BACK AWAY'};
 return {type:'blast',x:p.x,y:p.y,radius:78,duration,remaining:duration,damage:42,label:'TARGETED BLAST — KEEP MOVING'};
}
function shortestTurn(a,b){return Math.atan2(Math.sin(b-a),Math.cos(b-a));}
// Snapshot a nearby flank at the instant the overload ends. A roughly
// 55-degree sidestep stays reachable without crossing the boss's collision
// circle, and the chosen refuge never follows the player.
function slamSafeSpot(b,p){
 const radius=b.enraged?OVERLOAD.enragedSafeRadius:OVERLOAD.safeRadius;
 const bearing=Math.atan2(p.y-b.y,p.x-b.x),side=b.patternIndex%2?1:-1;
 for(const angle of [bearing+side*.96,bearing-side*.96,Math.atan2(-b.y,-b.x)]){
  const x=b.x+Math.cos(angle)*OVERLOAD.safeOffset,y=b.y+Math.sin(angle)*OVERLOAD.safeOffset;
  if(Math.abs(x)+radius<GUARDIAN_HALF_SIZE&&Math.abs(y)+radius<GUARDIAN_HALF_SIZE)return {x,y,radius};
 }
 // The inward direction is always valid for a guardian constrained to the arena.
 const angle=Math.atan2(-b.y,-b.x);
 return {x:b.x+Math.cos(angle)*OVERLOAD.safeOffset,y:b.y+Math.sin(angle)*OVERLOAD.safeOffset,radius};
}
function machineMove(b,p){
 const pattern=b.enraged?ENRAGED_PATTERN:MACHINE_PATTERN;
 b.phase='maneuver';b.elapsed=0;b.attackType=pattern[b.patternIndex%pattern.length];b.patternIndex++;
 const a=Math.atan2(p.y-b.y,p.x-b.x),side=b.patternIndex%2?1:-1;
 // Snapshot a flank or a waypoint, never continuously home toward the player.
 const edge=GUARDIAN_HALF_SIZE-b.r-35;
 if(b.attackType==='overload'){b.moveTarget={x:0,y:0};}
 else if(b.attackType==='missiles'){
  const route=[[-185,175],[180,165],[180,-175],[-180,-170],[0,180]];
  const [x,y]=route[b.routeIndex++%route.length];b.moveTarget={x,y};
 }else{
  const offset=b.attackType==='sweep'?122:205,angle=a+Math.PI+side*(b.attackType==='sweep'?.50:1.03);
  b.moveTarget={x:clamp(p.x+Math.cos(angle)*offset,-edge,edge),y:clamp(p.y+Math.sin(angle)*offset,-edge,edge)};
 }
}
function machineAttack(b,p){
 b.phase='attack';b.elapsed=0;b.moveVX=b.moveVY=0;b.moveTarget=null;
 b.facing=Math.atan2(p.y-b.y,p.x-b.x);
 if(b.attackType==='missiles'){b.missileCount=0;b.nextMissileAt=.18;return;}
 if(b.attackType==='overload'){
  const duration=b.enraged?OVERLOAD.enragedWarning:OVERLOAD.warning;
  b.tell={type:'overload',x:b.x,y:b.y,radius:b.enraged?OVERLOAD.enragedRadius:OVERLOAD.radius,duration,remaining:duration,damage:OVERLOAD.damage,active:false,missileCount:0,nextMissileAt:.12,label:'MAGNETIC OVERLOAD — DODGE MISSILES AND MOVE INSIDE'};
  cue(b,'transform');return;
 }
 const length=b.attackType==='thrust'?(b.enraged?580:520):0;
 const duration=b.attackType==='thrust'?(b.enraged?.72:1.08):(b.enraged?.80:1.12);
 cue(b,b.attackType==='thrust'?'thrust':'sweep');
 b.tell=b.attackType==='thrust'?
  {type:'thrust',x:b.x,y:b.y,angle:b.facing,length,width:42,duration,remaining:duration,damage:92,label:'EXTENDING BLADE — DODGE SIDEWAYS'}:
  {type:'sweep',x:b.x,y:b.y,angle:b.facing,radius:208,halfAngle:Math.PI*.76,duration,remaining:duration,damage:76,label:'SPIKED SWORD SWEEP — RETREAT'};
}
function advanceWarMachine(b,p,dt,onHit){
 // Visual interpolation only; movement and hitboxes remain unchanged.
 b.animClock+=dt;const gait=b.phase==='maneuver'?Math.min(1,Math.hypot(b.moveVX,b.moveVY)/105):0;
 b.gaitBlend+=(gait-b.gaitBlend)*(1-Math.exp(-dt*10));
 b.visualFacing+=shortestTurn(b.visualFacing,b.facing)*(1-Math.exp(-dt*9));
 if(b.phase==='transforming'){
  b.elapsed+=dt;
  if(b.elapsed>=TRANSFORM_TIME)machineMove(b,p);
  return;
 }
 b.enraged=b.enraged||b.hp<=b.maxHp*.5;b.elapsed+=dt;b.flash=Math.max(0,b.flash-dt);
 if(b.impact){b.impact.remaining-=dt;if(b.impact.remaining<=0)b.impact=null;}
 b.missileImpacts=b.missileImpacts.filter(t=>(t.remaining-=dt)>0);
 for(let i=b.missiles.length-1;i>=0;i--){
  const t=b.missiles[i];t.remaining-=dt;
  if(t.remaining>0)continue;
  b.missiles.splice(i,1);cue(b,'impact');b.missileImpacts.push({...t,remaining:.33});
  if(guardianAttackHits(t,p))onHit(t.damage);
 }
 if(b.phase==='maneuver'){
  const target=b.moveTarget,dx=target.x-b.x,dy=target.y-b.y,d=Math.hypot(dx,dy);
  const speed=(b.enraged?205:172)*Math.min(1,d/58);
  const easing=1-Math.exp(-dt*6),vx=d>1?dx/d*speed:0,vy=d>1?dy/d*speed:0;
  b.moveVX+=(vx-b.moveVX)*easing;b.moveVY+=(vy-b.moveVY)*easing;
  const oldX=b.x,oldY=b.y;b.moveTo(b.x+b.moveVX*dt,b.y+b.moveVY*dt);
  b.moveVX=(b.x-oldX)/Math.max(.001,dt);b.moveVY=(b.y-oldY)/Math.max(.001,dt);
  const traveled=Math.hypot(b.x-oldX,b.y-oldY);const oldStep=Math.floor(b.walkClock/5);b.walkClock+=traveled*.075;if(Math.floor(b.walkClock/5)>oldStep)cue(b,'step');
  if(traveled>.03)b.facing+=shortestTurn(b.facing,Math.atan2(b.moveVY,b.moveVX))*Math.min(1,dt*7);
  if(d<12||b.elapsed>(b.attackType==='overload'?3.3:2.65))machineAttack(b,p);
  return;
 }
 if(b.phase==='attack'){
  if(b.attackType==='missiles'){
   const count=b.enraged?7:5,spacing=b.enraged?.34:.47;
   if(b.missileCount<count&&b.elapsed>=b.nextMissileAt){
    const duration=b.enraged?.90:1.12;
    b.missiles.push({type:'missile',x:p.x,y:p.y,radius:b.enraged?70:62,duration,remaining:duration,damage:58});
    cue(b,'launch');b.missileCount++;b.nextMissileAt+=spacing;
   }
   if(b.missileCount>=count&&!b.missiles.length){b.phase='recover';b.elapsed=0;}
  }else if(b.tell?.type==='overload'){
   const t=b.tell;t.remaining-=dt;
   if(!t.active&&t.remaining>0&&t.missileCount<(b.enraged?5:4)&&t.duration-t.remaining>=t.nextMissileAt&&t.remaining>=.65){
    const duration=.65;
    b.missiles.push({type:'missile',x:p.x,y:p.y,radius:b.enraged?48:42,duration,remaining:duration,damage:58});
    cue(b,'launch');t.missileCount++;t.nextMissileAt+=b.enraged?.26:.4;
   }
   if(!t.active&&t.remaining<=0){
    t.active=true;t.duration=OVERLOAD.duration;t.remaining=OVERLOAD.duration;t.nextPulse=0;t.pulse=0;
    t.label='OVERLOAD ACTIVE — STAY INSIDE THE SAFE RING';
   }
   if(t.active){
    // Three discrete, visible pulses; no damage or slow during the warning.
    const elapsed=t.duration-t.remaining;
    if(t.pulse<3&&elapsed>=t.nextPulse){
     t.pulse++;t.nextPulse+=OVERLOAD.duration/3;cue(b,'impact');if(guardianAttackHits(t,p))onHit(t.damage);
    }
    if(t.remaining<=0){
     const duration=b.enraged?OVERLOAD.enragedCharge:OVERLOAD.slamCharge;
     b.facing=Math.atan2(p.y-b.y,p.x-b.x);
     b.tell={type:'chargedSlam',x:b.x,y:b.y,angle:b.facing,radius:OVERLOAD.slamRadius,duration,remaining:duration,damage:OVERLOAD.slamDamage,safeSpot:slamSafeSpot(b,p),label:'CHARGED SWORD SLAM — DODGE INTO THE GREEN SAFE SPOT'};
     cue(b,'thrust');
    }
   }
  }else if(b.tell){
   b.tell.remaining-=dt;
   if(b.tell.remaining<=0){const t=b.tell;b.tell=null;const duration=t.type==='chargedSlam'?.65:.38;b.impact={...t,remaining:duration,duration};if(t.type==='chargedSlam')cue(b,'impact');if(guardianAttackHits(t,p))onHit(t.damage);b.phase='recover';b.elapsed=0;}
  }
  return;
 }
 if(b.phase==='recover'&&b.elapsed>=(b.attackType==='overload'?(b.enraged?1.05:1.35):(b.enraged?.55:.9)))machineMove(b,p);
}
export function advanceGuardian(b,p,dt,onHit){
 if(b.hp<=0)return;
 if(b.form===2){advanceWarMachine(b,p,dt,onHit);return;}
 b.enraged=b.enraged||b.hp<=b.maxHp*.5;
 b.flash=Math.max(0,b.flash-dt);
 if(b.impact){b.impact.remaining-=dt;if(b.impact.remaining<=0)b.impact=null;}
 b.elapsed+=dt;
 if(b.tell){
  b.tell.remaining-=dt;
  if(b.tell.remaining<=0){
   const t=b.tell;b.tell=null;cue(b,'impact');b.impact={...t,remaining:.28};
   if(guardianAttackHits(t,p))onHit(t.damage);
  }
 }
 // Two attacks with the shell sealed, then one aimed blast during the damage window.
 const schedule=b.phase==='sealed'?[{at:.65,type:'slam'},{at:3.35,type:'cross'}]:b.phase==='exposed'?[{at:2,type:'blast'}]:[];
 const attack=schedule[b.attackStep];
 if(!b.tell&&attack&&b.elapsed>=attack.at){b.tell=makeTell(b,p,attack.type);b.attackStep++;}
 if(b.elapsed>=phaseDuration(b)&&!b.tell){
  b.phase=PHASES[(PHASES.indexOf(b.phase)+1)%PHASES.length];b.elapsed=0;b.attackStep=0;if(b.phase==='opening'||b.phase==='closing')cue(b,'shell');
 }
}
export function guardianStatus(b){
 if(b.form===2){
  if(b.phase==='transforming')return 'PHASE II — DEMON ENGINE AWAKENS';
  if(b.tell)return b.tell.label;
  if(b.phase==='attack'&&b.attackType==='missiles'||b.missiles?.length)return 'MISSILE BARRAGE — KEEP MOVING';
  if(b.phase==='maneuver')return 'DEMON ENGINE — REPOSITIONING';
  return 'DEMON ENGINE — ATTACK';
 }
 if(b.tell)return b.tell.label;
 if(b.phase==='exposed')return 'CORE EXPOSED — ATTACK';
 if(b.phase==='opening')return 'SHELL OPENING';
 if(b.phase==='closing')return 'SHELL CLOSING — RETREAT';
 return 'SHELL SEALED — IMMUNE';
}
export function guardianShellOpen(b){
 if(b.phase==='exposed')return 1;
 if(b.phase==='opening')return clamp(b.elapsed/PHASE_LENGTHS.opening,0,1);
 if(b.phase==='closing')return 1-clamp(b.elapsed/PHASE_LENGTHS.closing,0,1);
 return 0;
}

// Cached pixel-art floor and quantized shell frames. Only the small tell shapes
// are dynamic; no per-frame terrain generation or texture allocation.
function surface(w,h){
 let el;
 try{el=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas');el.width=w;el.height=h;return el;}catch{return null;}
}
let floor;
const shellFrames=new Map();
export function drawGuardianFloor(c,view,p){
 c.fillStyle='#0c0b10';c.fillRect(0,0,view.w,view.h);
 const ox=view.w/2-p.x,oy=view.h/2-p.y,S=GUARDIAN_HALF_SIZE;
 if(!floor){
  floor=surface(2*S,2*S);const f=floor?.getContext('2d');
  if(f){
   f.fillStyle='#302a31';f.fillRect(0,0,S*2,S*2);
   for(let y=0;y<S*2;y+=36)for(let x=0;x<S*2;x+=36){
    f.fillStyle=['#3c363d','#39333a','#413a40'][(Math.floor(x/36)+Math.floor(y/36)*7)%3];f.fillRect(x+1,y+1,34,34);
    f.fillStyle='#51454a';f.fillRect(x+3,y+3,30,2);
   }
   f.strokeStyle='#191720';f.lineWidth=24;f.strokeRect(0,0,S*2,S*2);
   f.strokeStyle='#aa8060';f.lineWidth=4;f.strokeRect(12,12,S*2-24,S*2-24);
   f.strokeStyle='#645044';f.lineWidth=3;f.beginPath();f.arc(S,S,102,0,Math.PI*2);f.stroke();
   f.strokeStyle='#8a6951';f.beginPath();f.arc(S,S,86,0,Math.PI*2);f.stroke();
   for(let i=0;i<12;i++){const a=i*Math.PI/6;f.fillStyle='#b68a58';f.fillRect(Math.round(S+Math.cos(a)*92)-3,Math.round(S+Math.sin(a)*92)-3,6,6);}
   for(const x of [24,S*2-44])for(const y of [24,S*2-44]){f.fillStyle='#19171c';f.fillRect(x,y,20,20);f.fillStyle='#9e7552';f.fillRect(x+4,y+4,12,12);}
  }
 }
 if(floor)c.drawImage(floor,ox-S,oy-S);
 else{c.fillStyle='#39333a';c.fillRect(ox-S,oy-S,2*S,2*S);}
}
function polygon(c,points,fill,stroke){
 c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();
 if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke();}
}
function shellFrame(openness,enraged){
 const frame=Math.round(openness*8),key=frame+':'+Number(enraged);
 if(shellFrames.has(key))return shellFrames.get(key);
 const el=surface(80,80),c=el?.getContext('2d');if(!c)return null;
 c.translate(40,40);const q=frame/8;
 // Fixed pedestal, exposed furnace core and two articulated armored plates.
 polygon(c,[[-26,8],[-20,23],[20,23],[26,8],[14,-1],[-14,-1]],'#211d25','#0e0c11');
 c.fillStyle='#5f5053';c.fillRect(-20,14,40,5);
 c.fillStyle='#35222b';c.fillRect(-15,-19,30,32);
 polygon(c,[[-12,-14],[0,-21],[12,-14],[12,5],[0,14],[-12,5]],enraged?'#de4530':'#ae5b32','#281e25');
 polygon(c,[[-6,-9],[0,-14],[6,-9],[6,4],[0,9],[-6,4]],enraged?'#ffda7d':'#ffb55d');
 c.fillStyle='#fff0b5';c.fillRect(-2,-6,4,8);
 for(const sign of [-1,1]){
  c.save();c.scale(sign,1);c.translate(Math.round(q*13),Math.round(q*3));
  polygon(c,[[0,-25],[16,-25],[26,-13],[27,7],[17,19],[2,19],[0,9]],'#4e4e5a','#15131c');
  polygon(c,[[2,-23],[15,-23],[24,-12],[24,2],[14,-5],[3,-5]],'#83818a','#b5a9a0');
  polygon(c,[[3,-3],[14,-3],[24,4],[23,9],[15,15],[3,15]],'#41404c','#655c66');
  c.fillStyle='#b38a59';c.fillRect(3,-18,3,28);c.fillRect(13,-21,3,5);c.fillRect(19,4,3,5);
  c.fillStyle='#201b24';c.fillRect(7,-10,3,3);c.fillRect(15,10,3,3);
  c.restore();
 }
 shellFrames.set(key,el);return el;
}
export function drawGuardian(c,b){
 c.save();c.translate(b.x,b.y);c.imageSmoothingEnabled=false;
 if(b.form===2){
  const q=b.phase==='transforming'?clamp(b.elapsed/TRANSFORM_TIME,0,1):1;
  if(q<.35){
   const sprite=shellFrame(0,true);
   if(sprite)c.drawImage(sprite,-80,-92,160,160);
   c.strokeStyle='#ff8749';c.lineWidth=3;c.beginPath();c.moveTo(-15,-50);c.lineTo(4,-15);c.lineTo(-5,4);c.lineTo(20,28);c.stroke();
  }else{
   const scale=.65+.35*clamp((q-.35)/.65,0,1);
   c.scale(scale,scale);
   drawDemonEngine(c,b);
  }
 }else{
  const sprite=shellFrame(guardianShellOpen(b),b.enraged);
  if(sprite)c.drawImage(sprite,-80,-92,160,160);
  else{c.fillStyle=b.shellClosed?'#77717b':'#ec8247';c.fillRect(-42,-48,84,84);}
 }
 c.restore();
}
function drawOverload(c,t){
 const S=GUARDIAN_HALF_SIZE,q=clamp(1-t.remaining/t.duration,0,1);
 const flash=t.active?Math.max(0,1-((q*t.duration)%1)*4):0;
 c.save();
 // An even-odd arena mask leaves the safe circle completely clear of danger.
 c.beginPath();c.rect(-S,-S,2*S,2*S);c.moveTo(t.x+t.radius,t.y);c.arc(t.x,t.y,t.radius,0,Math.PI*2,true);
 c.fillStyle=t.active?'rgba(142,38,95,'+(.28+flash*.16)+')':'rgba(155,41,49,'+(.16+.14*q)+')';
 c.fill('evenodd');c.clip('evenodd');
 if(t.active){
  c.strokeStyle='rgba(245,144,255,'+(.35+flash*.4)+')';c.lineWidth=2;
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6+q*.7,r=t.radius+3;
   c.beginPath();c.moveTo(t.x+Math.cos(a)*r,t.y+Math.sin(a)*r);
   for(let j=1;j<=5;j++){
    const d=r+j*76,angle=a+Math.sin(i*7+j*9+Math.floor(q*24))*.12;
    c.lineTo(t.x+Math.cos(angle)*d,t.y+Math.sin(angle)*d);
   }
   c.stroke();
  }
 }
 c.restore();
 c.save();
 c.beginPath();c.arc(t.x,t.y,t.radius,0,Math.PI*2);c.fillStyle='rgba(67,160,139,.12)';c.fill();c.strokeStyle='#a5ffe1';c.lineWidth=4;c.stroke();
 // Graduated charge inside the border, plus inward chevrons readable on mobile.
 c.strokeStyle=t.active?'#eebcff':'#fbc99b';c.lineWidth=3;c.beginPath();
 c.arc(t.x,t.y,t.radius+6,-Math.PI/2,-Math.PI/2+(t.active?Math.PI*2:Math.PI*2*q));c.stroke();
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4;c.save();c.translate(t.x+Math.cos(a)*(t.radius-12),t.y+Math.sin(a)*(t.radius-12));c.rotate(a+Math.PI);
  c.beginPath();c.moveTo(-7,-8);c.lineTo(1,0);c.lineTo(-7,8);c.strokeStyle='#a5ffe1';c.stroke();c.restore();
 }
 c.restore();
}
function drawChargedSlam(c,t,impact){
 const q=clamp(1-t.remaining/t.duration,0,1),s=t.safeSpot;
 c.save();
 c.beginPath();c.arc(t.x,t.y,t.radius,0,Math.PI*2);
 c.moveTo(s.x+s.radius,s.y);c.arc(s.x,s.y,s.radius,0,Math.PI*2,true);
 c.fillStyle=impact?'rgba(255,188,80,.55)':'rgba(206,59,42,'+(.19+.24*q)+')';
 c.fill('evenodd');c.clip('evenodd');
 const ring=t.radius*q;
 c.strokeStyle=impact?'#ffb65e':'#ff7658';c.lineWidth=impact?8:3;
 c.beginPath();c.arc(t.x,t.y,Math.max(2,ring),0,Math.PI*2);c.stroke();
 if(impact){c.strokeStyle='#fff0bb';c.lineWidth=2;c.stroke();}
 c.restore();
 c.save();c.lineWidth=3;c.strokeStyle=impact?'#fff1a4':'#ff785c';
 c.beginPath();c.arc(t.x,t.y,t.radius,0,Math.PI*2);c.stroke();
 if(!impact){
  c.strokeStyle='#ffbe68';c.lineWidth=4;c.beginPath();
  c.arc(t.x,t.y,t.radius,-Math.PI/2,-Math.PI/2+Math.PI*2*q);c.stroke();
 }
 // High contrast teal refuge stays visible through the strike and is not
 // painted over by the expanding shockwave.
 c.fillStyle='rgba(45,135,111,.44)';c.strokeStyle='#a5ffe1';c.lineWidth=4;
 c.beginPath();c.arc(s.x,s.y,s.radius,0,Math.PI*2);c.fill();c.stroke();
 c.strokeStyle='#e0fff0';c.lineWidth=2;
 c.beginPath();c.arc(s.x,s.y,s.radius-7,0,Math.PI*2);c.stroke();
 c.beginPath();c.moveTo(s.x-8,s.y);c.lineTo(s.x-2,s.y+7);c.lineTo(s.x+10,s.y-8);c.stroke();
 c.restore();
}
function drawTell(c,t,impact){
 if(t.type==='overload'){drawOverload(c,t);return;}
 if(t.type==='chargedSlam'&&t.safeSpot){drawChargedSlam(c,t,impact);return;}
 const q=impact?1:clamp(1-t.remaining/t.duration,0,1);
 c.save();c.strokeStyle=impact?'#fff1a4':'#ff7159';c.fillStyle=impact?'rgba(255,188,80,.55)':'rgba(206,59,42,'+(.13+.2*q)+')';c.lineWidth=3;
 if(t.type==='cross'){
  const L=GUARDIAN_HALF_SIZE*3;
  c.rotate(t.angle);c.fillRect(-L,-t.width,2*L,2*t.width);c.strokeRect(-L,-t.width,2*L,2*t.width);
  c.fillRect(-t.width,-L,2*t.width,2*L);c.strokeRect(-t.width,-L,2*t.width,2*L);
 }else if(t.type==='thrust'){
  c.translate(t.x,t.y);c.rotate(t.angle);
  c.fillRect(0,-t.width,t.length,t.width*2);c.strokeRect(0,-t.width,t.length,t.width*2);
  if(!impact){c.fillStyle='#ff765844';c.fillRect(0,-t.width,t.length*q,t.width*2);}
 }else if(t.type==='sweep'){
  c.translate(t.x,t.y);c.rotate(t.angle);
  c.beginPath();c.moveTo(0,0);c.arc(0,0,t.radius,-t.halfAngle,t.halfAngle);c.closePath();c.fill();c.stroke();
  if(!impact){c.beginPath();c.arc(0,0,t.radius*q,-t.halfAngle,t.halfAngle);c.stroke();}
 }else{
  c.beginPath();c.arc(t.x,t.y,t.radius,0,Math.PI*2);c.fill();c.stroke();
  if(!impact){c.beginPath();c.arc(t.x,t.y,t.radius*q,0,Math.PI*2);c.stroke();}
  if(t.type==='missile'&&!impact){
   // A falling rocket approaches the ground marker; it is not a homing hitbox.
   const y=t.y-(1-q)*160;
   c.fillStyle='#ff7f36';c.fillRect(t.x-3,y-18,6,14);c.fillStyle='#ffe07e';c.fillRect(t.x-2,y-12,4,8);
   c.fillStyle='#342b36';c.fillRect(t.x-6,y-6,12,20);c.fillStyle='#a2a0ae';c.fillRect(t.x-4,y-4,8,14);c.fillStyle='#e77645';c.fillRect(t.x-4,y+8,8,6);
  }
 }
 c.restore();
}
export function drawGuardianTelegraphs(c,b,p){
 if(b.tell)drawTell(c,b.tell,false);else if(b.impact)drawTell(c,b.impact,true);
 // On narrow phone screens the safe zone may initially be off-screen.
 // Draw a small world-space direction arrow near the player only if needed.
 if(p&&(b.tell?.type==='overload'||b.tell?.type==='chargedSlam')&&guardianAttackHits(b.tell,p)){
  const goal=b.tell.safeSpot||b.tell;
  const angle=Math.atan2(goal.y-p.y,goal.x-p.x);
  c.save();c.translate(p.x,p.y);c.rotate(angle);c.translate(32,0);
  c.strokeStyle='#a5ffe1';c.lineWidth=4;c.beginPath();c.moveTo(-7,0);c.lineTo(12,0);c.moveTo(5,-6);c.lineTo(12,0);c.lineTo(5,6);c.stroke();c.restore();
 }
 for(const t of b.missiles||[])drawTell(c,t,false);
 for(const t of b.missileImpacts||[])drawTell(c,t,true);
}
