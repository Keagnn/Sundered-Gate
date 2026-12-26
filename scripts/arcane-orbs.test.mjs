import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {GRASP,createGrasp} from '../public/grasp-of-the-dead.js';
import {ARCANE_ECHO_UPGRADE} from '../public/arcane-echo.js';
import {MAX_SKELETONS} from '../public/necromancer-combat.js';
import {ORB_SPEC,createArcaneOrbs,orbStage,recordOrbUpgrade,orbUpgradeText,tickArcaneOrbs} from '../public/arcane-orbs.js';
import {drawArcaneOrbField,previewArcaneOrbs} from '../public/orb-art.js';
import {abilities,availableAbilityIds,meetsAbilityRequirement} from '../public/ability-catalog.js';
import {makeSpellBuffers,spellGain,previewCues} from '../public/ability-audio.js';
function setup(ranks=0){
 const g={time:0,player:{x:0,y:0},enemies:[],arcaneOrbs:createArcaneOrbs()},o=g.arcaneOrbs,cues=[];
 o.ranks=ranks;
 const tick=(dt=.001)=>{g.time+=dt;tickArcaneOrbs(g,dt,(e,base)=>{e.hp-=base;},c=>cues.push(c));};
 const target=(x=76,y=0,r=8)=>({x,y,r,hp:1000});
 return {g,o,tick,target,cues};
}
test('level 10 gate is authoritative and existing unlocks stay usable cross-class',()=>{
 const a=abilities.find(a=>a.id==='arcane_orbs');
 assert.equal(a.requiredLevel,10);assert.equal(a.cost,300);
 assert.equal(meetsAbilityRequirement(a,{classXp:{sorcerer:2249}}),false);
 assert.equal(meetsAbilityRequirement(a,{classXp:{sorcerer:2250}}),true);
 assert.ok(availableAbilityIds([a.id],'warrior_sword','warrior').includes(a.id));
});
test('base orbit is stronger, hits only in contact, and has per-enemy immunity',()=>{
 const {g,o,tick,target,cues}=setup();
 assert.equal(o.damage,32);assert.equal(o.speed,2.4);assert.equal(o.count,2);assert.equal(o.hitRadius,16);
 const e=target(),outside=target(76,28),air=target();air.airborne=true;
 g.enemies=[e,outside,air];tick();
 assert.equal(e.hp,968);assert.equal(outside.hp,1000);assert.equal(air.hp,1000);assert.deepEqual(cues,['orb_contact']);
 o.scan=0;tick();assert.equal(e.hp,968);
});
test('three upgrades unlock a nova on every third contact, without consuming the orb',()=>{
 const {g,o,tick,target}=setup();
 for(let i=0;i<3;i++){if(i===2)assert.match(orbUpgradeText(g),/Unlocks Unstable/);recordOrbUpgrade(g);}
 assert.equal(orbStage(o),2);
 const a=target(76,0),b=target(76,4),c=target(76,-4),splash=target(114,0),air=target(110,0);air.airborne=true;
 g.enemies=[a,b,c,splash,air];tick();
 assert.equal(o.hitCount,3);assert.equal(o.recharge[0],0);
 assert.ok(Math.abs(splash.hp-(1000-32*.65))<1e-8);assert.equal(air.hp,1000);
 assert.equal(o.blasts.filter(b=>b.stage===2).length,1);
});
test('six upgrades unlock contact detonation and one-second recharge',()=>{
 const {g,o,tick,target,cues}=setup(5);
 assert.match(orbUpgradeText(g),/Unlocks Arcane Singularity/);recordOrbUpgrade(g);assert.equal(orbStage(o),3);
 const e=target(),splash=target(140,0),outside=target(190,0),air=target(140,0);air.airborne=true;
 g.enemies=[e,splash,outside,air];tick();
 assert.equal(e.hp,920);assert.equal(splash.hp,952);assert.equal(outside.hp,1000);assert.equal(air.hp,1000);
 assert.equal(o.recharge[0],g.time+1);assert.deepEqual(cues,['orb_singularity']);
 o.scan=0;g.time=.8;o.angle=-o.speed*.001;g.enemies=[target()];tick();assert.equal(g.enemies[0].hp,1000);
 o.scan=0;g.time=1.01;o.angle=-o.speed*.001;tick();assert.equal(g.enemies[0].hp,920);
 for(let i=0;i<10;i++)recordOrbUpgrade(g);assert.equal(o.ranks,6);
});
test('expansion grows contact radius; high-count crowd and sound work stay bounded',()=>{
 const {g,o,tick,target,cues}=setup();
 o.hitRadius=40;const wide=target(76,35);g.enemies=[wide];tick();assert.equal(wide.hp,968);
 o.count=ORB_SPEC.maxCount;o.ranks=6;g.enemies=Array.from({length:200},(_,i)=>target(Math.cos(i)*76,Math.sin(i)*76));
 for(let i=0;i<120;i++)tick(.08);
 assert.ok(o.blasts.length<=24);assert.ok(cues.length<=25);assert.equal(o.recharge.length,6);
});
test('shop uses shared animated artwork, regeneration timing and finite audio buffers',()=>{
 const calls=[];const ctx=new Proxy({}, {get(t,k){if(k in t)return t[k];return (...args)=>calls.push([k,...args]);},set(t,k,v){t[k]=v;return true;}});
 for(const time of [.5,1.35,1.95,2.65,2.9]){
  drawArcaneOrbField(ctx,{player:{x:0,y:0},time,arcaneOrbs:previewArcaneOrbs(time)});
 }
 assert.ok(calls.some(c=>c[0]==='ellipse'));assert.equal(calls.filter(c=>c[0]==='save').length,calls.filter(c=>c[0]==='restore').length);
 assert.ok(previewArcaneOrbs(2.7).recharge[0]>2.7);assert.ok(previewArcaneOrbs(2.9).recharge[0]<2.9);
 const buffers=makeSpellBuffers({sampleRate:12000,createBuffer(_n,len){const data=new Float32Array(len);return {getChannelData:()=>data};}});
 for(const [,kind] of previewCues.arcane_orbs){assert.ok(spellGain(kind)<=.25);for(const b of buffers[kind]){const d=b.getChannelData(0);assert.ok(d.every(Number.isFinite));assert.ok(d.some(v=>Math.abs(v)>.1));assert.ok(Math.abs(d.at(-1))<.001);}}
 const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8'),shop=readFileSync(new URL('../public/classes.html',import.meta.url),'utf8');
 assert.match(game,/tickArcaneOrbs\(g,dt,\(e,base\)=>\{\s*const hit=abilityDamage\(g,base\)\*enemyDamageFactor\(e\)/);
 assert.match(game,/id:'arcane_orbs_expansion'/);assert.match(shop,/drawArcaneOrbField\(ctx,g\)/);
});

test('all four real upgrade cards contribute one evolution rank, including high-rarity picks',()=>{
 const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const code=game.slice(game.indexOf('const rarities='),game.indexOf('function resetGame()'));
 const cards=runInNewContext(code+';upgrades',{GRASP,createGrasp,ARCANE_ECHO_UPGRADE,MAX_SKELETONS,ORB_SPEC,recordOrbUpgrade,orbUpgradeText,createArcaneOrbs});
 const g={};cards.find(c=>c.id==='arcane_orbs').apply(g);
 const paths=cards.filter(c=>c.abilityId==='arcane_orbs');assert.equal(paths.length,4);
 for(const card of paths){const before=card.passiveValue(g);assert.ok(card.eligible(g));assert.doesNotMatch(card.detail(4.5,g),/NaN|undefined/);card.apply(g,4.5);assert.ok(card.passiveValue(g)>before);}
 assert.equal(g.arcaneOrbs.ranks,4);assert.equal(orbStage(g.arcaneOrbs),2);
 const card=paths.find(c=>c.id==='arcane_orbs_count');card.apply(g);card.apply(g);assert.equal(orbStage(g.arcaneOrbs),3);
 for(const path of paths){for(let i=0;i<100&&path.eligible(g);i++)path.apply(g,500);assert.equal(path.eligible(g),false);}
 assert.equal(g.arcaneOrbs.count,6);assert.equal(g.arcaneOrbs.hitRadius,40);assert.equal(g.arcaneOrbs.ranks,6);
});
