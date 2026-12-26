import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {gameDependencies} from './game-test-context.mjs';
import {drawRiftCharge,drawRiftWaves,drawRiftEruptions} from '../public/rift-art.js';

const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const section=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
const cardSource=section('const rarities=','function resetGame()');
const {upgrades,abilityDamage,eligibleUpgrades}=runInNewContext(cardSource+';({upgrades,abilityDamage,eligibleUpgrades})',gameDependencies());
const byId=id=>upgrades.find(u=>u.id===id);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);
const d2=(x,y,a,b)=>(x-a)**2+(y-b)**2;
const no=()=>{};
const fixture=()=>({time:0,player:{x:0,y:0},enemies:[],riftWaves:[],screenShake:0,level:21,abilityDamageMultiplier:1.1,basicAttackDamage:1e9,runAbilities:new Set(['stormcaller','rift']),unlockedAbilities:['stormcaller','rift'],runPassiveIds:new Set()});
const stormWith=cues=>runInNewContext(section('function advanceStormcaller(','function drawStormcaller(')+';advanceStormcaller',{d2,abilityDamage,enemyDamageFactor:()=>1,damageNumber:no,killEnemy:no,stormAudio:{play:k=>cues.push(k)}});
const riftWith=cues=>runInNewContext(section('function riftTarget(','function drawRifts(')+';({advanceRift,riftDirections})',{d2,abilityDamage,enemyDamageFactor:()=>1,damageNumber:no,newParticle:no,killEnemy:no,playSpellSound:k=>cues.push(k)});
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

test('Hellfire Rift follows a fixed forward fan irrespective of nearby enemy positions',()=>{
 const g=fixture(),{riftDirections,advanceRift}=riftWith([]);byId('rift').apply(g);
 for(const angle of [0,Math.PI/2,-Math.PI/2,Math.PI]){
  const primary={x:200*Math.cos(angle),y:200*Math.sin(angle),r:10,hp:4000};
  g.enemies=[{x:-190,y:-10,r:10,hp:3000},{x:10,y:220,r:10,hp:2500},primary];g.rift.count=1;
  assert.equal(riftDirections(g,g.rift,primary).length,1);
  g.rift.count=2;const pair=riftDirections(g,g.rift,primary);near(pair[0],angle);near(pair[1]-pair[0],Math.PI/4);
  g.rift.count=3;const fan=riftDirections(g,g.rift,primary);near(fan[0],angle);near(fan[1]-fan[0],Math.PI/4);near(fan[2]-fan[0],-Math.PI/4);
 }
 g.enemies=[{x:200,y:0,r:10,hp:5000},{x:-200,y:0,r:10,hp:4000}];g.rift.count=3;
 advanceRift(g,.1);assert.deepEqual(Array.from(g.riftCast.angles),[0,Math.PI/4,-Math.PI/4]);
 advanceRift(g,.22);assert.deepEqual(Array.from(g.riftWaves,w=>w.angle),[0,Math.PI/4,-Math.PI/4]);
});

test('all three fissures inherit width, length, impact and burns; a cast plays one set of audio cues',()=>{
 const g=fixture(),cues=[],{advanceRift}=riftWith(cues);byId('rift').apply(g);maxCount(g,'rift_count');
 for(const id of ['rift_length','rift_width','rift_power'])byId(id).apply(g,4.5);
 const r=g.rift,L=r.length-15;
 const enemy=(angle,hp)=>({x:L*Math.cos(angle),y:L*Math.sin(angle),r:10,hp,startHp:hp});
 g.enemies=[enemy(0,20000),enemy(Math.PI/4,18000),enemy(-Math.PI/4,18000),enemy(Math.PI,17000)];
 for(let i=0;i<100;i++)advanceRift(g,.01);
 assert.equal(g.riftWaves.length,3);
 for(const w of g.riftWaves){assert.equal(w.length,r.length);assert.equal(w.width,r.width);assert.equal(w.damage,r.damage);}
 for(let i=0;i<400;i++)advanceRift(g,.01);
 for(const e of g.enemies.slice(0,3))near(e.startHp-e.hp,abilityDamage(g,r.damage)*(1+7*.12));
 assert.equal(g.enemies[3].hp,17000);
 assert.deepEqual(cues,['rift_charge','rift_impact','rift_eruption']);assert.equal(g.riftWaves.length,0);
});

test('maximum Rift frequency allows two bounded overlapping volleys without truncating burns',()=>{
 const g=fixture(),cues=[],{advanceRift}=riftWith(cues);byId('rift').apply(g);maxCount(g,'rift_count');
 for(let i=0;i<100;i++)byId('rift_rate').apply(g,4.5);
 assert.equal(g.rift.interval,3);
 g.enemies=[{x:210,y:0,r:12,hp:1e9}];let peak=0;
 for(let i=0;i<1500;i++){advanceRift(g,.02);peak=Math.max(peak,g.riftWaves.length);assert.ok(g.riftWaves.length<=6);}
 assert.equal(peak,6);const impacts=cues.filter(x=>x==='rift_impact').length;
 assert.ok(impacts>=8);assert.ok(cues.filter(x=>x==='rift_eruption').length>=impacts-1);
});

test('renderers show the three charge directions but skip entirely offscreen fissures and tornadoes',()=>{
 let draws=0;const rotations=[];
 const ctx=new Proxy({},{get(_,key){return (...args)=>{draws++;if(key==='rotate')rotations.push(args[0]);};},set(){return true;}});
 const angles=[0,Math.PI/4,-Math.PI/4],g={player:{x:0,y:0},riftCast:{t:.2,angle:0,angles},riftWaves:angles.map(angle=>({x:5000,y:5000,angle,t:1,length:1200,width:180}))};
 drawRiftCharge(ctx,g,0);assert.deepEqual(rotations,angles);
 draws=0;const bounds={minX:-500,maxX:500,minY:-500,maxY:500};
 drawRiftWaves(ctx,g,2,bounds);drawRiftEruptions(ctx,g,2,bounds);assert.equal(draws,0);
 const drawStormcaller=runInNewContext(section('function drawStormcaller(','function advanceArcaneOrbs(')+';drawStormcaller');
 drawStormcaller(ctx,{stormcaller:{storms:[{x:5000,y:5000,age:1,flash:0}]}},bounds,0);assert.equal(draws,0);
 drawStormcaller(ctx,{stormcaller:{storms:[{x:0,y:0,age:1,flash:0}]}},bounds,0);assert.ok(draws>0);
});
