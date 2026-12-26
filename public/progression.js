import {familiars,ironWardenFamiliar} from './familiar-catalog.js?v=realmFamiliars1';
import {solveAuthChallenge} from './auth-challenge.js';
import {NECROMANCER_KILLS} from './necromancer-combat.js?v=killGoal5k';
import {classXp} from './mastery-ledger.js';
import {skins,purchasableSkins,legacyCosmeticIds} from './cosmetics.js';
import {weapons,defaultWeapon} from './weapon-catalog.js';
import {abilities,sharedAbilities,meetsAbilityRequirement} from './ability-catalog.js?v=classCap20b';
export {abilities};
const guestKey='sg-warrior-progression-v1',hintKey='sg-account-hint-v1',queuePrefix='sg-cloud-checkpoint-v1:';
let account=null, initialized=false, blocked=false, initPromise=null, syncing=null, syncFailed=false, activeRun=null, ackGold=0,ackMastery=0,ackKills=0;
const pending=new Map();
function get(key){try{return localStorage.getItem(key);}catch{return null;}}
function set(key,value){try{localStorage.setItem(key,value);return true;}catch{return false;}}
function remove(key){try{localStorage.removeItem(key);}catch{}}
function notify(){window.dispatchEvent(new Event('sg-progress'));}
function known(ids,accountOwned=false){return [...abilities.map(a=>a.id),...purchasableSkins.map(s=>s.id),...legacyCosmeticIds,...weapons.filter(w=>!w.starter).map(w=>w.id),...(accountOwned?familiars.map(f=>f.id):[])].filter(id=>Array.isArray(ids)&&ids.includes(id));}
export function guestProgress(){
 let p={};try{p=JSON.parse(get(guestKey)||'{}')||{};}catch{}
 return {gold:Number.isSafeInteger(p.gold)&&p.gold>=0?p.gold:0,unlocked:known(p.unlocked),threshold_cleared:get('sg-threshold-cleared')==='1'};
}
function guestMastery(){try{return JSON.parse(get('sg-mastery-v1:warrior')||'{}')||{};}catch{return {};}}
function writeGuest(p){return set(guestKey,JSON.stringify({gold:p.gold,unlocked:p.unlocked}));}
export async function collectWeapon(token,bossIndex,weaponId){const id=account?.id;if(!id||blocked)return false;const data=await accountRequest({action:'weaponCollect',accountId:id,token,bossIndex,weaponId});if(account?.id!==id||!data.account)return false;accept(data.account);notify();return readProgress().unlocked.includes(weaponId);}
export function lifetimeKills(){
 if(blocked)return 0;
 if(!account)return Math.min(NECROMANCER_KILLS,Math.max(0,Number(get('sg-lifetime-kills'))||0));
 return Math.min(NECROMANCER_KILLS,Number(account.mastery?.killMilestone?.total??account.best_kills??0)+Math.max(0,(activeRun?.kills||0)-ackKills));
}
export const necromancerUnlocked=()=>lifetimeKills()>=NECROMANCER_KILLS;
export function recordRunKills(delta,total){
 if(blocked||delta<=0)return;
 if(account){if(!activeRun)return;activeRun.kills=Math.max(activeRun.kills,total);}
 else if(!necromancerUnlocked())set('sg-lifetime-kills',String(Math.min(NECROMANCER_KILLS,lifetimeKills()+delta)));
}
export function getAccount(){return account;}
export function progressBlocked(){return blocked;}
export function progressStatus(){
 if(!initialized)return 'CHECKING SAVE…';
 if(blocked)return 'SIGN IN TO RESTORE SAVE';
 if(!account)return 'GUEST · DEVICE SAVE';
 if(syncFailed)return 'SAVE PENDING · WILL RETRY';
 if(syncing||[...pending.keys()].some(key=>key.startsWith(queuePrefix+account.id+':')))return 'SAVING PROGRESS…';
 return account.username+' · CLOUD SAVED';
}
export async function accountRequest(body){
 const response=await fetch('/api/account',{cache:'no-store',credentials:'same-origin',signal:typeof AbortSignal.timeout==='function'?AbortSignal.timeout(10000):undefined,
   ...(body?{method:'POST',headers:{'Content-Type':'application/json','X-SG-Request':'1'},body:JSON.stringify(body),keepalive:body.action==='checkpoint'}:{})});
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw Object.assign(new Error(data.error||'Account service unavailable.'),{status:response.status});
 return data;
}
function accept(a){
 if(!a)return;
 const changed=account?.id!==a.id;
 if(changed){activeRun=null;ackGold=0;ackMastery=0;ackKills=0;}
 if(changed||Number(a.revision)>=Number(account.revision))account=a;
 if(get(hintKey)!==account.id)set(hintKey,account.id);
}
export function readProgress(){
 if(blocked)return {gold:0,unlocked:[],threshold_cleared:false};
 if(!account)return guestProgress();
 return {gold:Number(account.gold)+(activeRun?Math.max(0,activeRun.gold-ackGold):0),unlocked:known(account.unlocked,true),threshold_cleared:account.threshold_cleared||Boolean(activeRun?.cleared)};
}
export async function initProgress(){
 if(initialized)return !blocked;
 if(initPromise)return initPromise;
 initPromise=(async()=>{
   try{
     const data=await accountRequest();
     if(data.account){accept(data.account);blocked=false;}
     else blocked=Boolean(get(hintKey));
   }catch{blocked=Boolean(get(hintKey));}
   initialized=true;
   if(account){await flushAllProgress();await migrateLocalOutfits();await migrateLocalFamiliar();}
   notify();
   return !blocked;
 })();
 return initPromise;
}
export async function signIn(action,username,password,importGuest=false,onStatus=()=>{}){
 onStatus('Verifying connection…');
 const challenge=await accountRequest({action:'authChallenge',intent:action,username});
 const proof=await solveAuthChallenge(challenge);
 onStatus('Opening your account…');
 const data=await accountRequest({action,username,password,proof,...(action==='register'&&importGuest?{guest:guestImportProgress()}: {})});
 accept(data.account);blocked=false;initialized=true;
 await flushAllProgress();await migrateLocalOutfits();await migrateLocalFamiliar();notify();return account;
}
export async function signOut(){
 if(account&&!(await flushAllProgress()))throw new Error('Progress has not synced yet. Retry before signing out.');
 await accountRequest({action:'logout'});
 account=null;activeRun=null;ackGold=0;ackMastery=0;ackKills=0;blocked=false;initialized=true;syncFailed=false;remove(hintKey);notify();
}
function uuid(){
 if(crypto.randomUUID)return crypto.randomUUID();
 const b=crypto.getRandomValues(new Uint8Array(16));b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;
 const h=Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20);
}
export function beginProgressRun(classId='warrior'){
 if(!account)return;
 if(activeRun&&(activeRun.gold>ackGold||activeRun.masteryXp>ackMastery||activeRun.kills>ackKills||activeRun.cleared))queueRun();
 activeRun={action:'checkpoint',accountId:account.id,runId:uuid(),classId,gold:0,masteryXp:0,cleared:false,finished:false,score:0,seconds:0,kills:0};ackGold=0;ackMastery=0;ackKills=0;
}
function queueRun(){
 if(!activeRun)return;
 const key=queuePrefix+activeRun.accountId+':'+activeRun.runId;
 const raw=JSON.stringify(activeRun);
 const first=!pending.has(key);pending.set(key,raw);set(key,raw);if(first)notify();
}
export function addGold(amount){
 if(!Number.isSafeInteger(amount)||amount<=0||blocked)return readProgress();
 if(account){
   if(!activeRun)beginProgressRun();
   activeRun.gold+=amount;queueRun();return readProgress();
 }
 const p=guestProgress();p.gold+=amount;return writeGuest(p)?p:guestProgress();
}
export function markThresholdCleared(){
 if(blocked)return;
 if(account){if(!activeRun)beginProgressRun();activeRun.cleared=true;queueRun();void flushAllProgress();}
 else set('sg-threshold-cleared','1');
}
export function finishProgressRun({score,seconds,kills}){
 if(!account||!activeRun)return;
 Object.assign(activeRun,{finished:true,score,seconds,kills});queueRun();return flushAllProgress();
}
function getQueued(){
 const prefix=queuePrefix+account.id+':',items=new Map();
 try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k?.startsWith(prefix)){const value=get(k);if(value)items.set(k,value);}}}catch{}
 for(const [key,raw] of pending)if(key.startsWith(prefix))items.set(key,raw);
 return items;
}
export function flushProgress(){
 if(!account)return Promise.resolve(!blocked);
 if(syncing)return syncing;
 if(activeRun&&activeRun.kills>ackKills)queueRun();
 const items=getQueued();
 if(!items.size){syncFailed=false;return Promise.resolve(true);}
 syncing=(async()=>{
   try{
     for(const [key,raw] of items){
       let b;try{b=JSON.parse(raw);}catch{remove(key);pending.delete(key);continue;}
       const data=await accountRequest(b);
       if(account?.id!==b.accountId)return false;
       accept(data.account);
       if(activeRun?.runId===b.runId){ackGold=Math.max(ackGold,b.gold);ackMastery=Math.max(ackMastery,b.masteryXp||0);ackKills=Math.max(ackKills,b.kills||0);}
       if(get(key)===raw)remove(key);
       if(pending.get(key)===raw)pending.delete(key);
     }
     syncFailed=false;return true;
   }catch{syncFailed=true;return false;}
   finally{syncing=null;notify();}
 })();
 notify();return syncing;
}
export async function flushAllProgress(){
 if(!account)return !blocked;
 const id=account.id;
 for(let attempt=0;attempt<4;attempt++){if(!await flushProgress()||account?.id!==id)return false;if(!getQueued().size)return true;}
 return false;
}
async function buyUnlock(id,items){
 const p=readProgress(),a=items.find(a=>a.id===id);
 if(!initialized||blocked||!a||p.unlocked.includes(id)||p.gold<a.cost)return false;
 if(!meetsAbilityRequirement(a,account?cloudMastery():guestMastery()))return false;
 if(account){
   if(!await flushAllProgress())throw new Error('Save pending. Reconnect to purchase.');
   const data=await accountRequest({action:'purchase',accountId:account.id,ability:id});
   accept(data.account);notify();return data.purchased;
 }
 p.gold-=a.cost;p.unlocked.push(id);const saved=writeGuest(p);if(saved)notify();return saved;
}
export const buyAbility=id=>buyUnlock(id,sharedAbilities);
export const buyCosmetic=id=>buyUnlock(id,purchasableSkins);
const outfitKey=(classId,accountId=account?.id||'guest')=>'sg-outfit-v1:'+accountId+':'+classId;
const skinClasses=[...new Set(skins.map(s=>s.classId))];
function ownsSkin(classId,id,unlocked){return skins.some(s=>s.classId===classId&&s.id===id)&& (id==='default'||unlocked.includes(id));}
export function equippedCosmetic(classId){
 const id=account?.mastery?.equippedSkins?.[classId]??get(outfitKey(classId));
 return ownsSkin(classId,id,readProgress().unlocked)?id:'default';
}
export async function equipCosmetic(classId,id){
 if(blocked||!ownsSkin(classId,id,readProgress().unlocked))return false;
 if(account){const accountId=account.id;const data=await accountRequest({action:'equipSkin',accountId,classId,skinId:id});if(account?.id!==accountId)return false;accept(data.account);remove(outfitKey(classId));notify();return data.equipped;}
 const saved=set(outfitKey(classId),id);if(saved)notify();return saved;
}
export function equippedWeapon(classId){
 const id=account?.mastery?.equippedWeapons?.[classId],w=weapons.find(w=>w.classId===classId&&w.id===id);
 return w&&(w.starter||readProgress().unlocked.includes(id))?id:defaultWeapon(classId)?.id;
}
export async function equipWeapon(classId,weaponId){
 const w=weapons.find(w=>w.classId===classId&&w.id===weaponId);
 if(blocked||!w||(!w.starter&&!readProgress().unlocked.includes(weaponId)))return false;
 if(!account)return !!w.starter;
 const accountId=account.id,data=await accountRequest({action:'equipWeapon',accountId,classId,weaponId});
 if(account?.id!==accountId||!data.account)return false;accept(data.account);notify();return data.equipped;
}
async function migrateLocalOutfits(){
 if(!account)return;
 const accountId=account.id;
 for(const classId of skinClasses){
   if(account?.id!==accountId)return;
   const id=get(outfitKey(classId));if(id===null)continue;
   if(account.mastery?.equippedSkins?.[classId]!==undefined||!ownsSkin(classId,id,readProgress().unlocked)){remove(outfitKey(classId));continue;}
   try{const data=await accountRequest({action:'equipSkin',accountId,classId,skinId:id,onlyIfUnset:true});if(account?.id!==accountId)return;accept(data.account);if(data.equipped)remove(outfitKey(classId));}catch{/* Keep the legacy local choice for the next sync attempt. */}
 }
}
export function guestImportProgress(){
 const progress=guestProgress(),warrior=guestMastery();
 const equippedSkins={};for(const classId of skinClasses){const id=get(outfitKey(classId,'guest'));if(ownsSkin(classId,id,progress.unlocked))equippedSkins[classId]=id;}
 return {...progress,lifetimeKills:lifetimeKills(),mastery:{warrior:{xp:warrior.xp||0,ranks:warrior.ranks||{},...(warrior.classXp?{classXp:warrior.classXp}:{})},equippedSkins}};
}
export function attachSaveStatus(id){
 const el=document.getElementById(id);if(!el)return;
 const render=()=>{el.textContent=progressStatus();};
 window.addEventListener('sg-progress',render);render();
}
window.addEventListener('online',()=>{void flushAllProgress();void migrateLocalOutfits();void migrateLocalFamiliar();});
window.addEventListener('pagehide',()=>{void flushAllProgress();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)void flushAllProgress();});
setInterval(()=>{if(account)void flushProgress();},10000);

export function cloudMastery(){const m=account?.mastery?.warrior||{xp:0,ranks:{}};const pendingXp=Math.max(0,(activeRun?.masteryXp||0)-ackMastery);return {xp:Number(m.xp||0)+pendingXp,ranks:m.ranks||{},classXp:Object.fromEntries(['warrior','ranger','sorcerer','necromancer'].map(id=>[id,classXp(m,id)+(activeRun?.classId===id?pendingXp:0)]))};}
export function earnCloudMastery(amount,classId){if(!account||blocked)return false;if(!activeRun)beginProgressRun(classId);if(activeRun.classId!==classId)return false;activeRun.masteryXp+=amount;queueRun();return true;}
export async function spendCloudMastery(skill,amount=1){if(!account||blocked)return false;if(!await flushAllProgress())throw new Error('Save pending. Reconnect to spend points.');const data=await accountRequest({action:'masterySpend',accountId:account.id,skill,amount});accept(data.account);notify();return data.purchased;}

export async function claimFamiliar(token,tier,index){
 const id=account?.id;if(!id||blocked)return false;
 const data=await accountRequest({action:'familiarReward',accountId:id,token,tier,index});
 if(account?.id!==id||!data.account)return false;
 accept(data.account);notify();return Boolean(data.familiar&&readProgress().unlocked.includes(data.familiar));
}
const familiarKey=id=>'sg-familiar-'+id;
export function equippedFamiliarId(){
 if(!account||blocked)return null;
 const saved=account.mastery?.equippedFamiliar;
 const id=saved===undefined?get(familiarKey(account.id)):saved;
 return familiars.some(f=>f.id===id)&&readProgress().unlocked.includes(id)?id:null;
}
export function familiarEquipped(id=ironWardenFamiliar.id){return equippedFamiliarId()===id;}
export async function equipFamiliar(on,id=ironWardenFamiliar.id){
 if(!account||blocked||!readProgress().unlocked.includes(id))return false;
 const accountId=account.id,data=await accountRequest({action:'equipFamiliar',accountId,familiarId:on?id:null});
 if(account?.id!==accountId||!data.account)return false;
 accept(data.account);if(data.equipped)remove(familiarKey(accountId));notify();return data.equipped;
}
async function migrateLocalFamiliar(){
 if(!account||blocked)return;
 const id=account.id,key=familiarKey(id),legacy=get(key);if(legacy===null)return;
 if(account.mastery?.equippedFamiliar!==undefined||legacy!==ironWardenFamiliar.id||!readProgress().unlocked.includes(legacy)){remove(key);return;}
 try{const data=await accountRequest({action:'equipFamiliar',accountId:id,familiarId:legacy,onlyIfUnset:true});if(account?.id!==id||!data.account)return;accept(data.account);if(data.equipped)remove(key);}catch{/* Retry legacy selection on reconnect. */}
}
