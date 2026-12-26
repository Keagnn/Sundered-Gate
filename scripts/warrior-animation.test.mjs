import test from 'node:test';
import assert from 'node:assert/strict';
import { warriorPose, warriorView } from '../public/warrior-animation.js';

const player = () => ({
  hp:150, turn:Math.PI/2, moving:false, animationClock:2.4, hurtTimer:0
});
const game = () => ({attackState:null,skillState:null,modeIsOver:false});

test('Warrior idles and runs using continuous animation clock', () => {
  const p=player(),g=game();
  assert.equal(warriorPose(p,g).name,'idle');
  assert.equal(warriorPose(p,g).progress,2.4/(2*Math.PI));
  p.moving=true;
  assert.equal(warriorPose(p,g).name,'run');
});
test('Attack pose owns its aim even while moving', () => {
  const p=player(),g=game();
  p.moving=true;g.attackState={t:.105,angle:0,duration:.36};
  const pose=warriorPose(p,g);
  assert.equal(pose.name,'attack');
  assert.equal(pose.angle,0);
  assert.ok(pose.progress>0&&pose.progress<1);
});
test('Skill overrides attack and duration is bounded', () => {
  const p=player(),g=game();
  g.attackState={t:.2,angle:0,duration:.36};
  g.skillState={t:.18,duration:.53};
  assert.equal(warriorPose(p,g).name,'skill');
  g.skillState.t=1;
  assert.equal(warriorPose(p,g).progress,1);
});
test('Hurt and death poses have predictable priority', () => {
  const p=player(),g=game();
  p.hurtTimer=.14;
  assert.equal(warriorPose(p,g).name,'hurt');
  p.hp=0;
  assert.equal(warriorPose(p,g).name,'death');
});

test('Eight-view sprite atlas faces correctly in all cardinal directions', () => {
  assert.deepEqual(warriorView(Math.PI/2),{column:2,mirror:false});
  assert.deepEqual(warriorView(-Math.PI/2),{column:6,mirror:false});
  assert.deepEqual(warriorView(0),{column:0,mirror:false});
  assert.deepEqual(warriorView(Math.PI),{column:4,mirror:false});
});
