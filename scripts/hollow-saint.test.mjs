import test from 'node:test';
import assert from 'node:assert/strict';
import {SAINT_KIND,DISCIPLE_KIND,SAINT_APPEAR_AT,MAX_DISCIPLES,MAX_SAINT_RINGS,DISCIPLE_BLAST,SAINT_RING,saintShouldSpawn,saintAttackSpec,saintCast,discipleSlots,healSaintAllies,addSaintRing,addDiscipleBlast,advanceSaintHazards,saintRingGap,inSaintRingGap,ringRadius} from '../public/hollow-saint.js';
import {chooseAshenEnemy,isAshenEnemy,drawAshenEnemy,drawAshenTelegraph,drawSaintHazards} from '../public/ashen-enemies.js';
const state=(x=100,y=0)=>({player:{x,y,r:12},enemies:[],saintHazards:[],time:0});
const saint=()=>({kind:SAINT_KIND,x:0,y:0,hp:1000,maxHp:1000,r:42,miniBoss:true});
test('Saint arrives once at 9 minutes and waits for the previous miniboss',()=>{
 const g=state();g.time=SAINT_APPEAR_AT-1;assert.equal(saintShouldSpawn(g),false);g.time++;
 assert.equal(saintShouldSpawn(g),true);g.enemies.push({miniBoss:true,hp:1});assert.equal(saintShouldSpawn(g),false);
 g.enemies[0].hp=0;assert.equal(saintShouldSpawn(g),true);g.hollowSaintSpawned=true;assert.equal(saintShouldSpawn(g),false);
});
test('Both new enemies are recognized but never enter the ordinary spawn pool',()=>{
 assert.ok(isAshenEnemy(SAINT_KIND));assert.ok(isAshenEnemy(DISCIPLE_KIND));
 for(let wave=1;wave<=30;wave++)for(let i=0;i<100;i++)assert.ok(![SAINT_KIND,DISCIPLE_KIND].includes(chooseAshenEnemy(wave,i/100)));
});
test('Enraged Saint casts more quickly; sequence includes summons, rings and healing',()=>{
 const e=saint(),g=state();g.enemies.push(e,{x:10,y:0,hp:50,maxHp:100});
 const normal=saintAttackSpec(e);e.hp=499;const faster=saintAttackSpec(e);assert.ok(faster.windup<normal.windup&&faster.interval<normal.interval);
 assert.deepEqual(Array.from({length:4},()=>saintCast(g,e)),['ring','summon','ring','heal']);
});
test('Disciples and their pending blast count against the encounter cap',()=>{
 const g=state();for(let i=0;i<MAX_DISCIPLES;i++)g.enemies.push({kind:DISCIPLE_KIND,hp:1,x:0,y:0});
 assert.equal(discipleSlots(g),0);g.enemies[0].hp=0;
 assert.equal(addDiscipleBlast(g,g.enemies[0],20),true);assert.equal(discipleSlots(g),0);
 advanceSaintHazards(g,DISCIPLE_BLAST.windup,()=>{},()=>{});assert.equal(discipleSlots(g),1);
 const e=saint();e.saintCastIndex=1;g.enemies[0].hp=1;assert.equal(saintCast(g,e),'ring');
});
test('Ring sweeps outward, hits once, and expires; capped number of rings',()=>{
 const g=state(200),e=saint();assert.ok(addSaintRing(g,e,18,Math.PI));
 let hits=0;advanceSaintHazards(g,.2,()=>hits++,()=>{});assert.equal(hits,0);
 advanceSaintHazards(g,1.15,()=>hits++,()=>{});assert.equal(hits,1);
 advanceSaintHazards(g,.2,()=>hits++,()=>{});assert.equal(hits,1);
 advanceSaintHazards(g,SAINT_RING.duration,()=>hits++,()=>{});assert.equal(g.saintHazards.length,0);
 for(let i=0;i<MAX_SAINT_RINGS;i++)assert.ok(addSaintRing(g,e,24));assert.equal(addSaintRing(g,e,24),false);
});
test('The wide fixed opening is safe at every bearing, including wraparound and the edge',()=>{
 for(const gap of [-Math.PI,0,Math.PI/2,Math.PI*1.95]){
  for(const offset of [0,SAINT_RING.gapHalfAngle-.01,-SAINT_RING.gapHalfAngle,SAINT_RING.gapHalfAngle+.1,Math.PI]){
   const angle=gap+offset,g=state(180*Math.cos(angle),180*Math.sin(angle));
   assert.ok(addSaintRing(g,saint(),18,gap));let hits=0;
   advanceSaintHazards(g,SAINT_RING.duration,()=>hits++,()=>{});
   assert.equal(hits,Math.abs(offset)<=SAINT_RING.gapHalfAngle?0:1);
   assert.equal(inSaintRingGap(g.player.x,g.player.y,gap),Math.abs(offset)<=SAINT_RING.gapHalfAngle);
  }
 }
});
test('Ring is avoidable at base player speed and hits only the visible burning arc',()=>{
 // At 180 units a player running away at base speed can outrun the ring.
 const g=state(180),e=saint();addSaintRing(g,e,18,Math.PI);let hits=0;
 for(let t=0;t<SAINT_RING.duration;t+=1/60){g.player.x+=210/60;advanceSaintHazards(g,1/60,()=>hits++,()=>{});}
 assert.equal(hits,0);
 assert.ok((SAINT_RING.end-SAINT_RING.start)/SAINT_RING.duration<210);
 assert.ok(SAINT_RING.damage<24&&SAINT_RING.end<390);
});
test('Warning aims its opening near the player, varies sides, and lasts in enrage',()=>{
 assert.ok(Math.abs(saintRingGap(0,1))<SAINT_RING.gapHalfAngle);
 assert.equal(saintRingGap(0,1),-saintRingGap(0,3));
 assert.ok(SAINT_RING.enragedWindup>=1);
 assert.equal(ringRadius(SAINT_RING.duration),SAINT_RING.end);
});
test('Disciple blast telegraphs before damage and allows player to escape',()=>{
 const g=state(0),e=saint();let hits=0,blasts=0;addDiscipleBlast(g,e,20);
 advanceSaintHazards(g,DISCIPLE_BLAST.windup-.1,()=>hits++,()=>blasts++);assert.equal(hits,0);assert.equal(blasts,0);
 g.player.x=110;advanceSaintHazards(g,.11,()=>hits++,()=>blasts++);assert.equal(hits,0);assert.equal(blasts,1);
 advanceSaintHazards(g,1,()=>hits++,()=>blasts++);assert.equal(g.saintHazards.length,0);assert.equal(blasts,1);
 g.player.x=0;addDiscipleBlast(g,e,20);advanceSaintHazards(g,1,()=>hits++,()=>blasts++);assert.equal(hits,1);
});
test('Healing excludes bosses, dead, distant and full-health enemies, is bounded',()=>{
 const e=saint(),g=state();const valid=Array.from({length:10},(_,i)=>({x:i,y:0,hp:10+i,maxHp:100}));
 const excluded=[{x:1,y:0,hp:1,maxHp:100,miniBoss:true},{x:0,y:1,hp:0,maxHp:100},{x:400,y:0,hp:1,maxHp:100},{x:0,y:1,hp:100,maxHp:100}];
 g.enemies=[e,...valid,...excluded];const initial=structuredClone(excluded);
 assert.equal(healSaintAllies(e,g.enemies).length,8);assert.equal(valid[0].hp,22);assert.equal(valid[9].hp,19);assert.deepEqual(excluded,initial);
});
test('Pixel art and telegraphs render at all directions, casting frames, and death without mutating state',()=>{
 const c=new Proxy({}, {get(){return ()=>{};},set(){return true;}});
 for(const e of [saint(),{kind:DISCIPLE_KIND,x:0,y:0,hp:50,maxHp:100,r:14}]){
  for(let i=0;i<8;i++){e.facing=i*Math.PI/4;for(const type of ['ring','summon','heal']){e.ashAttack={type,t:.5,windup:1.18,hit:false};const copy=structuredClone(e);drawAshenEnemy(c,e,1.1);drawAshenTelegraph(c,e);assert.deepEqual(e,copy);}
  delete e.ashAttack;drawAshenEnemy(c,e,1.2,.5);}
 }
 const g=state();addSaintRing(g,saint(),24);addDiscipleBlast(g,saint(),20);drawSaintHazards(c,g,360,640);
});

import fs from 'node:fs';
import vm from 'node:vm';
import {ASHEN_ENEMY_SPECS} from '../public/ashen-enemies.js';
test('Game wiring casts, creates actual golden enemies, schedules death blast and awards one consumable',()=>{
 const source=fs.readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const extract=(start,end)=>source.slice(source.indexOf(start),source.indexOf(end,source.indexOf(start)));
 const g=state(175);Object.assign(g,{wave:10,nextEliteAt:Infinity,ashDeaths:[],kills:0,masteryPending:0,drops:[],floaters:[],chests:[],screenShake:0,player:{x:175,y:0,r:12}});
 const cues=[];
 const ctx=vm.createContext({game:g,ashenTest:true,viewWidth:800,viewHeight:550,SAINT_KIND,DISCIPLE_KIND,SAINT_RING,DISCIPLE_BLAST,saintAttackSpec,saintCast,discipleSlots,healSaintAllies,addSaintRing,addDiscipleBlast,saintRingGap,isAshenEnemy,chooseAshenEnemy,enemySpecs:ASHEN_ENEMY_SPECS,enemyHealthScale:()=>1,scaledEnemyDamage:(_g,d)=>d,random:(a,b)=>(a+b)/2,wavePools:Array.from({length:15},()=>['ashling']),spawnLane:()=>0,newParticle:()=>{},playSaintCue:(_g,t)=>cues.push(t),playEnemyDeath:()=>{},dropLoot:()=>{},renderQuality:2,Math});
 vm.runInContext(extract('function spawnEnemy(', '// The Ashen melee')+extract('function advanceHollowSaint(', 'function advanceAshenMelee(')+extract('function killEnemy(', 'function advanceAegis('),ctx);
 const e=ctx.spawnEnemy(false,SAINT_KIND,{x:0,y:0});assert.equal(e.bossName,'THE HOLLOW SAINT');assert.equal(e.miniBoss,true);
 assert.equal(ctx.spawnEnemy(false,SAINT_KIND,{x:0,y:0}),null);
 ctx.advanceHollowSaint(g,e,.5,100,0);const gap=e.ashAttack.gapAngle;
 assert.equal(g.saintHazards.length,0);assert.ok(e.ashAttack.windup>=1.3);
 ctx.advanceHollowSaint(g,e,.85,100,Math.PI);assert.equal(g.saintHazards[0].kind,'ring');assert.equal(g.saintHazards[0].gapAngle,gap);assert.equal(g.saintHazards[0].damage,18);assert.ok(cues.includes('ring'));
 ctx.advanceHollowSaint(g,e,.5,100,0);g.time=4;ctx.advanceHollowSaint(g,e,1.2,100,0);
 assert.equal(g.enemies.filter(n=>n.kind===DISCIPLE_KIND).length,3);assert.ok(cues.includes('summon'));
 // A second ring must wait until the previous arc has disappeared.
 ctx.advanceHollowSaint(g,e,.5,100,0);g.time=8;assert.equal(ctx.advanceHollowSaint(g,e,.1,100,0),false);assert.equal(e.ashAttack,null);assert.equal(e.saintCastIndex,2);
 advanceSaintHazards(g,SAINT_RING.duration,()=>{},()=>{});g.time=9;ctx.advanceHollowSaint(g,e,.1,100,0);assert.equal(e.ashAttack.type,'ring');
 const disciple=g.enemies.find(n=>n.kind===DISCIPLE_KIND);ctx.killEnemy(disciple);ctx.killEnemy(disciple);
 assert.equal(g.saintHazards.filter(h=>h.kind==='blast').length,1);assert.equal(g.drops.length,0);
 assert.equal(g.masteryPending,0);
 e.hp=e.maxHp*.49;ctx.advanceHollowSaint(g,e,.5,100,0);assert.ok(e.saintEnraged);assert.ok(cues.includes('enrage'));
 ctx.killEnemy(e);ctx.killEnemy(e);assert.equal(g.drops.length,1);assert.ok(['magnet','bloodstone','hourglass','frenzy'].includes(g.drops[0].type));assert.ok(cues.includes('death'));
});

test('Ring warning uses only a muted golden arc, not a filled safe lane or arrow guides',async()=>{
 const previous=globalThis.OffscreenCanvas,ops=[],styles=[],mainOps=[];
 const recorder=(calls,properties)=>new Proxy({},{
  get:(target,key)=>key==='getContext'?()=>recorder(calls,properties):(...args)=>calls.push([key,...args]),
  set:(target,key,value)=>{properties.push([key,value]);return true;}
 });
 try{
  globalThis.OffscreenCanvas=class {constructor(){return recorder(ops,styles);}};
  const {drawAshenTelegraph:draw}=await import('../public/ashen-enemies.js?warning-regression');
  const e=saint();e.ashAttack={type:'ring',t:.5,windup:1.3,gapAngle:Math.PI/3,hit:false};
  const canvas=recorder(mainOps,[]);draw(canvas,e);
  assert.equal(ops.filter(([name])=>name==='arc').length,1);
  assert.ok(!ops.some(([name])=>['fill','moveTo','lineTo','setLineDash'].includes(name)));
  assert.ok(styles.some(([key,value])=>key==='strokeStyle'&&value==='#c99a60'));
  const arc=ops.find(([name])=>name==='arc');assert.equal(arc[4],SAINT_RING.gapHalfAngle);assert.equal(arc[5],2*Math.PI-SAINT_RING.gapHalfAngle);
  assert.ok(mainOps.some(([name,angle])=>name==='rotate'&&angle===e.ashAttack.gapAngle));
  const count=ops.length;draw(canvas,e);assert.equal(ops.length,count,'warning texture should be cached');
 }finally{if(previous===undefined)delete globalThis.OffscreenCanvas;else globalThis.OffscreenCanvas=previous;}
});
