import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SHRAPNEL,createShrapnel,advanceShrapnel,drawShrapnelTrap} from '../public/shrapnel-trap.js';
import {drawVoidArrow,drawBlackHole} from '../public/void-art.js';
import {sharedAbilities,availableAbilityIds,normalizeSkillUnlocks,meetsAbilityRequirement} from '../public/ability-catalog.js';
import {makeSpellBuffers,spellGain,previewCues} from '../public/ability-audio.js';
const gameCode=readFileSync(new URL('../public/game.js',import.meta.url),'utf8'),page=readFileSync(new URL('../public/classes.html',import.meta.url),'utf8');
test('Replacement is unlocked at Ranger 12 and migrates previous purchases without duplicates',()=>{
 const spec=sharedAbilities.find(a=>a.id==='shrapnel_trap');
 assert.equal(spec.requiredLevel,12);assert.equal(spec.cost,275);
 assert.equal(meetsAbilityRequirement(spec,{classXp:{ranger:2749}}),false);
 assert.equal(meetsAbilityRequirement(spec,{classXp:{ranger:2750}}),true);
 assert.deepEqual(normalizeSkillUnlocks(['energy_burst','shrapnel_trap']),['shrapnel_trap']);
 for(const id of ['ranger','warrior','sorcerer','necromancer'])assert.ok(availableAbilityIds(['energy_burst'],id).includes('shrapnel_trap'));
});
test('Trap selects a nearby live target, arms before damage, hits each enemy once and ignores airborne enemies',()=>{
 const make=(x,y=0,airborne=false)=>({x,y,r:10,hp:200,airborne});
 const target=make(160),edge=make(160,115),outside=make(160,116),air=make(75,0,true),far=make(550);
 const g={player:{x:0,y:0},shrapnel:createShrapnel(),enemies:[target,edge,outside,air,far]},cues=[];
 const step=dt=>advanceShrapnel(g,dt,(e,d)=>{e.hp-=d;},k=>cues.push(k));
 step(1); // A big step may cross the fuse; test normal timings separately.
 assert.deepEqual(g.enemies.map(e=>e.hp),[120,120,200,200,200]);
 assert.deepEqual(cues,['trap_throw','trap_arm','trap_blast']);
 step(.3);assert.equal(g.shrapnel.casts.length,0);assert.equal(target.hp,120);
 g.shrapnel.timer=0;step(.01);assert.equal(target.hp,120);step(.38);assert.equal(target.hp,120);step(.24);assert.equal(target.hp,40);
 assert.equal(g.shrapnel.casts.length,1);
});
test('Trap does not fire without a target; both effects render at all quality levels with finite bounded drawing',()=>{
 const g={player:{x:0,y:0},shrapnel:createShrapnel(),enemies:[{x:500,y:0,hp:100,r:10}]};
 advanceShrapnel(g,2,()=>assert.fail('hit'),()=>assert.fail('cue'));assert.equal(g.shrapnel.casts.length,0);
 let depth=0,count=0;const gradient={addColorStop(){}},c=new Proxy({},{get(_,k){
  if(k==='save')return()=>depth++;if(k==='restore')return()=>assert.ok(depth-->0);
  if(k==='createRadialGradient')return()=>gradient;
  return(...args)=>{count++;for(const v of args)if(typeof v==='number')assert.ok(Number.isFinite(v));};
 },set(_,k,v){if(k==='globalAlpha')assert.ok(v>=0&&v<=1);return true;}});
 const old=globalThis.OffscreenCanvas;let cache=0;globalThis.OffscreenCanvas=class{constructor(){cache++;}getContext(){return c;}};
 try{for(let quality=0;quality<=2;quality++)for(let i=0;i<70;i++){
  const t=i/60,z={ox:-100,oy:0,x:100,y:0,r:105,t};const before={...z};
  drawShrapnelTrap(c,z,quality);drawVoidArrow(c,0,0,0,t,quality);drawBlackHole(c,0,0,125,i/30,2.4,quality);assert.deepEqual(z,before);assert.equal(depth,0);
 }assert.equal(cache,1);assert.ok(count<230000);}finally{if(old===undefined)delete globalThis.OffscreenCanvas;else globalThis.OffscreenCanvas=old;}
});
test('New audio cues use distinct bounded sounds for each phase and game/shop share renderers',()=>{
 const ctx={sampleRate:12000,createBuffer(_channels,n){const data=new Float32Array(n);return {getChannelData:()=>data};}};
 const buffers=makeSpellBuffers(ctx);
 for(const id of ['void_arrow','shrapnel_trap'])for(const [time,kind] of previewCues[id]){
  assert.ok(time>=0&&time<3);assert.ok(spellGain(kind)<=.3);assert.equal(buffers[kind].length,3);
  const data=buffers[kind][0].getChannelData(0);assert.ok(data.some(x=>Math.abs(x)>.03));assert.ok(data.every(x=>Number.isFinite(x)&&Math.abs(x)<=1));
 }
 for(const code of [gameCode,page]){assert.match(code,/drawShrapnelTrap\(ctx,/);assert.match(code,/drawVoidArrow\(ctx,/);assert.match(code,/drawBlackHole\(ctx,/);}
 assert.match(gameCode,/hole\.collapseCue=true;playSpellSound\('void_collapse'\)/);
});
