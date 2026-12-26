import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {gameDependencies} from './game-test-context.mjs';

const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const part=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
const catalog=classId=>runInNewContext(part('const rarities=','function resetGame()')+';({upgrades,eligibleUpgrades,rollPassiveRarity})',gameDependencies(classId));
const state=()=>({player:{x:0,y:0},passives:{},basicAttackDamage:38,arrowCount:1,arrowPierce:2,meleeRange:340,projectilePool:[],bullets:[],projectileFired:0,projectilePeak:0,projectileBlocked:0,sunshotUnlocked:false,sunshotCharge:0,runAbilities:new Set(),runPassiveIds:new Set(),unlockedAbilities:[]});
const card=catalog('ranger').upgrades.find(u=>u.id==='sunshot');
function runtime(){
 const cues=[];
 const context={ranged:true,ranger:true,necromancer:false,sorcerer:false,ARROW_SPEED:460,basicProjectileCapacity:()=>16,basicAttackSound:(g,play)=>play(),playBowAttack:()=>cues.push('bow'),playSpellSound:k=>cues.push(k)};
 return {...runInNewContext(part('function acquireProjectile(','function advanceFireball(')+';({resolveBasicAttack,recycleProjectile,acquireProjectile})',context),context,cues};
}
test('Sunshot is a rare, single-purchase Ranger-only run passive',()=>{
 const g=state(),ranger=catalog('ranger');
 assert.equal(card.fixedRarity,'Rare');assert.equal(card.unlockOnly,true);
 assert.equal(ranger.rollPassiveRarity(card,g).name,'Rare');
 assert.ok(ranger.eligibleUpgrades(g).some(u=>u.id===card.id));
 for(const classId of ['warrior','sorcerer','necromancer'])assert.ok(!catalog(classId).eligibleUpgrades(g).some(u=>u.id===card.id));
 g.runPassiveIds=new Set(['a','b','c']);assert.ok(!ranger.eligibleUpgrades(g).some(u=>u.id===card.id));
 g.runPassiveIds.clear();card.apply(g);assert.ok(!ranger.eligibleUpgrades(g).some(u=>u.id===card.id));
 assert.match(source,/sunshotUnlocked:false,sunshotCharge:0/);
});
test('every fourth released basic volley empowers only the center arrow and preserves pierce and caps',()=>{
 const g=state(),r=runtime();
 const volley=()=>{r.resolveBasicAttack(g,0);const b=g.bullets.splice(0);for(const p of b)r.recycleProjectile(g,p);return b.map(p=>[p.sunshot,p.damage,p.remaining]);};
 for(let i=0;i<5;i++)assert.deepEqual(volley(),[[false,38,2]]);
 assert.equal(g.sunshotCharge,0);card.apply(g);
 for(let i=0;i<3;i++)assert.deepEqual(volley(),[[false,38,2]]);
 g.bullets=Array(16).fill({});r.resolveBasicAttack(g,0);assert.equal(g.sunshotCharge,3);
 g.bullets=[];g.arrowCount=5;g.basicAttackDamage=100;g.arrowPierce=16;
 assert.deepEqual(volley(),[[true,200,16],...Array(4).fill([false,100,16])]);
 assert.deepEqual(volley(),Array(5).fill([false,100,16]));
 assert.equal(r.cues.filter(k=>k==='sunshot_release').length,1);
 assert.equal(r.cues.filter(k=>k==='bow').length,9);
 const pooled=r.acquireProjectile(g);assert.equal(pooled.sunshot,false);
});
test('Sunshot damage remains basic-attack damage, respects hit order, and does not create splash',()=>{
 const first={x:20,y:0,r:8,hp:500},second={x:40,y:0,r:8,hp:500},near={x:20,y:40,r:8,hp:500};
 const g={enemies:[first,second,near],bullets:[{x:0,y:0,vx:460,vy:0,r:4,life:1,remaining:2,hit:new Set(),damage:200,sunshot:true}]};
 const particles=[],cues=[];
 const step=runInNewContext('function step(g,dt){'+part('  const bulletGrid=new Map()','  for(const shot of g.hostileShots)')+'};step',{
  sorcerer:false,necromancer:false,d2:(x,y,a,b)=>(x-a)**2+(y-b)**2,enemyDamageFactor:()=>.75,damageNumber(){},newParticle:(...args)=>particles.push(args),killEnemy(){},recycleProjectile(){},playSpellSound:k=>cues.push(k)
 });
 step(g,.1);assert.equal(first.hp,350);assert.equal(second.hp,350);assert.equal(near.hp,500);assert.equal(g.bullets.length,0);assert.equal(particles.length,2);assert.deepEqual(cues,['sunshot_impact']);
});
test('glowing arrow uses a single cached pixel sprite, and its pool flag cannot carry to abilities',()=>{
 const fills=[];
 const paint=runInNewContext(part('function paintSunshot(','function projectileSprite(')+';paintSunshot');
 paint({fillRect:(...args)=>fills.push(args)});
 assert.ok(fills.length>=10);assert.ok(fills.length<25);
 for(const [x,y,w,h] of fills)assert.ok(x>=-24&&y>=-24&&x+w<=24&&y+h<=24);
 assert.match(source,/else if\(kind==='sunshot'\)paintSunshot\(c\)/);
 assert.match(source,/effectSprite\('projectile:'\+kind,48/);
 assert.match(source,/b\.sunshot=false;return b/);
});
