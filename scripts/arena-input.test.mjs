import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {installArenaGestureGuards,installArenaJoystick,joystickVector,floatingJoystickPosition,installResponsiveBuildDock} from '../public/arena-input.js';

test('Arena suppresses native selection and callout menus but leaves game input alone',()=>{
 const listeners=new Map();
 installArenaGestureGuards({addEventListener(type,handler,options){
  assert.equal(options.capture,true);listeners.set(type,handler);
 }});
 assert.deepEqual([...listeners.keys()],['selectstart','contextmenu','dblclick']);
 for(const handler of listeners.values()){
  let prevented=0;
  handler({target:{closest:()=>null},cancelable:true,preventDefault:()=>prevented++});
  assert.equal(prevented,1);
  handler({target:{parentElement:{closest:()=>null}},cancelable:true,preventDefault:()=>prevented++});
  assert.equal(prevented,2);
  handler({target:{closest:()=>({})},cancelable:true,preventDefault:()=>prevented++});
  assert.equal(prevented,2);
  handler({target:{closest:()=>null},cancelable:false,preventDefault:()=>prevented++});
  assert.equal(prevented,2);
 }
});
test('Mobile selection protections are scoped to the play surface and preserve editable fields',()=>{
 const html=readFileSync(new URL('../public/play.html',import.meta.url),'utf8');
 assert.match(html,/#gameShell, #gameShell \*\s*\{[^}]*-webkit-user-select:none;[^}]*user-select:none;[^}]*-webkit-touch-callout:none;/);
 assert.match(html,/#gameShell :is\(input,textarea,select,[^}]*-webkit-user-select:text;[^}]*user-select:text;[^}]*-webkit-touch-callout:default;/);
 assert.doesNotMatch(html,/user-scalable=no|maximum-scale=1/);
 const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 assert.match(game,/installArenaGestureGuards\(shell\)/);
 assert.match(game,/installArenaJoystick\(\{shell,canvas/);
});

test('Floating joystick snaps to the initiating touch and clamps clear of the lower HUD',()=>{
 const arena={left:0,top:0,width:390,height:844};
 const top={bottom:84,height:80},bottom={top:765,height:65};
 assert.deepEqual(floatingJoystickPosition({x:310,y:490},arena,{width:112,height:112},top,bottom),{left:254,top:434});
 const edge=floatingJoystickPosition({x:388,y:842},arena,{width:112,height:112},top,bottom);
 assert.ok(edge.left+112<=390-8);assert.ok(edge.top+112<=765-8);
 const short=floatingJoystickPosition({x:300,y:250},{left:0,top:0,width:780,height:360},{width:96,height:96},{height:144,bottom:144},{height:60,top:300});
 assert.ok(short.top+96<=300-8);
 assert.deepEqual(joystickVector(0,0,58),{x:0,y:0});
 assert.deepEqual(joystickVector(100,0,58),{x:1,y:0});
 assert.deepEqual(joystickVector(0,-29,58),{x:0,y:-.5});
});
function mockStickElement(rect){
 const handlers=new Map(),classes=new Set(),captured=new Set(),style={removeProperty(k){delete this[k];}};
 let reads=0;
 return {handlers,classes,captured,style,get reads(){return reads;},
  classList:{add:k=>classes.add(k),remove:k=>classes.delete(k)},
  getBoundingClientRect(){reads++;return rect;},
  addEventListener:(k,fn)=>handlers.set(k,fn),
  setPointerCapture:id=>captured.add(id),hasPointerCapture:id=>captured.has(id),releasePointerCapture:id=>captured.delete(id),
  fire(k,{pointerId=1,clientX=0,clientY=0,pointerType='touch'}={}){let prevented=false;handlers.get(k)?.({pointerId,clientX,clientY,pointerType,cancelable:true,preventDefault(){prevented=true;}});return prevented;}
 };
}
test('Touches anywhere control the same stick, move the knob, and release safely',()=>{
 const shell=mockStickElement({left:0,top:0,width:390,height:844});
 const canvas=mockStickElement({left:0,top:0,width:390,height:844});
 const base=mockStickElement({left:20,top:624,width:112,height:112});
 const knob=mockStickElement({width:52,height:52});
 const topHud=mockStickElement({height:75,bottom:80}),bottomHud=mockStickElement({height:67,top:777});
 let playing=true,starts=0;
 const stick=installArenaJoystick({shell,canvas,base,knob,topHud,bottomHud,isPlaying:()=>playing,onStart:()=>starts++});
 // Right-side touch moves visual base and begins neutral.
 assert.equal(canvas.fire('pointerdown',{clientX:310,clientY:490}),true);
 assert.equal(stick.pointerId,1);assert.equal(stick.x,0);assert.equal(stick.y,0);
 assert.equal(base.style.left,'254px');assert.equal(base.style.top,'434px');
 assert.ok(base.classes.has('joystick-floating'));assert.ok(canvas.captured.has(1));
 const reads=base.reads+shell.reads+knob.reads+topHud.reads+bottomHud.reads;
 canvas.fire('pointermove',{clientX:310,clientY:432});
 assert.equal(stick.y,-1);assert.notEqual(knob.style.top,'calc(50% + 0px)');
 assert.equal(base.reads+shell.reads+knob.reads+topHud.reads+bottomHud.reads,reads);
 // A second touch cannot steal the joystick or add another movement vector.
 base.fire('pointerdown',{pointerId:2,clientX:76,clientY:680});
 base.fire('pointermove',{pointerId:2,clientX:110,clientY:680});
 assert.equal(stick.pointerId,1);assert.equal(stick.y,-1);
 canvas.fire('pointerup',{pointerId:1});
 assert.equal(stick.pointerId,null);assert.equal(stick.x,0);assert.equal(stick.y,0);
 assert.equal(base.style.left,undefined);assert.equal(knob.style.top,'calc(50% + 0px)');
 assert.equal(base.classes.has('joystick-floating'),false);assert.equal(canvas.captured.has(1),false);
 // Fixed stick also responds directly, and pointer cancellation resets it.
 base.fire('pointerdown',{clientX:120,clientY:680});assert.ok(stick.x>.9);
 base.fire('pointercancel');assert.equal(stick.x,0);
 canvas.fire('pointerdown',{clientX:200,clientY:300});canvas.fire('lostpointercapture');
 assert.equal(stick.pointerId,null);
 playing=false;canvas.fire('pointerdown',{clientX:200,clientY:300});
 assert.equal(stick.pointerId,null);
 playing=true;canvas.fire('pointerdown',{pointerType:'mouse',clientX:200,clientY:300});
 assert.equal(stick.pointerId,null);assert.equal(starts,3);
});


test('Mobile Build reuses the existing control in the top-right HUD and restores the desktop position on resize',()=>{
 const build={parentElement:null,hidden:false,expanded:true};
 const calls=[];
 const desktopDock={prepend(el){el.parentElement=this;calls.push('desktop');}};
 const mobileDock={append(el){el.parentElement=this;calls.push('mobile');}};
 build.parentElement=desktopDock;
 let change;const media={matches:true,addEventListener(type,fn){assert.equal(type,'change');change=fn;}};
 installResponsiveBuildDock({build,desktopDock,mobileDock,media});
 assert.equal(build.parentElement,mobileDock);assert.equal(build.expanded,true);
 change();assert.deepEqual(calls,['mobile']);
 media.matches=false;change();assert.equal(build.parentElement,desktopDock);
 media.matches=true;change();assert.equal(build.parentElement,mobileDock);
 assert.deepEqual(calls,['mobile','desktop','mobile']);
 const html=readFileSync(new URL('../public/play.html',import.meta.url),'utf8');
 assert.match(html,/<div class="hud-actions" id="runBuildMobileDock"><button[^>]*id="pauseBtn"/);
 assert.match(html,/<div class="bottom-hud" id="runBuildDesktopDock">\s*<div id="runBuild"/);
 assert.equal((html.match(/id="runBuild"/g)||[]).length,1);
 assert.match(html,/@media \(pointer:coarse\), \(max-width:650px\) \{\s*\.breach-play \.game-shell\{touch-action:auto\}/);
 assert.match(html,/\.breach-play \.hud\{z-index:5\}/);
 assert.match(html,/\.hud-actions \.run-build button\{[^}]*min-height:44px/);
 assert.match(html,/\.hud-actions \.run-build-panel\{position:absolute;top:calc\(100% \+ 5px\);right:0;[^}]*touch-action:pan-y/);
 const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 assert.match(game,/installResponsiveBuildDock\(\{build:\$\('runBuild'\),desktopDock:\$\('runBuildDesktopDock'\),mobileDock:\$\('runBuildMobileDock'\)/);
});
