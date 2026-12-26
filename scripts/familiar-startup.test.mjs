import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const gameURL=new URL('../public/game.js',import.meta.url);
const source=readFileSync(gameURL,'utf8');

test('familiar demo boots with suspended audio and accepts keyboard and mobile pointer movement',async()=>{
 // Load the actual game module and its real imports; only browser APIs are stubbed.
 const saved=new Map(),set=(name,value)=>{saved.set(name,Object.getOwnPropertyDescriptor(globalThis,name));Object.defineProperty(globalThis,name,{value,writable:true,configurable:true});};
 const noop=()=>{},gradient={addColorStop:noop};
 const context=()=>new Proxy({}, {get(t,k){if(k in t)return t[k];return k==='createRadialGradient'||k==='createLinearGradient'?()=>gradient:noop;}});
 const nodes=new Map();
 class Node extends EventTarget{
  constructor(id=''){super();this.id=id;this.style={removeProperty:noop,setProperty:noop};this.classList={toggle:noop,add:noop,remove:noop};this.width=220;this.height=220;this.ctx=context();}
  getBoundingClientRect(){return {left:0,top:0,right:480,bottom:720,width:480,height:720};}
  getContext(){return this.ctx;}
  querySelector(s){return node(s);}
  append(...children){for(const child of children)if(child&&typeof child==='object')child.parentElement=this;} prepend(...children){this.append(...children);} appendChild(child){this.append(child);return child;} replaceChildren(...children){this.append(...children);} setAttribute(){} scrollIntoView(){} insertAdjacentElement(){} setPointerCapture(){} hasPointerCapture(){return false;}
 }
 function node(id){if(!nodes.has(id))nodes.set(id,new Node(id));return nodes.get(id);}
 const doc=Object.assign(new EventTarget(),{hidden:false,activeElement:null,body:node('body'),getElementById:node,querySelector:node,querySelectorAll:()=>[],createElement:()=>new Node()});
 const param=()=>({value:0,setTargetAtTime:noop,cancelScheduledValues:noop,setValueAtTime:noop,linearRampToValueAtTime:noop,exponentialRampToValueAtTime:noop});
 const audioNode=()=>({gain:param(),frequency:param(),Q:param(),playbackRate:param(),connect:noop,disconnect:noop,start:noop,stop:noop});
 class AudioContext{
  state='suspended';currentTime=0;sampleRate=8000;destination={};
  createGain(){return audioNode();}createOscillator(){return audioNode();}createBiquadFilter(){return audioNode();}createBufferSource(){return audioNode();}
  createBuffer(ch,count){const data=Array.from({length:ch},()=>new Float32Array(count));return {getChannelData:i=>data[i]};}
  resume(){return Promise.resolve();}close(){return Promise.resolve();}
 }
 const win=Object.assign(new EventTarget(),{AudioContext,devicePixelRatio:1,matchMedia:query=>({matches:query==='(pointer:coarse), (max-width:650px)'})});
 const frames=[];
 try{
  set('window',win);set('document',doc);set('location',{search:'?test=familiar'});set('localStorage',{getItem:()=>null,setItem:noop,removeItem:noop});
  set('Image',class{complete=false;naturalWidth=0;});set('fetch',async()=>({ok:false}));set('setInterval',()=>0);set('requestAnimationFrame',fn=>{frames.push(fn);return frames.length;});
  const imports=source.replace(/from\s+(['"])(\.\/[^'"]+)\1/g,(_,quote,path)=>'from '+JSON.stringify(new URL(path,gameURL).href));
  const mod=await import('data:text/javascript;base64,'+Buffer.from(imports+'\nexport {game,mode,startingRun};').toString('base64'));
  assert.equal(mod.mode,'entering','startup must reach the spawn intro');assert.equal(mod.startingRun,false);
  assert.ok(mod.game?.familiar);assert.equal(mod.game.fireTimer,Infinity);
  assert.equal(node('runBuild').parentElement,node('runBuildMobileDock'));
  let clock=performance.now();
  const runFrames=n=>{for(let i=0;i<n;i++){const f=frames.shift();assert.ok(f,'animation loop is running');clock+=20;f(clock);}};
  runFrames(65);assert.equal(mod.mode,'playing');assert.ok(mod.game.time>0);
  // Stand still with player attacks disabled: the familiar collects but cannot kill.
  runFrames(280);assert.equal(mod.game.kills,0,'the familiar must never damage enemies');
  assert.ok(mod.game.gold>0,'familiar should collect gold');assert.ok(mod.game.xp>0,'familiar should collect XP');
  const emit=(target,type,fields)=>{const e=new Event(type,{cancelable:true});for(const [k,v] of Object.entries(fields))Object.defineProperty(e,k,{value:v});target.dispatchEvent(e);};
  const startX=mod.game.player.x;
  emit(win,'keydown',{code:'KeyD',repeat:false});runFrames(20);emit(win,'keyup',{code:'KeyD'});
  assert.ok(mod.game.player.x>startX+30,'WASD must move the player');
  const startY=mod.game.player.y,canvas=node('gameCanvas');
  emit(canvas,'pointerdown',{pointerId:1,pointerType:'touch',clientX:240,clientY:360});
  emit(canvas,'pointermove',{pointerId:1,pointerType:'touch',clientX:240,clientY:425});runFrames(20);
  emit(canvas,'pointerup',{pointerId:1,pointerType:'touch',clientX:240,clientY:425});
  assert.ok(mod.game.player.y>startY+30,'touch joystick must move the player');
  assert.equal(mod.game.fireTimer,Infinity);
 }finally{for(const [name,d] of saved){if(d)Object.defineProperty(globalThis,name,d);else delete globalThis[name];}}
});
