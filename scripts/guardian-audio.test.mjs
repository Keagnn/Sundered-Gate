import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');

test('boss test retries on touch release, click and keyboard input without toggling its button',()=>{
 assert.match(game,/\['pointerdown','pointerup','touchend','click','keydown'\]\)window\.addEventListener\(event,unlockGuardianMusic/);
 assert.match(game,/event\.target\?\.closest\?\.\('#guardianMusicBtn'\)/);
 assert.match(game,/function unlockGuardianMusic\(event\)\{[\s\S]*?retryGuardianMusic\(true\)/);
});

test('boss music retries within a gesture despite pending autoplay, respects volume and mute',async()=>{
 const previous={Audio:globalThis.Audio,document:globalThis.document,localStorage:globalThis.localStorage};
 const tracks=[],button={setAttribute(){}},storage=new Map();
 let granted=false,rejectAutoplay;
 class Audio extends EventTarget{
  constructor(src){super();this.src=src;this.paused=true;this.calls=0;tracks.push(this);}
  play(){this.calls++;if(!granted)return new Promise((_,reject)=>{rejectAutoplay=reject;});this.paused=false;this.dispatchEvent(new Event('playing'));return Promise.resolve();}
  pause(){this.paused=true;this.dispatchEvent(new Event('pause'));}
 }
 try{
  Object.assign(globalThis,{Audio,document:{hidden:false,getElementById:()=>button},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}});
  const mod=await import('../public/guardian-audio.js?test=unlock');
  mod.setGuardianLevels(.5,.2);mod.startGuardianAudio();
  const music=tracks[0];assert.match(music.src,/warden\/battle\.mp3$/);assert.equal(music.calls,1);assert.equal(music.volume,.15);assert.equal(button.textContent,'ENABLE MUSIC');
  mod.retryGuardianMusic();assert.equal(music.calls,1,'background retries must not multiply pending promises');
  granted=true;mod.retryGuardianMusic(true);assert.equal(music.calls,2);assert.equal(music.paused,false);assert.equal(button.textContent,'MUSIC ON');
  rejectAutoplay(new Error('Autoplay denied'));await new Promise(resolve=>setImmediate(resolve));assert.equal(music.paused,false);
  mod.toggleGuardianMusic();assert.equal(music.paused,true);assert.equal(storage.get('sg-menu-music-off'),'true');
  mod.retryGuardianMusic(true);assert.equal(music.calls,2,'gesture must not override user mute');
  mod.toggleGuardianMusic();assert.equal(music.paused,false);
  mod.pauseGuardianAudio();assert.equal(music.paused,true);mod.retryGuardianMusic(true);assert.equal(music.paused,true);
  mod.resumeGuardianAudio();assert.equal(music.paused,false);
  mod.stopGuardianAudio();assert.equal(music.paused,true);assert.equal(button.hidden,true);
  await new Promise(resolve=>setImmediate(resolve));
 }finally{for(const [k,v] of Object.entries(previous)){if(v===undefined)delete globalThis[k];else globalThis[k]=v;}}
});

test('Archon selects its own soundtrack, then switching back preserves Warden music',async()=>{
 const previous={Audio:globalThis.Audio,document:globalThis.document,localStorage:globalThis.localStorage},tracks=[];
 class Audio extends EventTarget{constructor(src){super();this.src=src;this.paused=true;tracks.push(this);}play(){this.paused=false;return Promise.resolve();}pause(){this.paused=true;}}
 try{
  Object.assign(globalThis,{Audio,document:{hidden:false,getElementById:()=>null},localStorage:{getItem:()=>null,setItem(){}}});
  const mod=await import('../public/guardian-audio.js?test=archon');
  mod.startGuardianAudio('archon');assert.match(tracks[0].src,/archon\/battle\.mp3$/);assert.equal(tracks.length,1,'Archon does not preload Warden-only sound effects');
  assert.equal(tracks[0].loop,true);mod.pauseGuardianAudio();assert.equal(tracks[0].paused,true);mod.resumeGuardianAudio();assert.equal(tracks[0].paused,false);
  mod.stopGuardianAudio();mod.startGuardianAudio();assert.match(tracks[1].src,/warden\/battle\.mp3$/);assert.equal(tracks[0].paused,true);assert.equal(tracks[1].paused,false);
  mod.stopGuardianAudio();await new Promise(resolve=>setImmediate(resolve));
 }finally{for(const [k,v] of Object.entries(previous)){if(v===undefined)delete globalThis[k];else globalThis[k]=v;}}
});
