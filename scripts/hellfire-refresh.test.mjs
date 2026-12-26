import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {drawRiftWaves,drawRiftEruptions,drawRiftCharge} from '../public/rift-art.js';
import {drawRanger,rangerPose} from '../public/ranger-animation.js';
import {drawWarrior,warriorPose} from '../public/warrior-animation.js';
import {makeSpellBuffers,spellGain,previewCues} from '../public/ability-audio.js';
const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const page=readFileSync(new URL('../public/classes.html',import.meta.url),'utf8');
const section=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
const d2=(a,b,c,d)=>(a-c)**2+(b-d)**2;
test('Hellfire Rift hits once along the growing fissure, burns for seven pulses, ignores airborne enemies and emits bounded cues',()=>{
 const cues=[],enemy=(x,y=0,extra={})=>({x,y,r:10,hp:1000,...extra});
 const target=enemy(285,0,{hp:2000}),near=enemy(30),edge=enemy(240,54),outside=enemy(240,55),behind=enemy(-20),air=enemy(140,0,{airborne:true,hp:3000});
 const g={player:{x:0,y:0},rift:{interval:9,timer:0,length:300,width:44,damage:205},riftWaves:[],enemies:[target,near,edge,outside,behind,air],screenShake:0};
 const advance=runInNewContext(section('function riftTarget(','function drawRifts(')+';advanceRift',{d2,abilityDamage:(_g,d)=>d,enemyDamageFactor:()=>1,damageNumber(){},newParticle(){},killEnemy(){},playSpellSound:k=>cues.push(k)});
 for(let i=0;i<25;i++)advance(g,.01);assert.equal(target.hp,2000);assert.deepEqual(cues,['rift_charge']);
 for(let i=0;i<70;i++)advance(g,.01);
 assert.equal(target.hp,1795);assert.equal(near.hp,795);assert.equal(edge.hp,795);assert.equal(outside.hp,1000);assert.equal(behind.hp,1000);assert.equal(air.hp,3000);
 for(let i=0;i<400;i++)advance(g,.01);
 assert.ok(Math.abs(target.hp-(2000-205*(1+7*.12)))<1e-6);
 assert.equal(g.riftWaves.length,0);assert.deepEqual(cues,['rift_charge','rift_impact','rift_eruption']);assert.equal(g.screenShake,14);
});
function ctxMock(){let depth=0,draws=0;const colors=new Set();const c=new Proxy({},{get(_,k){if(k==='save')return()=>depth++;if(k==='restore')return()=>assert.ok(depth-->0);return(...args)=>{draws++;for(const a of args)if(typeof a==='number')assert.ok(Number.isFinite(a),String(k));};},set(_,k,v){if(k==='globalAlpha')assert.ok(Number.isFinite(v)&&v>=0&&v<=1);if(k==='fillStyle')colors.add(v);return true;}});return {c,colors,depth:()=>depth,draws:()=>draws};}
test('Rift has bounded layered effects at all quality levels and both maximum upgrades',()=>{
 const ctx=ctxMock();
 for(let quality=0;quality<=2;quality++)for(const angle of [0,Math.PI/4,Math.PI/2]){
  const g={player:{x:0,y:0},riftCast:{t:.20,angle},riftWaves:[{x:2,y:3,angle,length:1200,width:180,t:0}]};
  drawRiftCharge(ctx.c,g,quality);
  for(const t of [.01,.17,.32,.48,1.2,2.5,4.49]){g.riftWaves[0].t=t;const before=structuredClone(g);drawRiftWaves(ctx.c,g,quality);drawRiftEruptions(ctx.c,g,quality);assert.deepEqual(g,before);assert.equal(ctx.depth(),0);}
 }
 assert.ok(ctx.colors.has('#1c1318')&&ctx.colors.has('#ffe487'));assert.ok(ctx.draws()<100000);
 for(const code of [page,source])for(const fn of ['drawRiftWaves','drawRiftEruptions','drawRiftCharge'])assert.ok(code.includes(fn+'('));
});
test('Refreshed default rigs render idle, run, strike, and rift in eight directions with cached frames',()=>{
 const original=globalThis.OffscreenCanvas,created=[];
 globalThis.OffscreenCanvas=class {constructor(w,h){this.width=w;this.height=h;this.ctx=ctxMock();created.push(this);}getContext(){return this.ctx.c;}};
 try{
  const main=ctxMock();let t=0;
  for(const [draw,weaponId] of [[drawWarrior,'warrior_sword'],[drawRanger,'ranger_bow']]){
   for(let d=0;d<8;d++)for(const name of ['idle','run','attack','rift']){
    const p={x:0,y:0,hp:150,turn:d*Math.PI/4,weaponId,outfit:'default',invulnerable:0,hurtTimer:0,animationClock:1,gaitPhase:.33,moving:name==='run'};
    const g={time:t++,meleeRange:100,cleaveAngle:Math.PI*2/3};
    if(name==='attack')g.attackState={t:.15,duration:.36,angle:p.turn};
    if(name==='rift')g.riftCast={t:.31,angle:p.turn};
    const before=structuredClone({p,g});draw(main.c,p,g,null,t);assert.deepEqual({p,g},before);assert.equal(main.depth(),0);
    const count=created.length;draw(main.c,p,g,null,t);assert.equal(created.length,count,'cached identical frame');
   }
  }
  assert.ok(created.some(s=>s.ctx.colors.has('#bdc6ca')));assert.ok(created.some(s=>s.ctx.colors.has('#738554')));
  assert.ok(created.every(s=>s.width<=112&&s.height<=112&&s.ctx.depth()===0));
  const p={hp:100,turn:0,animationClock:0,moving:true};
  const g={time:1,rapidAttackPose:{startedAt:.97,duration:.12,angle:2}};
  assert.equal(rangerPose(p,g).name,'attack');assert.equal(rangerPose(p,g).angle,2);
  assert.equal(warriorPose(p,{riftCast:{t:.32,angle:1}}).name,'smash');
 }finally{if(original===undefined)delete globalThis.OffscreenCanvas;else globalThis.OffscreenCanvas=original;}
});
test('Rift charge, impact and rupture audio have distinct bounded envelopes',()=>{
 const ctx={sampleRate:12000,createBuffer(_c,n){const data=new Float32Array(n);return {getChannelData:()=>data};}};
 const buffs=makeSpellBuffers(ctx);assert.deepEqual(previewCues.rift.map(x=>x[1]),['rift_charge','rift_impact','rift_eruption']);
 for(const [_,kind] of previewCues.rift){const data=buffs[kind][0].getChannelData(0);assert.ok(data.some(x=>Math.abs(x)>.05));assert.ok(data.every(x=>Number.isFinite(x)&&Math.abs(x)<=1));assert.ok(spellGain(kind)<=.4);}
 assert.equal(buffs.rift_charge[0].getChannelData(0).length<buffs.rift_impact[0].getChannelData(0).length,true);
});
