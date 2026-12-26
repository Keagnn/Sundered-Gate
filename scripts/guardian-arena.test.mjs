import {BASE_MOVE_SPEED} from '../public/player-movement.js';
import {gameDependencies} from './game-test-context.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {beginGuardianPhaseTwo,jumpToGuardianPhaseTwo,drainGuardianCues,WAR_MACHINE_HP,prepareGuardianPlaytest,createGuardian,advanceGuardian,enterGuardianArena,constrainGuardianPlayer,guardianAttackHits,guardianShellOpen,guardianStatus,GUARDIAN_HALF_SIZE} from '../public/guardian-arena.js';

const advance=(b,p,seconds,hit=()=>{})=>{for(let t=0;t<seconds;t+=.02)advanceGuardian(b,p,.02,hit);};
test('Warden blocks damage and displacement until its core is fully exposed',()=>{
 const b=createGuardian(),p={x:200,y:120,r:15};
 b.hp-=10000;b.x=500;b.y=-250;
 assert.equal(b.hp,b.maxHp);assert.equal(b.x,0);assert.equal(b.y,0);
 advance(b,p,6.8);assert.equal(b.phase,'opening');assert.equal(b.shellClosed,true);
 assert.ok(guardianShellOpen(b)>0);b.hp-=10000;assert.equal(b.hp,b.maxHp);
 advance(b,p,.6);assert.equal(b.phase,'exposed');assert.equal(b.shellClosed,false);
 b.hp-=1000;assert.equal(b.hp,b.maxHp-1000);
 advance(b,p,6.3);assert.equal(b.phase,'exposed');
 advance(b,p,.4);assert.equal(b.shellClosed,true);
 const remaining=b.hp;b.hp-=99999;assert.equal(b.hp,remaining);
});

test('Telegraphed slam, cross, and targeted blast can each be dodged; hit only once',()=>{
 const b=createGuardian(),p={x:100,y:0,r:15};let hits=[];
 advance(b,p,.8,d=>hits.push(d));assert.equal(b.tell.type,'slam');assert.equal(hits.length,0);
 p.x=220;advance(b,p,1.4,d=>hits.push(d));assert.equal(hits.length,0);
 p.x=240;p.y=0;advance(b,p,1.25,d=>hits.push(d));assert.equal(b.tell.type,'cross');
 assert.equal(guardianAttackHits(b.tell,p),true);p.y=120;assert.equal(guardianAttackHits(b.tell,p),false);
 advance(b,p,1.4,d=>hits.push(d));assert.equal(hits.length,0);
 advance(b,p,4.3,d=>hits.push(d));assert.equal(b.phase,'exposed');assert.equal(b.tell.type,'blast');
 p.x=-240;advance(b,p,1.4,d=>hits.push(d));assert.equal(hits.length,0);
 const hitBoss=createGuardian();p.x=100;p.y=0;
 advance(hitBoss,p,3,d=>hits.push(d));assert.deepEqual(hits,[52]);
 advance(hitBoss,p,2,d=>hits.push(d));assert.deepEqual(hits,[52,46]);
});
test('Entering the chamber keeps class build, earned gold, current HP, and run level but clears the old arena',()=>{
 const g={player:{hp:73,maxHp:150,r:15,x:500,y:800,weaponId:'warrior_maul'},portal:{x:500,y:800},enemies:[{hp:100}],bullets:[{}],drops:[{}],level:40,runGold:120,runMasteryXp:750,runAbilities:new Set(['whirlwind']),basicAttackDamage:140,aegis:{hp:20},arcaneBeam:{target:{hp:2},remaining:1,timer:5}};
 assert.equal(enterGuardianArena(g),true);
 assert.equal(g.enemies.length,1);assert.equal(g.enemies[0].guardian,true);
 assert.equal(g.player.hp,73);assert.equal(g.player.weaponId,'warrior_maul');assert.equal(g.level,40);
 assert.equal(g.runGold,120);assert.equal(g.runMasteryXp,750);assert.equal(g.runAbilities.has('whirlwind'),true);assert.equal(g.aegis.hp,20);
 assert.equal(g.portal,null);assert.equal(g.drops.length,0);assert.equal(g.bullets.length,0);assert.equal(g.arcaneBeam.target,null);
 assert.equal(enterGuardianArena(g),false);
 g.player.x=999;g.player.y=-900;constrainGuardianPlayer(g.player,g.enemies[0]);
 assert.equal(g.player.x,GUARDIAN_HALF_SIZE-g.player.r);assert.equal(g.player.y,-GUARDIAN_HALF_SIZE+g.player.r);
 g.player.x=g.player.y=0;constrainGuardianPlayer(g.player,g.enemies[0]);assert.ok(Math.hypot(g.player.x,g.player.y)>=g.enemies[0].r+g.player.r-.001);
});
test('Half-health enrages the Warden and shortens later damage windows',()=>{
 const b=createGuardian(),p={x:220,y:130,r:15};
 advance(b,p,7.2);assert.equal(b.phase,'exposed');
 b.hp=b.maxHp/2;advance(b,p,.02);assert.equal(b.enraged,true);
 assert.match(guardianStatus(b),/CORE EXPOSED/);
 advance(b,p,5.6);assert.notEqual(b.phase,'exposed');
});
test('Gatebreaker opens a portal but never awards the realm clear; a living player must defeat the chamber boss',()=>{
 const src=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const kill=src.slice(src.indexOf('function killEnemy('),src.indexOf('function advanceAegis('));
 const game={kills:0,bossKills:0,masteryPending:0,portal:null,player:{x:500,y:500,turn:0},screenShake:0,ashDeaths:[],drops:[],time:0};
 let clear=0,loot=0;
 const ctx=vm.createContext({...gameDependencies(),game,beginGuardianPhaseTwo,developerMode:false,newParticle(){},playEnemyDeath(){},dropLoot(){loot++;},markThresholdCleared:()=>{clear++;}});
 vm.runInContext(kill,ctx);
 ctx.killEnemy({boss:true,bossIndex:3,hp:0,x:0,y:0});assert.ok(game.portal);assert.equal(clear,0);assert.equal(loot,1);
 enterGuardianArena(game);const guardian=game.guardianArena.boss;
 ctx.killEnemy(guardian);assert.equal(game.guardianArena.defeated,false);
 guardian.phase='exposed';guardian.hp=0;ctx.killEnemy(guardian);assert.equal(game.guardianArena.defeated,false);assert.equal(guardian.form,2);assert.equal(guardian.hp,WAR_MACHINE_HP);assert.equal(game.kills,1);
 guardian.phase='maneuver';guardian.hp=0;ctx.killEnemy(guardian);assert.equal(game.guardianArena.defeated,true);assert.equal(game.kills,2);assert.equal(loot,1);
 const complete=src.slice(src.indexOf('  if(p.hp<=0){updateHud();endRun();return;}'),src.indexOf('  if(g.xp>=g.xpRequired)'));
 assert.match(complete,/if\(g\.guardianArena\?\.defeated\)[\s\S]*?markThresholdCleared/);
 assert.equal((src.match(/markThresholdCleared\(\)/g)||[]).length,1);
 let opens=0;const finish=vm.runInContext('(function(g,p){'+complete+'})',vm.createContext({developerMode:false,ashenRealm:false,openMegaChest:(g,chest)=>{opens++;chest.opened=true;},markThresholdCleared:()=>{clear++;},settleRunMastery(){},updateHud(){},endRun(){}}));
 finish(game,{hp:0});assert.equal(clear,0);
 finish(game,{hp:20,x:300,y:300,r:15});assert.equal(clear,0);assert.equal(opens,0);
 finish(game,{hp:20,x:game.megaChest.x,y:game.megaChest.y,r:15});assert.equal(opens,1);assert.equal(clear,0);
 finish(game,{hp:20});assert.equal(clear,1);assert.equal(game.completed,true);
});


test('Direct Warden playtest uses a disposable prepared build and real class-appropriate skills',()=>{
 const src=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const cases=[['warrior','warrior_sword','whirlwind'],['warrior','warrior_maul','whirlwind'],['ranger','ranger_bow','arrowrain'],['ranger','ranger_void_bow','arrowrain'],['sorcerer','sorcerer_staff','arcane_beam']];
 for(const [classId,weaponId,weaponSkill] of cases){
  const g={player:{weaponId,hp:1,r:15},passives:{damage:99,armor:99,heal:99,xp:99},enemies:[],gold:999,runMasteryXp:500};
  const catalog=vm.runInNewContext(src.slice(src.indexOf('const rarities='),src.indexOf('const RUN_ABILITY_LIMIT='))+';upgrades',gameDependencies(classId));
  prepareGuardianPlaytest(g,classId,catalog);
  assert.equal(g.guardianArena.boss.hp,42000);assert.equal(g.guardianArena.boss.shellClosed,true);
  assert.equal(g.player.hp,280);assert.equal(g.level,35);assert.equal(g.runGold,0);assert.equal(g.runMasteryXp,0);
  assert.deepEqual([...g.runAbilities],[weaponSkill,'firebolt','aegis']);assert.equal(g.passives.armor,0);
 }
 assert.match(src,/const developerMode=wardenTest\|\|/);
 assert.match(src,/const ready=developerMode\|\|await initProgress\(\)/);
 assert.match(src,/if\(!developerMode\)beginProgressRun\(classId\)/);
 assert.match(src,/if\(developerMode\)\{startingRun=false;return;\}/);
});

test('Phase II transforms once, is immune during transition, and moves to fixed waypoints with synchronized cues',()=>{
 const b=createGuardian(),p={x:210,y:150,r:15};assert.equal(beginGuardianPhaseTwo(b),false);
 assert.equal(jumpToGuardianPhaseTwo(b),true);assert.equal(jumpToGuardianPhaseTwo(b),false);
 assert.deepEqual(drainGuardianCues(b),['transform']);b.hp-=1000;assert.equal(b.hp,WAR_MACHINE_HP);
 advance(b,p,1.9);assert.equal(b.phase,'maneuver');const target={...b.moveTarget};
 p.x=-210;p.y=-100;advance(b,p,.8);assert.deepEqual(b.moveTarget,target);assert.ok(Math.hypot(b.x,b.y)>20);assert.ok(drainGuardianCues(b).includes('step'));
 advance(b,p,2.0);assert.equal(b.phase,'attack');const pos=[b.x,b.y];advance(b,p,.2);
 assert.deepEqual([b.x,b.y],pos);assert.ok(b.missiles.length);const missile=b.missiles[0];const snapshot=[missile.x,missile.y];
 p.x=260;p.y=250;advance(b,p,.2);assert.deepEqual([missile.x,missile.y],snapshot);assert.ok(drainGuardianCues(b).includes('launch'));
 advance(b,p,2);assert.ok(drainGuardianCues(b).includes('impact'));
 assert.ok(Math.abs(b.x)<=GUARDIAN_HALF_SIZE-b.r);assert.ok(Math.abs(b.y)<=GUARDIAN_HALF_SIZE-b.r);
});
test('Long blade and sweep use dodgeable telegraph geometry',()=>{
 const thrust={type:'thrust',x:-100,y:50,angle:0,length:520,width:42};
 assert.equal(guardianAttackHits(thrust,{x:380,y:50,r:15}),true);
 assert.equal(guardianAttackHits(thrust,{x:380,y:130,r:15}),false);
 const sweep={type:'sweep',x:20,y:20,radius:208,angle:0,halfAngle:Math.PI*.76};
 assert.equal(guardianAttackHits(sweep,{x:200,y:20,r:15}),true);
 assert.equal(guardianAttackHits(sweep,{x:-165,y:20,r:15}),false);
 assert.equal(guardianAttackHits(sweep,{x:270,y:20,r:15}),false);
});

test('Demon Engine rig keeps sword grip attached and attack tip aligned throughout poses',async()=>{
 const {enginePose}=await import('../public/demon-engine-art.js');
 const b=createGuardian();jumpToGuardianPhaseTwo(b);const p={x:240,y:120,r:15};
 const types=new Set();let lastClock=-1;
 for(let i=0;i<2800;i++){
  if(i%150===0){p.x=-p.x;p.y=-p.y;}
  advanceGuardian(b,p,.02,()=>{});
  const pose=enginePose(b);
  assert.ok(pose.clock>=lastClock);lastClock=pose.clock;
  for(const v of [...Object.values(pose).filter(v=>v&&typeof v==='object'&&!Array.isArray(v)),...pose.legs.flatMap(l=>[l.hip,l.knee,l.foot])])assert.ok(Number.isFinite(v.x)&&Number.isFinite(v.y));
  assert.ok(Math.hypot(pose.grip.x-pose.shoulder.x,pose.grip.y-pose.shoulder.y)<=84.001);
  assert.ok(Math.hypot(pose.tip.x-pose.grip.x-pose.bladeLength*Math.cos(pose.bladeAngle),pose.tip.y-pose.grip.y-pose.bladeLength*Math.sin(pose.bladeAngle))<.001);
  if(b.impact?.type==='thrust'&&b.impact.remaining/b.impact.duration>.64){
   types.add('thrust');assert.ok(Math.abs(Math.hypot(pose.tip.x,pose.tip.y+9)-b.impact.length)<.001);
  }
  if(b.impact?.type==='sweep')types.add('sweep');
  if(b.phase==='maneuver'&&b.gaitBlend>.4)types.add('walk');
 }
 assert.deepEqual([...types].sort(),['sweep','thrust','walk']);
});

test('Guardian renderer routes phase two through the new rig without modifying combat state',async()=>{
 const {drawGuardian}=await import('../public/guardian-arena.js');
 const ctx=new Proxy({},{get:(_t,k)=>()=>{},set:()=>true});
 const b=createGuardian();jumpToGuardianPhaseTwo(b);
 advance(b,{x:240,y:140,r:15},2.1);
 const snapshot=JSON.stringify(b);
 assert.doesNotThrow(()=>drawGuardian(ctx,b));
 assert.equal(JSON.stringify(b),snapshot);
});

function overloadBoss(enraged=false){
 const b=createGuardian();jumpToGuardianPhaseTwo(b);
 if(enraged){advance(b,{x:330,y:330,r:15},1.9);b.hp=b.maxHp/2;b.enraged=true;b.patternIndex=1;b.phase='recover';b.elapsed=2;}
 else b.patternIndex=2;
 const p={x:330,y:330,r:15};advance(b,p,enraged?1:2.1);
 assert.equal(b.tell.type,'overload');return {b,p};
}
// Wait until the real state machine crosses a boundary, but assert a
// strict time budget so a stuck/instant phase cannot accidentally pass.
function until(b,p,predicate,hit=()=>{},move=()=>{},max=5){
 let elapsed=0;while(!predicate()&&elapsed<max){move(.01);advanceGuardian(b,p,.01,hit);elapsed+=.01;}
 assert.ok(predicate(),'expected boss state transition within '+max+'s');return elapsed;
}
test('Magnetic overload warns while launching dodgeable missiles, then gives exactly three outside-only pulses and a charged slam',()=>{
 const {b,p}=overloadBoss(),hits=[],hit=d=>hits.push(d);
 const warning=b.tell.remaining;
 const warningElapsed=until(b,p,()=>b.tell?.active,hit,()=>{},warning+.05);
 assert.ok(warningElapsed>=warning-.02);
 // A stationary player is deliberately hit by the four telegraphed missiles,
 // but the overload itself cannot damage them before its active phase.
 assert.deepEqual(hits,[58,58,58,58,42]);assert.equal(b.tell.pulse,1);
 const activeElapsed=until(b,p,()=>b.tell?.type==='chargedSlam',hit,()=>{},1.85);
 assert.ok(activeElapsed>=1.75);assert.deepEqual(hits,[58,58,58,58,42,42,42]);
 const t=b.tell;assert.equal(t.radius,270);assert.equal(t.damage,118);assert.ok(t.duration<1.2&&t.safeSpot);
 p.x=b.x-100;p.y=b.y;if(!guardianAttackHits(t,p)){p.x=b.x+100;p.y=b.y;}
 advance(b,p,t.remaining-.10,hit);assert.deepEqual(hits,[58,58,58,58,42,42,42]);
 until(b,p,()=>b.phase==='recover',hit,()=>{},.2);assert.deepEqual(hits,[58,58,58,58,42,42,42,118]);
 advance(b,p,1,hit);assert.deepEqual(hits,[58,58,58,58,42,42,42,118]);
});
test('Missiles and both overload stages are avoidable with continuous base-speed movement, including enraged',()=>{
 for(const enraged of [false,true]){
  const {b,p}=overloadBoss(enraged),hits=[],hit=d=>hits.push(d),r=b.tell.radius;
  assert.ok(r>b.r+p.r+10);
  p.x=b.x+100;p.y=b.y;assert.equal(guardianAttackHits(b.tell,p),false);
  p.x=b.x+r+10;assert.equal(guardianAttackHits(b.tell,p),true);
  // A circular route within the safe ring outruns the targeted missiles
  // at realistic movement speed. No teleporting between missile snapshots.
  let angle=0;p.x=b.x+100;p.y=b.y;
  const move=dt=>{angle+=BASE_MOVE_SPEED*dt/100;p.x=b.x+Math.cos(angle)*100;p.y=b.y+Math.sin(angle)*100;constrainGuardianPlayer(p,b);};
  until(b,p,()=>b.tell?.type==='chargedSlam',hit,move,4.1);
  assert.deepEqual(hits,[]);
  const t=b.tell,spot={...t.safeSpot};
  assert.ok(t.duration<=1.12);assert.ok(Math.hypot(spot.x-b.x,spot.y-b.y)>b.r+p.r);
  assert.ok(Math.hypot(spot.x-b.x,spot.y-b.y)+spot.radius<t.radius);assert.ok(spot.radius<r/3);
  assert.equal(guardianAttackHits(t,{...p,x:spot.x,y:spot.y}),false);
  assert.equal(guardianAttackHits(t,{...p,x:spot.x+spot.radius,y:spot.y}),true);
  assert.equal(guardianAttackHits(t,{...p,x:b.x+300,y:b.y}),false);
  const walk=dt=>{const dx=spot.x-p.x,dy=spot.y-p.y,d=Math.hypot(dx,dy),step=Math.min(d,BASE_MOVE_SPEED*dt);if(d>0){p.x+=dx/d*step;p.y+=dy/d*step;}constrainGuardianPlayer(p,b);};
  until(b,p,()=>!guardianAttackHits(t,p),hit,walk,t.remaining-.02);
  assert.deepEqual(t.safeSpot,spot);
  until(b,p,()=>b.phase==='recover',hit,walk,t.remaining+.05);
  assert.deepEqual(hits,[]);
 }
});
test('Overload and charged slam render through their entire sequence without mutating simulation',async()=>{
 const {drawGuardian,drawGuardianTelegraphs}=await import('../public/guardian-arena.js');
 const ctx=new Proxy({},{get:()=>()=>{},set:()=>true});
 const {b,p}=overloadBoss();const seen=new Set();
 for(let i=0;i<500;i++){
  advanceGuardian(b,p,.02,()=>{});
  const t=b.tell||b.impact;if(t)seen.add(t.type);
  const snapshot=JSON.stringify(b);
  assert.doesNotThrow(()=>{drawGuardianTelegraphs(ctx,b);drawGuardian(ctx,b);});assert.equal(JSON.stringify(b),snapshot);
 }
 assert.ok(seen.has('overload'));assert.ok(seen.has('chargedSlam'));
});

test('Small slam refuge is reachable at base Sorcerer speed from every direction before impact',()=>{
 for(const enraged of [false,true])for(let i=0;i<32;i++)for(const dist of [81,100,enraged?125:139]){
  const {b,p}=overloadBoss(enraged),a=i*Math.PI/16;
  p.x=b.x+Math.cos(a)*dist;p.y=b.y+Math.sin(a)*dist;
  until(b,p,()=>b.tell?.type==='chargedSlam',()=>{},()=>{},4.1);
  const t=b.tell;let elapsed=0;
  while(elapsed<t.remaining&&guardianAttackHits(t,p)){
   const dx=t.safeSpot.x-p.x,dy=t.safeSpot.y-p.y,d=Math.hypot(dx,dy),step=Math.min(d,BASE_MOVE_SPEED*.02);
   if(d>0){p.x+=dx/d*step;p.y+=dy/d*step;}
   constrainGuardianPlayer(p,b);elapsed+=.02;
  }
  assert.equal(guardianAttackHits(t,p),false);
  assert.ok(elapsed<t.duration);
 }
});
