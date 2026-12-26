import {gameDependencies} from './game-test-context.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const section=source.slice(source.indexOf('const rarities='),source.indexOf('function resetGame()'));
const card=runInNewContext(section+";upgrades.find(u=>u.id==='multi')",gameDependencies());
const radians=degrees=>degrees*Math.PI/180;
function close(actual,expected){assert.ok(Math.abs(actual-expected)<1e-8,`${actual} != ${expected}`);}
test('Wide Cleave displays and applies each rarity accurately',()=>{
 for(const [mult,expected] of [[1,4],[1.4,5.6],[2,8],[3,12],[4.5,18]]){
  const g={cleaveAngle:radians(120)};
  assert.equal(card.detail(mult,g),`Attack arc +${expected}°.`);
  card.apply(g,mult);close(g.cleaveAngle,radians(120+expected));
 }
});
test('Wide Cleave displays fractional final upgrades and disappears at the cap',()=>{
 for(const remaining of [.4,.2,.06]){
  const g={cleaveAngle:radians(360-remaining)};
  assert.equal(card.eligible(g),true);
  assert.equal(card.detail(1,g),`Attack arc +${Number(remaining.toFixed(1))}°.`);
  card.apply(g,1);close(g.cleaveAngle,radians(360));assert.equal(card.eligible(g),false);
  card.apply(g,4.5);close(g.cleaveAngle,radians(360));
 }
});
test('Wide Cleave never rolls a zero-degree upgrade during a long run',()=>{
 for(const start of [120,168]){
  const g={cleaveAngle:radians(start)};let i=0;
  while(card.eligible(g)){
   const mult=[1,1.4,2,3,4.5][i++%5],old=g.cleaveAngle;
   assert.notEqual(card.detail(mult,g),'Attack arc +0°.');
   card.apply(g,mult);assert.ok(g.cleaveAngle>old);
   assert.ok(g.cleaveAngle<=radians(360)+1e-8);assert.ok(i<100);
  }
  close(g.cleaveAngle,radians(360));
 }
});
