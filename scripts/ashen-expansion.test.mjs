import {BASE_MOVE_SPEED} from '../public/player-movement.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {chooseAshenEnemy,ashenAttackSpec} from '../public/ashen-enemies.js';
import {bellShouldSpawn,expansionCast,expansionRelease,advanceExpansionHazards,expansionZoneMultiplier} from '../public/ashen-expansion.js';
import {createArchon,beginArchonPhaseTwo,advanceArchon,archonHits,makeArchonTell,ARCHON_HEALTH,ARCHON_DAMAGE,prepareArchonPlaytest} from '../public/archon-arena.js';
test('new enemies enter only on their designed waves',()=>{
 for(let i=0;i<100;i++){let r=i/100;assert.notEqual(chooseAshenEnemy(5,r),'ashbound_penitent');assert.notEqual(chooseAshenEnemy(10,r),'shattered_oracle');}
 assert.equal(chooseAshenEnemy(6,.01),'ashbound_penitent');assert.equal(chooseAshenEnemy(11,.01),'shattered_oracle');
 assert.equal(bellShouldSpawn({time:839,enemies:[]}),false);assert.equal(bellShouldSpawn({time:840,enemies:[]}),true);assert.equal(bellShouldSpawn({time:900,enemies:[{miniBoss:true,hp:1}]}),false);
});
test('oracle spread locks aim and respects projectile cap',()=>{
 const e={kind:'shattered_oracle',x:0,y:0,hp:100,maxHp:100},p={x:100,y:0,r:10},g={player:p,hostileShots:Array(108).fill(null)},s=ashenAttackSpec(e),a=expansionCast(e,p,s);
 p.y=150;expansionRelease(g,e,a,s,()=>{},()=>{});assert.equal(g.hostileShots.length,110);assert.equal(g.hostileShots.at(-1).angle,0);
});
test('bell toll has fixed staggered marks and only one hit per mark',()=>{
 const p={x:150,y:0,r:10},g={player:p,hostileShots:[],expansionHazards:[]},e={kind:'bellkeeper',x:0,y:0,hp:100,maxHp:100},s=ashenAttackSpec(e),a=expansionCast(e,p,s);
 assert.equal(a.type,'toll');expansionRelease(g,e,a,s,()=>{},()=>{});assert.equal(g.expansionHazards.length,3);let hits=0;for(let i=0;i<80;i++)advanceExpansionHazards(g,.04,()=>hits++,()=>{});assert.equal(hits,1);assert.equal(g.expansionHazards.length,0);
});
test('ash and silence only affect players inside the active area',()=>{
 const g={player:{x:0,y:0,r:10},expansionHazards:[{kind:'ash',age:1,warning:.2,r:40,x:0,y:0},{kind:'silence',age:1,warning:.2,r:40,x:0,y:0}]};
 assert.equal(expansionZoneMultiplier(g,'ash'),.74);assert.equal(expansionZoneMultiplier(g,'silence'),1.4);g.player.x=80;assert.equal(expansionZoneMultiplier(g,'ash'),1);assert.equal(expansionZoneMultiplier(g,'silence'),1);
});
test('Archon phase change preserves entry scaling, protects transformation, and resumes attacks',()=>{
 const b=createArchon(1.2),p={x:0,y:245,r:12};assert.equal(b.maxHp,Math.round(ARCHON_HEALTH.one*1.2));b.hp=0;assert.equal(beginArchonPhaseTwo(b),true);assert.equal(b.maxHp,Math.round(ARCHON_HEALTH.two*1.2));b.hp-=100;assert.equal(b.hp,b.maxHp);for(let i=0;i<100;i++)advanceArchon(b,p,.025,()=>{});assert.equal(b.shellClosed,false);b.hp-=100;assert.equal(b.hp,b.maxHp-100);for(let i=0;i<300;i++)advanceArchon(b,p,.025,()=>{});assert.ok(b.attackStep>0);
});
test('Archon tells have escapable geometry and fixed positions',()=>{
 const p={x:0,y:245,r:12},b=createArchon();for(let i=0;i<60;i++)advanceArchon(b,p,.05,()=>{});const t=b.tell||b.impact;assert.ok(t);assert.equal(archonHits({type:'blade',x:0,y:0,angle:0,r:180,half:1}, {x:100,y:0,r:10}),true);assert.equal(archonHits({type:'blade',x:0,y:0,angle:0,r:180,half:1},{x:-100,y:0,r:10}),false);assert.equal(archonHits({type:'sanctuary',safe:{x:0,y:0,r:78}},{x:0,y:0,r:10}),false);
});

test('expanded detailed rigs draw all direction, cast and phase variants without modifying actors',async()=>{
 const {drawAshenEnemy,drawAshenTelegraph,ASHEN_ENEMY_SPECS}=await import('../public/ashen-enemies.js');
 const {drawArchon,drawArchonTelegraphs}=await import('../public/archon-arena.js');
 const c=new Proxy({}, {get(){return ()=>{};},set(){return true;}});
 for(const k of ['ashbound_penitent','shattered_oracle','bellkeeper'])for(let dir=0;dir<8;dir++)for(const type of k==='bellkeeper'?['toll','sweep','silence']:k==='shattered_oracle'?['shards']:['censer']){
  const e={kind:k,x:0,y:0,r:ASHEN_ENEMY_SPECS[k][2],facing:dir*Math.PI/4,ashAttack:{type,t:.8,windup:1.15,angle:0},bellEnraged:k==='bellkeeper'};
  const before=structuredClone(e);drawAshenEnemy(c,e,1);drawAshenTelegraph(c,e);assert.deepEqual(e,before);e.ashAttack.t=1.4;e.ashAttack.hit=true;drawAshenEnemy(c,e,1.1);drawAshenTelegraph(c,e);
 }
 for(const form of [1,2])for(const type of ['blade','beam','cross','swords','judgment','wings','sanctuary']){
  const b={form,x:0,y:0,facing:Math.PI/2,clock:1,tell:{type,age:.8,duration:1.2,x:0,y:0,r:100,half:1,angle:0,marks:[{x:0,y:0}],safe:{x:20,y:20,r:50}}};
  const before=structuredClone(b);drawArchon(c,b);drawArchonTelegraphs(c,b);assert.deepEqual(b,before);b.impact={...b.tell,age:.15};b.tell=null;drawArchon(c,b);drawArchonTelegraphs(c,b);
 }
});

test('Archon balance remains fixed at entry with a fair escalating two-phase damage budget',()=>{
 assert.equal(ARCHON_HEALTH.one+ARCHON_HEALTH.two,72000);
 assert.ok(Math.max(...Object.values(ARCHON_DAMAGE.one))<=30);
 assert.ok(Math.max(...Object.values(ARCHON_DAMAGE.two))<=48);
 assert.ok(ARCHON_DAMAGE.two.blade>ARCHON_DAMAGE.one.blade);
 for(const scale of [1,1.5,2]){const b=createArchon(scale);assert.equal(b.maxHp,30000*scale);b.hp=0;beginArchonPhaseTwo(b);assert.equal(b.maxHp,42000*scale);}
});
test('All Archon attacks have an escape route at unupgraded Sorcerer speed, including corners',async()=>{
 const {constrainGuardianPlayer}=await import('../public/guardian-arena.js');
 const speed=BASE_MOVE_SPEED,reaction=.25;
 let tested=0,threatened=0;
 for(const form of [1,2]){
  const boss=createArchon();if(form===2){boss.hp=0;beginArchonPhaseTwo(boss);boss.phase='ready';}
  for(let bx=-220;bx<=220;bx+=110)for(let by=-220;by<=220;by+=110){
   boss.moveTo(bx,by);
   for(let px=-345;px<=345;px+=57.5)for(let py=-345;py<=345;py+=57.5){
    const heading=(Math.abs(Math.round(px/57.5))+Math.abs(Math.round(py/57.5)))%8*Math.PI/4;
    const p={x:px,y:py,r:15,moveVX:Math.cos(heading)*speed,moveVY:Math.sin(heading)*speed};if(Math.hypot(px-bx,py-by)<boss.r+p.r-1e-6)continue;
    for(const type of form===1?['blade','judgment','swords','wings']:['blade','judgment','swords','wings','beam','cross','sanctuary']){
     const t=makeArchonTell(boss,p,type);tested++;
     if(type==='sanctuary'){assert.ok(Math.abs(t.safe.x)+t.safe.r<=360&&Math.abs(t.safe.y)+t.safe.r<=360);assert.ok(Math.hypot(p.x-t.safe.x,p.y-t.safe.y)<=245.01);}
     if(!archonHits(t,p))continue;threatened++;
     const travel=speed*(t.duration-reaction);let safe=false;
     for(let d=0;d<24&&!safe;d++){
      const a=d*Math.PI*2/24,q={...p};
      for(let step=0;step<travel;step+=7){const dist=Math.min(7,travel-step);q.x+=Math.cos(a)*dist;q.y+=Math.sin(a)*dist;constrainGuardianPlayer(q,boss);if(!archonHits(t,q)){safe=true;break;}}
     }
     assert.ok(safe,`No escape for phase ${form} ${type} at boss (${bx},${by}), player (${px},${py})`);
    }
   }
  }
 }
 assert.ok(tested>40000);assert.ok(threatened>20000);
});
test('Wave-16 preview creates explicit level-28 test builds without auto-scaling the boss',()=>{
 for(const [classId,weaponId] of [['warrior','warrior_sword'],['ranger','ranger_bow'],['sorcerer','sorcerer_staff'],['necromancer','necromancer_scepter']]){
  const g={player:{weaponId,x:0,y:0},passives:{armor:5}};
  prepareArchonPlaytest(g,classId,[]);assert.equal(g.wave,16);assert.equal(g.level,28);assert.ok(g.player.maxHp>=195);assert.equal(g.player.hp,g.player.maxHp);assert.equal(g.passives.armor,0);assert.equal(g.portal.openedAt,900);assert.equal(g.bellkeeperDefeated,true);
 }
});

test('Archon combos lock aim separately, resolve once per strike, and reset at phase transition',()=>{
 const boss=createArchon(),p={x:0,y:145,r:15};boss.hp=0;beginArchonPhaseTwo(boss);boss.phase='ready';boss.elapsed=2;boss.attackStep=0;
 advanceArchon(boss,p,0,()=>{});assert.equal(boss.tell.type,'beam');assert.equal(boss.comboLeft,1);const first=boss.tell,firstAngle=first.angle;
 let hits=0;advanceArchon(boss,p,first.duration-.1,()=>hits++);assert.equal(hits,0);assert.equal(boss.tell.angle,firstAngle);
 advanceArchon(boss,p,.11,()=>hits++);assert.equal(hits,1);assert.equal(boss.tell,null);
 p.x=100;p.y=100;advanceArchon(boss,p,.24,()=>hits++);assert.equal(boss.tell,null);
 advanceArchon(boss,p,.02,()=>hits++);assert.equal(boss.tell.type,'beam');assert.notEqual(boss.tell.angle,firstAngle);assert.equal(boss.comboLeft,0);assert.equal(boss.impact.type,'beam');
 advanceArchon(boss,p,boss.tell.duration+.01,()=>hits++);assert.equal(hits,2);assert.equal(boss.tell,null);advanceArchon(boss,p,.1,()=>hits++);assert.equal(hits,2);
 const firstForm=createArchon();firstForm.comboLeft=2;firstForm.hp=0;beginArchonPhaseTwo(firstForm);assert.equal(firstForm.comboLeft,0);assert.equal(firstForm.tell,null);
});
test('Judgment barrage predicts motion but locks its ground markers at cast start',()=>{
 const b=createArchon(),p={x:0,y:160,r:15,moveVX:205,moveVY:0};b.hp=0;beginArchonPhaseTwo(b);b.phase='ready';b.elapsed=2;b.attackStep=5;
 advanceArchon(b,p,0,()=>{});const a=b.tell;assert.equal(a.type,'judgment');assert.equal(b.comboLeft,2);assert.ok(a.marks[1].x>a.marks[0].x+90);
 const old=structuredClone(a.marks);p.moveVX=-205;p.x=40;advanceArchon(b,p,.2,()=>{});assert.deepEqual(a.marks,old);
});

test('Celestial downpour is phase-two-only, locks marks, caps waves, and restores vulnerability',async()=>{
 const {beginArchonFlight,ARCHON_FLIGHT,drawArchonFlight}=await import('../public/archon-flight.js');
 const {constrainGuardianPlayer}=await import('../public/guardian-arena.js');
 const b=createArchon(),p={x:0,y:0,r:15};
 assert.equal(beginArchonFlight(b),false);b.hp=0;beginArchonPhaseTwo(b);assert.equal(beginArchonFlight(b),false);
 b.phase='ready';b.elapsed=2;b.attackStep=2;advanceArchon(b,p,0,()=>{});assert.ok(b.flight);assert.equal(b.shellClosed,true);
 const startHp=b.hp;b.hp-=1000;assert.equal(b.hp,startHp);b.moveTo(0,0);constrainGuardianPlayer(p,b);assert.equal(p.x,0);assert.equal(p.y,0);
 const ctx=new Proxy({}, {get(){return ()=>{};},set(){return true;}});
 let hits=[],emissions=0,last=[],stages=new Set();
 for(let i=0;i<700&&b.flight;i++){
  const f=b.flight;stages.add(f.stage);
  advanceArchon(b,p,.02,d=>hits.push(d));
  if(b.flight){
   assert.ok(b.flight.volleys.length<=2);assert.ok(b.flight.volleys.every(v=>v.marks.length<=ARCHON_FLIGHT.maxMarks));
   if(b.flight.emitted>emissions){emissions=b.flight.emitted;last=structuredClone(b.flight.volleys.at(-1).marks);}
   if(b.flight.volleys.length&&b.flight.volleys.at(-1).index===emissions-1)assert.deepEqual(b.flight.volleys.at(-1).marks,last);
   assert.equal(b.shellClosed,true);assert.equal(b.tell,null);if(i%20===0)drawArchonFlight(ctx,b);
  }
 }
 assert.deepEqual([...stages],['takeoff','barrage','landing']);assert.equal(emissions,8);
 assert.deepEqual(hits,[...Array(8).fill(26),30]);assert.equal(b.flight,null);assert.equal(b.shellClosed,false);
 assert.equal(b.hp,startHp);b.hp-=100;assert.equal(b.hp,startHp-100);assert.equal(b.phase,'recover');
});

test('Downpour columns leave an accessible dodge endpoint even near arena corners',async()=>{
 const {makeFlightVolley,flightBeamHits,ARCHON_FLIGHT}=await import('../public/archon-flight.js');
 let cases=0,totalMarks=0;
 for(let x=-345;x<=345;x+=57.5)for(let y=-345;y<=345;y+=57.5)for(let d=0;d<8;d++){
  const angle=d*Math.PI/4,p={x,y,r:15,moveVX:Math.cos(angle)*BASE_MOVE_SPEED,moveVY:Math.sin(angle)*BASE_MOVE_SPEED};
  const v=makeFlightVolley(p,d,cases+1);
  assert.ok(v.marks.length<=ARCHON_FLIGHT.maxMarks);assert.ok(v.marks.every(m=>Math.abs(m.x)+m.r<=360&&Math.abs(m.y)+m.r<=360));
  assert.ok(Math.hypot(v.escape.x-x,v.escape.y-y)<=BASE_MOVE_SPEED*(ARCHON_FLIGHT.warning-.25));
  assert.ok(!v.marks.some(m=>flightBeamHits(m,{...v.escape,r:p.r})));
  totalMarks+=v.marks.length;cases++;
 }
 assert.ok(cases>1300);assert.ok(totalMarks/cases>=7);
});

test('Seraphic sweep uses two locked perpendicular passes, each with one damage window',async()=>{
 const {beginArchonSweep,makeArchonSweepLane,ARCHON_SWEEP,sweepSegmentHits,drawArchonSweep}=await import('../public/archon-sweep.js');
 const {beginArchonFlight}=await import('../public/archon-flight.js');
 const {drawArchon}=await import('../public/archon-arena.js');
 const b=createArchon(),p={x:0,y:0,r:15};
 assert.equal(beginArchonSweep(b,p),false);b.hp=0;beginArchonPhaseTwo(b);
 assert.equal(beginArchonSweep(b,p),false);b.phase='ready';b.elapsed=2;b.attackStep=6;
 advanceArchon(b,p,0,()=>{});assert.ok(b.sweep);assert.equal(beginArchonFlight(b),false);
 const s=b.sweep,lane=structuredClone(s.lane),originalHp=b.hp;
 assert.equal(b.shellClosed,true);b.hp-=100;assert.equal(b.hp,originalHp);
 let hits=[];const hit=d=>hits.push(d);
 p[s.lane.cross]=20;advanceArchon(b,p,.4,hit);assert.deepEqual(s.lane,lane);assert.equal(hits.length,0);
 p.x=0;p.y=0;advanceArchon(b,p,.53,hit);assert.equal(s.stage,'charge');assert.equal(hits.length,0);
 const ctx=new Proxy({}, {get(){return ()=>{};},set(){return true;}});
 drawArchonSweep(ctx,b);drawArchon(ctx,b);
 advanceArchon(b,p,.38,hit);assert.equal(hits.length,0);advanceArchon(b,p,.05,hit);assert.deepEqual(hits,[40]);
 advanceArchon(b,p,.40,hit);assert.equal(s.stage,'warning');assert.equal(s.pass,2);assert.notEqual(s.lane.axis,lane.axis);
 const expected=structuredClone(s.lane);advanceArchon(b,p,ARCHON_SWEEP.warning,hit);assert.deepEqual(s.lane,expected);assert.equal(hits.length,1);
 advanceArchon(b,p,ARCHON_SWEEP.travel,hit);assert.deepEqual(hits,[40,40]);assert.equal(s.stage,'return');
 advanceArchon(b,p,ARCHON_SWEEP.recover,hit);assert.equal(b.sweep,null);assert.equal(b.shellClosed,false);assert.equal(b.phase,'recover');
 assert.ok(Math.abs(b.x)<=220&&Math.abs(b.y)<=220);b.hp-=100;assert.equal(b.hp,originalHp-100);
 const l=makeArchonSweepLane(p,'x',1);assert.equal(sweepSegmentHits(l,-200,-100,p),false);assert.equal(sweepSegmentHits(l,-200,200,p),true);
 assert.equal(sweepSegmentHits(l,-200,200,{x:0,y:90,r:15}),false);
});

test('Seraphic sweep always leaves reachable side-step at base movement speed',async()=>{
 const {makeArchonSweepLane,sweepSegmentHits,ARCHON_SWEEP}=await import('../public/archon-sweep.js');
 let cases=0;
 for(const r of [10,15,22])for(const axis of ['x','y'])for(const sign of [-1,1])for(let x=-360+r;x<=360-r;x+=28)for(let y=-360+r;y<=360-r;y+=28)for(const v of [-BASE_MOVE_SPEED,0,BASE_MOVE_SPEED]){
  const p={x,y,r,moveVX:v,moveVY:-v},l=makeArchonSweepLane(p,axis,sign),travel=BASE_MOVE_SPEED*(ARCHON_SWEEP.warning-.25);
  if(!sweepSegmentHits(l,-430,430,p))continue;
  const left={...p,[l.cross]:Math.max(-360+r,p[l.cross]-travel)},right={...p,[l.cross]:Math.min(360-r,p[l.cross]+travel)};
  assert.ok(!sweepSegmentHits(l,-430,430,left)||!sweepSegmentHits(l,-430,430,right));cases++;
 }
 assert.ok(cases>1000);
});
