import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {gameDependencies} from './game-test-context.mjs';
import {drawFuryGround,drawFuryArmor} from '../public/titan-art.js';

const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const section=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
const cardSource=section('const rarities=','function resetGame()');
const {upgrades,abilityDamage,eligibleUpgrades}=runInNewContext(cardSource+';({upgrades,abilityDamage,eligibleUpgrades})',gameDependencies());
const byId=id=>upgrades.find(u=>u.id===id);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);
const d2=(x,y,a,b)=>(x-a)**2+(y-b)**2;
const no=()=>{};
const fixture=()=>({time:0,player:{x:0,y:0},meleeRange:100,enemies:[],screenShake:0,level:21,abilityDamageMultiplier:1.1,basicAttackDamage:1e9,runAbilities:new Set(['stormcaller','rift']),unlockedAbilities:['stormcaller','rift'],runPassiveIds:new Set()});
const stormWith=cues=>runInNewContext(section('function advanceStormcaller(','function drawStormcaller(')+';advanceStormcaller',{d2,abilityDamage,enemyDamageFactor:()=>1,damageNumber:no,killEnemy:no,stormAudio:{play:k=>cues.push(k)}});
const riftWith=cues=>runInNewContext(section('function advanceRift(','function drawRifts(')+';advanceRift',{ranged:false,d2,abilityDamage,enemyDamageFactor:()=>1,damageNumber:no,newParticle:no,killEnemy:no,playSpellSound:k=>cues.push(k)});
const maxCount=(g,id)=>{for(let i=0;i<20;i++)byId(id).apply(g,4.5);};

test('rare multi-cast cards add exactly one and disappear at their independently bounded maximum',()=>{
 const g=fixture();byId('stormcaller').apply(g);byId('rift').apply(g);
 for(const [card,field,max] of [['stormcaller_count','stormcaller',6]]){
  const u=byId(card);assert.equal(u.fixedRarity,'Rare');assert.ok(u.offerChance<1&&u.offerChance>0);
  for(let n=1;n<max;n++){
   assert.equal(g[field].count,n);assert.ok(u.eligible(g));assert.match(u.detail(4.5,g),new RegExp(n+' → '+(n+1)));
   u.apply(g,4.5);assert.equal(g[field].count,n+1);
  }
  assert.equal(u.eligible(g),false);u.apply(g,4.5);assert.equal(g[field].count,max);
  assert.ok(!eligibleUpgrades(g).some(c=>c.id===card));
 }
 const math=Object.assign(Object.create(Math),{random:()=>.99});
 const roll=runInNewContext(cardSource+';rollUpgrades',{...gameDependencies(),Math:math});
 const fresh=fixture();byId('stormcaller').apply(fresh);byId('rift').apply(fresh);
 assert.ok(roll(fresh).every(c=>!['stormcaller_count','rift_duration'].includes(c.upgrade.id)),'rare offers can be filtered out');
});

test('six tornadoes are evenly spaced and remain bounded through repeated maximum-frequency cycles',()=>{
 const g=fixture(),cues=[],advance=stormWith(cues);byId('stormcaller').apply(g);maxCount(g,'stormcaller_count');
 for(let i=0;i<100;i++)byId('stormcaller_rate').apply(g,4.5);
 assert.equal(g.stormcaller.interval,5);advance(g,.01);assert.equal(g.stormcaller.storms.length,6);
 const a=g.stormcaller.storms;for(let i=1;i<6;i++)near(a[i].angle-a[i-1].angle,Math.PI/3);
 let casts=1,lead=a[0];
 for(let i=0;i<1200;i++){g.time+=.02;advance(g,.02);const active=g.stormcaller.storms;assert.ok(active.length<=6);if(active.length&&active[0]!==lead){casts++;lead=active[0];assert.equal(active.length,6);}}
 assert.ok(casts>=4);assert.ok(cues.includes('wind')&&cues.includes('lightning'));
});

test('every tornado receives full upgraded damage and level scaling, independent of basic attacks',()=>{
 const g=fixture(),advance=stormWith([]);byId('stormcaller').apply(g);maxCount(g,'stormcaller_count');byId('stormcaller_damage').apply(g,4.5);
 const a=g.stormcaller;a.timer=8;
 for(let i=0;i<6;i++){const x=i*200,e={x,y:0,r:12,hp:10000};g.enemies.push(e);a.storms.push({x,y:0,angle:0,age:0,tick:0,seek:0,target:null,flash:0,wind:0,lightning:1});}
 advance(g,.01);for(const e of g.enemies)near(10000-e.hp,abilityDamage(g,a.damage));
});

test('Fury activates near a target, expires, and fully recovers without stacking',()=>{
 const g=fixture(),cues=[],advance=riftWith(cues);byId('rift').apply(g);
 g.enemies=[{x:300,y:0,r:10,hp:1000}];advance(g,.1);assert.equal(g.rift.remaining,0);
 g.enemies[0].x=140;advance(g,.15);assert.equal(g.rift.remaining,5);
 assert.deepEqual(cues,['fury_start']);advance(g,5);assert.equal(g.rift.remaining,0);assert.equal(g.rift.timer,7);
 advance(g,6.9);assert.equal(g.rift.remaining,0);advance(g,.11);assert.equal(g.rift.remaining,5);
 assert.deepEqual(cues,['fury_start','fury_end','fury_start']);
});
test('Rare duration and defense upgrades cap, and cooldown retains downtime',()=>{
 const g=fixture();byId('rift').apply(g);
 for(let i=0;i<100;i++)for(const id of ['rift_duration','rift_guard','rift_rate','rift_length','rift_force'])byId(id).apply(g,4.5);
 assert.equal(g.rift.duration,12);assert.equal(g.rift.guard,.65);assert.equal(g.rift.interval,2);assert.equal(g.rift.reach,2);assert.equal(g.rift.force,180);
 for(const id of ['rift_duration','rift_guard','rift_rate','rift_length','rift_force'])assert.equal(byId(id).eligible(g),false);
});

test('Fury art draws bounded stance accents and tornadoes cull offscreen',()=>{
 let draws=0;const ctx=new Proxy({},{get(){return()=>{draws++;};},set(){return true;}});
 const bounds={minX:-500,maxX:500,minY:-500,maxY:500};
 const g={player:{x:0,y:0},rift:{remaining:0,age:.2}};
 drawFuryGround(ctx,g);drawFuryArmor(ctx,g);assert.equal(draws,0);
 g.rift.remaining=5;drawFuryGround(ctx,g);drawFuryArmor(ctx,g);assert.ok(draws>0);
 draws=0;
 const drawStormcaller=runInNewContext(section('function drawStormcaller(','function advanceArcaneOrbs(')+';drawStormcaller');
 drawStormcaller(ctx,{stormcaller:{storms:[{x:5000,y:5000,age:1,flash:0}]}},bounds,0);assert.equal(draws,0);
 drawStormcaller(ctx,{stormcaller:{storms:[{x:0,y:0,age:1,flash:0}]}},bounds,0);assert.ok(draws>0);
});
