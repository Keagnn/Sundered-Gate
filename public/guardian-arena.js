// The Iron Warden: a contained, stationary encounter with deterministic tells.
// All coordinates are world-space. Keep the same combat engine and run rewards.
export const GUARDIAN_HALF_SIZE=360;
export const GUARDIAN_NAME='THE IRON WARDEN';
export const WAR_MACHINE_HP=48000;
const MACHINE_NAME='THE IRON WARDEN · DEMON ENGINE',TRANSFORM_TIME=1.8;
const MACHINE_PATTERN=['missiles','sweep','thrust','missiles','thrust','sweep'];
const PHASES=['sealed','opening','exposed','closing'];
const PHASE_LENGTHS={sealed:6.6,opening:.45,exposed:6.8,closing:.45};
const phaseDuration=b=>b.enraged?(b.phase==='sealed'?5.9:b.phase==='exposed'?5.4:PHASE_LENGTHS[b.phase]):PHASE_LENGTHS[b.phase];
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));

export function createGuardian(){
 const boss={kind:'guardian',guardian:true,boss:true,bossIndex:4,bossName:GUARDIAN_NAME,form:1,r:54,speed:0,maxHp:32000,phase:'sealed',elapsed:0,attackStep:0,enraged:false,flash:0,spin:0,moveVX:0,moveVY:0,tell:null,impact:null,audioCues:[]};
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
 Object.assign(b,{form:2,phase:'transforming',bossName:MACHINE_NAME,maxHp:WAR_MACHINE_HP,r:66,speed:155,
   elapsed:0,enraged:false,tell:null,impact:null,attackStep:0,moveVX:0,moveVY:0,walkClock:0,facing:Math.PI/2,
   missiles:[],missileImpacts:[],patternIndex:0,routeIndex:0,moveTarget:null,attackType:null,missileCount:0,nextMissileAt:0});
 b.hp=b.maxHp;cue(b,'transform');return true;
}

export function enterGuardianArena(g){
 if(g.guardianArena)return false;
 const boss=createGuardian();
 g.guardianArena={boss,defeated:false};
 g.portal=null;g.enemies=[boss];
 // Leave old combat objects and uncollected loot in the previous realm.
 for(const id of ['bullets','hostileShots','drops','chests','particles','floaters','meteors','magmaBursts','rainZones','fireBursts','riftWaves','voidHoles','energyPulses'])g[id]=[];
 g.encounter=null;g.encounterNotice=null;g.lavaExposure=0;
 g.attackState=null;g.skillState=null;g.riftCast=null;
 if(g.knockback)g.knockback.burst=null;
 if(g.arcaneOrbs)g.arcaneOrbs.blasts=[];
 if(g.arcaneBeam){g.arcaneBeam.target=null;g.arcaneBeam.remaining=0;}
 // Keep current HP, stats, skill upgrades, run level, XP, gold, and cooldowns.
 Object.assign(g.player,{x:0,y:245,lastValidX:0,lastValidY:245,turn:-Math.PI/2,moveVX:0,moveVY:0,moving:false,frostSlow:0});
 return true;
}

// A repeatable, disposable level-35 build for testing without a 15-wave run.
export function prepareGuardianPlaytest(g,classId,upgradeCatalog,phase=1){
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
 if(phase===2)jumpToGuardianPhaseTwo(g.guardianArena.boss);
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
 if(boss.hp<=0)return;
 const dx=p.x-boss.x,dy=p.y-boss.y,d=Math.hypot(dx,dy),min=boss.r+p.r;
 if(d<min){const a=d>0?Math.atan2(dy,dx):Math.PI/2;p.x=clamp(boss.x+Math.cos(a)*min,-limit,limit);p.y=clamp(boss.y+Math.sin(a)*min,-limit,limit);}
}

// Telegraphs resolve a single time and use exactly the shape rendered on screen.
export function guardianAttackHits(t,p){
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
function machineMove(b,p){
 b.phase='maneuver';b.elapsed=0;b.attackType=MACHINE_PATTERN[b.patternIndex%MACHINE_PATTERN.length];b.patternIndex++;
 const a=Math.atan2(p.y-b.y,p.x-b.x),side=b.patternIndex%2?1:-1;
 // Snapshot a flank or a waypoint, never continuously home toward the player.
 const edge=GUARDIAN_HALF_SIZE-b.r-35;
 if(b.attackType==='missiles'){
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
 const length=b.attackType==='thrust'?(b.enraged?580:520):0;
 const duration=b.attackType==='thrust'?(b.enraged?.72:1.08):(b.enraged?.80:1.12);
 cue(b,b.attackType==='thrust'?'thrust':'sweep');
 b.tell=b.attackType==='thrust'?
  {type:'thrust',x:b.x,y:b.y,angle:b.facing,length,width:42,duration,remaining:duration,damage:92,label:'EXTENDING BLADE — DODGE SIDEWAYS'}:
  {type:'sweep',x:b.x,y:b.y,angle:b.facing,radius:208,halfAngle:Math.PI*.76,duration,remaining:duration,damage:76,label:'SPIKED SWORD SWEEP — RETREAT'};
}
function advanceWarMachine(b,p,dt,onHit){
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
  if(d<12||b.elapsed>2.65)machineAttack(b,p);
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
  }else if(b.tell){
   b.tell.remaining-=dt;
   if(b.tell.remaining<=0){const t=b.tell;b.tell=null;b.impact={...t,remaining:.38,duration:.38};if(guardianAttackHits(t,p))onHit(t.damage);b.phase='recover';b.elapsed=0;}
  }
  return;
 }
 if(b.phase==='recover'&&b.elapsed>=(b.enraged?.55:.9))machineMove(b,p);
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
// Eight cached locomotion frames per facing direction. The demon pilot is
// separately recognizable inside a recessed open cockpit; legs use opposed
// piston strides instead of sliding the entire sprite.
const machineFrames=new Map();
function machineFrame(b){
 const stepping=b.phase==='maneuver'&&Math.hypot(b.moveVX,b.moveVY)>5;
 const frame=stepping?Math.floor(b.walkClock)%8:0,side=Math.cos(b.facing)<0?-1:1,key=frame+':'+side+':'+Number(b.enraged);
 if(machineFrames.has(key))return machineFrames.get(key);
 const el=surface(112,112),c=el?.getContext('2d');if(!c)return null;
 c.translate(56,60);c.scale(side,1);
 const step=Math.sin(frame*Math.PI/4);
 for(const sign of [-1,1]){
  const stride=Math.round(step*sign*7),lift=Math.max(0,Math.round(step*sign*4));
  c.fillStyle='#1a1820';c.fillRect(sign*17-8,6,16,25);
  polygon(c,[[sign*17-11,10],[sign*17+11,10],[sign*19+11,21+stride],[sign*19+9,32+stride],[sign*19-9,32+stride]],'#444752','#201d26');
  c.fillStyle='#9896a1';c.fillRect(sign*17-6,11,12,4);
  c.fillStyle='#a48b65';c.fillRect(sign*19-2,19+stride,4,13);
  polygon(c,[[sign*20-13,28+stride-lift],[sign*20+13,28+stride-lift],[sign*20+16,37+stride-lift],[sign*20-14,40+stride-lift]],'#555560','#191821');
  c.fillStyle='#afa9ad';c.fillRect(sign*20-11,30+stride-lift,21,3);
 }
 // Armored torso, shoulders, missile tubes and the exposed pilot.
 polygon(c,[[-33,-34],[-22,-46],[22,-46],[33,-34],[38,-2],[26,17],[-26,17],[-38,-2]],'#373843','#17151b');
 polygon(c,[[-37,-28],[-25,-39],[-13,-31],[-17,-6],[-35,5],[-45,-9]],'#585c67','#17151d');
 polygon(c,[[37,-28],[25,-39],[13,-31],[17,-6],[35,5],[45,-9]],'#626570','#17151d');
 for(const x of [-41,33]){
  c.fillStyle='#15151d';c.fillRect(x,-29,9,17);c.fillStyle='#9494a0';c.fillRect(x+1,-29,7,4);
  c.fillStyle='#c3a163';c.fillRect(x+2,-21,5,3);
 }
 polygon(c,[[-22,-38],[22,-38],[29,-25],[22,-5],[-22,-5],[-29,-25]],'#201c24','#a08a66');
 // Red horned demon, clawed hands against the cockpit controls.
 polygon(c,[[-15,-30],[-20,-45],[-9,-37],[0,-32],[10,-37],[20,-45],[15,-30],[13,-15],[0,-9],[-13,-15]],'#932e36','#2d171d');
 polygon(c,[[-12,-30],[0,-36],[12,-30],[10,-19],[0,-13],[-10,-19]],'#d95443');
 c.fillStyle='#ffdf91';c.fillRect(-9,-27,6,3);c.fillRect(3,-27,6,3);
 c.fillStyle='#3e1721';c.fillRect(-5,-19,10,3);
 c.fillStyle='#e46545';c.fillRect(-21,-16,8,6);c.fillRect(13,-16,8,6);
 c.fillStyle='#352b32';c.fillRect(-27,-8,54,8);c.fillStyle='#bf9e67';c.fillRect(-22,-7,44,3);
 polygon(c,[[-24,0],[24,0],[29,12],[17,20],[-17,20],[-29,12]],'#5d5d67','#1c1a22');
 c.fillStyle=b.enraged?'#ff684b':'#dcaa69';c.fillRect(-8,5,16,4);c.fillRect(-3,10,6,3);
 c.fillStyle='#888995';c.fillRect(-22,3,8,3);c.fillRect(14,3,8,3);
 // Rivets, panel seams and forward arm.
 polygon(c,[[29,-4],[39,-12],[48,-5],[48,12],[36,17],[28,8]],'#797981','#201d25');
 c.fillStyle='#b8b0ac';c.fillRect(36,-5,9,3);c.fillStyle='#805a41';c.fillRect(39,9,6,5);
 for(const x of [-27,-12,12,27]){c.fillStyle='#d6b07b';c.fillRect(x,13,3,3);}
 machineFrames.set(key,el);return el;
}
function drawMachineSword(c,b){
 const attack=b.tell||b.impact;
 let angle=b.facing,length=148,extension=0;
 if(attack?.type==='sweep'){
  if(b.tell)angle=attack.angle-attack.halfAngle;
  else angle=attack.angle-attack.halfAngle+2*attack.halfAngle*(1-attack.remaining/attack.duration);
  length=attack.radius;
 }else if(attack?.type==='thrust'){
  angle=attack.angle;
  if(!b.tell)extension=Math.min(1,attack.remaining/.13);
  length=148+(attack.length-148)*extension;
 }
 c.save();c.rotate(angle);
 c.fillStyle='#201c25';c.fillRect(24,-8,47,16);
 c.fillStyle='#745a47';c.fillRect(32,-5,33,10);c.fillStyle='#d6ad73';c.fillRect(62,-24,10,48);
 if(extension>0){
  c.fillStyle='#23222c';c.fillRect(74,-10,Math.max(0,length-135),20);
  c.fillStyle='#9998a1';c.fillRect(74,-5,Math.max(0,length-135),10);
  c.fillStyle='#e4c093';for(let i=86;i<length-65;i+=45)c.fillRect(i,-12,5,24);
 }
 const base=extension>0?Math.max(72,length-105):72;
 const pts=[[base,-15]];
 for(let x=base+14;x<length-20;x+=23)pts.push([x,-15],[x+7,-27],[x+14,-15]);
 pts.push([length-18,-15],[length,0],[length-18,15]);
 for(let x=length-24;x>base+10;x-=23)pts.push([x,15],[x-7,27],[x-14,15]);
 pts.push([base,15]);
 polygon(c,pts,'#8e8d99','#201b25');c.fillStyle='#e1d8c8';c.fillRect(base+4,-3,Math.max(0,length-base-13),6);
 c.fillStyle='#9c6d50';c.fillRect(base,-8,7,16);c.restore();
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
   c.fillStyle='#100e1677';c.beginPath();c.ellipse(0,14,65,29,0,0,Math.PI*2);c.fill();
   const sprite=machineFrame(b);
   if(sprite)c.drawImage(sprite,-112,-120,224,224);
   else{c.fillStyle='#6f6e75';c.fillRect(-52,-75,104,106);}
   if(q>=.75)drawMachineSword(c,b);
  }
 }else{
  const sprite=shellFrame(guardianShellOpen(b),b.enraged);
  if(sprite)c.drawImage(sprite,-80,-92,160,160);
  else{c.fillStyle=b.shellClosed?'#77717b':'#ec8247';c.fillRect(-42,-48,84,84);}
 }
 c.restore();
}
function drawTell(c,t,impact){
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
export function drawGuardianTelegraphs(c,b){
 if(b.tell)drawTell(c,b.tell,false);else if(b.impact)drawTell(c,b.impact,true);
 for(const t of b.missiles||[])drawTell(c,t,false);
 for(const t of b.missileImpacts||[])drawTell(c,t,true);
}
