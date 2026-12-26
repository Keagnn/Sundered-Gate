import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {FIREBALL_VFX,drawFireball,drawFireballBurst,drawFireballLaunch,drawFireballGather,drawFireballBurn,addFireballBurst} from '../public/fireball-art.js';
import {makeSpellBuffers,spellGain,previewCues} from '../public/ability-audio.js';
const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const part=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
test('fireball art renders every phase without mutating the projectile or burst',()=>{
 const c=new Proxy({}, {get(){return ()=>{};},set(){return true;}});
 const b={x:0,y:0,r:95,t:0,angle:.75},p={x:0,y:0,r:15};
 for(let i=0;i<32;i++){
  const q=i/31,frame={...b,t:q*FIREBALL_VFX.duration},before={...frame};
  drawFireball(c,frame,q);drawFireballBurst(c,frame);drawFireballLaunch(c,{...frame,t:q*.24});drawFireballGather(c,p,b.angle,q);drawFireballBurn(c,p,q);assert.deepEqual(frame,before);
 }
 const g={fireBursts:[]};for(let i=0;i<100;i++)addFireballBurst(g,i,0,95);
 assert.equal(g.fireBursts.length,FIREBALL_VFX.cap);
});
test('fireball ignition is cosmetic and does not delay, change damage, or consume a basic shot',()=>{
 const g={player:{x:0,y:0},firebolt:{timer:.3,interval:6,radius:95,damage:85},bullets:[],enemies:[{x:120,y:0,hp:100}],projectileFired:0,projectilePeak:0},cues=[];
 const advance=runInNewContext(part('function advanceFireball(','// Six half-second ticks')+';advanceFireball',{FIREBALL_VFX,d2:(x,y,a,b)=>(x-a)**2+(y-b)**2,rangerAim:()=>0,acquireProjectile:()=>({}),abilityDamage:(g,d)=>d,playSpellSound:k=>cues.push(k)});
 advance(g,.1);assert.equal(g.bullets.length,0);assert.equal(g.firebolt.warmAngle,0);
 advance(g,.21);assert.equal(g.bullets.length,1);assert.equal(g.firebolt.timer,6);assert.equal(g.bullets[0].damage,85);
 assert.equal(g.bullets[0].fireRadius,95);assert.equal(g.bullets[0].r,7);assert.equal(g.bullets[0].life,320/340);assert.equal(g.bullets[0].vx,340);
 assert.equal(g.fireLaunch.angle,0);assert.deepEqual(cues,['fire']);
 assert.match(source,/g\.firebolt=\{interval:6,timer:0,radius:95,damage:85\}/);
 assert.match(source,/e\.fireBurnTicks=6/);
});
test('fireball has a distinct impact cue, bounded audio level and shared preview timing',()=>{
 const buffers=makeSpellBuffers({sampleRate:8000,createBuffer(_channels,n){const d=new Float32Array(n);return {getChannelData:()=>d};}});
 assert.equal(buffers.fire.length,3);assert.equal(buffers.fire_impact.length,3);
 for(const b of [...buffers.fire,...buffers.fire_impact]){const d=b.getChannelData(0);assert.ok(d.some(v=>Math.abs(v)>.1));assert.ok(d.every(v=>Number.isFinite(v)&&Math.abs(v)<=1));}
 assert.ok(spellGain('fire_impact')<=spellGain('impact'));assert.deepEqual(previewCues.firebolt,[[.4,'fire'],[1.05,'fire_impact']]);
 const page=readFileSync(new URL('../public/classes.html',import.meta.url),'utf8');assert.match(page,/drawFireballBurst\(ctx,\{x:150/);
});
