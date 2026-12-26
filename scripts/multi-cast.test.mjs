import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {gameDependencies} from './game-test-context.mjs';
import {TITAN_TIMING,titanProgress,drawTitanCharge,drawTitanTrail,drawTitanBlade} from '../public/titan-art.js';

const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const section=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
const cardSource=section('const rarities=','function resetGame()');
const {upgrades,abilityDamage,eligibleUpgrades}=runInNewContext(cardSource+';({upgrades,abilityDamage,eligibleUpgrades})',gameDependencies());
const byId=id=>upgrades.find(u=>u.id===id);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);
const d2=(x,y,a,b)=>(x-a)**2+(y-b)**2;
const no=()=>{};
const fixture=()=>({time:0,player:{x:0,y:0},enemies:[],titanSweeps:[],screenShake:0,level:21,abilityDamageMultiplier:1.1,basicAttackDamage:1e9,runAbilities:new Set(['stormcaller','rift']),unlockedAbilities:['stormcaller','rift'],runPassiveIds:new Set()});
const stormWith=cues=>runInNewContext(section('function advanceStormcaller(','function drawStormcaller(')+';advanceStormcaller',{d2,abilityDamage,enemyDamageFactor:()=>1,damageNumber:no,killEnemy:no,stormAudio:{play:k=>cues.push(k)}});
const riftWith=cues=>runInNewContext(section('function riftTarget(','function drawRifts(')+';({advanceRift,titanSweepHit})',{TITAN_TIMING,titanProgress,d2,abilityDamage,enemyDamageFactor:()=>1,damageNumber:no,newParticle:no,killEnemy:no,playSpellSound:k=>cues.push(k)});
const maxCount=(g,id)=>{for(let i=0;i<20;i++)byId(id).apply(g,4.5);};

test('rare multi-cast cards add exactly one and disappear at their independently bounded maximum',()=>{
 const g=fixture();byId('stormcaller').apply(g);byId('rift').apply(g);
 for(const [card,field,max] of [['stormcaller_count','stormcaller',6],['rift_count','rift',3]]){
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
 assert.ok(roll(fresh).every(c=>!['stormcaller_count','rift_count'].includes(c.upgrade.id)),'rare offers can be filtered out');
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

test('Titan’s Wrath consistently sweeps around the highest-health target, alternating directions at max count',()=>{
 const g=fixture(),cues=[],{advanceRift}=riftWith(cues);byId('rift').apply(g);maxCount(g,'rift_count');
 g.enemies=[{x:200,y:0,r:10,hp:1e6},{x:-200,y:0,r:10,hp:1e5}];
 const swings=[],seen=new Set();
 for(let i=0;i<120;i++){advanceRift(g,.02);for(const s of g.titanSweeps)if(!seen.has(s)){seen.add(s);swings.push([s.angle,s.dir]);}}
 assert.deepEqual(swings,[[0,1],[0,-1],[0,1]]);
 assert.equal(cues.filter(k=>k==='titan_charge').length,1);
 assert.equal(cues.filter(k=>k==='titan_sweep').length,3);
 assert.ok(cues.filter(k=>k==='titan_impact').length<=3);
 near(1e6-g.enemies[0].hp,3*abilityDamage(g,g.rift.damage));
 assert.equal(g.enemies[1].hp,1e5);assert.equal(g.titanSweeps.length,0);
});

test('all three sweeps inherit upgraded reach, arc and damage instead of basic-attack stats',()=>{
 const g=fixture(),{advanceRift}=riftWith([]);byId('rift').apply(g);maxCount(g,'rift_count');
 for(const id of ['rift_length','rift_width','rift_power'])byId(id).apply(g,4.5);
 const r=g.rift,L=r.reach-5,enemy=(angle,dist,hp)=>({x:dist*Math.cos(angle),y:dist*Math.sin(angle),r:10,hp,startHp:hp});
 g.enemies=[enemy(0,L,20000),enemy((r.arc/2-4)*Math.PI/180,L,18000),enemy((-r.arc/2+4)*Math.PI/180,L,17000),enemy(Math.PI,L,16000),enemy(0,L+40,15000)];
 const trackers=new Set();
 for(let i=0;i<140;i++){advanceRift(g,.02);for(const w of g.titanSweeps){trackers.add(w);assert.equal(w.reach,r.reach);assert.equal(w.arc,r.arc);assert.equal(w.damage,r.damage);}}
 assert.equal(trackers.size,3);
 for(const e of g.enemies.slice(0,3))near(e.startHp-e.hp,3*abilityDamage(g,r.damage));
 for(const e of g.enemies.slice(3))assert.equal(e.hp,e.startHp);
});

test('maximum Titan frequency remains bounded with full combos at 3-second cooldown',()=>{
 const g=fixture(),cues=[],{advanceRift}=riftWith(cues);byId('rift').apply(g);maxCount(g,'rift_count');
 for(let i=0;i<100;i++){byId('rift_rate').apply(g,4.5);byId('rift_width').apply(g,4.5);byId('rift_length').apply(g,4.5);}
 assert.equal(g.rift.interval,3);assert.equal(g.rift.arc,360);assert.equal(g.rift.reach,1000);
 g.enemies=[{x:210,y:0,r:12,hp:1e9}];let peak=0;
 for(let i=0;i<1500;i++){advanceRift(g,.02);peak=Math.max(peak,g.titanSweeps.length);assert.ok(g.titanSweeps.length<=2);}
 assert.ok(peak>=1);const charges=cues.filter(x=>x==='titan_charge').length,swings=cues.filter(x=>x==='titan_sweep').length;
 assert.ok(charges>=8);assert.ok(swings>=3*(charges-1)&&swings<=3*charges);
});

test('spectral art draws a charging blade and culls offscreen sweeps and tornadoes',()=>{
 let draws=0;const ctx=new Proxy({},{get(){return()=>{draws++;};},set(){return true;}});
 const bounds={minX:-500,maxX:500,minY:-500,maxY:500};
 const g={player:{x:0,y:0},rift:{reach:280,arc:200},riftCast:{t:.2,angle:0},titanSweeps:[{x:5000,y:5000,angle:0,dir:1,age:.2,reach:1000,arc:360}]};
 drawTitanCharge(ctx,g,0);assert.ok(draws>0);
 draws=0;drawTitanTrail(ctx,g,2,bounds);drawTitanBlade(ctx,g,2,bounds);assert.equal(draws,0);
 g.titanSweeps[0].x=0;g.titanSweeps[0].y=0;drawTitanTrail(ctx,g,2,bounds);drawTitanBlade(ctx,g,2,bounds);assert.ok(draws>0);
 draws=0;
 const drawStormcaller=runInNewContext(section('function drawStormcaller(','function advanceArcaneOrbs(')+';drawStormcaller');
 drawStormcaller(ctx,{stormcaller:{storms:[{x:5000,y:5000,age:1,flash:0}]}},bounds,0);assert.equal(draws,0);
 drawStormcaller(ctx,{stormcaller:{storms:[{x:0,y:0,age:1,flash:0}]}},bounds,0);assert.ok(draws>0);
});
