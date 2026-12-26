import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {KNOCKBACK_VFX,drawKnockbackGround,drawKnockbackWave} from '../public/knockback-art.js';
import {makeSpellBuffers,makeMaulBuffers,spellGain,previewCues} from '../public/ability-audio.js';
const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8'),page=readFileSync(new URL('../public/classes.html',import.meta.url),'utf8');
const getAdvance=()=>{
 const cues=[],killed=[],shakes=[];
 const advance=runInNewContext(game.slice(game.indexOf('function advanceKnockback('),game.indexOf('function drawKnockback('))+';advanceKnockback',{
  KNOCKBACK_VFX,abilityDamage:(g,n)=>n*(g.factor||1),damageNumber(){},killEnemy:e=>killed.push(e),newParticle:(...args)=>shakes.push(args),playSpellSound:kind=>cues.push(kind)
 });
 return {advance,cues,killed,shakes};
};
const enemy=(x,y=0,props={})=>({x,y,r:10,hp:1000,...props});
const fresh=enemies=>({player:{x:0,y:0,turn:0},enemies,knockback:{interval:5,timer:0,radius:115,force:85,damage:70,burst:null},screenShake:0});
test('knockback keeps original immediate damage, cooldown, edge reach, armor, pushes, and boss/dash resistance',()=>{
 const {advance,cues,killed}=getAdvance();
 const g=fresh([enemy(125),enemy(126),enemy(50,0,{airborne:true}),enemy(60,0,{boss:true}),enemy(45,0,{chargePhase:'dash'}),enemy(30,0,{kind:'shield'}),enemy(20,0,{kind:'armored'}),enemy(10,0,{hp:5})]);
 advance(g,.01);
 assert.deepEqual(g.enemies.map(e=>e.hp),[930,1000,1000,930,930,961.5,947.5,-65]);
 assert.deepEqual(g.enemies.map(e=>e.x),[210,126,50,81.25,87.5,115,105,10]);
 assert.equal(g.knockback.timer,5);assert.equal(g.knockback.burst.r,115);assert.equal(g.knockback.burst.impacts.length,6);assert.equal(killed.length,1);
 assert.deepEqual(cues,['knockback_wave']);assert.equal(g.screenShake,5);
 advance(g,.3);assert.equal(g.knockback.burst.t,.3);assert.equal(g.enemies[0].hp,930);
 advance(g,.33);assert.equal(g.knockback.burst,null);assert.ok(g.knockback.timer>4);
});
test('no enemies means no sound or effect; dense crowds cap sampled impact art without dropping damage',()=>{
 const {advance,cues}=getAdvance(),g=fresh([enemy(500)]);
 advance(g,.01);assert.equal(g.knockback.timer,.15);assert.equal(g.knockback.burst,null);assert.equal(cues.length,0);
 g.knockback.timer=0;g.knockback.radius=500;g.knockback.force=400;g.factor=2;
 g.enemies=Array.from({length:250},(_,i)=>enemy(Math.cos(i)*200,Math.sin(i)*200));
 advance(g,.01);assert.equal(g.knockback.burst.impacts.length,KNOCKBACK_VFX.maxImpacts);
 assert.ok(g.enemies.every(e=>e.hp===860));assert.deepEqual(cues,['knockback_wave']);
});
function context(){
 let depth=0,draws=0,ops=0;const colors=new Set();
 const c=new Proxy({},{
  get(_,k){if(k==='save')return()=>depth++;if(k==='restore')return()=>assert.ok(depth-->0);
   return(...args)=>{ops++;if(k==='drawImage')draws++;for(const a of args)if(typeof a==='number')assert.ok(Number.isFinite(a),String(k));};},
  set(_,k,v){if(k==='globalAlpha')assert.ok(v>=0&&v<=1&&Number.isFinite(v));if(k==='fillStyle'||k==='strokeStyle')colors.add(v);return true;}
 });
 return {c,colors,draws:()=>draws,depth:()=>depth,ops:()=>ops};
}
test('four fixed cached layers, bounded debris and hit streaks, all quality levels and radii, no combat-state changes',()=>{
 const created=[],original=globalThis.OffscreenCanvas;
 globalThis.OffscreenCanvas=class{constructor(w,h){this.width=w;this.height=h;this.ctx=context();created.push(this);}getContext(){return this.ctx.c;}};
 try{
  const ctx=context();
  for(let i=0;i<180;i++){
   const b={x:33,y:20,r:i%2?115:500,t:(i%60)/60*.61,impacts:Array.from({length:35},(_,j)=>({x:j,y:j,r:13,angle:j,push:400}))};
   const before=structuredClone(b),ops=ctx.ops();drawKnockbackGround(ctx.c,b,i%3);drawKnockbackWave(ctx.c,b,i%3);
   assert.deepEqual(b,before);assert.equal(ctx.depth(),0);assert.ok(ctx.ops()-ops<530,'bounded draw work independent of enemy count or damage radius');
  }
  assert.equal(created.length,4);assert.ok(created.every(s=>s.width===144&&s.height===144&&s.ctx.depth()===0));
  assert.ok(ctx.draws()>180);
  const draws=ctx.draws();for(const t of [-.2,.62,1]){drawKnockbackGround(ctx.c,{x:0,y:0,r:115,t});drawKnockbackWave(ctx.c,{x:0,y:0,r:115,t});}assert.equal(ctx.draws(),draws);
 }finally{if(original===undefined)delete globalThis.OffscreenCanvas;else globalThis.OffscreenCanvas=original;}
});
test('dedicated physical impact has bounded peak, audible initial pressure and decaying tail, shared with preview',()=>{
 const ctx={sampleRate:24000,createBuffer(_n,len){const data=new Float32Array(len);return{getChannelData:()=>data};}};
 const buffers=makeSpellBuffers(ctx),maul=makeMaulBuffers(ctx);
 assert.deepEqual(previewCues.knockback,[[.8,'knockback_wave']]);
 assert.equal(spellGain('knockback_wave'),.29);
 const rms=d=>Math.sqrt(d.reduce((n,v)=>n+v*v,0)/d.length);
 for(const b of buffers.knockback_wave){
  const d=b.getChannelData(0),peak=d.reduce((n,v)=>Math.max(n,Math.abs(v)),0);
  assert.equal(d.length,Math.ceil(.58*ctx.sampleRate));assert.ok(d.every(Number.isFinite));assert.ok(peak>.35&&peak<=1);
  assert.ok(rms(d.subarray(0,2400))*.29>.025);assert.ok(rms(d.subarray(9600))<rms(d.subarray(0,2400))*.4);assert.ok(Math.abs(d.at(-1))<.001);
  assert.notEqual(d.length,maul[0].getChannelData(0).length);
 }
 assert.match(game,/playSpellSound\('knockback_wave'\)/);
 assert.match(game,/drawKnockbackGround\(ctx,game.knockback\?\.burst,renderQuality\)/);
 assert.match(page,/drawKnockbackGround\(ctx,burst\)/);assert.match(page,/hero\(\);drawKnockbackWave\(ctx,burst\)/);
});
