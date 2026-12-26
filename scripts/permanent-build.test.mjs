import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {gameDependencies} from './game-test-context.mjs';
import {BASE_MOVE_SPEED,RANGER_MOVE_SPEED,baseMoveSpeed} from '../public/player-movement.js';
import {globalSkills,classGroups} from '../public/mastery-ledger.js';
const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const html=readFileSync(new URL('../public/play.html',import.meta.url),'utf8');
const section=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
const ranks=Object.fromEntries([...globalSkills,...Object.values(classGroups).flat()].map(id=>[id,0]));
function fresh(classId,paid={}){
 const noop=()=>{};
 const ctx={...gameDependencies(classId),game:null,runToken:null,mastery:()=>({ranks:{...ranks,...paid}}),window:{matchMedia:()=>({matches:true})},setRunBuildOpen:noop,familiarTest:false,equippedFamiliarId:()=>null,developerMode:false,readProgress:()=>({gold:0,unlocked:[]}),equippedCosmetic:()=> 'default',random:(a,b)=>(a+b)/2,updateHud:noop};
 return runInNewContext(section('const rarities=','function isVisible')+';resetGame();({g:game,upgrades})',ctx);
}
const rows=g=>Object.fromEntries(g.permanentPassiveRows);
test('Permanent build starts empty, then lists actual class-specific and global percentage gains',()=>{
 const cases={
   warrior:{damage:10,haste:5,reach:20,armor:10,projectileBlock:5},
   ranger:{arrowPower:10,drawSpeed:5,arrowReach:17},
   sorcerer:{arcaneAffinity:10,spellweaver:5,arcaneReach:16,spellAmplification:7},
   necromancer:{soulPower:10,soulHaste:5,soulReach:16,soulLegion:4,legionFortune:5}
 };
 const all={...Object.assign({},...Object.values(cases)),health:11,pickup:5,xp:7,heal:3,relicDuration:4};
 for(const classId of Object.keys(cases)){
  const base=fresh(classId).g,g=fresh(classId,all).g,r=rows(g);
  assert.deepEqual(rows(base),{});
  assert.equal(r['Basic damage'],'+30%');assert.equal(r['Attack speed'],'+10%');
  assert.equal(r['Attack range'],classId==='warrior'?'+20%':'+10%');
  assert.equal(r['Max health'],classId==='warrior'?'+7.33%':classId==='necromancer'?'+10.48%':'+10%');
  assert.equal(r['Pickup range'],'+10%');assert.equal(r['XP gain'],'+7%');
  assert.equal(r['Level-up healing'],'+6%');assert.equal(r['Item buff duration'],'+8%');
  assert.equal(r['Damage reduction'],classId==='warrior'?'16.67%':undefined);
  assert.equal(r['Block chance (total)'],classId==='warrior'?'15%':undefined);
  assert.equal(r['Ability damage'],classId==='sorcerer'?'+7%':undefined);
  assert.equal(r['Damage / skeleton'],classId==='necromancer'?'+2%':undefined);
  assert.equal(r['Summon chance (total)'],classId==='necromancer'?'15%':undefined);
  assert.ok(Math.abs(g.basicAttackDamage/base.basicAttackDamage-1.3)<1e-9);
  assert.ok(Math.abs(base.attackCooldown/g.attackCooldown-1.1)<1e-9);
  assert.equal(g.player.maxHp-base.player.maxHp,11);
  assert.equal(g.runPassiveIds.size,0);
 }
});
test('Displayed percentages reflect capped permanent combat values and remain independent of run buffs',()=>{
 const {g,upgrades}=fresh('warrior',{damage:10,haste:1000,reach:1000,pickup:1000,health:30});
 const before=rows(g);
 assert.equal(before['Attack speed'],'+2000%'); // 0.65 / (1+20) remains above the 0.025s floor
 assert.equal(before['Attack range'],'+400%');assert.equal(before['Pickup range'],'+1233.33%');
 upgrades.find(u=>u.id==='damage').apply(g,3);upgrades.find(u=>u.id==='armor').apply(g,3);
 g.frenzyUntil=30;g.level=40;
 assert.deepEqual(rows(g),before);
 const capped=fresh('ranger',{arrowReach:1000}).g;
 assert.equal(rows(capped)['Attack range'],'+341.18%');
});
test('Build UI shows the permanent rows separately, without increasing the in-run count',()=>{
 const node=()=>({children:[],textContent:'',append(...nodes){this.children.push(...nodes);},replaceChildren(...nodes){this.children=nodes;},get childElementCount(){return this.children.length;}});
 const nodes=new Map(),$=id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id);};
 const {g,upgrades}=fresh('warrior',{damage:5,health:15});
 const u=upgrades.find(u=>u.id==='damage');g.runPassiveIds.add(u.id);g.runPassiveBase.set(u.id,u.passiveValue(g));u.apply(g,1);
 const render=runInNewContext(section('function updateRunBuild(g)','function updateHud()')+';updateRunBuild',{document:{createElement:node},$,upgrades,RUN_ABILITY_LIMIT:4,RUN_PASSIVE_LIMIT:3,upgradeGain:n=>String(Number(n.toFixed(2)))});
 render(g);
 const entries=id=>$(id).children.map(row=>Array.from(row.children,c=>c.textContent));
 assert.deepEqual(entries('runBuildPermanent'),[['Basic damage','+15%'],['Max health','+10%']]);
 assert.equal($('runBuildPassiveCount').textContent,'1 / 3');
 assert.equal($('runBuildSkillCount').textContent,'0 / 4');
 assert.equal(entries('runBuildPassives')[0][1],'+8%');
 const old=$('runBuildPermanent').children;render(g);assert.equal($('runBuildPermanent').children,old,'no rebuild when unchanged');
 const blank=fresh('warrior').g;render(blank);assert.deepEqual(entries('runBuildPermanent'),[['None yet']]);
 assert.match(html,/<h3>PERMANENT PASSIVES<\/h3><ul id="runBuildPermanent">/);
 assert.match(html,/max-height:35vh;overflow:auto/);
});

test('All classes use the slower base movement speed and retain the existing Swift Step scaling',()=>{
 assert.equal(BASE_MOVE_SPEED,195);assert.equal(RANGER_MOVE_SPEED,210);
 for(const classId of Object.keys(classGroups)){
  const {g,upgrades}=fresh(classId);
  const initial=baseMoveSpeed(classId);assert.equal(g.player.speed,initial);
  const swift=upgrades.find(u=>u.id==='speed');swift.apply(g,1);
  assert.ok(Math.abs(g.player.speed-initial*1.025)<1e-9);
  g.player.speed=649;swift.apply(g,4.5);assert.equal(g.player.speed,650);assert.equal(swift.eligible(g),false);
 }
 assert.match(source,/p\.speed=Number\.isFinite\(p\.speed\)\?Math\.min\(650,p\.speed\):baseMoveSpeed\(classId\)/);
});
