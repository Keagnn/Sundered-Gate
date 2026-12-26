import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ironWardenFamiliar as spec} from '../public/familiar-catalog.js';
import {createFamiliar,advanceFamiliar,familiarCollectsDrop} from '../public/familiar-motion.js';
const fresh=()=>({familiar:createFamiliar(),player:{x:0,y:0,speed:210,turn:0},drops:[],enemies:[],level:1,guardianArena:null});
const loot=(type,x,y=0)=>({type,x,y,r:7,value:3});
const enemy=(x,y=0,props={})=>({x,y,r:12,hp:100,...props});
const tick=(g,seconds,onHit=()=>{})=>{for(let i=0;i<Math.ceil(seconds/.02);i++){advanceFamiliar(g,.02,onHit);for(const d of g.drops)if(familiarCollectsDrop(g.familiar,d))d.collected=true;}};
test('the mini Warden retains the original reward ID and 3% boss chest drop',()=>{
 assert.equal(spec.id,'familiar_ashwing');assert.equal(spec.dropChance,.03);
 const server=readFileSync(new URL('../server/accounts.mjs',import.meta.url),'utf8');
 assert.match(server,/const odds=\{guardian:spec\.dropChance\}/);
 assert.match(server,/run.mapId==='ashen-wastes'\?900:840/);
});
test('familiar follows the player and picks up XP and gold but not weapons or chests',()=>{
 const g=fresh();g.drops=[loot('gold',100),loot('xp',-100),loot('weapon',100),loot('chest',-100),loot('gold',500)];
 tick(g,2);
 assert.equal(g.drops[0].collected,true);assert.equal(g.drops[1].collected,true);
 assert.ok(!g.drops[2].collected&&!g.drops[3].collected&&!g.drops[4].collected);
 assert.equal(familiarCollectsDrop(g.familiar,g.drops[0]),false); // reward cannot be credited twice
 g.player.x=200;tick(g,1.4);assert.ok(Math.hypot(g.familiar.x-g.player.x,g.familiar.y-g.player.y)>55);assert.ok(Math.hypot(g.familiar.x-g.player.x,g.familiar.y-g.player.y)<97);
});
test('familiar collects loot without damaging or targeting enemies',()=>{
 const g=fresh();g.drops=[loot('xp',150)];g.enemies=[enemy(50),enemy(100)];
 let hits=0;tick(g,2,()=>hits++);
 assert.equal(hits,0);assert.ok(g.enemies.every(e=>e.hp===100));
 assert.ok(g.drops[0].collected);
});
test('familiar stays nearby at high movement speed, and repositions without phantom attacks on arena entry',()=>{
 const g=fresh();g.player.speed=650;
 for(let i=0;i<180;i++){g.player.x+=13;advanceFamiliar(g,.02,()=>{});}
 assert.ok(Math.abs(g.player.x-g.familiar.x)<155);
 const e=enemy(1000);g.enemies=[e];g.guardianArena={};g.player.x=0;g.player.y=245;
 let hits=0;advanceFamiliar(g,.02,()=>hits++);
 assert.equal(hits,0);assert.ok(Math.abs(g.familiar.x)<100);assert.ok(Math.abs(g.familiar.y-245)<100);
});
test('loot shares the player reward path, and no legacy bleed attack remains',()=>{
 const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 assert.match(game,/if\(\(drop\.magnetized\?Math\.hypot\(drop\.x-p\.x,drop\.y-p\.y\):dist\)<p\.r\+drop\.r\+5\|\|\(!drop\.magnetized&&familiarCollectsDrop\(g\.familiar,drop\)\)\)/);
 assert.match(game,/goldPickedUp\+=drop\.value/);assert.match(game,/g\.xp\+=gained/);
 assert.doesNotMatch(game,/ashwingBleed|rollFamiliar\(/);
});

test('mini boss art renders cached directional walk and idle poses without mutating pet state',async()=>{
 const saved=globalThis.OffscreenCanvas;
 let created=0,composites=0;
 const ctx=()=>new Proxy({}, {get(_t,k){return k==='drawImage'?()=>{composites++;}:()=>{};},set(){return true;}});
 globalThis.OffscreenCanvas=class{constructor(w,h){this.width=w;this.height=h;created++;}getContext(){return ctx();}};
 try{
  const {drawFamiliarSprite}=await import('../public/familiar-art.js');
  for(const state of [{facing:0,clock:0},{facing:Math.PI,clock:.24,moving:true},{facing:0,clock:.48}]){
   const pet={...createFamiliar(),...state},before={...pet};
   drawFamiliarSprite(ctx(),pet);const count=created;
   drawFamiliarSprite(ctx(),pet);assert.equal(created,count);
   assert.deepEqual(pet,before);
  }
  assert.ok(composites>6);assert.ok(created<50);
 }finally{if(saved===undefined)delete globalThis.OffscreenCanvas;else globalThis.OffscreenCanvas=saved;}
});

test('dedicated familiar playtest equips the pet, seeds real rewards and enemies, and disables player attacks and saves',async()=>{
 const {runInNewContext}=await import('node:vm');
 const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const code=source.slice(source.indexOf('function seedFamiliarTestLoot('),source.indexOf('function installDeveloperPanel('));
 const g=fresh();g.passives={xp:10};g.gold=999;
 const prepare=runInNewContext(code+';prepareFamiliarPlaytest',{createFamiliar,spawnEnemy:()=>g.enemies.push({hp:100,maxHp:100,r:14})});
 prepare(g);
 assert.ok(g.familiar);assert.equal(g.gold,0);assert.equal(g.fireTimer,Infinity);assert.equal(g.spawnTimer,Infinity);
 assert.equal(g.drops.filter(d=>d.type==='xp').length,3);assert.equal(g.drops.filter(d=>d.type==='gold').length,3);
 assert.equal(g.enemies.length,3);assert.ok(g.enemies.every(e=>e.hp===55));
 assert.match(source,/const developerMode=wardenTest\|\|familiarTest\|\|/);
 assert.match(source,/const ready=developerMode\|\|await initProgress\(\)/);
 assert.match(source,/if\(developerMode\)\{startingRun=false;return;\}/);
});

test('ignores enemies and returns to following when loot is out of reach',()=>{
 const g=fresh(),e=enemy(190);g.enemies=[e];g.drops=[loot('gold',spec.leash+20)];
 let hits=0;tick(g,2,()=>hits++);
 assert.equal(hits,0);assert.equal(e.hp,100);assert.ok(!g.drops[0].collected);
 assert.ok(Math.hypot(g.familiar.x,g.familiar.y)>55&&Math.hypot(g.familiar.x,g.familiar.y)<105);
 g.drops.push(loot('xp',-130),loot('gold',30,145));tick(g,4,()=>hits++);
 assert.ok(g.drops.slice(1).every(d=>d.collected));assert.equal(e.hp,100);
});
test('companion trails with space, accelerates gradually, and turns rather than instantly mirroring the player',()=>{
 const g=fresh();tick(g,1.2);
 const initial=Math.hypot(g.familiar.x,g.familiar.y);
 assert.ok(initial>=55&&initial<=95);
 const x=g.familiar.x;g.player.x+=4.2;advanceFamiliar(g,.02,()=>{});
 assert.ok(Math.abs(g.familiar.x-x)<4.2,'companion does not instantly mirror a running player');
 for(let i=0;i<90;i++){g.player.x+=4.2;advanceFamiliar(g,.02,()=>{});}
 const heading=g.familiar.followHeading,vx=g.familiar.vx;g.player.turn=Math.PI;g.player.x-=4.2;advanceFamiliar(g,.02,()=>{});
 assert.ok(Math.abs(g.familiar.followHeading-heading)<.2,'heading turns gradually');
 assert.ok(Math.abs(g.familiar.vx-vx)<100,'velocity eases through a direction reversal');
 assert.ok(Math.hypot(g.player.x-g.familiar.x,g.player.y-g.familiar.y)>55);
});
test('familiar art never selects attack poses',async()=>{
 const {familiarAnimationPose}=await import('../public/familiar-art.js');
 const f={...createFamiliar(),facing:0,attackRemaining:.2};
 const {key,pose}=familiarAnimationPose(f);
 assert.ok(key.includes(':idle:'));assert.ok(!pose.tell&&!pose.impact);
});
