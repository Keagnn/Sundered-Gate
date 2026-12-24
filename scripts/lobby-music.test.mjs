import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const source=read('public/lobby-music.js');
const store=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v))};};
function setup({titlePage=false,local=store(),session=store(),blocked=false}={}){
 const music=[];
 class FakeAudio extends EventTarget{
  constructor(src){super();this.src=src;this.paused=true;this.ended=false;this.volume=1;this.readyState=1;this.duration=42;this.currentTime=0;this.error=null;music.push(this);}
  play(){if(blocked)return Promise.reject(Object.assign(Error('autoplay'),{name:'NotAllowedError'}));this.paused=false;this.dispatchEvent(new Event('play'));return Promise.resolve();}
  pause(){this.paused=true;this.dispatchEvent(new Event('pause'));}
 }
 const title=titlePage?new FakeAudio('/audio/juggernaut-scott-buckley.mp3'):null;
 const home=titlePage?{hidden:false}:null;
 const toggle=new EventTarget();toggle.setAttribute=(k,v)=>toggle[k]=v;
 const label={},credit={hidden:false};
 const doc=new EventTarget();doc.hidden=false;doc.getElementById=id=>({menuSoundtrack:title,homeScreen:home,musicToggle:toggle,musicToggleText:label}[id]??null);
 doc.querySelector=()=>titlePage?credit:null;
 const win=new EventTarget();win.localStorage=local;win.sessionStorage=session;
 runInNewContext(source,{document:doc,window:win,Audio:FakeAudio,Event,Promise});
 return {title,lobby:music.at(-1),home,toggle,label,credit,doc,win,local,session,unblock:()=>{blocked=false;}};
}
test('Title music stays on the front screen; detail screens switch to the same lobby track',()=>{
 const s=setup({titlePage:true});
 assert.equal(s.title.paused,false);assert.equal(s.title.autoplay,true);assert.equal(s.title.preload,'auto');assert.equal(s.lobby.paused,true);assert.equal(s.lobby.preload,'none');assert.equal(s.credit.hidden,false);
 s.home.hidden=true;s.win.dispatchEvent(new Event('sg-menu-screen'));
 assert.equal(s.title.paused,true);assert.equal(s.lobby.paused,false);assert.equal(s.lobby.autoplay,true);assert.equal(s.lobby.preload,'auto');assert.equal(s.credit.hidden,true);
 s.lobby.currentTime=17;s.home.hidden=false;s.win.dispatchEvent(new Event('sg-menu-screen'));
 assert.equal(s.lobby.paused,true);assert.equal(s.title.paused,false);assert.equal(s.session.getItem('sg-lobby-playhead-v1'),'17');
 s.home.hidden=true;s.win.dispatchEvent(new Event('sg-menu-screen'));assert.equal(s.lobby.paused,false);assert.equal(s.lobby.currentTime,17);
});
test('Lobby navigation saves the playhead, stops old page audio, restores the position, and honors volume',()=>{
 const first=setup();first.lobby.currentTime=12.5;
 first.win.dispatchEvent(new Event('pagehide'));assert.equal(first.lobby.paused,true);assert.equal(first.session.getItem('sg-lobby-playhead-v1'),'12.5');
 first.local.setItem('sg-audio-levels',JSON.stringify({master:.5,music:.4}));
 const second=setup({local:first.local,session:first.session});
 assert.equal(second.lobby.currentTime,12.5);assert.equal(second.lobby.paused,false);assert.ok(Math.abs(second.lobby.volume-.076)<1e-9);
 second.doc.hidden=true;second.doc.dispatchEvent(new Event('visibilitychange'));assert.equal(second.lobby.paused,true);
 second.doc.hidden=false;second.doc.dispatchEvent(new Event('visibilitychange'));assert.equal(second.lobby.paused,false);
 second.win.dispatchEvent(new Event('pagehide'));assert.equal(second.lobby.paused,true);
});
test('Mute is persistent; autoplay can recover on a real interaction without duplicate music',async()=>{
 const s=setup({blocked:true});
 await Promise.resolve();assert.equal(s.lobby.paused,true);
 s.unblock();s.doc.dispatchEvent(new Event('touchend'));assert.equal(s.lobby.paused,false);
 s.toggle.dispatchEvent(new Event('click'));assert.equal(s.lobby.paused,true);assert.equal(s.local.getItem('sg-menu-music-off'),'true');
 const next=setup({local:s.local,session:s.session});assert.equal(next.lobby.paused,true);assert.equal(next.lobby.autoplay,false);
 next.toggle.dispatchEvent(new Event('click'));assert.equal(next.lobby.paused,false);assert.equal(next.local.getItem('sg-menu-music-off'),'false');
});
test('All lobby documents include the shared player and mute control, but gameplay remains separate',()=>{
 for(const page of ['index.html','classes.html','maps.html','account.html']){
  const html=read('public/'+page);assert.equal((html.match(/src="\/lobby-music\.js\?v=3"/g)||[]).length,1,page);
  assert.equal((html.match(/id="musicToggle"/g)||[]).length,1,page);
 }
 assert.doesNotMatch(read('public/play.html'),/lobby-music\.js/);
 assert.match(read('public/home.js'),/dispatchEvent\(new Event\('sg-menu-screen'\)\)/);
});

test('Lobby automatically requests playback on arrival and disables autoplay on exit or mute',()=>{
 const s=setup();assert.equal(s.lobby.autoplay,true);assert.equal(s.lobby.preload,'auto');assert.equal(s.lobby.paused,false);
 s.toggle.dispatchEvent(new Event('click'));assert.equal(s.lobby.autoplay,false);assert.equal(s.lobby.paused,true);
 s.toggle.dispatchEvent(new Event('click'));assert.equal(s.lobby.autoplay,true);assert.equal(s.lobby.paused,false);
 s.win.dispatchEvent(new Event('pagehide'));assert.equal(s.lobby.autoplay,false);assert.equal(s.lobby.paused,true);
 s.win.dispatchEvent(new Event('pageshow'));assert.equal(s.lobby.autoplay,true);assert.equal(s.lobby.paused,false);
});

test('Music is enabled by default regardless of autoplay availability; the first toggle always disables it',async()=>{
 for(const titlePage of [true,false]){
  const s=setup({titlePage,blocked:true});
  await Promise.resolve();const audio=titlePage?s.title:s.lobby;
  assert.equal(audio.paused,true);assert.equal(audio.autoplay,true);assert.equal(s.label.textContent,'MUSIC ON');assert.equal(s.toggle['aria-pressed'],'true');
  s.toggle.dispatchEvent(new Event('click'));assert.equal(s.label.textContent,'MUSIC OFF');assert.equal(s.toggle['aria-pressed'],'false');assert.equal(s.local.getItem('sg-menu-music-off'),'true');assert.equal(audio.autoplay,false);
  s.unblock();s.doc.dispatchEvent(new Event('click'));assert.equal(audio.paused,true,'muted music must remain stopped during normal interactions');
  s.toggle.dispatchEvent(new Event('click'));assert.equal(audio.paused,false);assert.equal(s.label.textContent,'MUSIC ON');assert.equal(s.toggle['aria-pressed'],'true');
 }
});
