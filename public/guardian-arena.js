// The Iron Warden: a contained, stationary encounter with deterministic tells.
// All coordinates are world-space. Keep the same combat engine and run rewards.
export const GUARDIAN_HALF_SIZE=360;
export const GUARDIAN_NAME='THE IRON WARDEN';
const PHASES=['sealed','opening','exposed','closing'];
const PHASE_LENGTHS={sealed:6.6,opening:.45,exposed:6.8,closing:.45};
const phaseDuration=b=>b.enraged?(b.phase==='sealed'?5.9:b.phase==='exposed'?5.4:PHASE_LENGTHS[b.phase]):PHASE_LENGTHS[b.phase];
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));

export function createGuardian(){
 const boss={kind:'guardian',guardian:true,boss:true,bossIndex:4,bossName:GUARDIAN_NAME,r:54,speed:0,maxHp:32000,phase:'sealed',elapsed:0,attackStep:0,enraged:false,flash:0,spin:0,moveVX:0,moveVY:0,tell:null,impact:null};
 let hp=boss.maxHp;
 // The ordinary basic attacks, every ability, and all future direct HP writes
 // go through this gate. Position is anchored even during knockback and pulls.
 Object.defineProperties(boss,{
  hp:{enumerable:true,get:()=>hp,set:value=>{if(!Number.isFinite(value))return;if(boss.phase!=='exposed'&&value<hp)return;hp=clamp(value,0,boss.maxHp);}},
  x:{enumerable:true,get:()=>0,set:()=>{}},y:{enumerable:true,get:()=>0,set:()=>{}},
  shellClosed:{enumerable:true,get:()=>boss.phase!=='exposed'}
 });
 return boss;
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
export function prepareGuardianPlaytest(g,classId,upgradeCatalog){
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
 return g;
}

export function constrainGuardianPlayer(p,boss){
 const limit=GUARDIAN_HALF_SIZE-p.r;
 p.x=clamp(p.x,-limit,limit);p.y=clamp(p.y,-limit,limit);
 if(boss.hp<=0)return;
 const d=Math.hypot(p.x,p.y),min=boss.r+p.r;
 if(d<min){const a=d>0?Math.atan2(p.y,p.x):Math.PI/2;p.x=Math.cos(a)*min;p.y=Math.sin(a)*min;}
}

// Telegraphs resolve a single time and use exactly the shape rendered on screen.
export function guardianAttackHits(t,p){
 if(t.type==='cross'){
  const c=Math.cos(t.angle),s=Math.sin(t.angle);
  const x=p.x*c+p.y*s,y=-p.x*s+p.y*c;
  return Math.min(Math.abs(x),Math.abs(y))<=t.width+p.r*.7;
 }
 return Math.hypot(p.x-t.x,p.y-t.y)<=t.radius+p.r*.7;
}
function makeTell(b,p,type){
 const duration=b.enraged?1.12:1.35;
 if(type==='cross')return {type,angle:Math.atan2(p.y,p.x),width:30,duration,remaining:duration,damage:46,label:'CROSS BEAMS — MOVE BETWEEN LINES'};
 if(type==='slam')return {type,x:0,y:0,radius:154,duration,remaining:duration,damage:52,label:'SHELL SLAM — BACK AWAY'};
 return {type:'blast',x:p.x,y:p.y,radius:78,duration,remaining:duration,damage:42,label:'TARGETED BLAST — KEEP MOVING'};
}
export function advanceGuardian(b,p,dt,onHit){
 if(b.hp<=0)return;
 b.enraged=b.enraged||b.hp<=b.maxHp*.5;
 b.flash=Math.max(0,b.flash-dt);
 if(b.impact){b.impact.remaining-=dt;if(b.impact.remaining<=0)b.impact=null;}
 b.elapsed+=dt;
 if(b.tell){
  b.tell.remaining-=dt;
  if(b.tell.remaining<=0){
   const t=b.tell;b.tell=null;b.impact={...t,remaining:.28};
   if(guardianAttackHits(t,p))onHit(t.damage);
  }
 }
 // Two attacks with the shell sealed, then one aimed blast during the damage window.
 const schedule=b.phase==='sealed'?[{at:.65,type:'slam'},{at:3.35,type:'cross'}]:b.phase==='exposed'?[{at:2,type:'blast'}]:[];
 const attack=schedule[b.attackStep];
 if(!b.tell&&attack&&b.elapsed>=attack.at){b.tell=makeTell(b,p,attack.type);b.attackStep++;}
 if(b.elapsed>=phaseDuration(b)&&!b.tell){
  b.phase=PHASES[(PHASES.indexOf(b.phase)+1)%PHASES.length];b.elapsed=0;b.attackStep=0;
 }
}
export function guardianStatus(b){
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
 const sprite=shellFrame(guardianShellOpen(b),b.enraged);c.save();c.imageSmoothingEnabled=false;
 if(sprite)c.drawImage(sprite,-80,-92,160,160);
 else{c.fillStyle=b.shellClosed?'#77717b':'#ec8247';c.fillRect(-42,-48,84,84);}
 c.restore();
}
export function drawGuardianTelegraphs(c,b){
 const t=b.tell||b.impact;if(!t)return;
 const impact=!b.tell,q=impact?t.remaining/.28:1-t.remaining/t.duration;
 c.save();c.strokeStyle=impact?'#fff1a4':'#ff7159';c.fillStyle=impact?'rgba(255,188,80,.55)':'rgba(206,59,42,'+(.13+.2*q)+')';c.lineWidth=3;
 if(t.type==='cross'){
  const L=GUARDIAN_HALF_SIZE*3;
  c.rotate(t.angle);
  c.fillRect(-L,-t.width,2*L,2*t.width);c.strokeRect(-L,-t.width,2*L,2*t.width);
  c.fillRect(-t.width,-L,2*t.width,2*L);c.strokeRect(-t.width,-L,2*t.width,2*L);
 }else{
  c.beginPath();c.arc(t.x,t.y,t.radius,0,Math.PI*2);c.fill();c.stroke();
  if(!impact){c.beginPath();c.arc(t.x,t.y,t.radius*q,0,Math.PI*2);c.stroke();}
 }
 c.restore();
}
