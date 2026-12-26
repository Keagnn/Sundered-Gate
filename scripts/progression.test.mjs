import {test} from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {characterProgress,addMastery} from '../public/mastery-ledger.js';
import {sharedAbilities,meetsAbilityRequirement,availableAbilityIds} from '../public/ability-catalog.js';

test('browser progression isolates account and guest data and retries cumulative checkpoints',async()=>{
 const values=new Map();
 globalThis.localStorage={get length(){return values.size;},getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k),key:i=>[...values.keys()][i]??null};
 globalThis.window=new EventTarget();globalThis.document=new EventTarget();
 if(!globalThis.crypto)globalThis.crypto=webcrypto;
 const originalInterval=globalThis.setInterval;globalThis.setInterval=()=>0;
 const user={id:'account-A',username:'exile',gold:500,unlocked:[],threshold_cleared:false,revision:0,mastery:{warrior:{xp:0,ranks:{},classXp:{}}}};
 const seen=new Map();let signedIn=false,dropResponse=false,holdNextCheckpoint=null;
 globalThis.fetch=async(_url,opts)=>{
   const b=opts.body?JSON.parse(opts.body):null;let response;
   if(!b)response={account:signedIn?user:null};
   else if(b.action==='authChallenge'){response={token:'mock-token',difficulty:4,expiresInMs:180000};}
   else if(b.action==='login'){assert.equal(b.proof.token,'mock-token');assert.ok(Number.isInteger(b.proof.counter));signedIn=true;response={account:user};}
   else if(b.action==='logout'){signedIn=false;response={account:null};}
   else if(b.action==='checkpoint'){
     assert.equal(b.accountId,user.id);
     if(holdNextCheckpoint){const gate=holdNextCheckpoint;holdNextCheckpoint=null;await gate;}
     const old=seen.get(b.runId)||{gold:0,xp:0};user.gold+=Math.max(0,b.gold-old.gold);addMastery(user.mastery.warrior,Math.max(0,(b.masteryXp||0)-old.xp),b.classId);seen.set(b.runId,{gold:Math.max(b.gold,old.gold),xp:Math.max(b.masteryXp||0,old.xp),finished:old.finished||b.finished});user.threshold_cleared||=b.cleared;user.revision++;
     if(dropResponse){dropResponse=false;throw Error('response lost');}
     response={account:user};
   }else if(b.action==='equipFamiliar'){
     assert.equal(b.accountId,user.id);assert.ok(user.unlocked.includes('familiar_ashwing'));user.mastery.equippedFamiliar=b.familiarId;user.revision++;response={account:user,equipped:true};
   }else if(b.action==='purchase'){
     user.gold-=sharedAbilities.find(a=>a.id===b.ability).cost;user.unlocked.push(b.ability);user.revision++;response={account:user,purchased:true};
   }
   return new Response(JSON.stringify(response),{status:200,headers:{'Content-Type':'application/json'}});
 };
 try{
  const p=await import('../public/progression.js');
  await p.initProgress();assert.equal(p.readProgress().gold,0);
  p.addGold(149);assert.equal(p.readProgress().gold,149);
  assert.equal(await p.buyAbility('firebolt'),false);
  values.set('sg-mastery-v1:warrior',JSON.stringify({xp:749,ranks:{},classXp:{sorcerer:749}}));
  assert.equal(await p.buyAbility('firebolt'),false);
  values.set('sg-mastery-v1:warrior',JSON.stringify({xp:750,ranks:{},classXp:{sorcerer:750}}));
  assert.equal(await p.buyAbility('firebolt'),false);assert.equal(p.readProgress().gold,149);
  p.addGold(351);
  assert.equal(await p.buyAbility('firebolt'),true);
  assert.equal(p.readProgress().gold,350);
  await p.signIn('login','exile','test-only-password');
  assert.equal(p.readProgress().gold,500);
  assert.equal(await p.buyAbility('firebolt'),false);
  p.beginProgressRun('ranger');p.addGold(50);p.earnCloudMastery(999,'ranger');dropResponse=true;
  assert.equal(await p.flushProgress(),false);assert.equal(p.readProgress().gold,550);
  assert.equal(await p.flushProgress(),true);assert.equal(p.readProgress().gold,550);
  p.markThresholdCleared();await p.flushProgress();
  assert.equal(p.readProgress().threshold_cleared,true);
  assert.equal(await p.buyAbility('arrowrain'),false);
  assert.equal(await p.buyAbility('firebolt'),false);
  p.earnCloudMastery(1,'ranger');
  assert.equal(await p.buyAbility('arrowrain'),true);assert.equal(p.readProgress().gold,400);
  assert.deepEqual(p.readProgress().unlocked,['arrowrain']);
  assert.equal(await p.buyAbility('whirlwind'),false);
  assert.equal(await p.buyAbility('arrowrain'),false);
  await p.signOut();assert.equal(p.readProgress().gold,350);assert.deepEqual(p.readProgress().unlocked,['firebolt']);assert.equal(p.readProgress().threshold_cleared,false);
  await p.signIn('login','exile','test-only-password');assert.equal(p.readProgress().gold,400);
  // A final checkpoint arriving during another upload must still reach the account.
  p.beginProgressRun('warrior');p.addGold(20);p.earnCloudMastery(100,'warrior');
  let release;holdNextCheckpoint=new Promise(resolve=>{release=resolve;});
  const inFlight=p.flushProgress();
  p.earnCloudMastery(150,'warrior');p.addGold(30);
  const completion=p.finishProgressRun({score:900,seconds:60,kills:30});
  release();assert.equal(await inFlight,true);assert.equal(await completion,true);
  assert.equal(user.mastery.warrior.classXp.warrior,250);
  assert.equal(user.gold,450);
  assert.ok([...seen.values()].some(r=>r.finished&&r.xp===250&&r.gold===50));
  p.beginProgressRun('sorcerer');p.earnCloudMastery(1000,'sorcerer');
  assert.equal(await p.finishProgressRun({score:2500,seconds:300,kills:100}),true);
  assert.equal(await p.buyAbility('firebolt'),true);
  assert.equal(p.readProgress().gold,300);
  // Abandon a new run before death/completion. The early exit must save the
  // newest cumulative XP even while an earlier checkpoint is uploading.
  p.beginProgressRun('warrior');p.earnCloudMastery(100,'warrior');
  let releaseExit;holdNextCheckpoint=new Promise(resolve=>{releaseExit=resolve;});
  const earlier=p.flushProgress();p.earnCloudMastery(225,'warrior');
  const exiting=p.flushAllProgress();releaseExit();
  assert.equal(await earlier,true);assert.equal(await exiting,true);
  assert.equal(user.mastery.warrior.classXp.warrior,575);
  assert.ok([...seen.values()].some(r=>r.xp===325&&!r.finished));
  assert.equal(p.progressStatus(),'exile · CLOUD SAVED');
  await p.signOut();
  // A second browser with no local storage or pending checkpoint must restore the same server data.
  const fresh=new Map();globalThis.localStorage={get length(){return fresh.size;},getItem:k=>fresh.get(k)||null,setItem:(k,v)=>fresh.set(k,v),removeItem:k=>fresh.delete(k),key:i=>[...fresh.keys()][i]??null};
  globalThis.window=new EventTarget();globalThis.document=new EventTarget();
  const other=await import('../public/progression.js?second-device');
  await other.initProgress();assert.equal(other.readProgress().gold,0);
  await other.signIn('login','exile','test-only-password');
  assert.deepEqual(other.readProgress().unlocked.sort(),['arrowrain','firebolt']);
  assert.equal(other.readProgress().gold,300);assert.equal(other.readProgress().threshold_cleared,true);
  assert.equal(characterProgress(other.cloudMastery(),'warrior').level,3);
  assert.equal(characterProgress(other.cloudMastery(),'ranger').level,5);
  assert.equal(characterProgress(other.cloudMastery(),'sorcerer').level,5);
  assert.equal(other.progressStatus(),'exile · CLOUD SAVED');
  // Existing discoveries survive the legacy ID and equipping is saved to the account.
  user.unlocked.push('familiar_ashwing');user.revision++;
  await other.signOut();await other.signIn('login','exile','test-only-password');
  assert.ok(other.readProgress().unlocked.includes('familiar_ashwing'));
  assert.equal(other.familiarEquipped(),false);
  assert.equal(await other.equipFamiliar(true),true);assert.equal(other.familiarEquipped(),true);
  await other.signOut();await other.signIn('login','exile','test-only-password');
  assert.equal(other.familiarEquipped(),true);assert.equal(await other.equipFamiliar(false),true);assert.equal(other.familiarEquipped(),false);
  await other.signOut();

 }finally{globalThis.setInterval=originalInterval;}
});

test('Character levels are independent, capped at twenty, and do not consume mastery XP',()=>{
 const ledger={xp:0,ranks:{},classXp:{}};
 assert.equal(characterProgress(ledger,'warrior').level,1);
 addMastery(ledger,249,'warrior');
 assert.equal(characterProgress(ledger,'warrior').level,1);
 assert.equal(characterProgress(ledger,'warrior').xpIntoLevel,249);
 addMastery(ledger,1,'warrior');
 assert.equal(characterProgress(ledger,'warrior').level,2);
 const knockback=sharedAbilities.find(a=>a.id==='knockback'),fireball=sharedAbilities.find(a=>a.id==='firebolt');
 assert.equal(meetsAbilityRequirement(knockback,ledger),false);
 addMastery(ledger,250,'warrior');assert.equal(meetsAbilityRequirement(knockback,ledger),false);
 addMastery(ledger,250,'warrior');assert.equal(meetsAbilityRequirement(knockback,ledger),false);
 addMastery(ledger,250,'warrior');assert.equal(meetsAbilityRequirement(knockback,ledger),true);
 assert.equal(meetsAbilityRequirement(fireball,ledger),false);
 addMastery(ledger,1000,'sorcerer');
 assert.equal(characterProgress(ledger,'sorcerer').level,5);
 assert.equal(characterProgress(ledger,'ranger').level,1);
 assert.equal(meetsAbilityRequirement(fireball,ledger),true);
 assert.ok(availableAbilityIds(['firebolt'],'warrior_sword').includes('firebolt'));
 ledger.ranks.arcaneAffinity=1;
 assert.equal(characterProgress(ledger,'sorcerer').level,5);
 addMastery(ledger,100000,'sorcerer');
 assert.equal(characterProgress(ledger,'sorcerer').level,20);
 assert.equal(characterProgress(ledger,'sorcerer').maxed,true);
 assert.equal(characterProgress(ledger,'sorcerer').xp,101000);
 assert.equal(characterProgress({classXp:{sorcerer:4749}},'sorcerer').level,19);
 assert.equal(characterProgress({classXp:{sorcerer:4750}},'sorcerer').level,20);
 assert.equal(characterProgress({classXp:{sorcerer:4750}},'sorcerer').maxed,true);
 const veteran={xp:5500,ranks:{arcaneAffinity:12},classXp:{sorcerer:5500}};
 assert.equal(characterProgress(veteran,'sorcerer').level,20);assert.equal(characterProgress(veteran,'sorcerer').xp,5500);assert.equal(veteran.ranks.arcaneAffinity,12);
});

test('Shared Skills UI groups every ability by its unlock class and clearly shows all unlock states',async()=>{
 const {readFileSync}=await import('node:fs'),{default:vm}=await import('node:vm');
 const html=readFileSync(new URL('../public/classes.html',import.meta.url),'utf8');
 const section=html.slice(html.indexOf('function shopActions('),html.indexOf("window.addEventListener('sg-class-change',renderShop)"));
 const {CHARACTER_LEVEL_CAP,CHARACTER_LEVEL_XP}=await import('../public/mastery-ledger.js');
 const makeNode=()=>({textContent:'',children:[],style:{},dataset:{},hidden:false,classList:{toggle(){}},append(...nodes){this.children.push(...nodes);},replaceChildren(){this.children=[];},setAttribute(){},addEventListener(){}});
 const nodes=new Map();
 const document={getElementById:id=>{if(!nodes.has(id))nodes.set(id,makeNode());return nodes.get(id);},createElement:makeNode};
 const options={warrior:{name:'Warrior',available:true},ranger:{name:'Ranger',available:true},sorcerer:{name:'Sorcerer',available:true},necromancer:{name:'Necromancer',available:true}};
 const ledger={xp:900,ranks:{},classXp:{warrior:100,ranger:300,sorcerer:500}},progress={gold:500,unlocked:['arrowrain']};
 const context=vm.createContext({document,options,mastery:()=>ledger,readProgress:()=>progress,selectedClass:()=>context.selected,selected:'warrior',characterProgress,CHARACTER_LEVEL_CAP,CHARACTER_LEVEL_XP,sharedAbilities,meetsAbilityRequirement,rarityColors:{},previewId:null,shopReady:true,purchasing:false,progressBlocked:()=>false,stopPreviewAudio(){},collapsedSkillPaths:new Set()});
 vm.runInContext(section+'\nrenderShop();',context);
 const groups=nodes.get('abilityOffers').children;
 assert.equal(groups.length,4);
 const all=groups.flatMap(group=>group.children.slice(3));
 assert.equal(all.length,11);
 const card=name=>all.find(tile=>tile.children[1].textContent===name);
 assert.equal(card('Knockback').dataset.owned,'false');
 assert.equal(card('Arrow Rain').dataset.owned,'true');
 assert.equal(card('Arrow Rain').children[2].textContent,'LV 5');
 assert.equal(card('Arcane Aegis').children[2].textContent,'LV 10');
 assert.equal(card('Shrapnel Trap').children[2].textContent,'LV 12');
 assert.equal(card('Void Arrow').children[2].textContent,'LV 18');
 assert.equal(card('Knockback').dataset.state,'level-locked');
 assert.equal(card('Arrow Rain').dataset.state,'owned');
 ledger.classXp.warrior=2250;vm.runInContext('renderShop()',context);
 const updated=nodes.get('abilityOffers').children.flatMap(group=>group.children.slice(3));
 assert.equal(updated.find(tile=>tile.children[1].textContent==='Arcane Aegis').dataset.state,'available');
 ledger.classXp.warrior=100;vm.runInContext('renderShop()',context);
 const preview=id=>{context.previewId=id;vm.runInContext('renderShop()',context);return nodes.get('abilityPreviewPurchase');};
 assert.equal(preview('knockback').dataset.state,'level-locked');
 assert.match(nodes.get('abilityPreviewRequirement').textContent,/WARRIOR LEVEL 5 REQUIRED/);
 assert.equal(preview('arrowrain').dataset.state,'owned');
 assert.match(nodes.get('abilityPreviewRequirement').textContent,/Unlocked for all classes/);
 ledger.classXp.sorcerer=749;assert.equal(preview('firebolt').dataset.state,'level-locked');
 assert.match(nodes.get('abilityPreviewRequirement').textContent,/SORCERER LEVEL 4 REQUIRED/);
 ledger.classXp.sorcerer=750;assert.equal(preview('firebolt').dataset.state,'available');
 assert.equal(nodes.get('abilityPreviewMeta').textContent,'150 GOLD');
 progress.gold=149;assert.equal(preview('firebolt').dataset.state,'unaffordable');
 assert.match(nodes.get('abilityPreviewGoldNote').textContent,/Need 1 more gold/);
 progress.gold=150;assert.equal(preview('firebolt').dataset.state,'available');progress.gold=500;
 assert.equal(preview('arcane_orbs').dataset.state,'level-locked');
 assert.equal(preview('stormcaller').dataset.state,'level-locked');
 assert.equal(preview('grasp_of_the_dead').dataset.state,'level-locked');
 ledger.classXp.necromancer=3000;assert.equal(preview('grasp_of_the_dead').dataset.state,'available');assert.equal(nodes.get('abilityPreviewMeta').textContent,'275 GOLD');
 assert.equal(nodes.get('warriorLevel').textContent,'LV 1');
 assert.equal(nodes.get('sorcererLevel').textContent,'LV 4');
 context.selected='sorcerer';vm.runInContext('renderShop()',context);
 assert.equal(nodes.get('classLevelLabel').textContent,'CHARACTER LEVEL 4 / 20');
 assert.equal(nodes.get('abilityOffers').children.length,4);
});


test('Every run exit waits for earned XP and a confirmed account checkpoint; failed saves can retry',async()=>{
 const {readFileSync}=await import('node:fs'),{default:vm}=await import('node:vm');
 const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const html=readFileSync(new URL('../public/play.html',import.meta.url),'utf8');
 for(const overlay of ['startOverlay','pauseOverlay','upgradeOverlay','endOverlay']){
   const markup=html.slice(html.indexOf('id="'+overlay+'"'));
   const line=markup.split('\n')[0];
   assert.match(line,/data-save-exit href="\/"[^>]*>Save &amp; Return Home/);
   assert.equal((line.match(/data-save-exit/g)||[]).length,1);
 }
 assert.doesNotMatch(html,/href="\/maps\.html"/);
 const links=['/','/'].map(href=>({href,textContent:'Save & Return',setAttribute(){},removeAttribute(){},addEventListener(_event,fn){this.click=fn;}}));
 const buttons=new Map();
 const navigated=[],awarded=[],killCheckpoints=[];
 const context=vm.createContext({game:{masteryPending:10,masteryRemainder:50,runMasteryXp:0,kills:10,savedKills:0},recordRunKills:(delta,total)=>killCheckpoints.push([delta,total]),classId:'sorcerer',developerMode:false,mode:'paused',leavingRun:false,document:{querySelectorAll:()=>links},window:{addEventListener(){}},location:{assign:href=>navigated.push(href)},getAccount:()=>({id:'player'}),earnMastery:(xp,id)=>{awarded.push([xp,id]);return true;},$:id=>{if(!buttons.has(id))buttons.set(id,{disabled:false});return buttons.get(id);},setTimeout:()=>0});
 const award=source.slice(source.indexOf('function awardRunMastery('),source.indexOf('function tickGame('));
 const exit=source.slice(source.indexOf('// All explicit run exits'),source.indexOf("$('restartBtn').addEventListener"));
 vm.runInContext(award+exit,context);
 let resolve;context.flushAllProgress=()=>new Promise(r=>{resolve=r;});
 const event={button:0,preventDefault(){}};
 const pending=links[0].click(event);
 assert.deepEqual(awarded,[[8,'sorcerer']]);assert.equal(context.game.masteryPending,0);
 assert.equal(context.game.runMasteryXp,8);assert.deepEqual(navigated,[]);
 assert.equal(buttons.get('resumeBtn').disabled,true);
 // Multiple clicks during sync do not navigate early or duplicate XP.
 await links[1].click(event);assert.deepEqual(navigated,[]);
 resolve(false);await pending;
 assert.match(links[0].textContent,/SAVE PENDING/);assert.equal(buttons.get('resumeBtn').disabled,false);
 context.flushAllProgress=async()=>true;await links[0].click(event);
 assert.deepEqual(navigated,['/']);assert.deepEqual(awarded,[[8,'sorcerer']]);assert.deepEqual(killCheckpoints,[[10,10]]);
});


test('New permanent mastery awards use 80% of base XP with batching and failed-save retry intact',async()=>{
 const {readFileSync}=await import('node:fs'),{default:vm}=await import('node:vm');
 const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 for(const classId of ['warrior','ranger','sorcerer']){
  let received=0,allow=true;
  const ctx=vm.createContext({classId,developerMode:false,earnMastery:(xp,id)=>{assert.equal(id,classId);if(!allow)return false;received+=xp;return true;}});
  vm.runInContext(source.slice(source.indexOf('function awardRunMastery('),source.indexOf('function tickGame(')),ctx);
  const g={masteryPending:0,masteryRemainder:0,runMasteryXp:0,kills:0,savedKills:0};
  for(let i=0;i<100;i++){g.masteryPending++;assert.equal(ctx.settleRunMastery(g),true);}
  assert.equal(received,80);assert.equal(g.runMasteryXp,80);assert.equal(g.masteryRemainder,0);
  g.masteryPending=25;allow=false;assert.equal(ctx.settleRunMastery(g),false);assert.equal(g.masteryPending,25);assert.equal(received,80);
  allow=true;assert.equal(ctx.settleRunMastery(g),true);assert.equal(received,100);assert.equal(g.masteryPending,0);
  ctx.developerMode=true;g.masteryPending=250;assert.equal(ctx.settleRunMastery(g),true);assert.equal(received,100);
 }
});

test('Death screen reports permanent XP, character level gains, progress and max level',async()=>{
 const {readFileSync}=await import('node:fs'),{default:vm}=await import('node:vm');
 const {CHARACTER_LEVEL_CAP}=await import('../public/mastery-ledger.js');
 const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const html=readFileSync(new URL('../public/play.html',import.meta.url),'utf8');
 const ids=['endCharacterProgress','endCharacterXp','endCharacterLevel','endCharacterLevelUp','endCharacterXpBar','endCharacterXpNext','endCharacterXpPending'];
 const nodes=Object.fromEntries(ids.map(id=>[id,{hidden:true,textContent:'',value:0,max:250}]));
 for(const id of ids)assert.ok(html.includes('id="'+id+'"'),id);
 let ledger={classXp:{ranger:620}},g={runMasteryXp:90,characterStartLevel:3,masteryPending:0};
 const context=vm.createContext({$:id=>nodes[id],classId:'ranger',developerMode:false,mastery:()=>ledger,characterProgress,CHARACTER_LEVEL_CAP});
 vm.runInContext(source.slice(source.indexOf('function renderEndCharacterProgress('),source.indexOf('function endRun()')),context);
 const render=()=>context.renderEndCharacterProgress(g);
 render();assert.equal(nodes.endCharacterXp.textContent,'+90');assert.equal(nodes.endCharacterLevel.textContent,'Ranger · Level 3');
 assert.equal(nodes.endCharacterLevelUp.hidden,true);assert.equal(nodes.endCharacterXpBar.value,120);
 assert.match(nodes.endCharacterXpNext.textContent,/130 to Level 4/);
 ledger.classXp.ranger=750;g.runMasteryXp=220;render();assert.equal(nodes.endCharacterLevel.textContent,'Ranger · Level 3 → 4');
 assert.equal(nodes.endCharacterLevelUp.hidden,false);assert.equal(nodes.endCharacterLevelUp.textContent,'LEVEL UP!');
 ledger.classXp.ranger=1300;g.runMasteryXp=770;render();assert.equal(nodes.endCharacterLevelUp.textContent,'LEVEL UP! +3 LEVELS');
 ledger.classXp.ranger=4750;g.characterStartLevel=19;g.runMasteryXp=250;render();
 assert.equal(nodes.endCharacterLevel.textContent,'Ranger · Level 19 → 20');
 assert.equal(nodes.endCharacterXpBar.value,250);assert.match(nodes.endCharacterXpNext.textContent,/MAX LEVEL REACHED/);
 g.characterStartLevel=20;g.runMasteryXp=0;g.masteryPending=10;render();
 assert.equal(nodes.endCharacterLevelUp.hidden,true);assert.equal(nodes.endCharacterXp.textContent,'+0');assert.equal(nodes.endCharacterXpPending.hidden,false);
 g.masteryPending=0;render();assert.equal(nodes.endCharacterXpPending.hidden,true);
 context.developerMode=true;render();assert.equal(nodes.endCharacterProgress.hidden,true);
 assert.match(source,/settleRunMastery\(game\);[\s\S]*?renderEndCharacterProgress\(game\);[\s\S]*?finishProgressRun/);
});

test('Death music uses one loop, honors music volume and ignores late loading after restart',async()=>{
 const {createDeathMusic}=await import('../public/death-music.js');
 let volume=1,visible=true,resolve,fetches=0,sources=[],gains=[];
 const ctx={state:'running',currentTime:1,destination:{},decodeAudioData:async bytes=>bytes,
  createBufferSource(){const s={loop:false,started:0,stopped:0,connect(){},disconnect(){},start(){this.started++},stop(){this.stopped++}};sources.push(s);return s;},
  createGain(){const g={gain:{value:0,setTargetAtTime(v){this.value=v;}},connect(){},disconnect(){}};gains.push(g);return g;}};
 const music=createDeathMusic({getContext:()=>ctx,getVolume:()=>volume,isVisible:()=>visible,load:()=>{fetches++;return new Promise(r=>resolve=r);}});
 const request=music.preload();music.start();music.stop();await Promise.resolve();resolve({decoded:true});await request;
 assert.equal(fetches,1);assert.equal(sources.length,0,'late audio must not play in a new run');
 music.start();music.start();assert.equal(sources.length,1);assert.equal(sources[0].loop,true);assert.equal(gains[0].gain.value,.5);
 volume=.3;music.sync();assert.equal(gains[0].gain.value,.15);
 visible=false;music.sync();assert.equal(sources[0].stopped,1);
 visible=true;music.sync();assert.equal(sources.length,2);
 volume=0;music.sync();assert.equal(sources[1].stopped,1);
 volume=1;music.sync();assert.equal(sources.length,3);
 music.stop();music.sync();assert.equal(sources[2].stopped,1);assert.equal(sources.length,3);
});

test('Shared skill prices preserve early, mid and late progression without pricing class signature skills',()=>{
 const expected={grave_mist:125,grasp_of_the_dead:275,knockback:125,firebolt:150,arrowrain:150,aegis:250,shrapnel_trap:275,arcane_orbs:300,stormcaller:500,void_arrow:1000,rift:1000};
 assert.deepEqual(Object.fromEntries(sharedAbilities.map(a=>[a.id,a.cost])),expected);
 assert.equal(sharedAbilities.reduce((total,a)=>total+a.cost,0),4150);
 const expectedGates={grave_mist:4,grasp_of_the_dead:13,knockback:5,firebolt:4,arrowrain:5,aegis:10,shrapnel_trap:12,arcane_orbs:10,stormcaller:18,void_arrow:18,rift:19};
 assert.deepEqual(Object.fromEntries(sharedAbilities.map(a=>[a.id,a.requiredLevel])),expectedGates);
 const early=sharedAbilities.filter(a=>a.requiredLevel<=5),mid=sharedAbilities.filter(a=>a.requiredLevel>=10&&a.requiredLevel<=15),late=sharedAbilities.filter(a=>a.requiredLevel>=18);
 assert.equal(early.length,4);assert.equal(mid.length,4);assert.equal(late.length,3);
 assert.ok(Math.max(...early.map(a=>a.cost))<Math.min(...mid.map(a=>a.cost)));
 assert.ok(Math.max(...mid.map(a=>a.cost))<Math.min(...late.map(a=>a.cost)));
 for(const skill of sharedAbilities){
  assert.ok(skill.requiredLevel<=20,skill.id);
  const requiredXp=(skill.requiredLevel-1)*250;
  assert.equal(meetsAbilityRequirement(skill,{classXp:{[skill.unlockClass]:requiredXp-1}}),false,skill.id);
  assert.equal(meetsAbilityRequirement(skill,{classXp:{[skill.unlockClass]:requiredXp}}),true,skill.id);
  assert.ok(availableAbilityIds([skill.id],'warrior_sword').includes(skill.id),'prior unlock persists '+skill.id);
 }
});
