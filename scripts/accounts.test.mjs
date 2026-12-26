import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID,createHash,createHmac} from 'node:crypto';
import {characterProgress} from '../public/mastery-ledger.js';
import {availableAbilityIds} from '../public/ability-catalog.js';
import {USERNAME_PROFANITY_ERROR,inappropriateUsername} from '../public/username-filter.js';

test('account lifecycle, isolation, durable checkpoints and atomic ability purchases',async()=>{
 const cwd=process.cwd(),dir=await mkdtemp(join(tmpdir(),'sg-accounts-'));
 const savedEnv={...process.env};
 delete process.env.VERCEL;delete process.env.SUPABASE_URL;delete process.env.SUPABASE_SERVICE_ROLE_KEY;
 process.chdir(dir);
 try{
  const {accountHandler}=await import('../server/accounts.mjs');
  const raw=(body,cookie='',ip='test-ip')=>accountHandler('POST',body,{'x-sg-request':'1',cookie},ip);
  const solve=token=>{for(let counter=0;;counter++){const h=createHash('sha256').update(token+':'+counter).digest();if(h[0]===0&&(h[1]>>>3)===0)return {token,counter};}};
  const challenge=async(action,username,ip='test-ip')=>raw({action:'authChallenge',intent:action,username},'',ip);
  const post=async(body,cookie='',ip='test-ip')=>{
    if(['register','login'].includes(body.action)&&!body.proof){
      const r=await challenge(body.action,body.username,ip);if(r.status!==200)return r;
      body={...body,proof:solve(r.body.token)};
    }
    return raw(body,cookie,ip);
  };
  const get=cookie=>accountHandler('GET',null,{cookie});
  const cookie=r=>r.headers['Set-Cookie'].split(';')[0];
  const pw='Test-only!password123';
  assert.equal((await get('')).body.account,null);
  assert.equal((await post({action:'register',username:'invalid!',password:pw})).status,400);
  assert.equal((await accountHandler('POST',{action:'register',username:'attacker',password:pw},{})).status,403);
  for(const username of ['ShIt','a55','f-u-c-k']){
    assert.equal(inappropriateUsername(username),true);
    for(const response of [await challenge('register',username,'filter-test'),await raw({action:'register',username,password:pw},'','filter-test')]){
      assert.equal(response.status,400);
      assert.equal(response.body.error,USERNAME_PROFANITY_ERROR);
    }
  }
  assert.equal(inappropriateUsername('classical'),false);
  assert.equal((await challenge('login','ShIt','filter-test')).status,200);
  const login={action:'login',username:'warrior1',password:pw};
  assert.equal((await raw(login)).status,400);
  const issued=await challenge('login','warrior1','proof-ip');
  assert.equal(issued.status,200);assert.equal(issued.body.difficulty,13);
  const proof=solve(issued.body.token);
  assert.equal((await raw({...login,proof},'','wrong-ip')).status,400);
  assert.equal((await raw({...login,username:'warrior2',proof},'','proof-ip')).status,400);
  assert.equal((await raw({...login,action:'register',proof},'','proof-ip')).status,400);
  assert.equal((await raw({...login,proof:{...proof,token:proof.token+'a'}},'','proof-ip')).status,400);
  let wrongCounter=proof.counter+1;
  while(createHash('sha256').update(proof.token+':'+wrongCounter).digest().readUInt16BE(0)<8)wrongCounter++;
  assert.equal((await raw({...login,proof:{...proof,counter:wrongCounter}},'','proof-ip')).status,400);
  const replay=await Promise.all([raw({...login,proof},'','proof-ip'),raw({...login,proof},'','proof-ip')]);
  assert.deepEqual(replay.map(r=>r.status).sort(),[400,401]);
  const registration=await post({action:'register',username:'Warrior1',password:pw,guest:{gold:500,unlocked:[],threshold_cleared:false}});
  assert.equal(registration.status,200);assert.equal(registration.body.account.username,'warrior1');assert.equal(registration.body.account.gold,500);
  assert.ok(registration.headers['Set-Cookie'].includes('HttpOnly'));assert.ok(!('password_hash' in registration.body.account));
  const a=registration.body.account.id, session=cookie(registration);
  const db=JSON.parse(await readFile(join(dir,'.local-data','accounts.json'),'utf8'));
  assert.ok(db.accounts[a].password_hash.startsWith('scrypt-v1:'));assert.ok(!JSON.stringify(db).includes(pw));
  assert.equal((await post({action:'register',username:'WARRIOR1',password:pw})).status,409);
  assert.equal((await post({action:'login',username:'warrior1',password:'wrongpassword123'})).status,401);
  const b=await post({action:'register',username:'warrior2',password:pw,guest:{unlocked:['firebolt'],mastery:{warrior:{xp:500,ranks:{health:2}},equippedSkins:{ranger:'ranger_crystal_elf'}}}},'','second-ip');
  assert.deepEqual(b.body.account.mastery.warrior,{xp:500,ranks:{health:2}});
  assert.deepEqual(b.body.account.mastery.equippedSkins,{});assert.deepEqual(b.body.account.unlocked,['firebolt']);
  assert.equal(b.body.account.gold,0);assert.notEqual(b.body.account.id,a);
  const runId=randomUUID(),checkpoint={action:'checkpoint',accountId:a,runId,gold:100,cleared:true,finished:true,score:4000,seconds:100,kills:35};
  assert.equal((await post(checkpoint,cookie(b))).status,409);
  assert.equal((await post(checkpoint,'')).status,401);
  const [r1,r2]=await Promise.all([post(checkpoint,session),post(checkpoint,session)]);
  assert.equal(r1.status,200);assert.equal(r2.status,200);
  let profile=(await get(session)).body.account;
  assert.equal(profile.gold,600);assert.equal(profile.runs_finished,1);assert.equal(profile.threshold_cleared,true);assert.equal(profile.best_score,4000);
  await post({...checkpoint,gold:120},session);await post({...checkpoint,gold:70},session);
  assert.equal((await get(session)).body.account.gold,620);
  const purchase={action:'purchase',accountId:a,ability:'arrowrain'};
  // Neither enough gold nor selecting a different class satisfies the source-class gate.
  assert.equal((await post(purchase,session)).body.purchased,false);
  assert.equal((await get(session)).body.account.gold,620);
  await post({...checkpoint,gold:120,masteryXp:999,classId:'ranger'},session);
  assert.equal((await post(purchase,session)).body.purchased,false);
  await post({...checkpoint,gold:120,masteryXp:1000,classId:'ranger'},session);
  assert.equal((await post({...purchase,ability:'firebolt'},session)).body.purchased,false);
  assert.equal((await post({...purchase,ability:'shrapnel_trap'},session)).body.purchased,false);
  const results=await Promise.all([post(purchase,session),post(purchase,session)]);
  assert.equal(results.filter(r=>r.body.purchased).length,1);
  profile=(await get(session)).body.account;assert.equal(profile.gold,470);assert.deepEqual(profile.unlocked,['arrowrain']);
  assert.equal((await post({...purchase,ability:'rift'},session)).body.purchased,false);
  assert.equal((await post({...purchase,ability:'whirlwind'},session)).status,400);
  assert.equal((await post({...purchase,ability:'__proto__'},session)).status,400);
  const equip={action:'equipSkin',accountId:a,classId:'ranger',skinId:'ranger_crystal_elf'};
  assert.equal((await post(equip,session)).body.equipped,false);
  await post({...checkpoint,gold:4120,masteryXp:1000,classId:'ranger'},session);
  assert.equal((await post({...purchase,ability:'ranger_crystal_elf'},session)).body.purchased,true);
  assert.equal((await post(equip,session)).body.equipped,true);
  assert.equal((await post({action:'masterySpend',accountId:a,skill:'health'},session)).body.purchased,true);
  assert.equal((await post({action:'masterySpend',accountId:a,skill:'damage'},session)).body.purchased,false);
  assert.equal((await post({action:'masterySpend',accountId:a,skill:'arrowPower'},session)).body.purchased,true);
  await post({...checkpoint,gold:4120,masteryXp:1000,classId:'ranger'},session);
  assert.equal((await post({...checkpoint,gold:4120,masteryXp:1000,classId:'warrior'},session)).status,400);
  assert.equal((await post({...equip,skinId:'default',onlyIfUnset:true},session)).body.account.mastery.equippedSkins.ranger,'ranger_crystal_elf');
  const signIn=await post({action:'login',username:'WARRIOR1',password:pw},'','device-2');
  assert.equal(signIn.body.account.gold,470);assert.deepEqual(signIn.body.account.unlocked,['arrowrain','ranger_crystal_elf']);
  assert.equal(signIn.body.account.mastery.equippedSkins.ranger,'ranger_crystal_elf');
  assert.deepEqual(signIn.body.account.mastery.warrior,{xp:1000,ranks:{health:1,arrowPower:1},classXp:{ranger:1000}});
  assert.equal(signIn.body.account.best_score,4000);
  const device2=cookie(signIn);
  await post({...checkpoint,runId:randomUUID(),gold:0,masteryXp:12250,classId:'warrior'},device2);
  await post({...checkpoint,runId:randomUUID(),gold:0,masteryXp:1000,classId:'sorcerer'},device2);
  assert.equal((await post({...purchase,ability:'firebolt'},device2)).body.purchased,true);
  const persisted=(await get(session)).body.account;
  assert.equal(persisted.gold,320);
  assert.deepEqual(persisted.unlocked,['arrowrain','ranger_crystal_elf','firebolt']);
  const ledger=persisted.mastery.warrior;
  assert.equal(characterProgress(ledger,'warrior').level,20);
  assert.equal(characterProgress(ledger,'ranger').level,5);
  assert.equal(characterProgress(ledger,'sorcerer').level,5);
  assert.ok(availableAbilityIds(persisted.unlocked,'warrior_sword').includes('firebolt'));
  assert.equal(persisted.mastery.equippedSkins.ranger,'ranger_crystal_elf');
  // Iron Guard consumes Warrior points, caps at 20 ranks, and persists across sessions.
  const guard={action:'masterySpend',accountId:a,skill:'projectileBlock'};
  for(let i=0;i<20;i++)assert.equal((await post(guard,device2)).body.purchased,true);
  assert.equal((await post(guard,device2)).body.purchased,false);
  const savedGuard=(await get(session)).body.account.mastery.warrior;
  assert.equal(savedGuard.ranks.projectileBlock,20);
  assert.equal(characterProgress(savedGuard,'warrior').level,20);
  // 49 Warrior points remain earned despite the new character level cap; the 20 guard ranks reduce the other branch budget.
  assert.equal(savedGuard.classXp.warrior,12250);

  // Returning home early persists character XP but does not finish the run,
  // change the best score, or award the checkpoint twice.
  const abandoned={...checkpoint,runId:randomUUID(),finished:false,cleared:false,gold:0,score:0,seconds:0,kills:0,masteryXp:250,classId:'ranger'};
  assert.equal((await post(abandoned,device2)).status,200);
  assert.equal((await post(abandoned,device2)).status,200);
  const afterExit=(await get(session)).body.account;
  assert.equal(characterProgress(afterExit.mastery.warrior,'ranger').level,6);
  assert.equal(afterExit.runs_finished,persisted.runs_finished);
  assert.equal(afterExit.best_score,persisted.best_score);

  // Familiar discovery must remain an authenticated, deterministic 3% guardian-only reward.
  const familiarId='familiar_ashwing',familiarEquip={action:'equipFamiliar',accountId:a,familiarId};
  assert.equal((await post(familiarEquip,session)).body.equipped,false);
  assert.equal((await post({...familiarEquip,familiarId:'not-a-familiar'},session)).status,400);
  const familiarRollKey=process.env.RUN_SIGNING_SECRET||'sg-local-weapon-roll',signingKey=process.env.RUN_SIGNING_SECRET||'only-for-local-development-change-me';
  const runFor=(win)=>{let id;do{id=randomUUID();}while((createHmac('sha256',familiarRollKey).update(id+':familiar:guardian:1').digest().readUInt32BE(0)/4294967296<.03)!==win);return id;};
  const signedRun=(id,seconds,mapId)=>{const raw=Buffer.from(JSON.stringify({v:1,id,at:Date.now()-seconds*1000,accountId:a,classId:'warrior',mapId})).toString('base64url');return raw+'.'+createHmac('sha256',signingKey).update(raw).digest('base64url');};
  const reward={action:'familiarReward',accountId:a,tier:'guardian',index:1},winning=signedRun(runFor(true),900);
  assert.equal((await post({...reward,token:winning,tier:'boss'},session)).status,400);
  assert.equal((await post({...reward,token:signedRun(runFor(true),60)},session)).status,400);
  assert.equal((await post({...reward,token:signedRun(runFor(false),900)},session)).body.familiar,null);
  const found=await post({...reward,token:winning},session);
  assert.equal(found.body.familiar,familiarId);assert.ok(found.body.account.unlocked.includes(familiarId));
  const ashenReward={...reward,token:signedRun(runFor(true),930,'ashen-wastes')};
  assert.equal((await post({...ashenReward,token:signedRun(runFor(true),850,'ashen-wastes')},session)).status,400);
  const archon=await post(ashenReward,session);assert.equal(archon.body.familiar,'familiar_archon');
  assert.ok(archon.body.account.unlocked.includes(familiarId));assert.ok(archon.body.account.unlocked.includes('familiar_archon'));

  assert.equal((await post({...reward,token:winning},session)).body.familiar,null);
  assert.equal((await post(familiarEquip,session)).body.equipped,true);
  assert.equal((await get(device2)).body.account.mastery.equippedFamiliar,familiarId);
  assert.equal((await post({...familiarEquip,familiarId:null},device2)).body.equipped,true);
  assert.equal((await get(session)).body.account.mastery.equippedFamiliar,null);
  assert.equal((await post({...familiarEquip,onlyIfUnset:true},session)).body.equipped,true);
  assert.equal((await get(session)).body.account.mastery.equippedFamiliar,null);
  // Necromancer's shared level-thirteen skill uses the same authoritative account debit.
  const graspPurchase={action:'purchase',accountId:a,ability:'grasp_of_the_dead'};
  assert.equal((await post(graspPurchase,session)).body.purchased,false);
  await post({...checkpoint,runId:randomUUID(),gold:0,masteryXp:0,kills:5000,finished:false,cleared:false,classId:'warrior'},session);
  const necroRun={...checkpoint,runId:randomUUID(),gold:0,masteryXp:2999,kills:0,finished:false,cleared:false,classId:'necromancer'};
  assert.equal((await post(necroRun,session)).status,200);
  assert.equal((await post(graspPurchase,session)).body.purchased,false);
  assert.equal((await post({...necroRun,masteryXp:3000},session)).status,200);
  const graspResult=await post(graspPurchase,session);
  assert.equal(graspResult.body.purchased,true);assert.equal(graspResult.body.account.gold,45);
  assert.ok(availableAbilityIds(graspResult.body.account.unlocked,'warrior_sword').includes('grasp_of_the_dead'));
  assert.equal((await post(graspPurchase,session)).body.purchased,false);
  // Arcane Orbs requires Sorcerer level 10 even if the account can afford it.
  const orbPurchase={...purchase,ability:'arcane_orbs'};
  const orbRun={...checkpoint,runId:randomUUID(),gold:300,masteryXp:1249,kills:0,finished:false,cleared:false,classId:'sorcerer'};
  assert.equal((await post(orbRun,session)).status,200);
  assert.equal((await post(orbPurchase,session)).body.purchased,false);
  assert.equal((await post({...orbRun,masteryXp:1250},session)).status,200);
  const orbResult=await post(orbPurchase,session);
  assert.equal(orbResult.body.purchased,true);assert.equal(orbResult.body.account.gold,45);
  assert.ok(availableAbilityIds(orbResult.body.account.unlocked,'warrior_sword').includes('arcane_orbs'));
  assert.equal((await post(orbPurchase,session)).body.purchased,false);
  // Legendary skills now use shared purchases; class gates still apply.
  const voidPurchase={...purchase,ability:'void_arrow'};
  const rangerRun={...checkpoint,runId:randomUUID(),gold:1000,masteryXp:2999,kills:0,finished:false,cleared:false,classId:'ranger'};
  assert.equal((await post(rangerRun,session)).status,200);
  assert.equal((await post(voidPurchase,session)).body.purchased,false);
  assert.equal((await post({...rangerRun,masteryXp:3000},session)).status,200);
  const voidResult=await post(voidPurchase,session);
  assert.equal(voidResult.body.purchased,true);assert.equal(voidResult.body.account.gold,45);
  // Simulate an existing account which discovered both retired weapons.
  const path=join(dir,'.local-data','accounts.json'),old=JSON.parse(await readFile(path,'utf8'));
  old.accounts[a].unlocked.push('warrior_maul','ranger_void_bow','energy_burst');
  old.accounts[a].mastery.equippedWeapons={warrior:'warrior_maul',ranger:'ranger_void_bow'};
  old.accounts[a].gold=1045;await writeFile(path,JSON.stringify(old));
  const converted=(await get(session)).body.account;
  assert.ok(converted.unlocked.includes('rift'));assert.ok(converted.unlocked.includes('shrapnel_trap'));assert.ok(!converted.unlocked.includes('energy_burst'));assert.equal(converted.unlocked.filter(id=>id==='void_arrow').length,1);
  assert.ok(!converted.unlocked.includes('warrior_maul')&&!converted.unlocked.includes('ranger_void_bow'));
  assert.ok(!('equippedWeapons' in converted.mastery));
  assert.equal((await post({...purchase,ability:'rift'},session)).body.purchased,false);
  assert.equal((await post(voidPurchase,session)).body.purchased,false);
  assert.equal((await post({...purchase,ability:'shrapnel_trap'},session)).body.purchased,false);
  assert.equal((await get(session)).body.account.gold,1045);
  for(const action of ['equipWeapon','weaponReward','collectWeapon'])assert.equal((await post({action,accountId:a,weaponId:'warrior_maul'},session)).status,400);
  assert.equal((await post({action:'logout'},session)).status,200);assert.equal((await get(session)).body.account,null);
  assert.equal((await get(cookie(signIn))).body.account.id,a);
  assert.equal((await get(cookie(b))).body.account.gold,0);
  let limit;
  for(let i=0;i<14;i++)limit=await post({action:'login',username:'ratelimit',password:pw},'','limit-ip');
  assert.equal(limit.status,429);
  // A bot requesting challenges without submitting them also hits a persistent limit.
  for(let i=0;i<40;i++)assert.equal((await challenge('login','botuser','challenge-spam')).status,200);
  assert.equal((await challenge('login','botuser','challenge-spam')).status,429);
 }finally{process.chdir(cwd);for(const k of ['VERCEL','SUPABASE_URL','SUPABASE_SERVICE_ROLE_KEY']){if(savedEnv[k]===undefined)delete process.env[k];else process.env[k]=savedEnv[k];}await rm(dir,{recursive:true,force:true});}
});

test('Cloud Warrior mastery spending counts Iron Guard and retries revision conflicts without a database migration',async()=>{
 const {readFileSync}=await import('node:fs'),{default:vm}=await import('node:vm');
 const {classSkills,sorcererSkills,availablePoints,classXp,skillClass,masteryRankCap,masteryUsefulRankCap}=await import('../public/mastery-ledger.js');
 const source=readFileSync(new URL('../server/accounts.mjs',import.meta.url),'utf8');
 const from=source.indexOf('  async spend(id,skill,amount=1){'),to=source.indexOf('  async purchase(id,ability){',from);
 let row={id:'test',revision:3,mastery:{warrior:{xp:500,classXp:{warrior:500},ranks:{projectileBlock:1}}}},attempts=0;
 const ctx=vm.createContext({classSkills,sorcererSkills,availablePoints,classXp,skillClass,masteryRankCap,masteryUsefulRankCap,fields:'mastery,revision',fail:(_status,msg)=>Error(msg),
  rest:async(method,url,body)=>{
   assert.equal(method,'PATCH');assert.match(url,/sg_accounts\?id=eq\.test&revision=eq\./);
   attempts++;
   if(attempts===1){row={...row,revision:4};return [];}
   assert.equal(body.revision,row.revision+1);row={...row,...body};return [structuredClone(row)];
  },get:async()=>structuredClone(row)});
 const cloud=vm.runInContext('({get,'+source.slice(from,to)+'})',ctx);
 const bought=await cloud.spend('test','damage');assert.equal(bought.purchased,true);assert.equal(attempts,2);
 assert.equal(row.mastery.warrior.ranks.damage,1);assert.equal(row.mastery.warrior.ranks.projectileBlock,1);
 // Both Warrior points have been spent, so even another existing passive is rejected.
 assert.equal((await cloud.spend('test','armor')).purchased,false);assert.equal(attempts,2);
 row.mastery.warrior.xp=200000;row.mastery.warrior.ranks.pickup=616;
 assert.equal((await cloud.spend('test','pickup')).purchased,true);assert.equal(row.mastery.warrior.ranks.pickup,617);assert.equal(attempts,3);
 assert.equal((await cloud.spend('test','pickup')).purchased,false);assert.equal(attempts,3);
});
