import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const ashenRule=source.split('\n').find(line=>line.includes('!g.forsakenSpawned')&&line.includes('spawnEnemy'));
const thresholdRule=source.split('\n').find(line=>line.includes('g.bossSpawned<3')&&line.includes('spawnEnemy'));
function tick(ashenRealm,g){
 const spawned=[];
 runInNewContext(ashenRule+'\n'+thresholdRule,{ashenRealm,g,spawnEnemy:(boss,kind)=>spawned.push(boss?'boss':kind)});
 return spawned;
}
test('first bosses wait until six minutes in their respective realms',()=>{
 for(const ashenRealm of [true,false]){
  const g={time:240,bossSpawned:0,enemies:[]};
  assert.deepEqual(tick(ashenRealm,g),[]);
  g.time=359;assert.deepEqual(tick(ashenRealm,g),[]);
  g.time=360;assert.deepEqual(tick(ashenRealm,g),[ashenRealm?'forsaken_seraph':'boss']);
  assert.deepEqual(tick(ashenRealm,g),[]);
 }
});
test('a living boss blocks another and Threshold later bosses retain their timing',()=>{
 const g={time:360,bossSpawned:0,enemies:[{boss:true,hp:10}]};
 assert.deepEqual(tick(false,g),[]);
 const ash={time:360,bossSpawned:0,enemies:[{miniBoss:true,hp:10}]};
 assert.deepEqual(tick(true,ash),[]);
 g.enemies=[];assert.deepEqual(tick(false,g),['boss']);
 for(const time of [540,840]){
  g.time=time-1;assert.deepEqual(tick(false,g),[]);
  g.time=time;assert.deepEqual(tick(false,g),['boss']);
 }
});
test('developer jump and preview use the updated first-boss schedule',()=>{
 assert.match(source,/g\.bossSpawned=\[360,540,840\]\.filter/);
 assert.match(source,/mini-bosses appear at 6, 9 and 14 minutes/);
});
