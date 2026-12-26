import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {GRASP,createGrasp} from '../public/grasp-of-the-dead.js';
import {ORB_SPEC,recordOrbUpgrade,orbUpgradeText,createArcaneOrbs} from '../public/arcane-orbs.js';
import {ARCANE_ECHO_UPGRADE} from '../public/arcane-echo.js';
import {MAX_SKELETONS} from '../public/necromancer-combat.js';
import {availableAbilityIds,normalizeSkillUnlocks,classAttackId,classSignatureSkill} from '../public/ability-catalog.js';
const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const section=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b));
test('Retired gear becomes shared skills without altering fixed class attacks or native skill grants',()=>{
 const owned=normalizeSkillUnlocks(['warrior_maul','rift','ranger_void_bow','familiar_ashwing']);
 assert.deepEqual(owned,['rift','void_arrow','familiar_ashwing']);
 for(const [classId,attack,innate] of [['warrior','warrior_sword','whirlwind'],['ranger','ranger_bow',null],['sorcerer','sorcerer_staff','arcane_beam'],['necromancer','necromancer_scepter','raise_dead']]){
  assert.equal(classAttackId(classId),attack);
  assert.deepEqual(availableAbilityIds([],classId),innate?[innate]:[]);
  const ids=availableAbilityIds(owned,classId);
  assert.ok(ids.includes('rift')&&ids.includes('void_arrow'));
  const cards=runInNewContext(section('const rarities=','function resetGame()')+';upgrades',{GRASP,createGrasp,ARCANE_ECHO_UPGRADE,MAX_SKELETONS,ORB_SPEC,recordOrbUpgrade,orbUpgradeText,createArcaneOrbs,classSignatureSkill,classId,ranger:classId==='ranger',sorcerer:classId==='sorcerer',necromancer:classId==='necromancer',ranged:classId!=='warrior'});
  const state={player:{weaponId:attack}};
  for(const id of ['rift','void_arrow']){
   const skill=cards.find(c=>c.id===id);assert.ok(skill.eligible(state));skill.apply(state);assert.equal(skill.eligible(state),false);
  }
  assert.equal(state.rift.damage,300);assert.equal(state.voidArrow.impactDamage,38);assert.equal(state.voidArrow.range,340);
 }
 assert.match(source,/player:\{weaponId:classAttackId\(classId\)/);
 assert.doesNotMatch(source,/warrior_maul|ranger_void_bow|collectWeapon|weaponReward/);
});
test('Void Arrow reaches targets beyond a Warrior basic attack range',()=>{
 const target={x:280,y:0,r:12,hp:100},g={player:{x:0,y:0},meleeRange:100,voidArrow:{range:340,timer:0,interval:10,impactDamage:38},voidHoles:[],bullets:[],projectileFired:0,projectilePeak:0,enemies:[target]};
 const advance=runInNewContext(section('function advanceVoid(','// Capacity follows')+';advanceVoid',{ARROW_SPEED:400,d2:(a,b,c,d)=>(a-c)**2+(b-d)**2,rangerAim:(_p,_t,_speed,range)=>{assert.equal(range,340);return 0;},acquireProjectile:()=>({}),abilityDamage:(_g,n)=>n,playSpellSound(){}});
 advance(g,.01);assert.equal(g.bullets.length,1);assert.equal(g.bullets[0].damage,38);assert.equal(g.bullets[0].life,.85);
});
