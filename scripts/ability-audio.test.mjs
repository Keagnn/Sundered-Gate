import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createStormAudio,previewCues} from '../public/ability-audio.js';
test('storm assets decode once, cap voices, and stop immediately',async ()=>{
 const oldFetch=globalThis.fetch, fetched=[],sources=[],gains=[],output={};
 globalThis.fetch=async url=>{fetched.push(url);return {ok:true,arrayBuffer:async()=>new ArrayBuffer(1)};};
 const ctx={state:'running',currentTime:0,decodeAudioData:async()=>({duration:1.8}),
  createBufferSource(){const s={playbackRate:{},connect(){},disconnect(){},start(){sources.push(this);},stop(){this.stopped=true;this.onended?.();}};return s;},
  createGain(){const g={gain:{},connect(target){assert.equal(target,output);},disconnect(){}};gains.push(g);return g;}};
 try{
  const audio=createStormAudio(ctx,output);
  await Promise.all([audio.preload(),audio.preload()]);await audio.preload();
  assert.equal(fetched.length,2);
  audio.play('wind');audio.play('wind');audio.play('lightning');audio.play('lightning');
  assert.equal(sources.length,2);
  assert.deepEqual(gains.map(g=>g.gain.value),[.28,.32]);
  ctx.currentTime=.4;audio.play('lightning');ctx.currentTime=.8;audio.play('lightning');
  assert.equal(sources.length,2,'staggered lightning cannot stack');
  sources[1].onended();ctx.currentTime=1.2;audio.play('lightning');assert.equal(sources.length,2,'cooldown still applies after end');
  ctx.currentTime=1.9;audio.play('lightning');assert.equal(sources.length,3);
  audio.stop();assert.ok(sources[0].stopped&&sources[2].stopped);
  audio.play('wind');assert.equal(sources.length,4);
 }finally{globalThis.fetch=oldFetch;}
});
test('all seven shared skill previews have timed audio cues',()=>{
 assert.deepEqual(Object.keys(previewCues).sort(),['aegis','arcane_orbs','arrowrain','energy_burst','firebolt','knockback','stormcaller'].sort());
 assert.ok(previewCues.stormcaller.some(([t,k])=>t===.35&&k==='lightning'));
 assert.ok(previewCues.stormcaller.some(([t,k])=>t===.35&&k==='wind'));
 for(const cues of Object.values(previewCues))for(const [t] of cues)assert.ok(t>=0&&t<3);
});

test('one and three tornadoes emit identical audio while keeping all visual flashes',()=>{
 const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const fn=source.slice(source.indexOf('function advanceStormcaller('),source.indexOf('function drawStormcaller('));
 function simulate(count){
  const cues=[],g={time:0,player:{x:0,y:0},enemies:[],stormcaller:{count,damage:25,interval:8,timer:0,storms:[]}};
  const math=Object.create(Math);math.random=()=>.5;
  const advance=runInNewContext(fn+';advanceStormcaller',{Math:math,stormAudio:{play:(kind,gain)=>cues.push([kind,gain])}});
  let maxFlashes=0;
  for(let i=0;i<100;i++){g.time+=.05;advance(g,.05);maxFlashes=Math.max(maxFlashes,g.stormcaller.storms.filter(t=>t.flash>0).length);}
  return {cues,maxFlashes};
 }
 const one=simulate(1),three=simulate(3);
 assert.deepEqual(three.cues,one.cues);
 assert.ok(one.cues.some(([kind])=>kind==='wind')&&one.cues.some(([kind])=>kind==='lightning'));
 assert.equal(one.maxFlashes,1);assert.equal(three.maxFlashes,3);
});

test('Sorcerer staff shot is clearly audible without the sharpness of the legacy arcane chirp',async()=>{
 const {makeSpellBuffers,spellGain}=await import('../public/ability-audio.js');
 const buffers=makeSpellBuffers({sampleRate:24000,createBuffer(_n,len){const data=new Float32Array(len);return {getChannelData:()=>data};}});
 const measure=b=>{const d=b.getChannelData(0);let total=0,diff=0,peak=0;for(let i=0;i<d.length;i++){total+=d[i]**2;peak=Math.max(peak,Math.abs(d[i]));if(i)diff+=(d[i]-d[i-1])**2;}return {high:diff/total,peak,rms:Math.sqrt(total/d.length),tail:Math.abs(d.at(-1))};};
 for(let i=0;i<3;i++){
  const old=measure(buffers.arcane[i]),blast=measure(buffers.arcane_blast[i]),echo=measure(buffers.echo_cast[i]);
  assert.ok(blast.high<old.high*.5);assert.ok(echo.high<old.high*.5);
  assert.ok(blast.peak>.4&&blast.peak<=1);
  for(const [cue,metrics] of [['arcane_blast',blast],['echo_cast',echo]]){
   const rms=metrics.rms*spellGain(cue);
   assert.ok(rms>.032&&rms<.055,'staff release must remain audible but controlled');
   assert.ok(metrics.peak*spellGain(cue)<.21,'avoid harsh peaks');
  }
  assert.ok(blast.tail<.001&&echo.tail<.001);
 }
 assert.ok(spellGain('arcane_blast')<=.20);assert.ok(spellGain('echo_impact')<spellGain('impact'));
});
test('Sorcerer rapid attacks share a dedicated audio cooldown without limiting attack resolution',()=>{
 const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const fn=source.slice(source.indexOf('function basicAttackSound('),source.indexOf('// Melee acquisition'));
 const play=runInNewContext(fn+';basicAttackSound'),g={time:0,nextBasicAttackSound:0};let count=0;
 for(let i=0;i<100;i++){g.time=i*.02;play(g,()=>count++,.20);}
 assert.ok(count<=10&&count>=9);
 assert.match(source,/basicAttackSound\(g,\(\)=>playSpellSound\(echo\?'echo_cast':'arcane_blast'\),\.20\)/);
});
