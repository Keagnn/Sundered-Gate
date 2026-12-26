import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const position=runInNewContext(source.slice(source.indexOf('function bossGuidePosition('),source.indexOf('function drawBossGuide('))+';bossGuidePosition');
const p={x:120,y:-500};
const boss=(dx,dy,props={})=>({x:p.x+dx,y:p.y+dy,r:36,hp:100,boss:true,...props});
test('only a living boss outside the viewport gets a guide',()=>{
  assert.equal(position(null,p,800,600),null);
  assert.equal(position(boss(900,0,{hp:0}),p,800,600),null);
  assert.equal(position(boss(900,0,{dead:true}),p,800,600),null);
  assert.equal(position(boss(0,0),p,800,600),null);
  assert.equal(position(boss(420,0),p,800,600),null);
  assert.ok(position(boss(437,0),p,800,600));
});
test('guide tracks cardinal and diagonal directions on desktop and mobile',()=>{
  for(const [w,h] of [[1920,1080],[800,600],[390,844],[844,390],[320,280]]){
    for(const [dx,dy] of [[2000,0],[-2000,0],[0,2000],[0,-2000],[2000,1000],[-2000,-2000]]){
      const m=position(boss(dx,dy),p,w,h);
      assert.ok(m);
      assert.ok(m.x>=20&&m.x<=w-20&&m.y>=20&&m.y<=h-30);
      assert.ok(Math.abs(Math.atan2(m.y-h/2,m.x-w/2)-Math.atan2(dy,dx))<1e-8);
      assert.equal(m.angle,Math.atan2(dy,dx));
    }
  }
});
test('guardian uses the same guide and disappears on death or approaching the player',()=>{
  const warden=boss(0,800,{guardian:true,r:66});
  assert.ok(position(warden,p,390,844));
  warden.y=p.y+300;
  assert.equal(position(warden,p,390,844),null);
  warden.y=p.y-800;warden.hp=0;
  assert.equal(position(warden,p,390,844),null);
});
test('render selects a live boss before off-screen culling and draws after the world',()=>{
  assert.match(source,/if\(\(e\.boss\|\|e\.miniBoss\)&&e\.hp>0&&!e\.dead\)guideBoss=e;\s*const margin=/);
  assert.match(source,/drawPortalGuide\(ctx,game,w,h\);\s*drawItemGuides\(ctx,game,player,w,h\);\s*drawBossGuide\(ctx,guideBoss,player,w,h\);/);
});
