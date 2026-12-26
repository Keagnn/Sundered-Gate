import test from 'node:test';
import assert from 'node:assert/strict';
import { drawArenaBackdrop, drawArenaForeground } from '../public/arena-art.js';
import { drawEnemy } from '../public/enemy-art.js';
import { drawWarrior } from '../public/warrior-animation.js';

function mockCanvas(){
  const gradient={addColorStop(){}};
  return new Proxy({},{
    get(_target,key){return key==='createLinearGradient'||key==='createRadialGradient'
      ?()=>gradient:()=>{};},
    set(){return true;}
  });
}
test('Battlefield renders at desktop and phone sizes without mutating player',()=>{
  for(const [w,h] of [[960,650],[360,640]]){
    const ctx=mockCanvas(),p={x:400,y:-150},before={...p};
    assert.doesNotThrow(()=>drawArenaBackdrop(ctx,{w,h},p,3));
    assert.doesNotThrow(()=>drawArenaForeground(ctx,w,h,3));
    assert.deepEqual(p,before);
  }
});
test('All factions and boss render without mutating combat state',()=>{
  for(const kind of ['infernal','celestial','frost','boss']){
    const ctx=mockCanvas();
    const e={kind,boss:kind==='boss',elite:false,x:40,y:10,r:kind==='boss'?36:15,
      spin:0,flash:0,hp:100,maxHp:100};
    const snapshot={...e};
    assert.doesNotThrow(()=>drawEnemy(ctx,e,2));
    assert.deepEqual(e,snapshot);
  }
});
test('Warrior rendering remains cosmetic and works with no loaded image',()=>{
  const p={x:0,y:0,turn:0,invulnerable:0,moving:true,animationClock:2,
    hp:150,hurtTimer:0};
  const g={attackState:{t:.2,angle:0,duration:.36},skillState:null,modeIsOver:false,
    cleaveAngle:Math.PI*2/3,meleeRange:100};
  const pBefore={...p},gBefore={...g};
  const old=globalThis.OffscreenCanvas;globalThis.OffscreenCanvas=class{getContext(){return mockCanvas();}};
  try{assert.doesNotThrow(()=>drawWarrior(mockCanvas(),p,g,null,4));}finally{if(old===undefined)delete globalThis.OffscreenCanvas;else globalThis.OffscreenCanvas=old;}
  assert.deepEqual(p,pBefore);
  assert.deepEqual(g,gBefore);
});


test('Frost Wraith has distinct icy pixels in idle and casting poses',()=>{
  for(const windup of [0,.6]){
    const colors=new Set();
    const ctx=mockCanvas();
    const proxy=new Proxy(ctx,{set(target,key,value){if(key==='fillStyle')colors.add(value);return Reflect.set(target,key,value);}});
    drawEnemy(proxy,{kind:'frost',x:30,y:20,r:17,hp:100,maxHp:100,facing:Math.PI/2,windup,flash:0},2);
    assert.ok(colors.has('#9ce1ec'));assert.ok(colors.has('#ff6478'));
  }
});
