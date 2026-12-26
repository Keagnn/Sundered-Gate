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
test('all shared spell skill previews have timed audio cues',()=>{
 assert.deepEqual(Object.keys(previewCues).sort(),['aegis','arcane_orbs','arrowrain','shrapnel_trap','firebolt','grasp_of_the_dead','knockback','stormcaller','rift','void_arrow'].sort());
 assert.ok(previewCues.stormcaller.some(([t,k])=>t===.35&&k==='lightning'));
 assert.ok(previewCues.stormcaller.some(([t,k])=>t===.35&&k==='wind'));
 for(const cues of Object.values(previewCues))for(const [t] of cues)assert.ok(t>=0&&t<3);
});

test('one and six tornadoes emit identical audio while keeping all visual flashes',()=>{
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
 const six=simulate(6);assert.deepEqual(six.cues,one.cues);assert.equal(six.maxFlashes,6);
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

test('Arcane Aegis uses a sustained shield-forming sound and quieter hit and break cues',async()=>{
 const {makeSpellBuffers,spellGain}=await import('../public/ability-audio.js');
 const rate=24000,buffers=makeSpellBuffers({sampleRate:rate,createBuffer(_n,len){const data=new Float32Array(len);return {getChannelData:()=>data};}});
 const rms=(d,start,end)=>{const from=Math.floor(start*rate),to=Math.floor(end*rate);let sum=0;for(let i=from;i<to;i++)sum+=d[i]**2;return Math.sqrt(sum/(to-from));};
 for(const [cue,duration] of [['aegis_cast',.65],['aegis_hit',.22],['aegis_break',.38]]){
  assert.equal(buffers[cue].length,3);
  for(const b of buffers[cue]){
   const d=b.getChannelData(0);assert.equal(d.length,Math.ceil(rate*duration));assert.equal(Math.abs(d[0]),0);
   assert.ok(d.every(v=>Number.isFinite(v)&&Math.abs(v)<=1));assert.ok(Math.abs(d.at(-1))<.001);
   assert.ok(rms(d,0,duration)*spellGain(cue)>.008);
   if(cue==='aegis_cast'){
    assert.ok(rms(d,.10,.17)>rms(d,0,.04)*4,'shield grows instead of firing an immediate sharp transient');
    assert.ok(rms(d,0,duration)*spellGain(cue)>.035);
   }
  }
 }
 assert.ok(spellGain('aegis_hit')<spellGain('aegis_cast'));assert.ok(spellGain('aegis_break')<spellGain('aegis_cast'));
 assert.deepEqual(previewCues.aegis,[[.4,'aegis_cast'],[1.18,'aegis_hit'],[1.90,'aegis_break']]);
 const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 assert.match(game,/a\.hitSoundCooldown=\.24;playSpellSound\('aegis_hit'\)/);
 assert.match(game,/b\.timer=b\.interval;playSpellSound\('arcane'\)/,'Arcane Beam keeps its old cue');
});

test('Sunshot has two original, short, distinct sound banks with safe output levels',async()=>{
 const {makeSpellBuffers,spellGain}=await import('../public/ability-audio.js');
 const rate=24000,buffers=makeSpellBuffers({sampleRate:rate,createBuffer(_channels,len){const data=new Float32Array(len);return {getChannelData:()=>data};}});
 for(const [kind,duration] of [['sunshot_release',.24],['sunshot_impact',.29]]){
  assert.equal(buffers[kind].length,3);
  for(const b of buffers[kind]){
   const d=b.getChannelData(0);assert.equal(d.length,Math.ceil(rate*duration));
   assert.ok(d.every(x=>Number.isFinite(x)&&Math.abs(x)<=1));
   assert.equal(Math.abs(d[0]),0);assert.ok(Math.abs(d.at(-1))<.001);
   const rms=Math.sqrt(d.reduce((sum,x)=>sum+x*x,0)/d.length)*spellGain(kind);
   assert.ok(rms>.012&&rms<.07,'audible but not overpowering: '+rms);
   assert.ok(d.reduce((peak,x)=>Math.max(peak,Math.abs(x)),0)*spellGain(kind)<.19);
  }
 }
 assert.notDeepEqual(buffers.sunshot_release[0].getChannelData(0).slice(0,100),buffers.sunshot_impact[0].getChannelData(0).slice(0,100));
 assert.ok(spellGain('sunshot_impact')<spellGain('sunshot_release'));
});
test('Sunshot release and impact audio have independent non-stacking limits and share the spell voice budget',()=>{
 const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const code=source.slice(source.indexOf('let spellBuffers=null'),source.indexOf('let maulBuffers=null'));
 const played=[],nodes=[],ctx={state:'running',currentTime:0,createBufferSource(){return {connect(){},disconnect(){},start(){nodes.push(this);played.push(this.buffer);}};},createGain(){return {gain:{},connect(){},disconnect(){}};}};
 const bank=Object.fromEntries(['sunshot_release','sunshot_impact','arcane'].map(k=>[k,[k,k,k]]));
 const play=runInNewContext(code+';prepareSpellAudio(combatAudio);playSpellSound',{combatAudio:ctx,makeSpellBuffers:()=>bank,spellGain:()=>.15,effectOutput:()=>({})});
 for(let i=0;i<50;i++){ctx.currentTime=i*.005;play('sunshot_release');play('sunshot_impact');}
 assert.deepEqual(played,['sunshot_release','sunshot_impact']);
 nodes[0].onended();nodes[1].onended();
 ctx.currentTime=.28;play('sunshot_release');play('sunshot_impact');
 assert.deepEqual(played,['sunshot_release','sunshot_impact','sunshot_release']);
 ctx.currentTime=.33;play('sunshot_impact');assert.equal(played.at(-1),'sunshot_impact');
 for(let i=0;i<10;i++)play('arcane');
 assert.equal(played.filter(k=>k==='arcane').length,3,'the existing five-voice cap still applies');
});

test('Fury uses distinct generated PCM Foley and reserves an activation voice without stacking impacts',async()=>{
 const {makeFuryBuffers}=await import('../public/fury-samples.js');
 const mock={createBuffer(_n,len,rate){const data=new Float32Array(len);return {length:len,sampleRate:rate,getChannelData:()=>data};}};
 const bank=makeFuryBuffers(mock);
 for(const k of ['fury_start','fury_hit','fury_end']){
  const b=bank[k][0],data=b.getChannelData(0);
  assert.equal(b.sampleRate,22050);assert.ok(data.some(v=>Math.abs(v)>.1));assert.ok(data.every(v=>Number.isFinite(v)&&Math.abs(v)<=1));
  assert.equal(data[0],0);assert.equal(data.at(-1),0);
 }
 assert.ok(bank.fury_start[0].length>bank.fury_hit[0].length);
 const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const code=source.slice(source.indexOf('let spellBuffers=null'),source.indexOf('let maulBuffers=null'));
 const played=[],nodes=[],ctx={state:'running',currentTime:0,createBufferSource(){return {playbackRate:{value:1},connect(){},disconnect(){},start(){nodes.push(this);played.push(this.buffer);}};},createGain(){return {gain:{},connect(){},disconnect(){}};}};
 const fake=Object.fromEntries(['fury_start','fury_hit','fury_end','arcane'].map(k=>[k,[k,k,k]]));
 const play=runInNewContext(code+';prepareSpellAudio(combatAudio);playSpellSound',{combatAudio:ctx,makeSpellBuffers:()=>fake,spellGain:()=>.2,effectOutput:()=>({})});
 for(let i=0;i<5;i++)play('arcane');
 play('fury_start');play('fury_start');assert.equal(played.filter(k=>k==='fury_start').length,1);assert.equal(nodes.length,6);
 for(const n of nodes)n.onended();
 for(let i=0;i<50;i++){ctx.currentTime=i*.005;play('fury_hit');}
 assert.equal(played.filter(k=>k==='fury_hit').length,1);
 ctx.currentTime=.37;play('fury_hit');assert.equal(played.filter(k=>k==='fury_hit').length,2);
});
