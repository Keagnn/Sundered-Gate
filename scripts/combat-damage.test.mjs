import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

// Execute the actual combat and upgrade functions without starting the browser render loop.
const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
function section(start,end){
  const a=source.indexOf(start),b=source.indexOf(end,a+start.length);
  assert.ok(a>=0&&b>a,'Missing combat section: '+start);
  return source.slice(a,b);
}
function combat(ranger=false,rank=0){
  const ranks={reach:0,arc:0,damage:rank,arrowPower:rank,haste:0,drawSpeed:0,health:0,pickup:0,arrowReach:0,armor:0};
  const noop=()=>{};
  const ctx=vm.createContext({ranger,sorcerer:false,ranged:ranger,classId:ranger?'ranger':'warrior',
    game:null,runToken:null,mastery:()=>({ranks}),readProgress:()=>({unlocked:[],gold:0}),
    equippedCosmetic:()=> 'default',random:(a,b)=>(a+b)/2,updateHud:noop,
    newParticle:noop,damageNumber:noop,killEnemy:noop,playSwordAttack:noop,playBowAttack:noop,
    d2:(x,y,a,b)=>(x-a)**2+(y-b)**2});
  vm.runInContext([
    section('const RUN_LIMITS=','function rollRarity'),
    section('function resetGame()','function isVisible'),
    section('const ARROW_SPEED=','function drawArrowRain'),
    section('function openVoid','function addBoundedDrop'),
    section('function advanceRift','function drawRifts'),
    'resetGame();globalThis.upgrade=(id,m=1)=>upgrades.find(u=>u.id===id).apply(game,m);',
    'globalThis.state=game;'
  ].join('\n'),ctx);
  return ctx;
}
const enemy=()=>({x:30,y:0,r:10,hp:10000});
function near(actual,expected){assert.ok(Math.abs(actual-expected)<1e-8,`${actual} != ${expected}`);}

test('Warrior mastery and sword damage cards cannot increase Whirlwind or Hellfire Rift damage',()=>{
  const c=combat(false,100),g=c.state;
  assert.equal(g.basicAttackDamage,220);
  c.upgrade('damage',4.5);
  const basic=g.basicAttackDamage;
  c.upgrade('whirlwind');c.upgrade('rift');
  assert.equal(g.whirlwind.damage,82.5);
  assert.equal(g.rift.damage,165);
  c.upgrade('damage',4.5);
  assert.ok(g.basicAttackDamage>basic);
  const e=enemy();g.enemies=[e];g.skillState={t:0,resolved:false};c.advanceWhirlwind(.24);
  near(10000-e.hp,82.5);
  g.skillState=null;g.riftCast={t:0,angle:0,hit:false};c.advanceRift(g,.32);
  near(10000-e.hp,82.5+165);
  const before=g.basicAttackDamage;
  c.upgrade('whirlwind_power',2);c.upgrade('rift_power',2);
  near(g.whirlwind.damage,82.5*1.12);near(g.rift.damage,165*1.12);
  assert.equal(g.basicAttackDamage,before);
  const e2=enemy();g.enemies=[e2];g.riftWaves=[];g.riftCast=null;g.skillState={t:0,resolved:false};
  c.advanceWhirlwind(.24);g.skillState=null;g.riftCast={t:0,angle:0,hit:false};c.advanceRift(g,.32);
  near(10000-e2.hp,(82.5+165)*1.12);
  g.enemies=[enemy()];c.resolveCleave(0);near(10000-g.enemies[0].hp,before);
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
  const special=g.bullets.find(b=>b.voidShot);
  assert.equal(special.damage,38);
  assert.ok(g.bullets.filter(b=>!b.voidShot).every(b=>b.damage===basic));
  c.openVoid(g,special,e2.x,e2.y);
  assert.equal(g.voidHoles[0].damage,17.1);
  const hp=e2.hp;c.advanceVoid(g,.4);near(hp-e2.hp,17.1);
});


function frostCombat(){
  let hits=0;
  const c=vm.createContext({
    game:{wave:10,time:0,nextEliteAt:Infinity,enemies:[],hostileShots:[],player:{x:0,y:0,hp:150,invulnerable:0,frostSlow:0}},
    viewWidth:800,viewHeight:550,random:(a,b)=>(a+b)/2,
    d2:(x,y,a,b)=>(x-a)**2+(y-b)**2,
    damagePlayer:(g,n)=>{g.player.hp-=n;},playFreezeHit:()=>{hits++;},freezeSounds:()=>hits,newParticle:()=>{}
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
  const shot=g.hostileShots[0];assert.equal(shot.kind,'frost');near(shot.vx,-190);near(shot.vy,0);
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
