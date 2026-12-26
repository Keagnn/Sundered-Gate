import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {ARROW_RAIN_VFX,arrowRainImpactTime,drawArrowRainGround,drawArrowRainFlight,drawArrowRainLaunch} from '../public/arrow-rain-art.js';
import {makeSpellBuffers,spellGain,previewCues} from '../public/ability-audio.js';
import {rangerPose} from '../public/ranger-animation.js';
const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8'),page=readFileSync(new URL('../public/classes.html',import.meta.url),'utf8');
const enemy=(x,y=0,extra={})=>({x,y,r:10,hp:1000,...extra});
function setup(enemies){
 const cues=[],kills=[],g={time:0,player:{x:0,y:0},enemies,arrowrain:{interval:8,timer:0,radius:105,damage:24.7},rainZones:[]};
 const advance=runInNewContext(game.slice(game.indexOf('function advanceArrowRain('),game.indexOf('function rainVisible('))+';advanceArrowRain',{
  ARROW_RAIN_VFX,arrowRainImpactTime,d2:(x,y,a,b)=>(x-a)**2+(y-b)**2,abilityDamage:(g,d)=>d*(g.factor??1),enemyDamageFactor:e=>e.kind==='shield'?.55:1,
  damageNumber(){},newParticle(){},killEnemy:e=>kills.push(e),playSpellSound:k=>cues.push(k)
 });
 const tick=dt=>{g.time+=dt;advance(g,dt);};
 return {g,tick,cues,kills};
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
test('damage lands in exactly four original pulses, no audio per enemy, and cooldown and scaling are unchanged',()=>{
 const a=enemy(150),edge=enemy(265),outside=enemy(266),air=enemy(150,0,{airborne:true}),shield=enemy(154,0,{kind:'shield'});
 const {g,tick,cues}=setup([a,edge,outside,air,shield]);
 // Ensure target selection resolves the intended cluster (airborne still counted in acquisition as before).
 g.enemies=[a,shield];tick(.01);
 assert.equal(g.rainZones[0].x,150);assert.equal(g.rainZones[0].ox,0);assert.equal(g.arrowrain.timer,8);
 g.enemies.push(edge,outside,air);g.factor=1.5;
 tick(.35001);assert.equal(a.hp,1000);assert.deepEqual(cues,['arrow_rain_launch','arrow_rain_fall']);
 tick(.19001);near(a.hp,1000-24.7*1.5);
 const z=g.rainZones[0];
 for(let i=1;i<4;i++){tick(.35);assert.equal(z.pulse,i+1);near(a.hp,1000-24.7*1.5*(i+1));}
 near(edge.hp,a.hp);near(shield.hp,1000-24.7*1.5*.55*4);assert.equal(outside.hp,1000);assert.equal(air.hp,1000);
 assert.deepEqual(cues,['arrow_rain_launch',...Array(4).fill('arrow_rain_fall')]);
 tick(.36);assert.equal(g.rainZones.length,0);assert.ok(g.arrowrain.timer>6);
});
test('no target means no sound, and a long update never stacks four sound events at once',()=>{
 const {g,tick,cues}=setup([enemy(400)]);tick(.1);assert.equal(g.rainZones.length,0);assert.deepEqual(cues,[]);
 g.enemies=Array.from({length:120},(_,i)=>enemy(100+Math.cos(i)*35,Math.sin(i)*35));g.arrowrain.timer=0;
 tick(1.7);assert.equal(g.rainZones[0].pulse,4);assert.equal(g.rainZones[0].soundPulse,4);
 assert.deepEqual(cues,['arrow_rain_launch','arrow_rain_fall']);assert.ok(g.enemies.every(e=>Math.abs(e.hp-901.2)<1e-7));
});
function ctx(){
 let depth=0,draws=0,ops=0;
 const c=new Proxy({},{get(_,k){if(k==='save')return()=>depth++;if(k==='restore')return()=>assert.ok(depth-->0);
  return(...args)=>{ops++;if(k==='drawImage')draws++;for(const arg of args)if(typeof arg==='number')assert.ok(Number.isFinite(arg),String(k));};},
  set(_,k,v){if(k==='globalAlpha')assert.ok(v>=0&&v<=1&&Number.isFinite(v));return true;}});
 return {c,depth:()=>depth,draws:()=>draws,ops:()=>ops};
}
test('visuals share one tiny cached sprite and bounded deterministic layouts, independent of radius and combat state',()=>{
 const original=globalThis.OffscreenCanvas,created=[];
 globalThis.OffscreenCanvas=class{constructor(w,h){this.width=w;this.height=h;this.context=ctx();created.push(this);}getContext(){return this.context.c;}};
 try{
  const testCtx=ctx();
  for(let i=0;i<240;i++){
   const z={x:1,y:3,ox:-90,oy:25,r:i%2?105:500,t:i%120/120*1.95,seed:.66},before=structuredClone(z),ops=testCtx.ops();
   drawArrowRainGround(testCtx.c,z,i%3);drawArrowRainLaunch(testCtx.c,z,i%3);drawArrowRainFlight(testCtx.c,z,i%3);
   assert.equal(testCtx.depth(),0);assert.deepEqual(z,before);assert.ok(testCtx.ops()-ops<1400);
  }
  assert.equal(created.length,1);assert.ok(created[0].width<=34&&created[0].height<=12);assert.ok(testCtx.draws()>100);
  const before=testCtx.draws();
  for(const t of [-.01,1.95,2.2]){const z={x:0,y:0,r:105,t};drawArrowRainGround(testCtx.c,z);drawArrowRainLaunch(testCtx.c,z);drawArrowRainFlight(testCtx.c,z);}
  assert.equal(testCtx.draws(),before);
 }finally{if(original===undefined)delete globalThis.OffscreenCanvas;else globalThis.OffscreenCanvas=original;}
});
test('Ranger release pose is cosmetic and does not interrupt existing attack state',()=>{
 const p={hp:100,turn:0,animationClock:0},rain={x:100,y:20,ox:0,oy:0,t:.06};
 assert.equal(rangerPose(p,{rainZones:[rain]}).name,'skill');
 assert.equal(rangerPose(p,{rainZones:[rain],attackState:{t:.1,duration:.4,angle:1}}).name,'attack');
 assert.equal(rangerPose(p,{rainZones:[{...rain,t:.5}]}).name,'idle');
});
test('distinct bow release and rushing arrow impacts use controlled audio and matching preview timings',()=>{
 const context={sampleRate:24000,createBuffer(_n,len){const data=new Float32Array(len);return{getChannelData:()=>data};}};
 const buffers=makeSpellBuffers(context),cues=previewCues.arrowrain;
 assert.deepEqual(cues[0],[.5,'arrow_rain_launch']);
 cues.slice(1).forEach(([at,kind],i)=>{assert.equal(kind,'arrow_rain_fall');near(at,.5+arrowRainImpactTime(i)-ARROW_RAIN_VFX.soundLead);});
 for(const kind of ['arrow_rain_launch','arrow_rain_fall']){
  const gain=spellGain(kind);assert.ok(gain<=.22);
  for(const b of buffers[kind]){
   const d=b.getChannelData(0),peak=d.reduce((n,v)=>Math.max(n,Math.abs(v)),0),rms=Math.sqrt(d.reduce((n,v)=>n+v*v,0)/d.length);
   assert.ok(d.every(Number.isFinite));assert.ok(peak>.15&&peak<=1);assert.ok(rms*gain>.006);assert.ok(Math.abs(d.at(-1))<.002);
  }
 }
 assert.match(game,/drawArrowRainGround\(ctx,z,renderQuality\)/);assert.match(game,/drawArrowRainFlight\(ctx,z,renderQuality\)/);
 assert.match(page,/drawArrowRainGround\(ctx,z\)/);assert.match(page,/hero\(\);drawArrowRainLaunch\(ctx,z\);drawArrowRainFlight\(ctx,z\)/);
});
