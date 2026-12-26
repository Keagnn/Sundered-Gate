import test from 'node:test';
import assert from 'node:assert/strict';
import {chooseAshenEnemy,ashenAttackSpec} from '../public/ashen-enemies.js';
import {bellShouldSpawn,expansionCast,expansionRelease,advanceExpansionHazards,expansionZoneMultiplier} from '../public/ashen-expansion.js';
import {createArchon,beginArchonPhaseTwo,advanceArchon,archonHits} from '../public/archon-arena.js';
test('new enemies enter only on their designed waves',()=>{
 for(let i=0;i<100;i++){let r=i/100;assert.notEqual(chooseAshenEnemy(5,r),'ashbound_penitent');assert.notEqual(chooseAshenEnemy(10,r),'shattered_oracle');}
 assert.equal(chooseAshenEnemy(6,.01),'ashbound_penitent');assert.equal(chooseAshenEnemy(11,.01),'shattered_oracle');
 assert.equal(bellShouldSpawn({time:839,enemies:[]}),false);assert.equal(bellShouldSpawn({time:840,enemies:[]}),true);assert.equal(bellShouldSpawn({time:900,enemies:[{miniBoss:true,hp:1}]}),false);
});
test('oracle spread locks aim and respects projectile cap',()=>{
 const e={kind:'shattered_oracle',x:0,y:0,hp:100,maxHp:100},p={x:100,y:0,r:10},g={player:p,hostileShots:Array(108).fill(null)},s=ashenAttackSpec(e),a=expansionCast(e,p,s);
 p.y=150;expansionRelease(g,e,a,s,()=>{},()=>{});assert.equal(g.hostileShots.length,110);assert.equal(g.hostileShots.at(-1).angle,0);
});
test('bell toll has fixed staggered marks and only one hit per mark',()=>{
 const p={x:150,y:0,r:10},g={player:p,hostileShots:[],expansionHazards:[]},e={kind:'bellkeeper',x:0,y:0,hp:100,maxHp:100},s=ashenAttackSpec(e),a=expansionCast(e,p,s);
 assert.equal(a.type,'toll');expansionRelease(g,e,a,s,()=>{},()=>{});assert.equal(g.expansionHazards.length,3);let hits=0;for(let i=0;i<80;i++)advanceExpansionHazards(g,.04,()=>hits++,()=>{});assert.equal(hits,1);assert.equal(g.expansionHazards.length,0);
});
test('ash and silence only affect players inside the active area',()=>{
 const g={player:{x:0,y:0,r:10},expansionHazards:[{kind:'ash',age:1,warning:.2,r:40,x:0,y:0},{kind:'silence',age:1,warning:.2,r:40,x:0,y:0}]};
 assert.equal(expansionZoneMultiplier(g,'ash'),.74);assert.equal(expansionZoneMultiplier(g,'silence'),1.4);g.player.x=80;assert.equal(expansionZoneMultiplier(g,'ash'),1);assert.equal(expansionZoneMultiplier(g,'silence'),1);
});
test('Archon phase change preserves entry scaling, protects transformation, and resumes attacks',()=>{
 const b=createArchon(1.2),p={x:0,y:245,r:12};assert.equal(b.maxHp,55200);b.hp=0;assert.equal(beginArchonPhaseTwo(b),true);assert.equal(b.maxHp,78000);b.hp-=100;assert.equal(b.hp,b.maxHp);for(let i=0;i<100;i++)advanceArchon(b,p,.025,()=>{});assert.equal(b.shellClosed,false);b.hp-=100;assert.equal(b.hp,77900);for(let i=0;i<300;i++)advanceArchon(b,p,.025,()=>{});assert.ok(b.attackStep>0);
});
test('Archon tells have escapable geometry and fixed positions',()=>{
 const p={x:0,y:245,r:12},b=createArchon();for(let i=0;i<60;i++)advanceArchon(b,p,.05,()=>{});const t=b.tell||b.impact;assert.ok(t);assert.equal(archonHits({type:'blade',x:0,y:0,angle:0,r:180,half:1}, {x:100,y:0,r:10}),true);assert.equal(archonHits({type:'blade',x:0,y:0,angle:0,r:180,half:1},{x:-100,y:0,r:10}),false);assert.equal(archonHits({type:'sanctuary',safe:{x:0,y:0,r:78}},{x:0,y:0,r:10}),false);
});

test('expanded detailed rigs draw all direction, cast and phase variants without modifying actors',async()=>{
 const {drawAshenEnemy,drawAshenTelegraph,ASHEN_ENEMY_SPECS}=await import('../public/ashen-enemies.js');
 const {drawArchon,drawArchonTelegraphs}=await import('../public/archon-arena.js');
 const c=new Proxy({}, {get(){return ()=>{};},set(){return true;}});
 for(const k of ['ashbound_penitent','shattered_oracle','bellkeeper'])for(let dir=0;dir<8;dir++)for(const type of k==='bellkeeper'?['toll','sweep','silence']:k==='shattered_oracle'?['shards']:['censer']){
  const e={kind:k,x:0,y:0,r:ASHEN_ENEMY_SPECS[k][2],facing:dir*Math.PI/4,ashAttack:{type,t:.8,windup:1.15,angle:0},bellEnraged:k==='bellkeeper'};
  const before=structuredClone(e);drawAshenEnemy(c,e,1);drawAshenTelegraph(c,e);assert.deepEqual(e,before);e.ashAttack.t=1.4;e.ashAttack.hit=true;drawAshenEnemy(c,e,1.1);drawAshenTelegraph(c,e);
 }
 for(const form of [1,2])for(const type of ['blade','beam','swords','judgment','wings','sanctuary']){
  const b={form,x:0,y:0,facing:Math.PI/2,clock:1,tell:{type,age:.8,duration:1.2,x:0,y:0,r:100,half:1,angle:0,marks:[{x:0,y:0}],safe:{x:20,y:20,r:50}}};
  const before=structuredClone(b);drawArchon(c,b);drawArchonTelegraphs(c,b);assert.deepEqual(b,before);b.impact={...b.tell,age:.15};b.tell=null;drawArchon(c,b);drawArchonTelegraphs(c,b);
 }
});
