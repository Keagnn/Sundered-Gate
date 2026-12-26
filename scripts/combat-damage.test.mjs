import {gameDependencies} from './game-test-context.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {ARROW_RAIN_VFX,arrowRainImpactTime} from '../public/arrow-rain-art.js';
import {KNOCKBACK_VFX} from '../public/knockback-art.js';
import {ORB_SPEC,createArcaneOrbs,recordOrbUpgrade,orbUpgradeText,tickArcaneOrbs} from '../public/arcane-orbs.js';
import {characterProgress,warriorBlockPercent} from '../public/mastery-ledger.js';
import {createShrapnel,advanceShrapnel} from '../public/shrapnel-trap.js';
import {abilities,availableAbilityIds,sharedAbilities,classAttackId,classSignatureSkill} from '../public/ability-catalog.js';

// Execute the actual combat and upgrade functions without starting the browser render loop.
const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
function section(start,end){
  const a=source.indexOf(start),b=source.indexOf(end,a+start.length);
  assert.ok(a>=0&&b>a,'Missing combat section: '+start);
  return source.slice(a,b);
}
function combat(ranger=false,rank=0,options={}){
  const sorcerer=options.classId==='sorcerer',classId=sorcerer?'sorcerer':ranger?'ranger':'warrior';
  const ranks={projectileBlock:options.projectileBlockRank||0,reach:0,arc:0,damage:rank,arrowPower:rank,haste:0,drawSpeed:0,health:0,pickup:0,arrowReach:0,armor:0};
  const noop=()=>{};
  const ctx=vm.createContext({...gameDependencies(classId),createShrapnel,advanceShrapnel,ARROW_RAIN_VFX,arrowRainImpactTime,KNOCKBACK_VFX,ORB_SPEC,createArcaneOrbs,recordOrbUpgrade,orbUpgradeText,tickArcaneOrbs,ranger,sorcerer,ranged:ranger||sorcerer,classId,URLSearchParams,location:{search:options.weapon?'?weapon='+options.weapon:''},developerMode:false,equippedWeapon:()=>options.weapon,availableAbilityIds,abilities,classAttackId,classSignatureSkill,characterProgress,warriorBlockPercent,
    window:{matchMedia:()=>({matches:false})},setRunBuildOpen:noop,familiarTest:false,equippedFamiliarId:()=>null,devGod:false,game:null,runToken:null,mastery:()=>({ranks}),readProgress:()=>({unlocked:options.unlocked||[],gold:0}),
    equippedCosmetic:()=> 'default',familiarEquipped:()=>false,stormAudio:null,random:(a,b)=>(a+b)/2,updateHud:noop,
    newParticle:noop,damageNumber:noop,killEnemy:noop,playSwordAttack:noop,playBowAttack:noop,playMaulImpact:noop,playSpellSound:noop,playPlayerHurt:noop,necromancerAudio:null,combatAudio:null,
    d2:(x,y,a,b)=>(x-a)**2+(y-b)**2});
  vm.runInContext([
    section('const rarities=','function resetGame()'),
    section('function resetGame()','function isVisible'),
    section('const ARROW_SPEED=','function drawArrowRain'),
    section('function openVoid','function addBoundedDrop'),
    section('function advanceRift','function drawRifts'),
    section('function advanceAegis','// Keep rift as'),
    'resetGame();globalThis.upgrade=(id,m=1)=>upgrades.find(u=>u.id===id).apply(game,m);',
    'globalThis.state=game;globalThis.pool=()=>eligibleUpgrades(game).map(u=>u.id);'
  ].join('\n'),ctx);
  return ctx;
}
const enemy=()=>({x:30,y:0,r:10,hp:10000});
function near(actual,expected){assert.ok(Math.abs(actual-expected)<1e-8,`${actual} != ${expected}`);}

test('Warrior mastery and sword damage cards cannot increase Whirlwind or Unbreakable Fury damage',()=>{
  const c=combat(false,100),g=c.state;
  assert.equal(g.basicAttackDamage,252);
  c.upgrade('damage',4.5);
  const basic=g.basicAttackDamage;
  c.upgrade('whirlwind');c.upgrade('rift');
  assert.equal(g.whirlwind.damage,82.5);
  assert.equal(g.rift.damage,85);
  c.upgrade('damage',4.5);
  assert.ok(g.basicAttackDamage>basic);
  const e=enemy();g.enemies=[e];g.skillState={t:0,resolved:false};c.advanceWhirlwind(.24);
  near(10000-e.hp,82.5);
  g.skillState=null;c.advanceRift(g,.1);assert.ok(g.rift.remaining>0);
  g.enemies=[enemy()];c.resolveCleave(0);
  near(10000-g.enemies[0].hp,g.basicAttackDamage+85);
  const before=g.basicAttackDamage;c.upgrade('whirlwind_power',2);c.upgrade('rift_power',2);
  near(g.whirlwind.damage,82.5*1.12);near(g.rift.damage,85*1.16);
  assert.equal(g.basicAttackDamage,before);
  g.enemies=[enemy()];g.rift.bonusTimer=0;c.resolveCleave(0);
  near(10000-g.enemies[0].hp,before+85*1.16);
  g.rift.remaining=0;g.enemies=[enemy()];c.resolveCleave(0);near(10000-g.enemies[0].hp,before);
});

test('Ranger mastery and basic arrow cards cannot increase Arrow Rain or Void Arrow hit/pulse damage',()=>{
  const c=combat(true,100),g=c.state;
  assert.equal(g.basicAttackDamage,152);
  c.upgrade('arrow_damage',4.5);
  c.upgrade('arrowrain');c.upgrade('void_arrow');
  c.upgrade('arrow_damage',4.5);
  assert.equal(g.arrowrain.damage,24.7);
  assert.equal(g.voidArrow.damage,17.1);
  assert.equal(g.voidArrow.impactDamage,38);
  const e=enemy();g.enemies=[e];g.arrowrain.timer=0;c.advanceArrowRain(g,.55);
  near(10000-e.hp,24.7);
  const oldRain=g.arrowrain.damage,basic=g.basicAttackDamage;
  c.upgrade('arrowrain_power',2);
  near(g.arrowrain.damage,oldRain*1.12);assert.equal(g.basicAttackDamage,basic);
  g.rainZones=[];g.arrowrain.timer=0;const e2=enemy();g.enemies=[e2];c.advanceArrowRain(g,.55);
  near(10000-e2.hp,24.7*1.12);
  g.arrowCount=3;g.attackState={t:0,hitAt:.1,duration:.2,resolved:false,angle:0,target:e2};
  c.advanceWarriorCombat(.1);
  assert.equal(g.bullets.length,3);
  c.advanceVoid(g,.01);
  const special=g.bullets.find(b=>b.voidShot);
  assert.ok(special);
  assert.equal(special.damage,38);
  assert.deepEqual([...g.bullets.filter(b=>!b.voidShot)].map(b=>b.damage),[basic,basic,basic]);
  c.openVoid(g,special,e2.x,e2.y);
  assert.equal(g.voidHoles[0].damage,17.1);
  const hp=e2.hp;c.advanceVoid(g,.4);near(hp-e2.hp,17.1);
});


function frostCombat(){
  let hits=0;const notices=[];
  const c=vm.createContext({...gameDependencies(),
    game:{wave:10,time:0,nextEliteAt:Infinity,enemies:[],hostileShots:[],floaters:[],player:{x:0,y:0,hp:150,invulnerable:0,frostSlow:0}},
    viewWidth:800,viewHeight:550,random:(a,b)=>(a+b)/2,
    d2:(x,y,a,b)=>(x-a)**2+(y-b)**2,
    damagePlayer:(g,n)=>{g.player.hp-=n;},playFreezeHit:()=>{hits++;},playPlayerHurt(){},freezeSounds:()=>hits,newParticle:()=>{},damageNumber:(_p,text)=>notices.push(text),notices
  });
  vm.runInContext(section('const wavePools=','function newParticle')+'\nMath.random=()=>0;',c);
  return c;
}
test('Frost Wraith is gated to wave 11 and remains in endless waves',()=>{
  const c=frostCombat(),g=c.game;
  for(const w of [1,7,10]){g.wave=w;c.spawnEnemy();assert.notEqual(g.enemies.at(-1).kind,'frost');}
  for(const w of [11,15,40]){g.wave=w;c.spawnEnemy();assert.equal(g.enemies.at(-1).kind,'frost');}
});
test('Frost casting telegraphs, fires a dodgeable shard and observes projectile cap',()=>{
  const c=frostCombat(),g=c.game,e={x:250,y:0,windup:0,rangedCooldown:0};
  c.advanceFrostCaster(g,e,.01,250);
  assert.equal(e.windup,.85);assert.equal(g.hostileShots.length,0);
  g.player.y=200;
  c.advanceFrostCaster(g,e,.85,320);
  assert.equal(g.hostileShots.length,1);
  const shot=g.hostileShots[0];assert.equal(shot.kind,'frost');assert.equal(shot.blockable,true);near(shot.vx,-190);near(shot.vy,0);
  g.hostileShots=Array.from({length:110},()=>({}));e.windup=.1;
  c.advanceFrostCaster(g,e,.1,250);assert.equal(g.hostileShots.length,110);assert.equal(e.windup,0);
});
test('Ice hit slows movement for two seconds, refreshes without stacking, and respects invulnerability and shields',()=>{
  const c=frostCombat(),g=c.game,p=g.player;g.wave=11;g.screenShake=0;
  const shot={kind:'frost',damage:13};
  c.hitHostileShot(g,shot);assert.ok(p.hp<150);assert.equal(p.frostSlow,2);assert.equal(c.freezeSounds(),1);near(c.playerMoveMultiplier(g),.65);
  p.frostSlow=1;const hp=p.hp;c.hitHostileShot(g,shot);assert.equal(p.hp,hp);assert.equal(p.frostSlow,1);assert.equal(c.freezeSounds(),1);
  p.invulnerable=0;c.hitHostileShot(g,shot);assert.equal(p.frostSlow,2);
  g.encounter={ice:{x:0,y:0,r:50}};near(c.playerMoveMultiplier(g),.55);
  g.encounter=null;p.frostSlow=0;near(c.playerMoveMultiplier(g),1);
  p.invulnerable=0;c.damagePlayer=()=>{};c.hitHostileShot(g,shot);assert.equal(p.frostSlow,0);
});

test('Shared gold abilities are available for all classes, signature skills remain class-specific',()=>{
 const shared=sharedAbilities.map(a=>a.id);
 assert.equal(shared.length,11);
 for(const [classId,weapon,exclusive] of [
   ['warrior','warrior_sword','whirlwind'],['warrior','warrior_maul','whirlwind'],
   ['ranger','ranger_bow',null],['ranger','ranger_void_bow',null],
   ['sorcerer','sorcerer_staff','arcane_beam']]){
   const unlocked=[...shared,weapon,...abilities.filter(a=>a.innate).map(a=>a.id)];
   const c=combat(classId==='ranger',0,{classId,weapon,unlocked});
   const g=c.state;
   assert.deepEqual([...g.unlockedAbilities].sort(),[...shared,...(exclusive?[exclusive]:[])].sort());
   const pool=()=>new Set(c.pool());
   for(const id of shared)assert.ok(pool().has(id),classId+' '+id);
   for(const a of abilities.filter(a=>a.innate))assert.equal(pool().has(a.id),a.id===exclusive);
   assert.equal(pool().has('damage'),classId==='warrior');
   assert.equal(pool().has('arrow_damage'),classId==='ranger');
   assert.equal(pool().has('arcane_power'),classId==='sorcerer');
   assert.equal(pool().has('firebolt_damage'),false);
   assert.equal(pool().has('arrowrain_rate'),false);
   for(const id of ['firebolt','arrowrain','knockback']){c.upgrade(id);g.runAbilities.add(id);}
   assert.ok(pool().has('firebolt_damage'));assert.ok(pool().has('arrowrain_rate'));assert.ok(pool().has('knockback_force'));
   assert.equal(pool().has('aegis'),true);
   c.upgrade('aegis');g.runAbilities.add('aegis');assert.equal(pool().has('stormcaller'),false);
   const fresh=combat(classId==='ranger',0,{classId,weapon,unlocked:[]});
   for(const id of shared)assert.equal(fresh.pool().includes(id),false);
 }
});

test('Shared skills fire on every class independently of basic attacks',()=>{
 for(const classId of ['warrior','ranger','sorcerer']){
  const c=combat(classId==='ranger',0,{classId}),g=c.state;
  for(const id of ['firebolt','arrowrain','knockback','arcane_orbs','aegis','shrapnel_trap'])c.upgrade(id);
  g.enemies=[{...enemy(),x:245}];
  g.attackState={t:0,angle:0,hitAt:.1,duration:.4};
  const originalAttack=g.attackState;
  c.advanceFireball(g,.1);
  assert.equal(g.bullets.length,1);assert.equal(g.bullets[0].fireShot,true);
  near(g.bullets[0].vx,340);near(g.bullets[0].damage,85);
  g.arrowrain.timer=0;c.advanceArrowRain(g,.55);assert.equal(g.rainZones.length,1);near(10000-g.enemies[0].hp,24.7);
  g.enemies=[enemy()];c.advanceKnockback(g,.1);near(10000-g.enemies[0].hp,70);assert.ok(g.enemies[0].x>30);
  g.enemies=[{...enemy(),x:76}];c.advanceArcaneOrbs(g,.001);near(10000-g.enemies[0].hp,32);
  c.advanceAegis(g,.1);assert.equal(g.aegis.hp,35);
  g.shrapnel.timer=0;const hp=g.enemies[0].hp;c.advanceShrapnelSkill(g,.7);near(hp-g.enemies[0].hp,80);
  assert.equal(g.attackState,originalAttack);assert.equal(g.skillState,null);assert.equal(g.rift,null);
  assert.equal(g.firebolt.interval,6);assert.equal(g.arrowrain.interval,8);
 }
});

test('Warrior aims behind himself while kiting and uses actual enemy edge reach',()=>{
 const c=combat(),g=c.state,p=g.player;
 p.turn=0;p.moving=true;
 const pursuer={x:-95,y:0,r:10,hp:10000};g.enemies=[pursuer];
 assert.equal(c.shoot(),true);assert.equal(g.attackState.target,pursuer);
 near(Math.abs(g.attackState.angle),Math.PI);near(p.turn,0);
 // Warrior has moved away during the windup. The enemy center is beyond
 // nominal range, but its hitbox remains within the actual melee cleave.
 p.x=12;c.advanceWarriorCombat(.105);
 near(pursuer.hp,10000-63);near(Math.abs(g.attackState.angle),Math.PI);near(p.turn,0);
 g.attackState=null;g.enemies=[{x:p.x-111,y:0,r:10,hp:10000}];assert.equal(c.shoot(),undefined);
 const bulky={x:p.x+155,y:0,r:60,hp:10000};g.enemies=[bulky];
 assert.equal(c.shoot(),true);c.advanceWarriorCombat(.105);
 near(bulky.hp,10000-63);
});
test('Melee aim follows the live target during windup and retargets nearest at impact',()=>{
 const c=combat(),g=c.state,p=g.player;
 p.moving=true;p.turn=0;
 const original={x:0,y:70,r:10,hp:10000},next={x:70,y:-30,r:10,hp:10000};
 g.enemies=[original,next];assert.equal(c.shoot(),true);assert.equal(g.attackState.target,original);
 p.x=20;next.x=14;next.y=-18;
 c.advanceWarriorCombat(.04);near(g.attackState.angle,Math.atan2(70,-20));
 c.advanceWarriorCombat(.065);assert.equal(g.attackState.target,next);
 near(g.attackState.angle,Math.atan2(-18,-6));near(next.hp,10000-63);near(original.hp,10000);near(p.turn,0);
 // A dead target is replaced before the hit, without missing an available enemy.
 g.attackState=null;next.hp=0;assert.equal(c.shoot(),true);assert.equal(g.attackState.target,original);
 original.hp=0;const replacement={x:-35,y:0,r:10,hp:10000};g.enemies.push(replacement);
 c.advanceWarriorCombat(.105);near(replacement.hp,10000-63);
});
test('Warrior base weapon damage is increased independently of ranged and shared skills, including rapid attacks',async()=>{
 const {warriorPose}=await import('../public/warrior-animation.js');
 const c=combat(),g=c.state,p=g.player;
 near(g.basicAttackDamage,63);near(combat(true).state.basicAttackDamage,38);
 near(combat(false,0,{classId:'sorcerer'}).state.basicAttackDamage,45);
 const maul=combat(false,0,{weapon:'warrior_maul',unlocked:['warrior_maul']});
 near(maul.state.basicAttackDamage,63);
 g.attackCooldown=.13;p.moving=true;p.turn=0;
 const enemy={x:-80,y:0,r:15,hp:10000};g.enemies=[enemy];
 assert.equal(c.shoot(),true);near(enemy.hp,10000-63);assert.equal(g.attackState,null);
 assert.equal(warriorPose(p,g).name,'attack');near(Math.abs(warriorPose(p,g).angle),Math.PI);near(p.turn,0);
 g.time+=.13;assert.equal(c.shoot(),true);near(enemy.hp,10000-126);assert.equal(g.attackState,null);
 c.upgrade('firebolt');near(g.firebolt.damage,85);
});


test('Iron Guard starts enabled only on Warrior, scales by rank and never exceeds 30 percent',()=>{
 for(const weapon of ['warrior_sword','warrior_maul']){
  const base=combat(false,0,{weapon,unlocked:[weapon]});near(base.state.projectileBlockChance,.10);
  const upgraded=combat(false,0,{weapon,unlocked:[weapon],projectileBlockRank:7});near(upgraded.state.projectileBlockChance,.17);
  const capped=combat(false,0,{weapon,unlocked:[weapon],projectileBlockRank:99});near(capped.state.projectileBlockChance,.30);
 }
 near(combat(true,0,{projectileBlockRank:20}).state.projectileBlockChance,0);
 near(combat(false,0,{classId:'sorcerer',projectileBlockRank:20}).state.projectileBlockChance,0);
});
test('A successful block prevents health damage, frost slow and hurt effects, but only for eligible projectiles',()=>{
 const c=frostCombat(),g=c.game,p=g.player;g.projectileBlockChance=.10;
 c.hitHostileShot(g,{kind:'frost',damage:13,blockable:true});
 assert.equal(p.hp,150);assert.equal(p.frostSlow,0);assert.equal(p.invulnerable,0);assert.equal(c.freezeSounds(),0);assert.deepEqual(c.notices,['BLOCKED']);
 // Identical projectile art from an elite or boss cannot be blocked.
 c.hitHostileShot(g,{kind:'frost',damage:19,blockable:false});
 assert.ok(p.hp<150);assert.equal(p.frostSlow,2);assert.equal(c.freezeSounds(),1);
 const health=p.hp;p.invulnerable=0;c.hitHostileShot(g,{kind:'celestial',damage:9,blockable:false});
 assert.ok(p.hp<health);assert.deepEqual(c.notices,['BLOCKED']);
 const prior=p.hp;p.invulnerable=0;vm.runInContext('Math.random=()=>.5;',c);
 c.hitHostileShot(g,{kind:'celestial',damage:9,blockable:true});assert.ok(p.hp<prior);
 const prior2=p.hp;p.invulnerable=0;g.projectileBlockChance=0;vm.runInContext('Math.random=()=>0;',c);
 c.hitHostileShot(g,{kind:'celestial',damage:9,blockable:true});assert.ok(p.hp<prior2);assert.deepEqual(c.notices,['BLOCKED']);
 assert.match(source,/kind:'celestial',blockable:false/);
 assert.match(source,/kind:'bombardier',damage:e\.elite\?45:30,blockable:!e\.elite&&!e\.boss/);
});


test('Whirlwind, Unbreakable Fury, and shared skills use level scaling and enemy resistance independently of basic damage',()=>{
 const c=combat(false,100),g=c.state;g.level=21;g.abilityDamageMultiplier=1.1;
 const factor=1.4*1.1;
 g.enemies=[{...enemy(),kind:'shield'}];c.upgrade('whirlwind');g.skillState={t:0,resolved:false};c.advanceWhirlwind(.24);
 near(10000-g.enemies[0].hp,82.5*factor*.55);
 g.skillState=null;g.enemies=[{...enemy(),kind:'armored'}];c.upgrade('rift');g.rift.timer=0;c.advanceRift(g,.1);c.resolveCleave(0);
 near(10000-g.enemies[0].hp,(g.basicAttackDamage+85*factor)*.75);
 g.enemies=[enemy()];c.upgrade('knockback');c.advanceKnockback(g,.1);near(10000-g.enemies[0].hp,70*factor);
 g.enemies=[{...enemy(),kind:'shield'}];c.upgrade('shrapnel_trap');g.shrapnel.timer=0;c.advanceShrapnelSkill(g,.7);near(10000-g.enemies[0].hp,80*factor*.55);
 g.enemies=[enemy()];c.upgrade('arrowrain');g.arrowrain.timer=0;c.advanceArrowRain(g,.55);near(10000-g.enemies[0].hp,24.7*factor);
 g.enemies=[enemy()];c.upgrade('stormcaller');g.stormcaller.timer=8;g.stormcaller.storms=[{x:30,y:0,angle:0,age:0,tick:0,seek:0,target:null,flash:0,wind:0,lightning:1}];c.advanceStormcaller(g,.01);
 near(10000-g.enemies[0].hp,25*factor);
});


test('Extreme ranged builds retain full projectile damage and stay inside the active projectile pool cap',()=>{
 const c=combat(true),g=c.state;g.basicAttackDamage=1e9;g.attackCooldown=.025;g.arrowCount=12;g.arrowPierce=16;g.meleeRange=1500;
 c.upgrade('firebolt');c.upgrade('void_arrow');
 for(let i=0;i<1000;i++)c.resolveBasicAttack(g,0);
 assert.equal(g.bullets.length,510);assert.ok(g.bullets.every(b=>b.damage===1e9&&b.remaining===16));assert.ok(g.projectileBlocked>0);
});

test('Fury improves melee range, cleave and knockback only while active, with capped bonus cadence',()=>{
 const c=combat(),g=c.state;c.upgrade('rift');
 const a={x:140,y:0,r:10,hp:10000},b={x:0,y:110,r:10,hp:10000};
 g.enemies=[a,b];c.advanceRift(g,.01);
 assert.equal(g.rift.remaining,5);const base=g.basicAttackDamage,range=g.meleeRange,arc=g.cleaveAngle;
 assert.equal(c.meleeTargetInRange(g,a),true);c.resolveCleave(0);
 near(10000-a.hp,base+85);near(10000-b.hp,base+85);assert.equal(a.x,188);
 const repeat=enemy();g.enemies=[repeat];c.resolveCleave(0);near(10000-repeat.hp,base);
 c.advanceRift(g,.35);g.enemies=[enemy()];c.resolveCleave(0);near(10000-g.enemies[0].hp,base+85);
 assert.equal(g.basicAttackDamage,base);assert.equal(g.meleeRange,range);assert.equal(g.cleaveAngle,arc);
 c.advanceRift(g,5);assert.equal(c.meleeTargetInRange(g,a),false);
});
test('Fury mitigates health damage but does not heal or change permanent armor',()=>{
 const c=combat(),g=c.state;c.upgrade('rift');g.enemies=[enemy()];c.advanceRift(g,.1);const health=g.player.hp,armor=g.passives.armor;
 c.damagePlayer(g,20);near(health-g.player.hp,14);
 c.advanceRift(g,5);c.damagePlayer(g,20);near(health-g.player.hp,34);assert.equal(g.passives.armor,armor);
});
test('Cross-class Fury adds level-scaled damage to only one projectile without scaling the base or splash',()=>{
 const c=combat(true),g=c.state;c.upgrade('rift');g.enemies=[enemy()];c.advanceRift(g,.1);g.arrowCount=3;
 c.resolveBasicAttack(g,0);assert.deepEqual([...g.bullets].map(b=>b.furyBonus),[85,0,0]);assert.ok(g.bullets.every(b=>b.damage===g.basicAttackDamage));
 c.resolveBasicAttack(g,0);assert.ok(g.bullets.slice(3).every(b=>b.furyBonus===0));
});
