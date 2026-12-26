import {inappropriateUsername,USERNAME_PROFANITY_ERROR} from '../public/username-filter.js';
import {globalSkills,classSkills,rangerSkills,sorcererSkills,necromancerSkills,classGroups,classXp,addMastery,availablePoints,skillClass,masteryRankCap,masteryUsefulRankCap} from '../public/mastery-ledger.js';
import { randomBytes, randomUUID, createHash, createHmac, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import { join } from 'node:path';
import {familiars,ironWardenFamiliar,archonFamiliar} from '../public/familiar-catalog.js';
import {bossWeaponLoot,weapons} from '../public/weapon-catalog.js';
import { jsonResponse,readToken } from './core.mjs';
import {sharedAbilities,meetsAbilityRequirement} from '../public/ability-catalog.js';
import {skins,purchasableSkins,legacyCosmeticIds} from '../public/cosmetics.js';

const deployed=Boolean(process.env.VERCEL);
const dbReady=Boolean(process.env.SUPABASE_URL&&process.env.SUPABASE_SERVICE_ROLE_KEY);
const cookieName=deployed?'__Host-sg_session':'sg_session';
const ttl=30*24*60*60;
const hashPassword=promisify(scrypt);
const skills=[...globalSkills,...classSkills,...rangerSkills,...sorcererSkills,...necromancerSkills];
const prices=Object.fromEntries([...sharedAbilities,...purchasableSkins].map(s=>[s.id,s.cost]));
const abilityRequirements=new Map(sharedAbilities.map(a=>[a.id,a]));
const canPurchaseAbility=(a,id)=>!abilityRequirements.has(id)||meetsAbilityRequirement(abilityRequirements.get(id),a.mastery?.warrior);
const usernamePattern=/^[a-z0-9_-]{3,18}$/;


const uuidPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const KILL_GOAL=5000;
const killTotal=a=>Math.min(KILL_GOAL,Number(a.mastery?.killMilestone?.total??a.best_kills??0));
function applyExtraProgress(a,b){
 const mastery={...a.mastery};let changed=false;
 const total=killTotal(a);
 if(total<KILL_GOAL&&b.kills>0){
  const prior=mastery.killMilestone?.runs||{},old=Number(prior[b.runId])||0,delta=Math.max(0,b.kills-old);
  if(delta>0){const next=Math.min(KILL_GOAL,total+delta);mastery.killMilestone={total:next,runs:next>=KILL_GOAL?{}:{...prior,[b.runId]:b.kills}};changed=true;}
 }
 if(b.classId==='necromancer'&&b.masteryXp){
  const runs=mastery.necromancerXpRuns||{},old=Number(runs[b.runId])||0,delta=Math.max(0,b.masteryXp-old);
  if(delta>0){const m=structuredClone(mastery.warrior||{xp:0,ranks:{}});mastery.warrior=addMastery(m,delta,'necromancer');mastery.necromancerXpRuns={...runs,[b.runId]:b.masteryXp};changed=true;}
 }
 return changed?mastery:null;
}
const fields='id,username,gold,unlocked,threshold_cleared,best_score,best_seconds,best_kills,runs_finished,revision,mastery';
const digest=token=>createHash('sha256').update(token).digest('hex');
const bucket=label=>createHmac('sha256',process.env.RUN_SIGNING_SECRET||'sg-local-rate-limits').update(label).digest('hex');
// A short-lived, signed and single-use proof of work raises the cost of automated
// submissions without collecting personal data or requiring a CAPTCHA service.
const authDifficulty=13,authChallengeTtl=180000;
const authSecret=process.env.RUN_SIGNING_SECRET||randomBytes(32);
const authMac=value=>createHmac('sha256',authSecret).update('sg-auth-v1:'+value).digest('base64url');
const authBinding=(action,username,ip)=>authMac(JSON.stringify([action,username,ip]));
function issueAuthChallenge(action,username,ip){
  const payload=Buffer.from(JSON.stringify({n:randomBytes(16).toString('hex'),e:Date.now()+authChallengeTtl,b:authBinding(action,username,ip)})).toString('base64url');
  return {token:payload+'.'+authMac(payload),difficulty:authDifficulty,expiresInMs:authChallengeTtl};
}
async function consumeAuthChallenge(proof,action,username,ip){
  const invalid=()=>fail(400,'Security verification expired or invalid. Please retry.');
  if(!proof||typeof proof.token!=='string'||proof.token.length>512||!integer(proof.counter,0xffffffff))throw invalid();
  const parts=proof.token.split('.');
  if(parts.length!==2||!/^[A-Za-z0-9_-]+$/.test(parts[0])||!/^[A-Za-z0-9_-]{43}$/.test(parts[1]))throw invalid();
  const expected=Buffer.from(authMac(parts[0])),actual=Buffer.from(parts[1]);
  if(!timingSafeEqual(expected,actual))throw invalid();
  let data;try{data=JSON.parse(Buffer.from(parts[0],'base64url').toString());}catch{throw invalid();}
  if(!data||!/^[a-f0-9]{32}$/.test(data.n)||!Number.isSafeInteger(data.e)||data.e<=Date.now()||data.e>Date.now()+authChallengeTtl||data.b!==authBinding(action,username,ip))throw invalid();
  const hash=createHash('sha256').update(proof.token+':'+proof.counter).digest();
  if(hash[0]!==0||(hash[1]>>>3)!==0)throw invalid();
  if(!await db.rate(bucket('auth-proof-used:'+data.n),1))throw invalid();
}

const cleanAccount=a=>a?Object.fromEntries(fields.split(',').map(key=>[key,a[key]])):null;
const fail=(status,message)=>Object.assign(new Error(message),{status});
const integer=(v,max,min=0)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const validWeapon=(classId,weaponId)=>weapons.find(w=>w.classId===classId&&w.id===weaponId);
const canEquipWeapon=(a,classId,weaponId)=>{const w=validWeapon(classId,weaponId);return !!w&&(w.starter||a.unlocked.includes(weaponId));};
const validFamiliar=id=>id===null||familiars.some(f=>f.id===id);
const canEquipFamiliar=(a,id)=>validFamiliar(id)&&(id===null||a.unlocked.includes(id));
const validSkin=(classId,skinId)=>skins.some(s=>s.classId===classId&&s.id===skinId);
const canEquip=(a,classId,skinId)=>validSkin(classId,skinId)&&(skinId==='default'||a.unlocked.includes(skinId));
async function passwordDigest(password,salt){
  return Buffer.from(await hashPassword(password,salt,64,{N:32768,r:8,p:3,maxmem:64*1024*1024}));
}
async function makeHash(password){
  const salt=randomBytes(16);
  return 'scrypt-v1:'+salt.toString('hex')+':'+(await passwordDigest(password,salt)).toString('hex');
}
async function verify(password,stored){
  const parts=(stored||'').split(':');
  const valid=parts[0]==='scrypt-v1'&&/^[a-f0-9]{32}$/.test(parts[1]||'')&&/^[a-f0-9]{128}$/.test(parts[2]||'');
  const actual=await passwordDigest(password,valid?Buffer.from(parts[1],'hex'):Buffer.alloc(16));
  return valid&&timingSafeEqual(actual,Buffer.from(parts[2],'hex'));
}
function sessionCookie(token='',maxAge=0){
  return cookieName+'='+token+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+maxAge+(deployed?'; Secure':'');
}
function readSession(headers){
  const token=(headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(cookieName+'='))?.slice(cookieName.length+1);
  return token&&/^[a-f0-9]{64}$/.test(token)?digest(token):null;
}
function sendAccount(account,token){
  const r=jsonResponse(200,{account:cleanAccount(account)});
  if(token!==undefined)r.headers['Set-Cookie']=sessionCookie(token,token?ttl:0);
  return r;
}

async function rest(method,path,body){
  const key=process.env.SUPABASE_SERVICE_ROLE_KEY, root=process.env.SUPABASE_URL.replace(/\/+$/,'');
  const response=await fetch(root+'/rest/v1/'+path,{method,headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json',Prefer:'return=representation'},
    ...(body!==undefined?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(8000)});
  if(!response.ok){
    if(response.status===409)throw fail(409,'That username is already taken.');
    if(response.status===404)throw fail(503,'Cloud account storage has not been set up yet. You can still play as a guest.');
    console.error('Account database request failed',response.status,path.split('?')[0]);
    throw fail(503,'Account storage unavailable. Please try again later.');
  }
  const raw=await response.text();
  return raw?JSON.parse(raw):null;
}
const remote={
  async rate(key,limit){return rest('POST','rpc/sg_rate_limit',{p_bucket:key,p_limit:limit});},
  async find(username){return (await rest('GET','sg_accounts?username=eq.'+encodeURIComponent(username)+'&select=*'))[0];},
  async get(id){return (await rest('GET','sg_accounts?id=eq.'+id+'&select='+fields))[0];},
  async create(account){await rest('POST','sg_accounts',account);},
  async session(hash,accountId,expires){await rest('POST','sg_sessions',{token_hash:hash,account_id:accountId,expires_at:expires});},
  async resolve(hash){const index=(await rest('GET','sg_sessions?token_hash=eq.'+hash+'&expires_at=gt.'+encodeURIComponent(new Date().toISOString())+'&select=account_id'))[0];return index?this.get(index.account_id):null;},
  async logout(hash){await rest('DELETE','sg_sessions?token_hash=eq.'+hash);},
  async checkpoint(id,b){
    // Record kills before best-run stats update, so a new record isn't counted twice.
    for(let attempt=0;attempt<12;attempt++){
      const a=await this.get(id),mastery=applyExtraProgress(a,b);if(!mastery)break;
      const revision=Number(a.revision),updated=await rest('PATCH','sg_accounts?id=eq.'+encodeURIComponent(id)+'&revision=eq.'+revision+'&select='+fields,{mastery,revision:revision+1});
      if(updated?.length)break;
      if(attempt===11)throw fail(503,'Progress save busy; retry.');
    }
    await rest('POST','rpc/sg_checkpoint',{p_account:id,p_run:b.runId,p_gold:b.gold,p_cleared:b.cleared,p_finished:b.finished,p_score:b.score,p_seconds:b.seconds,p_kills:b.kills});if(b.masteryXp&&b.classId!=='necromancer')await rest('POST','rpc/sg_class_mastery_checkpoint',{p_account:id,p_run:b.runId,p_xp:b.masteryXp,p_class:b.classId??null});return this.get(id);},
  async spend(id,skill,amount=1){
    if(amount===1&&masteryUsefulRankCap(skill)===masteryRankCap(skill)&&!classSkills.includes(skill)&&!sorcererSkills.includes(skill)&&!necromancerSkills.includes(skill)){const purchased=await rest('POST','rpc/sg_mastery_spend',{p_account:id,p_skill:skill});return {purchased,account:await this.get(id)};}
    // All Warrior and Sorcerer ranks use the revision guard. Legacy SQL
    // does not include Iron Guard in Warrior spent points, so routing the
    // entire branch here prevents double spending and requires no DB migration.
    for(let attempt=0;attempt<5;attempt++){
      const a=await this.get(id);if(!a)return {purchased:false,account:a};
      const m=a.mastery?.warrior||{xp:0,ranks:{}},rank=Number(m.ranks?.[skill])||0,revision=Number(a.revision);
      if(rank+amount>masteryUsefulRankCap(skill)||availablePoints(m,skill)<amount)return {purchased:false,account:a};
      if(!Number.isSafeInteger(revision))throw fail(503,'Account storage unavailable.');
      const mastery={...a.mastery,warrior:{...m,classXp:{...m.classXp,...(skillClass(skill)?{[skillClass(skill)]:classXp(m,skillClass(skill))}:{})},ranks:{...m.ranks,[skill]:rank+amount}}};
      const updated=await rest('PATCH','sg_accounts?id=eq.'+encodeURIComponent(id)+'&revision=eq.'+revision+'&select='+fields,{mastery,revision:revision+1});
      if(updated?.length)return {purchased:true,account:updated[0]};
    }
    throw fail(409,'Account changed while spending points. Please retry.');
  },
  async purchase(id,ability){
    // All purchasable unlocks share the authoritative catalog and atomic account debit.
    // The revision predicate makes debit and unlock one atomic compare-and-swap.
    for(let attempt=0;attempt<3;attempt++){
      const a=await this.get(id),price=prices[ability];
      if(!a||a.unlocked.includes(ability)||a.gold<price||!canPurchaseAbility(a,ability))return {purchased:false,account:a};
      const revision=Number(a.revision),gold=Number(a.gold);
      if(!Number.isSafeInteger(revision)||!Number.isSafeInteger(gold))throw fail(503,'Account storage unavailable. Please try again later.');
      const updated=await rest('PATCH','sg_accounts?id=eq.'+encodeURIComponent(id)+'&revision=eq.'+revision+'&gold=gte.'+price+'&select='+fields,{gold:gold-price,unlocked:[...a.unlocked,ability],revision:revision+1});
      if(updated?.length)return {purchased:true,account:updated[0]};
    }
    throw fail(409,'Account changed during purchase. Please try again.');
  },
  async discoverWeapon(id,weaponId){
    for(let attempt=0;attempt<5;attempt++){const a=await this.get(id);if(a.unlocked.includes(weaponId))return a;const revision=Number(a.revision);const updated=await rest('PATCH','sg_accounts?id=eq.'+encodeURIComponent(id)+'&revision=eq.'+revision+'&select='+fields,{unlocked:[...a.unlocked,weaponId],revision:revision+1});if(updated?.length)return updated[0];}throw fail(409,'Retry weapon save.');
  },
  async equipWeapon(id,classId,weaponId){
    for(let attempt=0;attempt<5;attempt++){
      const a=await this.get(id);if(!a||!canEquipWeapon(a,classId,weaponId))return {equipped:false,account:a};
      if(a.mastery?.equippedWeapons?.[classId]===weaponId)return {equipped:true,account:a};
      const revision=Number(a.revision);if(!Number.isSafeInteger(revision))throw fail(503,'Account storage unavailable.');
      const mastery={...a.mastery,equippedWeapons:{...a.mastery?.equippedWeapons,[classId]:weaponId}};
      const updated=await rest('PATCH','sg_accounts?id=eq.'+encodeURIComponent(id)+'&revision=eq.'+revision+'&select='+fields,{mastery,revision:revision+1});
      if(updated?.length)return {equipped:true,account:updated[0]};
    }
    throw fail(409,'Account changed while equipping weapon. Please retry.');
  },
  async equipFamiliar(id,familiarId,onlyIfUnset){
    for(let attempt=0;attempt<5;attempt++){
      const a=await this.get(id);if(!a||!canEquipFamiliar(a,familiarId))return {equipped:false,account:a};
      const current=a.mastery?.equippedFamiliar;
      if(current===familiarId||(onlyIfUnset&&current!==undefined))return {equipped:true,account:a};
      const revision=Number(a.revision);if(!Number.isSafeInteger(revision))throw fail(503,'Account storage unavailable.');
      const mastery={...a.mastery,equippedFamiliar:familiarId};
      const updated=await rest('PATCH','sg_accounts?id=eq.'+encodeURIComponent(id)+'&revision=eq.'+revision+'&select='+fields,{mastery,revision:revision+1});
      if(updated?.length)return {equipped:true,account:updated[0]};
    }
    throw fail(409,'Account changed while equipping familiar. Please retry.');
  },
  async equipSkin(id,classId,skinId,onlyIfUnset){
    for(let attempt=0;attempt<3;attempt++){
      const a=await this.get(id);if(!a||!canEquip(a,classId,skinId))return {equipped:false,account:a};
      const current=a.mastery?.equippedSkins?.[classId];if(current===skinId||(onlyIfUnset&&current!==undefined))return {equipped:true,account:a};
      const revision=Number(a.revision);if(!Number.isSafeInteger(revision))throw fail(503,'Account storage unavailable.');
      const mastery={...a.mastery,equippedSkins:{...a.mastery?.equippedSkins,[classId]:skinId}};
      const updated=await rest('PATCH','sg_accounts?id=eq.'+encodeURIComponent(id)+'&revision=eq.'+revision+'&select='+fields,{mastery,revision:revision+1});
      if(updated?.length)return {equipped:true,account:updated[0]};
    }
    throw fail(409,'Account changed while equipping skin. Please retry.');
  }
};

// Local development is isolated from production and requires no external database.
const dataDir=join(process.cwd(),'.local-data'),file=join(dataDir,'accounts.json');
let queue=Promise.resolve();
function localTransaction(fn){
  const work=queue.then(async()=>{
    let db;
    try{db=JSON.parse(await readFile(file,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;db={accounts:{},sessions:{},limits:{},runs:{}};}
    const result=await fn(db);
    await mkdir(dataDir,{recursive:true});await writeFile(file+'.tmp',JSON.stringify(db),{mode:0o600});await rename(file+'.tmp',file);
    return structuredClone(result);
  });
  queue=work.catch(()=>{});return work;
}
const local={
  rate:(key,limit)=>localTransaction(db=>{const t=Date.now(),r=db.limits[key]||{start:t,count:0};if(t-r.start>900000){r.start=t;r.count=0;}r.count++;db.limits[key]=r;return r.count<=limit;}),
  find:username=>localTransaction(db=>Object.values(db.accounts).find(a=>a.username===username)),
  get:id=>localTransaction(db=>db.accounts[id]),
  create:a=>localTransaction(db=>{if(Object.values(db.accounts).some(other=>other.username===a.username))throw fail(409,'That username is already taken.');db.accounts[a.id]=a;}),
  session:(hash,id,expires)=>localTransaction(db=>{db.sessions[hash]={id,expires};}),
  resolve:hash=>localTransaction(db=>{const s=db.sessions[hash];return s&&Date.parse(s.expires)>Date.now()?db.accounts[s.id]:null;}),
  logout:hash=>localTransaction(db=>{delete db.sessions[hash];}),
  checkpoint:(id,b)=>localTransaction(db=>{
    const a=db.accounts[id],key=id+':'+b.runId,old=db.runs[key]||{gold:0,finished:false};
    const extra=applyExtraProgress(a,b);if(extra)a.mastery=extra;
    a.gold+=Math.max(0,b.gold-old.gold);a.threshold_cleared||=b.cleared;
    if(b.finished){a.best_score=Math.max(a.best_score,b.score);a.best_seconds=Math.max(a.best_seconds,b.seconds);a.best_kills=Math.max(a.best_kills,b.kills);if(!old.finished)a.runs_finished++;}
    const m=(a.mastery??={}).warrior??={xp:0,ranks:{}};if(b.masteryXp&&old.masteryClass!==undefined&&old.masteryClass!==(b.classId??null))throw fail(400,'Run class cannot change.');
    if(b.classId!=='necromancer')addMastery(m,Math.max(0,(b.masteryXp||0)-(old.masteryXp||0)),b.classId??null);
    db.runs[key]={...(b.masteryXp?{masteryClass:b.classId??null}:old.masteryClass!==undefined?{masteryClass:old.masteryClass}:{}),masteryXp:Math.max(old.masteryXp||0,b.masteryXp||0),gold:Math.max(old.gold,b.gold),finished:old.finished||b.finished};a.revision++;return a;
  }),
  spend:(id,skill,amount=1)=>localTransaction(db=>{const a=db.accounts[id],m=(a.mastery??={}).warrior??={xp:0,ranks:{}};const rank=m.ranks[skill]||0;const purchased=rank+amount<=masteryUsefulRankCap(skill)&&availablePoints(m,skill)>=amount;if(purchased){m.ranks[skill]=rank+amount;a.revision++;}return {purchased,account:a};}),
  purchase:(id,ability)=>localTransaction(db=>{const a=db.accounts[id],price=prices[ability];const purchased=Boolean(price&&a.gold>=price&&!a.unlocked.includes(ability)&&canPurchaseAbility(a,ability));if(purchased){a.gold-=price;a.unlocked.push(ability);a.revision++;}return {purchased,account:a};}),
  discoverWeapon:(id,weaponId)=>localTransaction(db=>{const a=db.accounts[id];if(!a.unlocked.includes(weaponId)){a.unlocked.push(weaponId);a.revision++;}return a;}),
  equipWeapon:(id,classId,weaponId)=>localTransaction(db=>{const a=db.accounts[id];if(!canEquipWeapon(a,classId,weaponId))return {equipped:false,account:a};if(a.mastery?.equippedWeapons?.[classId]!==weaponId){(a.mastery??={}).equippedWeapons??={};a.mastery.equippedWeapons[classId]=weaponId;a.revision++;}return {equipped:true,account:a};}),
  equipFamiliar:(id,familiarId,onlyIfUnset)=>localTransaction(db=>{const a=db.accounts[id];if(!canEquipFamiliar(a,familiarId))return {equipped:false,account:a};const current=a.mastery?.equippedFamiliar;if(current!==familiarId&&!(onlyIfUnset&&current!==undefined)){(a.mastery??={}).equippedFamiliar=familiarId;a.revision++;}return {equipped:true,account:a};}),
  equipSkin:(id,classId,skinId,onlyIfUnset)=>localTransaction(db=>{const a=db.accounts[id];if(!canEquip(a,classId,skinId))return {equipped:false,account:a};const current=a.mastery?.equippedSkins?.[classId];if(current!==skinId&&!(onlyIfUnset&&current!==undefined)){(a.mastery??={}).equippedSkins??={};a.mastery.equippedSkins[classId]=skinId;a.revision++;}return {equipped:true,account:a};})
};
const db=dbReady?remote:local;
function isConfigured(){return !deployed||(dbReady&&Boolean(process.env.RUN_SIGNING_SECRET));}
function initialAccount(username,password_hash,guest){
  const unlocked=[...Object.keys(prices),...legacyCosmeticIds].filter(id=>Array.isArray(guest?.unlocked)&&guest.unlocked.includes(id));
  const xp=integer(guest?.mastery?.warrior?.xp,100000000)?guest.mastery.warrior.xp:0,ranks={};
  for(const group of [globalSkills,classSkills,rangerSkills,sorcererSkills,necromancerSkills]){
    let remaining=Math.floor(xp/250);
    for(const skill of group){const value=guest?.mastery?.warrior?.ranks?.[skill];if(integer(value,1000)&&value>0){const rank=Math.min(remaining,value,masteryRankCap(skill));if(rank>0)ranks[skill]=rank;remaining-=rank;}}
  }
  const importedClassXp=guest?.mastery?.warrior?.classXp;
  const ledger={xp,ranks};if(importedClassXp&&typeof importedClassXp==='object'){ledger.classXp={};for(const id of Object.keys(classGroups)){const v=importedClassXp[id];ledger.classXp[id]=Math.max(classXp(ledger,id),integer(v,xp)?v:0);}}
  const equippedSkins={};
  for(const classId of new Set(skins.map(s=>s.classId))){const skinId=guest?.mastery?.equippedSkins?.[classId];if(canEquip({unlocked},classId,skinId))equippedSkins[classId]=skinId;}
  return {id:randomUUID(),username,password_hash,gold:integer(guest?.gold,1000000)?guest.gold:0,
    unlocked,threshold_cleared:guest?.threshold_cleared===true,mastery:{warrior:ledger,equippedSkins,killMilestone:{total:integer(guest?.lifetimeKills,10000)?Math.min(KILL_GOAL,guest.lifetimeKills):0,runs:{}}},
    best_score:0,best_seconds:0,best_kills:0,runs_finished:0,revision:0};
}

export async function accountHandler(method,body,headers={},ip='unknown'){
  try{
    if(method!=='GET'&&method!=='POST')throw fail(405,'Method not allowed');
    const hash=readSession(headers);
    if(method==='GET'){
      if(!hash)return jsonResponse(200,{account:null,configured:isConfigured(),...(!isConfigured()?{missingConfiguration:['SUPABASE_URL','SUPABASE_SERVICE_ROLE_KEY','RUN_SIGNING_SECRET'].filter(name=>!process.env[name])}:{})});
      if(!isConfigured())throw fail(503,'Account storage is not configured.');
      const a=await db.resolve(hash);
      return a?sendAccount(a):sendAccount(null,'');
    }
    // A custom header plus the cookie's SameSite policy prevents cross-site form submission.
    if(headers['x-sg-request']!=='1'||(headers['sec-fetch-site']&&headers['sec-fetch-site']!=='same-origin'))throw fail(403,'Invalid request origin.');
    if(!body||typeof body!=='object'||Array.isArray(body))throw fail(400,'Invalid request.');
    if(!isConfigured())throw fail(503,'Account storage is not configured.');
    const action=body.action;
    if(action==='authChallenge'){
      const username=typeof body.username==='string'?body.username.trim().toLowerCase():'',intent=body.intent;
      if(!usernamePattern.test(username)||!['register','login'].includes(intent))throw fail(400,'Use a 3–18 character username.');
      if(!await db.rate(bucket('auth-challenge:ip:'+ip),40))throw fail(429,'Too many verification requests. Try again in 15 minutes.');
      if(intent==='register'&&inappropriateUsername(username))throw fail(400,USERNAME_PROFANITY_ERROR);
      return jsonResponse(200,issueAuthChallenge(intent,username,ip));
    }
    if(action==='register'||action==='login'){
      const username=typeof body.username==='string'?body.username.trim().toLowerCase():'';
      const password=body.password;
      if(!usernamePattern.test(username)||typeof password!=='string'||password.length<10||Buffer.byteLength(password)>256)
        throw fail(400,'Use a 3–18 character username and a password of at least 10 characters (max 256 bytes).');
      if(action==='register'&&inappropriateUsername(username))throw fail(400,USERNAME_PROFANITY_ERROR);
      await consumeAuthChallenge(body.proof,action,username,ip);
      if(!await db.rate(bucket(action+':ip:'+ip),action==='register'?6:20)||
         !await db.rate(bucket(action+':name:'+username),action==='register'?5:12))throw fail(429,'Too many attempts. Try again in 15 minutes.');
      let a;
      if(action==='register'){
        a=initialAccount(username,await makeHash(password),body.guest);
        await db.create(a);
      }else{
        a=await db.find(username);
        if(!await verify(password,a?.password_hash))throw fail(401,'Invalid username or password.');
      }
      if(hash)await db.logout(hash);
      const token=randomBytes(32).toString('hex');
      await db.session(digest(token),a.id,new Date(Date.now()+ttl*1000).toISOString());
      return sendAccount(a,token);
    }
    if(action==='logout'){
      if(hash)await db.logout(hash);
      return sendAccount(null,'');
    }
    const a=hash?await db.resolve(hash):null;
    if(!a)throw fail(401,'Sign in again to save your progress.');
    if(body.accountId!==a.id)throw fail(409,'Your active account changed. Sign in to the original account.');
    if(action==='familiarReward'){
      const run=readToken(body.token),tier=body.tier,index=body.index;
      const spec=run?.mapId==='ashen-wastes'?archonFamiliar:ironWardenFamiliar;
      const odds={guardian:spec.dropChance};
      if(!run||run.accountId!==a.id||!Object.hasOwn(odds,tier)||!Number.isSafeInteger(index)||index<1)throw fail(400,'Invalid familiar reward.');
      const minimum=run.mapId==='ashen-wastes'?900:840;
      if(!Number.isFinite(minimum)||run.secondsSinceStart<minimum-5||tier==='guardian'&&index!==1)throw fail(400,'Invalid familiar reward timing.');
      if(a.unlocked.includes(spec.id))return jsonResponse(200,{familiar:null});
      const roll=createHmac('sha256',process.env.RUN_SIGNING_SECRET||'sg-local-weapon-roll').update(run.runId+':familiar:'+tier+':'+index).digest().readUInt32BE(0)/4294967296;
      if(roll>=odds[tier])return jsonResponse(200,{familiar:null});
      return jsonResponse(200,{familiar:spec.id,account:cleanAccount(await db.discoverWeapon(a.id,spec.id))});
    }
    if(action==='weaponRoll'||action==='weaponCollect'){
      const run=readToken(body.token),index=body.bossIndex;
      if(!run||run.accountId!==a.id||run.mapId!=='broken-threshold'||!['warrior','ranger','sorcerer','necromancer'].includes(run.classId)||!integer(index,3,1)||run.secondsSinceStart<[0,240,540,840][index]-5)throw fail(400,'Invalid boss reward claim.');
      const bytes=createHmac('sha256',process.env.RUN_SIGNING_SECRET||'sg-local-weapon-roll').update(run.runId+':'+index).digest();let offset=0;const rng=()=>{const n=bytes.readUInt32BE(offset);offset+=4;return n/4294967296;};
      const weapon=bossWeaponLoot({boss:true,bossIndex:index},[],rng,run.classId);
      if(!weapon)return jsonResponse(200,{weapon:null});
      if(action==='weaponRoll')return jsonResponse(200,{weapon:a.unlocked.includes(weapon.id)?null:weapon.id});
      if(body.weaponId!==weapon.id)throw fail(400,'Invalid weapon reward.');
      return jsonResponse(200,{weapon:weapon.id,account:cleanAccount(await db.discoverWeapon(a.id,weapon.id))});
    }
    if(action==='purchase'){
      if(!Object.hasOwn(prices,body.ability))throw fail(400,'Unknown ability.');
      const result=await db.purchase(a.id,body.ability);
      return jsonResponse(200,{purchased:result.purchased,account:cleanAccount(result.account)});
    }
    if(action==='equipFamiliar'){
      if(!validFamiliar(body.familiarId))throw fail(400,'Unknown familiar.');
      const result=await db.equipFamiliar(a.id,body.familiarId,body.onlyIfUnset===true);
      return jsonResponse(200,{equipped:result.equipped,account:cleanAccount(result.account)});
    }
    if(action==='equipWeapon'){
      if(!validWeapon(body.classId,body.weaponId))throw fail(400,'Unknown weapon.');
      const result=await db.equipWeapon(a.id,body.classId,body.weaponId);
      return jsonResponse(200,{equipped:result.equipped,account:cleanAccount(result.account)});
    }
    if(action==='equipSkin'){
      if(!validSkin(body.classId,body.skinId))throw fail(400,'Unknown skin.');
      const result=await db.equipSkin(a.id,body.classId,body.skinId,body.onlyIfUnset===true);
      return jsonResponse(200,{equipped:result.equipped,account:cleanAccount(result.account)});
    }
    if(action==='masterySpend'){if(!skills.includes(body.skill))throw fail(400,'Unknown passive skill.');const amount=body.amount??1;if(!Number.isSafeInteger(amount)||amount<1||amount>masteryUsefulRankCap(body.skill))throw fail(400,'Invalid point amount.');const result=await db.spend(a.id,body.skill,amount);return jsonResponse(200,{purchased:result.purchased,account:cleanAccount(result.account)});}
    if(action==='checkpoint'){
      if(body.classId==='necromancer'&&killTotal(a)<KILL_GOAL)throw fail(403,'Necromancer requires 5,000 enemy kills.');
      if(body.classId!==undefined&&!Object.hasOwn(classGroups,body.classId))throw fail(400,'Invalid run class.');
      if(!integer(body.masteryXp??0,100000000))throw fail(400,'Invalid mastery XP.');
      if(typeof body.runId!=='string'||!uuidPattern.test(body.runId)||!integer(body.gold,100000000)||!integer(body.score,10000000000)||!integer(body.seconds,604800)||!integer(body.kills,10000000)||typeof body.cleared!=='boolean'||typeof body.finished!=='boolean')
        throw fail(400,'Invalid run checkpoint.');
      return sendAccount(await db.checkpoint(a.id,body));
    }
    throw fail(400,'Unknown action.');
  }catch(e){
    if(!e.status)console.error('Account operation failed:',e.code||e.name);
    return jsonResponse(e.status||503,{error:e.status?e.message:'Account storage unavailable. Please try again later.'});
  }
}
