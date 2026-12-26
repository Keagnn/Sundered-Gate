import {gameDependencies} from './game-test-context.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ORB_SPEC,createArcaneOrbs,recordOrbUpgrade,orbUpgradeText} from '../public/arcane-orbs.js';
import {runInNewContext} from 'node:vm';
import {masteryRankCap,masteryUsefulRankCap,masteryBonus,recoveryBonus,globalSkills} from '../public/mastery-ledger.js';
const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const section=source.slice(source.indexOf('const rarities='),source.indexOf('function resetGame()'));
const {cards,eligible,roll,abilityDamage,averageSpinInterval}=runInNewContext(section+';({cards:upgrades,eligible:eligibleUpgrades,roll:rollUpgrades,abilityDamage,averageSpinInterval})',gameDependencies());
const byId=id=>cards.find(c=>c.id===id);
function fresh(){
 const g={player:{weaponId:'warrior_sword',speed:210,maxHp:150,hp:75},basicAttackDamage:63,attackCooldown:.65,performanceAttackFloor:.025,meleeRange:100,cleaveAngle:Math.PI*2/3,pickupRange:90,arrowPierce:1,arrowCount:1,blastRadius:48,level:1,abilityDamageMultiplier:1,runAbilities:new Set(),runPassiveIds:new Set(),runPassiveBase:new Map(),runSkillBase:new Map(),unlockedAbilities:[]};
 for(const c of cards.filter(c=>c.ability)){c.apply(g,1);g.runAbilities.add(c.id);g.unlockedAbilities.push(c.id);}
 return g;
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
test('Every passive card has a positive, finite, nonzero display and applies a real change at all rarities',()=>{
 for(const c of cards.filter(c=>!c.ability))for(const mult of [1,1.4,2,3,4.5]){
   const g=fresh(),before=JSON.stringify(g);
   assert.ok(c.eligible(g),c.id+' initially eligible');
   const detail=c.detail(mult,g);assert.ok(!/NaN|Infinity|undefined|[+−]0(?:%|°|s| px| HP|\.(?!\d))/.test(detail),c.id+': '+detail);
   c.apply(g,mult);assert.notEqual(JSON.stringify(g),before,c.id+' changes the build');
 }
});
test('Near-cap upgrades advertise actual remaining bonuses and stop rolling at their cap',()=>{
 const cases=[['damage','basicAttackDamage',999999900,1000000000],['arcane_range','meleeRange',1499,1500],['arrow_range','meleeRange',1498,1500],['arcane_blast','blastRadius',319,320],['range','pickupRange',1199.9,1200],['speed','player.speed',649.99,650],['firebolt_damage','firebolt.damage',999999999,1000000000],['shrapnel_radius','shrapnel.radius',359.7,360],['whirlwind_radius','whirlwind.radius',499,500],['arrowrain_radius','arrowrain.radius',499,500],['aegis_capacity','aegis.capacity',999999999,1000000000],['pierce','meleeRange',499.5,500],['void_power','voidArrow.damage',999999999,1000000000]];
 for(const [id,path,old,cap] of cases){
  const g=fresh(),keys=path.split('.'),key=keys.pop(),obj=keys.reduce((o,k)=>o[k],g);
  obj[key]=old;const c=byId(id);
  assert.ok(c.eligible(g),id);assert.ok(!/[+−]0(?:%|°|s| px| HP|\.(?!\d))/.test(c.detail(4.5,g)),c.detail(4.5,g));
  c.apply(g,4.5);near(obj[key],cap);assert.equal(c.eligible(g),false,id);
 }
});
test('Aegis can reach full uptime and refresh its protection without dead duration cards',()=>{
 const g=fresh(),a=g.aegis,rate=byId('aegis_rate'),duration=byId('aegis_duration');
 a.interval=1.5;a.duration=3.5;assert.equal(rate.eligible(g),false);assert.equal(duration.eligible(g),false);
 a.interval=1.6;assert.equal(rate.eligible(g),true);assert.match(rate.detail(4.5,g),/0.1s/);rate.apply(g,4.5);near(a.interval,1.5);assert.equal(rate.eligible(g),false);
 a.duration=2.4;a.interval=2.45;assert.match(duration.detail(1,g),/FULL UPTIME/);duration.apply(g,1);near(a.duration,2.45);assert.equal(duration.eligible(g),false);
});
test('Mastery cap display matches base stat caps and preserves legacy storage ranks',()=>{
 assert.equal(masteryUsefulRankCap('reach'),400);assert.equal(masteryUsefulRankCap('arrowReach'),580);assert.equal(masteryUsefulRankCap('arcaneReach'),590);assert.equal(masteryUsefulRankCap('pickup'),617);
 assert.equal(masteryRankCap('reach'),1000);assert.equal(masteryBonus('reach',1000),'+400 px (base sword)');
 assert.equal(masteryBonus('pickup',617),masteryBonus('pickup',1000));
 assert.equal(masteryBonus('projectileBlock',20),'30% block chance');
});
test('Ability scaling uses run level and spell amplification independently of basic damage',()=>{
 const g={level:21,abilityDamageMultiplier:1.1,basicAttackDamage:99999};near(abilityDamage(g,100),154);
 g.basicAttackDamage=1;near(abilityDamage(g,100),154);
});
test('Vital Core heals the gained maximum health, and Extended Blade has meaningful reach',()=>{
 const g=fresh();byId('armor').apply(g,1);near(g.player.maxHp,157);near(g.player.hp,82);
 byId('pierce').apply(g,1);near(g.meleeRange,106);
});
test('Fixed count upgrades cannot masquerade as high rarity and new skills have no rarity class',()=>{
 for(const id of ['arcane_orbs_count','arcane_pierce','arrow_pierce'])assert.equal(byId(id).fixedRarity,'Common');
 for(const id of ['stormcaller_count','rift_duration'])assert.equal(byId(id).fixedRarity,'Rare');
 assert.equal(byId('arrow_volley').fixedRarity,'Uncommon');
 const rangerRoll=runInNewContext(section+';rollUpgrades',{...gameDependencies('ranger'),Math:Object.assign(Object.create(Math),{random:()=>0})});
 const g={player:{weaponId:'ranger_bow'},runAbilities:new Set(),runPassiveIds:new Set(),runPassiveBase:new Map(),runSkillBase:new Map(),unlockedAbilities:[],arrowCount:1,arrowPierce:16,level:1};
 const choice=rangerRoll(g).find(c=>c.upgrade.id==='arrow_volley');
 assert.ok(choice);assert.equal(choice.rarity.name,'Uncommon');assert.equal(choice.rarity.mult,1);
 choice.upgrade.apply(g,choice.rarity.mult);assert.equal(g.arrowCount,2);
 assert.match(source,/upgrade\.ability\?'upgrade-card skill-unlock':'upgrade-card rarity-'/);
 assert.match(source,/upgrade\.ability\?'✦ NEW SKILL':rarity\.name/);
});


test('The card renderer creates a crimson new-skill card without rarity or rarity sparks',()=>{
 const makeNode=()=>({children:[],textContent:'',className:'',style:{setProperty(){}},append(...n){this.children.push(...n);},replaceChildren(){this.children=[];},setAttribute(){},addEventListener(){}});
 const target=makeNode(),nodes=new Map([['upgradeOptions',target]]);
 const begin=source.indexOf('function triggerUpgrade('),end=source.indexOf('function updateHud()',begin);
 const context={game:fresh(),upgrades:cards,RUN_PASSIVE_LIMIT:3,isRunPassive:u=>!u.ability&&!u.abilityId,mode:'playing',stormAudio:null,$:id=>{if(!nodes.has(id))nodes.set(id,makeNode());return nodes.get(id);},document:{createElement:makeNode},
  rollUpgrades:()=>[{upgrade:byId('whirlwind'),rarity:{name:'Skill',mult:1}},{upgrade:byId('damage'),rarity:{name:'Rare',mult:2}}],abilities:[],showOnlyOverlay(){}};
 runInNewContext(source.slice(begin,end)+';triggerUpgrade();',context);
 const [skill,passive]=target.children;assert.equal(skill.className,'upgrade-card skill-unlock');
 assert.equal(skill.children[0].className,'upgrade-skill-label');assert.match(skill.children[0].textContent,/NEW SKILL/);
 assert.ok(!skill.children.some(n=>n.className==='upgrade-rarity'||n.className==='rarity-spark'));
 assert.equal(passive.className,'upgrade-card rarity-rare');assert.equal(passive.children[0].textContent,'Rare');
 assert.equal(passive.children.filter(n=>n.className==='rarity-spark').length,6);
 const html=readFileSync(new URL('../public/play.html',import.meta.url),'utf8');
 assert.match(html,/\.skill-unlock\{--tier:#ff9c9b;--tier-bg:#4b202b;--detail:#ffd7d7/);
 assert.match(html,/#upgradeOptions \.upgrade-card small\{color:var\(--detail\)!important/);
});


test('Beam cooldown and duration allow continuous channeling without offering partial-tick upgrades',()=>{
 const g=fresh(),b=g.arcaneBeam,duration=byId('arcane_beam_duration'),rate=byId('arcane_beam_rate');
 b.interval=1.6;b.duration=1.5;assert.equal(duration.eligible(g),false);assert.equal(rate.eligible(g),true);
 rate.apply(g,4.5);near(b.interval,1.5);assert.equal(rate.eligible(g),false);
 b.interval=8;b.duration=7.75;assert.equal(duration.eligible(g),true);duration.apply(g,1);near(b.duration,8);assert.equal(rate.eligible(g),false);assert.equal(duration.eligible(g),false);
});

test('Global Recovery adds one HP per point to the normal level-up heal',()=>{
 assert.ok(globalSkills.includes('heal'));
 const description=readFileSync(new URL('../public/mastery.js',import.meta.url),'utf8');
 assert.match(description,/name:'Recovery',description:'\+1 HP healed on level-up per rank'/);
 const expression=source.match(/const restored=(Math\.min\(50\+recoveryBonus\(g\.passives\.heal\),p\.maxHp-p\.hp\))/)?.[1];
 assert.ok(expression,'level-up uses the shared recovery bonus');
 for(const rank of [0,1,5,20,1000]){
  assert.equal(recoveryBonus(rank),rank);
  assert.equal(masteryBonus('heal',rank),'+'+rank+' HP');
  const restore=missing=>runInNewContext(expression,{recoveryBonus,g:{passives:{heal:rank}},p:{maxHp:2000,hp:2000-missing}});
  assert.equal(restore(2000),50+rank);
  assert.equal(restore(12),12);
  assert.equal(restore(0),0);
 }
});
