import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {AEGIS_VFX,drawAegis,drawAegisGround} from '../public/aegis-art.js';
import {ENERGY_BURST_VFX,drawEnergyPulse} from '../public/energy-burst-art.js';
const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const section=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
function mockContext(){
 let depth=0,draws=0;const colors=new Set();
 const c=new Proxy({},{
  get(_,key){if(key==='save')return ()=>depth++;if(key==='restore')return ()=>{assert.ok(depth>0);depth--;};
   return (...args)=>{for(const arg of args)if(typeof arg==='number')assert.ok(Number.isFinite(arg),String(key));if(key==='drawImage')draws++;};},
  set(_,key,value){if(key==='globalAlpha')assert.ok(Number.isFinite(value)&&value>=0&&value<=1);if(key==='fillStyle'||key==='strokeStyle')colors.add(value);return true;}
 });
 return {c,colors,depth:()=>depth,draws:()=>draws};
}
test('Aegis and Energy Burst use bounded cached layers and leave combat state untouched',()=>{
 const original=globalThis.OffscreenCanvas,created=[];
 globalThis.OffscreenCanvas=class{constructor(w,h){this.width=w;this.height=h;this.ctx=mockContext();created.push(this);}getContext(){return this.ctx.c;}};
 try{
  const ctx=mockContext();
  for(let i=0;i<120;i++){
   const age=(i%60)/60*.4,phase=i%4;
   const g={time:i/60,player:{x:22,y:-15},aegis:{remaining:phase===3?0:1,capacity:35,hp:[35,16,1,0][phase],visualAge:age,flash:phase===1?.10:0,visualBreak:phase===3?.2:0}};
   const before=structuredClone(g);drawAegisGround(ctx.c,g);drawAegis(ctx.c,g);assert.deepEqual(g,before);
   const pulse={x:0,y:0,r:i%2?120:600,t:age},pBefore={...pulse};drawEnergyPulse(ctx.c,pulse);assert.deepEqual(pulse,pBefore);
   assert.equal(ctx.depth(),0);
  }
  assert.equal(created.length,6,'only three fixed layers are cached per skill');
  assert.ok(created.every(s=>s.width<=136&&s.height<=136&&s.ctx.depth()===0));
  assert.ok(ctx.draws()>120);
  const count=ctx.draws();drawEnergyPulse(ctx.c,{x:0,y:0,r:120,t:.45});drawAegis(ctx.c,{player:{x:0,y:0},aegis:{hp:0,remaining:0,visualBreak:0}});assert.equal(ctx.draws(),count);
 }finally{if(original===undefined)delete globalThis.OffscreenCanvas;else globalThis.OffscreenCanvas=original;}
});
test('Aegis keeps its original capacity, cooldown, expiry and damage absorption; visuals cannot extend protection',()=>{
 const cues=[],ctx=runInNewContext(section('function advanceAegis(','function riftTarget(')+';({advanceAegis,damagePlayer})',
  {AEGIS_VFX,aegisInterval:a=>a.interval,developerMode:false,devGod:false,playSpellSound:k=>cues.push(k),newParticle(){},playPlayerHurt(){}});
 const g={player:{x:0,y:0,hp:100},passives:{armor:0},aegis:{interval:7,duration:2,capacity:35,remaining:0,hp:0,timer:0,flash:0}};
 ctx.advanceAegis(g,.01);assert.equal(g.aegis.hp,35);assert.equal(g.aegis.remaining,2);assert.equal(g.aegis.timer,7);assert.equal(g.aegis.visualAge,0);
 ctx.damagePlayer(g,12);ctx.damagePlayer(g,7);assert.equal(g.player.hp,100);assert.equal(g.aegis.hp,16);assert.equal(g.aegis.flash,.18);
 ctx.damagePlayer(g,20);assert.equal(g.player.hp,96);assert.equal(g.aegis.hp,0);assert.equal(g.aegis.visualBreak,AEGIS_VFX.shatter);
 ctx.damagePlayer(g,5);assert.equal(g.player.hp,91,'shattering shield cannot block more damage');
 ctx.advanceAegis(g,.30);assert.equal(g.aegis.remaining,0);assert.ok(g.aegis.visualBreak>0);
 ctx.advanceAegis(g,.10);assert.equal(g.aegis.visualBreak,0);
 ctx.advanceAegis(g,7);assert.equal(g.aegis.hp,35);assert.equal(g.aegis.visualBreak,0);assert.deepEqual(cues,['aegis_cast','aegis_hit','aegis_break','aegis_cast']);
 ctx.advanceAegis(g,2);assert.equal(g.aegis.hp,0);assert.equal(g.aegis.remaining,0);
});
test('Energy Burst deals immediate unchanged damage and respects range and airborne immunity',()=>{
 const advance=runInNewContext(section('function advanceEnergyBurst(','function drawEnergyBurst(')+';advanceEnergyBurst',
  {abilityDamage:(g,d)=>d,enemyDamageFactor:()=>1,damageNumber(){},newParticle(){},killEnemy(){},combatAudio:null});
 const make=(x,airborne=false)=>({x,y:0,r:10,hp:100,airborne});
 const g={player:{x:0,y:0},energyBurst:{interval:6,timer:0,radius:120,damage:65},energyPulses:[],enemies:[make(60),make(130),make(131),make(50,true)]};
 advance(g,.01);assert.deepEqual(g.enemies.map(e=>e.hp),[35,35,100,100]);assert.equal(g.energyBurst.timer,6);assert.equal(g.energyPulses.length,1);
 assert.equal(g.energyPulses[0].r,120);assert.equal(g.energyPulses[0].t,0);
 advance(g,ENERGY_BURST_VFX.duration);assert.equal(g.energyPulses.length,0);assert.deepEqual(g.enemies.map(e=>e.hp),[35,35,100,100]);
});
test('Game and skill previews share the same renderers, including shield break demonstration',()=>{
 const page=readFileSync(new URL('../public/classes.html',import.meta.url),'utf8');
 for(const text of [source,page]){assert.match(text,/from '.\/aegis-art.js'/);assert.match(text,/from '.\/energy-burst-art.js'/);assert.match(text,/drawEnergyPulse\(ctx,/);assert.match(text,/drawAegisGround\(ctx,/);}
 assert.match(page,/visualBreak:t>=hit2/);assert.match(page,/drawAegisGround\(ctx,g\);hero\(\);drawAegis\(ctx,g\)/);
 assert.match(source,/drawEnergyBurst\(ctx,game\);\s*drawPlayerBuffAuras/);
});
