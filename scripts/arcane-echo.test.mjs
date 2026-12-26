import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {SORCERER_BASE,ARCANE_ECHO,ARCANE_ECHO_UPGRADE,advanceArcaneEcho,arcaneImpactSpec,addArcaneEchoBurst,drawArcaneEchoBurst} from '../public/arcane-echo.js';
import {makeSpellBuffers,spellGain} from '../public/ability-audio.js';
import {sorcererPose} from '../public/sorcerer-animation.js';
const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const part=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
test('Sorcerer starts with a deliberate cast cadence while preserving damage and mastery scaling',()=>{
 assert.deepEqual(SORCERER_BASE,{health:110,damage:45,cooldown:1.25,speed:195});
 assert.equal(1/SORCERER_BASE.cooldown,.8);
 assert.equal(SORCERER_BASE.damage/SORCERER_BASE.cooldown,36);
 assert.match(source,/game\.basicAttackDamage=SORCERER_BASE\.damage\*/);
 assert.match(source,/game\.attackCooldown=SORCERER_BASE\.cooldown\/\(1\+\.02\*\(ranks\.spellweaver\|\|0\)\)/);
});
test('every fourth successful Sorcerer cast empowers one bolt; dropped shots do not count; pooled shots reset',()=>{
 const cues=[],context={ranged:true,ranger:false,necromancer:false,sorcerer:true,ARROW_SPEED:340,ARCANE_ECHO,advanceArcaneEcho,basicProjectileCapacity:()=>4,basicAttackSound:(g,play)=>play(),playSpellSound:k=>cues.push(k)};
 const resolve=runInNewContext(part('function acquireProjectile(','function advanceFireball(')+';({resolveBasicAttack,recycleProjectile,acquireProjectile})',context);
 const g={player:{x:0,y:0},passives:{},basicAttackDamage:48,arrowCount:1,arrowPierce:2,meleeRange:320,projectilePool:[],bullets:[],projectileFired:0,projectilePeak:0,projectileBlocked:0,arcaneEchoUnlocked:false,arcaneCharge:0};
 for(let i=0;i<8;i++){resolve.resolveBasicAttack(g,0);const b=g.bullets.pop();assert.equal(b.arcaneEcho,false);assert.equal(b.damage,48);assert.equal(g.arcaneCharge,0);resolve.recycleProjectile(g,b);}
 assert.equal(ARCANE_ECHO_UPGRADE.eligible(g),true);ARCANE_ECHO_UPGRADE.apply(g);assert.equal(ARCANE_ECHO_UPGRADE.eligible(g),false);
 for(let i=0;i<12;i++){
  resolve.resolveBasicAttack(g,0);const b=g.bullets.pop();
  assert.equal(b.arcaneEcho,i%4===3);assert.equal(b.damage,i%4===3?72:48);
  assert.equal(b.remaining,2);assert.equal(g.arcaneCharge,(i+1)%4);
  b.echoSpent=true;resolve.recycleProjectile(g,b);
 }
 assert.equal(cues.filter(x=>x==='echo_cast').length,3);
 g.arcaneCharge=3;g.bullets=Array(4).fill({});resolve.resolveBasicAttack(g,0);assert.equal(g.arcaneCharge,3);
 g.bullets=[];g.arrowCount=3;resolve.resolveBasicAttack(g,0);assert.equal(g.bullets.filter(b=>b.arcaneEcho).length,1);
 const recycled=g.bullets[0];recycled.echoSpent=true;resolve.recycleProjectile(g,recycled);const b=resolve.acquireProjectile(g);assert.equal(b.arcaneEcho,false);assert.equal(b.echoSpent,false);
 context.sorcerer=false;context.ranger=true;context.playBowAttack=()=>{};g.bullets=[];g.arcaneCharge=3;resolve.resolveBasicAttack(g,0);assert.equal(g.arcaneCharge,3);assert.ok(g.bullets.every(b=>!b.arcaneEcho));
});
test('Echo explodes once even with piercing and uses base attack damage, not ability scaling',()=>{
 const b={arcaneEcho:true,echoSpent:false,damage:72,r:10};
 const echo=arcaneImpactSpec(b,48);assert.equal(echo.echo,true);assert.equal(echo.damage,36);assert.equal(echo.radius,69.6);
 assert.equal(b.damage,48);assert.equal(b.r,7);assert.equal(b.echoSpent,true);
 const next=arcaneImpactSpec(b,48);assert.equal(next.echo,false);assert.equal(next.radius,48);assert.ok(Math.abs(next.damage-26.4)<1e-8);
 assert.equal(arcaneImpactSpec({arcaneEcho:true,damage:72},320).radius,320);
 assert.match(source,/arcaneImpactSpec\(bullet,g\.blastRadius\)/);
 assert.match(source,/other\.airborne\|\|d2\(other\.x/);
});
test('echo VFX are bounded and expire; distinct sound samples stay below existing heavy impact gain',()=>{
 const g={arcaneEchoBursts:[]};for(let i=0;i<100;i++)addArcaneEchoBurst(g,i,0,70);assert.equal(g.arcaneEchoBursts.length,ARCANE_ECHO.burstCap);
 const ctx=new Proxy({}, {get(){return ()=>{};},set(){return true;}});for(const t of [0,.1,.2,.42])drawArcaneEchoBurst(ctx,{x:0,y:0,r:70,t});
 const sounds=makeSpellBuffers({sampleRate:8000,createBuffer:(_channels,len)=>({getChannelData:()=>new Float32Array(len)})});
 assert.equal(sounds.echo_cast.length,3);assert.equal(sounds.echo_impact.length,3);assert.ok(spellGain('echo_impact')<spellGain('impact'));
});
test('continuous basic cast pose and rapid pose work without changing gameplay timing',()=>{
 const p={hp:115,turn:0,animationClock:0};
 const a={attackState:{t:.20,hitAt:.23,duration:.48,angle:0}};
 assert.equal(sorcererPose(p,a).name,'attack');a.attackState.t=.26;assert.equal(sorcererPose(p,a).name,'attack');
 assert.equal(sorcererPose(p,{time:1.08,rapidAttackPose:{startedAt:1,duration:.2,angle:0}}).name,'attack');
});
test('runtime collision applies the wide echo only on first hit and ignores airborne enemies',()=>{
 const first={x:20,y:0,r:8,hp:200},near={x:20,y:62,r:8,hp:200},far={x:20,y:83,r:8,hp:200},airborne={x:20,y:30,r:8,hp:200,airborne:true};
 const g={enemies:[first,near,far,airborne],bullets:[{x:0,y:0,vx:340,vy:0,r:10,life:1,remaining:2,hit:new Set(),damage:72,arcaneEcho:true}],blastRadius:48,arcaneEchoBursts:[]},cues=[];
 const step=runInNewContext('function step(g,dt){'+part('  const bulletGrid=new Map()','  for(const shot of g.hostileShots)')+'};step',{
  sorcerer:true,necromancer:false,d2:(x,y,a,b)=>(x-a)**2+(y-b)**2,enemyDamageFactor:()=>1,damageNumber(){},newParticle(){},killEnemy(){},recycleProjectile(){},playSpellSound:k=>cues.push(k),arcaneImpactSpec,addArcaneEchoBurst
 });
 step(g,.1);assert.equal(first.hp,128);assert.equal(near.hp,164);assert.equal(far.hp,200);assert.equal(airborne.hp,200);
 assert.equal(g.bullets[0].damage,48);assert.equal(g.arcaneEchoBursts.length,1);assert.deepEqual(cues,['echo_impact']);
 step(g,.1);assert.equal(g.arcaneEchoBursts.length,1);
});

test('Echo is a one-time Sorcerer-only passive card and resets on every run',()=>{
 const context={upgrades:[ARCANE_ECHO_UPGRADE],sorcerer:true,necromancer:false,ranger:false,ranged:true,RUN_PASSIVE_LIMIT:3,RUN_ABILITY_LIMIT:4};
 const eligible=runInNewContext(part('const isRunPassive=','function rollUpgrades(')+';eligibleUpgrades',context);
 const g={arcaneCharge:0,arcaneEchoUnlocked:false,runAbilities:new Set(),runPassiveIds:new Set(),unlockedAbilities:[]};
 assert.equal(advanceArcaneEcho(g),false);assert.equal(g.arcaneCharge,0);
 assert.equal(eligible(g)[0].id,'arcane_echo');assert.equal(eligible(g)[0].fixedRarity,'Rare');
 context.sorcerer=false;assert.equal(eligible(g).length,0);context.sorcerer=true;
 g.runPassiveIds=new Set(['a','b','c']);assert.equal(eligible(g).length,0);
 g.runPassiveIds.clear();ARCANE_ECHO_UPGRADE.apply(g);assert.equal(eligible(g).length,0);
 assert.match(source,/ARCANE_ECHO_UPGRADE,\n  \{id:'arcane_power'/);assert.match(source,/arcaneEchoUnlocked:false,arcaneCharge:0/);
});
