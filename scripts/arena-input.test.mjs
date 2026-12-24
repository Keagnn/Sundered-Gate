import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {installArenaGestureGuards} from '../public/arena-input.js';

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
 assert.match(game,/canvas\.addEventListener\('pointerdown'/);
});
