import test from 'node:test';
import assert from 'node:assert/strict';
import {createStormAudio,previewCues} from '../public/ability-audio.js';
test('storm assets decode once, cap voices, and stop immediately',async ()=>{
 const oldFetch=globalThis.fetch, fetched=[],sources=[],output={};
 globalThis.fetch=async url=>{fetched.push(url);return {ok:true,arrayBuffer:async()=>new ArrayBuffer(1)};};
 const ctx={state:'running',currentTime:0,decodeAudioData:async()=>({duration:1.8}),
  createBufferSource(){const s={playbackRate:{},connect(){},disconnect(){},start(){sources.push(this);},stop(){this.stopped=true;this.onended?.();}};return s;},
  createGain(){return {gain:{},connect(target){assert.equal(target,output);},disconnect(){}};}};
 try{
  const audio=createStormAudio(ctx,output);
  await Promise.all([audio.preload(),audio.preload()]);await audio.preload();
  assert.equal(fetched.length,2);
  audio.play('wind');audio.play('wind');audio.play('lightning');audio.play('lightning');
  assert.equal(sources.length,2);
  ctx.currentTime=.4;audio.play('lightning');ctx.currentTime=.8;audio.play('lightning');
  assert.equal(sources.length,3);
  audio.stop();assert.ok(sources.every(s=>s.stopped));
  audio.play('wind');assert.equal(sources.length,4);
 }finally{globalThis.fetch=oldFetch;}
});
test('all seven shared skill previews have timed audio cues',()=>{
 assert.deepEqual(Object.keys(previewCues).sort(),['aegis','arcane_orbs','arrowrain','energy_burst','firebolt','knockback','stormcaller'].sort());
 assert.ok(previewCues.stormcaller.some(([t,k])=>t===.35&&k==='lightning'));
 assert.ok(previewCues.stormcaller.some(([t,k])=>t===.35&&k==='wind'));
 for(const cues of Object.values(previewCues))for(const [t] of cues)assert.ok(t>=0&&t<3);
});
