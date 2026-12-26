import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {drawFuryGround,drawFurySurge,drawFuryArmor} from '../public/titan-art.js';
import {drawRanger,rangerPose} from '../public/ranger-animation.js';
import {drawWarrior,warriorPose} from '../public/warrior-animation.js';
import {makeSpellBuffers,spellGain,previewCues} from '../public/ability-audio.js';
const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const page=readFileSync(new URL('../public/classes.html',import.meta.url),'utf8');
const section=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
const d2=(a,b,c,d)=>(a-c)**2+(b-d)**2;
test('Fury does not activate on airborne or invulnerable enemies',()=>{
 const cues=[],g={player:{x:0,y:0},meleeRange:100,rift:{remaining:0,interval:7,timer:0,duration:5,reach:.5,bonusTimer:0},enemies:[{x:30,y:0,r:10,hp:100,airborne:true},{x:40,y:0,r:10,hp:100,shellClosed:true}],screenShake:0};
 const advance=runInNewContext(section('function advanceRift(','function drawRifts(')+';advanceRift',{ranged:false,d2,newParticle(){},playSpellSound:k=>cues.push(k)});
 advance(g,.1);assert.equal(g.rift.remaining,0);assert.deepEqual(cues,[]);
 g.enemies[0].airborne=false;advance(g,.2);assert.equal(g.rift.remaining,5);assert.deepEqual(cues,['fury_start']);
});
function ctxMock(){let depth=0,draws=0;const colors=new Set();const c=new Proxy({},{get(_,k){if(k==='save')return()=>depth++;if(k==='restore')return()=>assert.ok(depth-->0);return(...args)=>{draws++;for(const a of args)if(typeof a==='number')assert.ok(Number.isFinite(a),String(k));};},set(_,k,v){if(k==='globalAlpha')assert.ok(Number.isFinite(v)&&v>=0&&v<=1);if(k==='fillStyle')colors.add(v);return true;}});return {c,colors,depth:()=>depth,draws:()=>draws};}
test('Fury visual accents stay bounded and never mutate combat state',()=>{
 const ctx=ctxMock();
 for(let quality=0;quality<=2;quality++)for(const age of [0,.1,.35,3,11]){
  const g={player:{x:0,y:0},rift:{remaining:12-age,age}};const before=structuredClone(g);
  drawFuryGround(ctx.c,g,quality);drawFurySurge(ctx.c,g,quality);drawFuryArmor(ctx.c,g,quality);assert.deepEqual(g,before);assert.equal(ctx.depth(),0);
 }
 assert.ok(ctx.draws()<2500);assert.ok(ctx.colors.has('#ff9c43')&&ctx.colors.has('#ffd394'));
 for(const code of [page,source])for(const fn of ['drawFuryGround','drawFurySurge','drawFuryArmor'])assert.ok(code.includes(fn+'('));
});
test('Refreshed default rigs render idle, run, strike, and Fury in eight directions with cached frames',()=>{
 const original=globalThis.OffscreenCanvas,created=[];
 globalThis.OffscreenCanvas=class {constructor(w,h){this.width=w;this.height=h;this.ctx=ctxMock();created.push(this);}getContext(){return this.ctx.c;}};
 try{
  const main=ctxMock();let t=0;
  for(const [draw,weaponId] of [[drawWarrior,'warrior_sword'],[drawRanger,'ranger_bow']]){
   for(let d=0;d<8;d++)for(const name of ['idle','run','attack','rift']){
    const p={x:0,y:0,hp:150,turn:d*Math.PI/4,weaponId,outfit:'default',invulnerable:0,hurtTimer:0,animationClock:1,gaitPhase:.33,moving:name==='run'};
    const g={time:t++,meleeRange:100,cleaveAngle:Math.PI*2/3};
    if(name==='attack')g.attackState={t:.15,duration:.36,angle:p.turn};
    if(name==='rift'){g.rift={remaining:5,reach:.5,arc:Math.PI/3};g.attackState={t:.15,duration:.36,angle:p.turn};}
    const before=structuredClone({p,g});draw(main.c,p,g,null,t);assert.deepEqual({p,g},before);assert.equal(main.depth(),0);
    const count=created.length;draw(main.c,p,g,null,t);assert.equal(created.length,count,'cached identical frame');
   }
  }
  assert.ok(created.some(s=>s.ctx.colors.has('#bdc6ca')));assert.ok(created.some(s=>s.ctx.colors.has('#738554')));
  assert.ok(created.every(s=>s.width<=112&&s.height<=112&&s.ctx.depth()===0));
  const p={hp:100,turn:0,animationClock:0,moving:true};
  const g={time:1,rapidAttackPose:{startedAt:.97,duration:.12,angle:2}};
  assert.equal(rangerPose(p,g).name,'attack');assert.equal(rangerPose(p,g).angle,2);
  assert.equal(warriorPose(p,{rift:{remaining:5}}).name,'run');
  assert.equal(warriorPose(p,{rift:{remaining:5,age:.1}}).name,'fury');
  assert.equal(warriorPose(p,{rift:{remaining:5,age:.5}}).name,'run');
  assert.equal(warriorPose(p,{rift:{remaining:5,age:.1},attackState:{t:.1,duration:.36,angle:0}}).name,'attack');
 }finally{if(original===undefined)delete globalThis.OffscreenCanvas;else globalThis.OffscreenCanvas=original;}
});
test('Fury start, hit and end have distinct bounded audio envelopes',()=>{
 const ctx={sampleRate:12000,createBuffer(_c,n){const data=new Float32Array(n);return {getChannelData:()=>data};}};
 const buffs=makeSpellBuffers(ctx);assert.deepEqual(previewCues.rift.map(x=>x[1]),['fury_start','fury_hit','fury_hit','fury_hit','fury_end']);
 for(const [_,kind] of previewCues.rift){const data=buffs[kind][0].getChannelData(0);assert.ok(data.some(x=>Math.abs(x)>.05));assert.ok(data.every(x=>Number.isFinite(x)&&Math.abs(x)<=1));assert.ok(spellGain(kind)<=.32);}
 assert.ok(buffs.fury_start[0].getChannelData(0).length>buffs.fury_hit[0].getChannelData(0).length);
});
