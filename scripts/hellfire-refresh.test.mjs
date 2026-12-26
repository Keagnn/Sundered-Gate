import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {TITAN_TIMING,titanProgress,drawTitanCharge,drawTitanTrail,drawTitanBlade} from '../public/titan-art.js';
import {drawRanger,rangerPose} from '../public/ranger-animation.js';
import {drawWarrior,warriorPose} from '../public/warrior-animation.js';
import {makeSpellBuffers,spellGain,previewCues} from '../public/ability-audio.js';
const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const page=readFileSync(new URL('../public/classes.html',import.meta.url),'utf8');
const section=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
const d2=(a,b,c,d)=>(a-c)**2+(b-d)**2;
test('Titan’s Wrath has a readable pre-swing, strikes each target only once, and respects arc, reach and boss immunity',()=>{
 const cues=[],enemy=(angle,dist=200,extra={})=>({x:Math.cos(angle)*dist,y:Math.sin(angle)*dist,r:10,hp:1000,...extra});
 const target=enemy(0,260,{hp:2000}),early=enemy(-1.2),late=enemy(1.2),edge=enemy(0,290),outside=enemy(0,291),behind=enemy(Math.PI),air=enemy(.3,160,{airborne:true,hp:3000}),shield=enemy(.5,180,{shellClosed:true});
 const g={player:{x:0,y:0},rift:{count:1,interval:9,timer:0,reach:280,arc:200,damage:300},titanSweeps:[],enemies:[target,early,late,edge,outside,behind,air,shield],screenShake:0};
 const advance=runInNewContext(section('function riftTarget(','function drawRifts(')+';advanceRift',{TITAN_TIMING,titanProgress,d2,abilityDamage:(_g,d)=>d,enemyDamageFactor:()=>1,damageNumber(){},newParticle(){},killEnemy(){},playSpellSound:k=>cues.push(k)});
 for(let i=0;i<40;i++)advance(g,.01);assert.equal(target.hp,2000);assert.deepEqual(cues,['titan_charge']);
 for(let i=0;i<8;i++)advance(g,.01);assert.equal(early.hp,700);assert.equal(late.hp,1000);
 for(let i=0;i<25;i++)advance(g,.01);assert.equal(target.hp,1700);assert.equal(late.hp,700);assert.equal(edge.hp,700);
 for(const e of [outside,behind,shield])assert.equal(e.hp,1000);assert.equal(air.hp,3000);
 for(let i=0;i<160;i++)advance(g,.01);assert.equal(early.hp,700);assert.equal(target.hp,1700);
 assert.equal(g.titanSweeps.length,0);assert.deepEqual(cues,['titan_charge','titan_sweep','titan_impact']);assert.equal(g.screenShake,15);
});
function ctxMock(){let depth=0,draws=0;const colors=new Set();const c=new Proxy({},{get(_,k){if(k==='save')return()=>depth++;if(k==='restore')return()=>assert.ok(depth-->0);return(...args)=>{draws++;for(const a of args)if(typeof a==='number')assert.ok(Number.isFinite(a),String(k));};},set(_,k,v){if(k==='globalAlpha')assert.ok(Number.isFinite(v)&&v>=0&&v<=1);if(k==='fillStyle')colors.add(v);return true;}});return {c,colors,depth:()=>depth,draws:()=>draws};}
test('Titan spectral blade and trail are bounded at all quality levels and maximum upgrades',()=>{
 const ctx=ctxMock();
 for(let quality=0;quality<=2;quality++)for(const angle of [0,Math.PI/4,Math.PI/2]){
  const g={player:{x:0,y:0},rift:{reach:1000,arc:360},riftCast:{t:.20,angle},titanSweeps:[{x:2,y:3,angle,dir:1,reach:1000,arc:360,age:0}]};
  drawTitanCharge(ctx.c,g,quality);
  for(const age of [.01,.12,.27,.36,.59]){g.titanSweeps[0].age=age;const before=structuredClone(g);drawTitanTrail(ctx.c,g,quality);drawTitanBlade(ctx.c,g,quality);assert.deepEqual(g,before);assert.equal(ctx.depth(),0);}
 }
 assert.ok(ctx.colors.has('#ff694e')&&ctx.colors.has('#ffe5a7'));assert.ok(ctx.draws()<50000);
 for(const code of [page,source])for(const fn of ['drawTitanCharge','drawTitanTrail','drawTitanBlade'])assert.ok(code.includes(fn+'('));
});
test('Refreshed default rigs render idle, run, strike, and Titan’s Wrath in eight directions with cached frames',()=>{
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
  assert.equal(warriorPose(p,{riftCast:{t:.32,angle:1}}).name,'titan');
 }finally{if(original===undefined)delete globalThis.OffscreenCanvas;else globalThis.OffscreenCanvas=original;}
});
test('Titan charge, spectral sweep and impact have distinct bounded audio envelopes',()=>{
 const ctx={sampleRate:12000,createBuffer(_c,n){const data=new Float32Array(n);return {getChannelData:()=>data};}};
 const buffs=makeSpellBuffers(ctx);assert.deepEqual(previewCues.rift.map(x=>x[1]),['titan_charge','titan_sweep','titan_impact']);
 for(const [_,kind] of previewCues.rift){const data=buffs[kind][0].getChannelData(0);assert.ok(data.some(x=>Math.abs(x)>.05));assert.ok(data.every(x=>Number.isFinite(x)&&Math.abs(x)<=1));assert.ok(spellGain(kind)<=.32);}
 assert.ok(buffs.titan_charge[0].getChannelData(0).length>buffs.titan_impact[0].getChannelData(0).length);
});
