import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {GRASP,createGrasp,advanceGrasp,graspTarget,graspRooted} from '../public/grasp-of-the-dead.js';
import {drawGraspGround,drawGraspVines,drawGraspBindBack,drawGraspBind} from '../public/grasp-art.js';
import {ORB_SPEC,recordOrbUpgrade,orbUpgradeText,createArcaneOrbs} from '../public/arcane-orbs.js';
import {ARCANE_ECHO_UPGRADE} from '../public/arcane-echo.js';
import {MAX_SKELETONS} from '../public/necromancer-combat.js';
import {sharedAbilities,meetsAbilityRequirement,availableAbilityIds} from '../public/ability-catalog.js';
import {makeSpellBuffers,spellGain,previewCues} from '../public/ability-audio.js';
const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const page=readFileSync(new URL('../public/classes.html',import.meta.url),'utf8');
const make=(x,y,props={})=>({x,y,r:10,hp:200,...props});
test('Grasp prefers a cluster, roots living ordinary enemies once, respects boss/airborne immunity and recasts only after cooldown',()=>{
 const isolated=make(-35,0),near=make(170,0),other=make(180,12),elite=make(185,18,{elite:true}),boss=make(210,0,{boss:true}),mini=make(205,-12,{miniBoss:true}),guardian=make(190,-30,{guardian:true}),airborne=make(175,5,{airborne:true}),dead=make(175,0,{hp:0}),far=make(900,0);
 const g={time:0,player:{x:0,y:0},enemies:[isolated,near,other,elite,boss,mini,guardian,airborne,dead,far],grasp:createGrasp()},cues=[];
 const hit=(e,d)=>{e.hp-=d;},step=dt=>{g.time+=dt;advanceGrasp(g,dt,hit,k=>cues.push(k));};
 assert.ok([near,other,elite,boss,mini,guardian].includes(graspTarget(g,90)));
 step(.01);assert.equal(g.grasp.timer,8);assert.equal(g.grasp.cast.t,0);assert.deepEqual(cues,['grasp_gather']);
 step(.2);assert.equal(near.hp,200);step(.16);
 for(const e of [near,other,elite,boss,mini,guardian])assert.equal(e.hp,115);
 for(const e of [near,other,elite])assert.equal(graspRooted(g,e),true);
 for(const e of [boss,mini,guardian,airborne,isolated,far,dead])assert.equal(graspRooted(g,e),false);
 assert.equal(airborne.hp,200);assert.equal(isolated.hp,200);
 const newcomer=make(g.grasp.cast.x,g.grasp.cast.y);g.enemies.push(newcomer);
 step(.4);assert.equal(near.hp,115);assert.equal(newcomer.hp,200);
 step(1.11);assert.equal(graspRooted(g,near),false);assert.deepEqual(cues,['grasp_gather','grasp_rise','grasp_release']);
 step(.4);assert.equal(g.grasp.cast,null);
 step(1);assert.equal(g.grasp.cast,null);step(6);assert.ok(g.grasp.cast);
 assert.equal(cues.filter(k=>k==='grasp_rise').length,1);
});
test('No target means no cast or wasted full cooldown; target range and movement binding remain bounded',()=>{
 const g={time:0,player:{x:0,y:0},enemies:[make(900,0)],grasp:createGrasp()};let hits=0,cues=0;
 advanceGrasp(g,.01,()=>hits++,()=>cues++);assert.equal(g.grasp.timer,.25);assert.equal(g.grasp.cast,null);assert.equal(hits,0);assert.equal(cues,0);
 assert.match(game,/if\(rooted\)\{e\.steerVX=e\.steerVY=e\.moveVX=e\.moveVY=0/);
 assert.match(game,/if\(e\.kind==='charger'&&!rooted\)/);assert.match(game,/rooted&&e\.kind==='cinder_hound'/);
 assert.match(game,/const locked=e=>graspRooted\(g,e\)/);
 assert.match(game,/if\(g\.grasp\)g\.grasp\.cast=null/);
});
test('Actual enemy movement loop freezes ordinary enemies and dashes but still permits stationary ranged attacks',()=>{
 const p={x:0,y:0,r:15,invulnerable:1},g={player:p,time:1,wave:8,hostileShots:[],enemies:[]};
 const makeRooted=(kind,x)=>make(x,0,{kind,graspRootUntil:2,speed:120,spin:0,flash:0,moveVX:70,steerVX:70});
 const walker=makeRooted('infernal',100),charger=makeRooted('charger',135),hound=makeRooted('cinder_hound',160),caster=makeRooted('celestial',190);
 Object.assign(charger,{chargePhase:'dash',chargeRemaining:120,chargeAngle:0});Object.assign(hound,{ashAttack:{t:0}});Object.assign(caster,{windup:.05,rangedCooldown:3});
 g.enemies=[walker,charger,hound,caster];
 const loop=game.slice(game.indexOf('const enemyFrameDt=dt;'),game.indexOf('// Resolve residual overlaps'));
 const ctx={g,p,dt:.1,graspRooted,skeletonAggro:()=>null,isAshenEnemy:e=>e==='cinder_hound',advanceAshenMelee:()=>{throw Error('rooted hound dash should not advance');},BELLKEEPER:'bellkeeper',SAINT_KIND:'hollow_saint',crowd:new Map(),crowdIndex:new Map(),cellSize:112,clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),random:(a,b)=>(a+b)/2,graveMistSpeed:()=>1};
 runInNewContext('{'+loop+'}',ctx);
 assert.deepEqual(g.enemies.map(e=>e.x),[100,135,160,190]);assert.ok(g.enemies.every(e=>e.moveVX===0&&e.steerVX===0));assert.equal(g.hostileShots.length,1);assert.equal(charger.chargeRemaining,120);assert.equal(hound.ashAttack.t,0);
 g.time=2.01;g.enemies=[walker];runInNewContext('{'+loop+'}',ctx);assert.ok(walker.x<100,'ordinary movement resumes when the root expires');
});
test('Grasp has an account level-thirteen gate, costs 275 gold, works on all classes and has four capped upgrade paths',()=>{
 const a=sharedAbilities.find(s=>s.id==='grasp_of_the_dead');assert.equal(a.cost,275);assert.equal(a.requiredLevel,13);
 assert.equal(meetsAbilityRequirement(a,{classXp:{warrior:5000,necromancer:2999}}),false);
 assert.equal(meetsAbilityRequirement(a,{classXp:{necromancer:3000}}),true);
 for(const w of ['warrior_sword','ranger_bow','sorcerer_staff','necromancer_scepter']){
  assert.ok(availableAbilityIds([a.id],w).includes(a.id));assert.ok(!availableAbilityIds([],w).includes(a.id));
 }
 const code=game.slice(game.indexOf('const rarities='),game.indexOf('function resetGame()'));
 const cards=runInNewContext(code+';upgrades',{GRASP,createGrasp,ARCANE_ECHO_UPGRADE,MAX_SKELETONS,ORB_SPEC,recordOrbUpgrade,orbUpgradeText,createArcaneOrbs});
 const skill=cards.find(c=>c.id===a.id),g={};skill.apply(g);assert.deepEqual(g.grasp,createGrasp());assert.equal(skill.eligible(g),false);
 const paths=cards.filter(c=>c.abilityId===a.id);assert.equal(paths.length,4);
 for(const card of paths){
  const before=card.passiveValue(g);assert.ok(card.eligible(g));assert.doesNotMatch(card.detail(1,g),/NaN|undefined/);card.apply(g,1);assert.notEqual(card.passiveValue(g),before);
  for(let i=0;i<100&&card.eligible(g);i++)card.apply(g,500);
  assert.equal(card.eligible(g),false);
 }
 assert.equal(g.grasp.damage,1e9);assert.equal(g.grasp.radius,GRASP.maxRadius);assert.equal(g.grasp.duration,GRASP.maxDuration);assert.equal(g.grasp.interval,GRASP.minInterval);
 assert.ok(GRASP.minInterval>GRASP.maxDuration+GRASP.windup);
});
test('Grasp renders all phases and quality levels with bounded sprite cache, no combat-state mutation',()=>{
 const original=globalThis.OffscreenCanvas,created=[];
 function ctx(){let depth=0;return new Proxy({}, {get(_,k){if(k==='save')return()=>depth++;if(k==='restore')return()=>assert.ok(depth-->0);if(k==='depth')return depth;return(...args)=>{for(const a of args)if(typeof a==='number')assert.ok(Number.isFinite(a),String(k));};},set(_,k,v){if(k==='globalAlpha')assert.ok(Number.isFinite(v)&&v>=0&&v<=1);return true;}});}
 globalThis.OffscreenCanvas=class{constructor(w,h){this.width=w;this.height=h;this.c=ctx();created.push(this);}getContext(){return this.c;}};
 try{
  const c=ctx();
  for(let i=0;i<150;i++){
   const a={x:20,y:25,r:i%2?90:380,t:i/60,duration:1.5},e=make(30,40,{graspRootUntil:2,graspRootDuration:1.5}),before=structuredClone(a),enemy=structuredClone(e);
   drawGraspGround(c,a);drawGraspVines(c,a,i%3);drawGraspBindBack(c,e,i/60);drawGraspBind(c,e,i/60);assert.equal(c.depth,0);assert.deepEqual(a,before);assert.deepEqual(e,enemy);
  }
  assert.ok(created.length>3&&created.length<=25);assert.ok(created.every(s=>s.c.depth===0&&s.width<=144&&s.height<=144));
 }finally{if(original===undefined)delete globalThis.OffscreenCanvas;else globalThis.OffscreenCanvas=original;}
});
test('Three unique, safe audio cues are shared and match preview animation',()=>{
 const rate=24000,b=makeSpellBuffers({sampleRate:rate,createBuffer(_n,len){const data=new Float32Array(len);return {getChannelData:()=>data};}});
 for(const k of ['grasp_gather','grasp_rise','grasp_release']){
  assert.equal(b[k].length,3);assert.ok(spellGain(k)<=.25);
  for(const buffer of b[k]){const d=buffer.getChannelData(0);assert.ok(d.every(v=>Number.isFinite(v)&&Math.abs(v)<=1));assert.ok(d.some(v=>Math.abs(v)>.1));assert.ok(Math.abs(d.at(-1))<.001);}
 }
 assert.deepEqual(previewCues.grasp_of_the_dead,[[.5,'grasp_gather'],[.86,'grasp_rise'],[2.36,'grasp_release']]);
 for(const name of ['drawGraspGround','drawGraspVines','drawGraspBindBack','drawGraspBind']){assert.match(page,new RegExp(name+'\\(ctx,'));assert.match(game,new RegExp(name+'\\(ctx,'));}
});

test('Vines render behind and in front of the enemy instead of detached hands',()=>{
 assert.doesNotMatch(game,/drawGraspHands|skeletal hands erupt/i);
 assert.doesNotMatch(page,/drawGraspHands/);
 assert.match(game,/drawGraspBindBack\(ctx,e,game.time\);\s*if\(e.archon\)/);
 assert.match(page,/drawGraspBindBack\(ctx,e,t\);drawEnemy\(ctx,e,now\/1000\);drawGraspBind\(ctx,e,t\)/);
});
