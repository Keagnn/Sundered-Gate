import {inappropriateUsername,USERNAME_PROFANITY_ERROR} from './username-filter.js';
import {getAccount,guestImportProgress,initProgress,signIn,signOut,progressStatus,progressBlocked} from './progression.js';
import {purchasableSkins} from './cosmetics.js';
import {sharedAbilities} from './ability-catalog.js?v=classCap20b';
import {weapons} from './weapon-catalog.js';
import {characterProgress,CHARACTER_LEVEL_CAP} from './mastery-ledger.js?v=classCap20b';
const $=id=>document.getElementById(id);
let action='login',busy=false;
function message(text=''){$('accountMessage').textContent=text;}
function usernameError(text=''){
 const field=$('username'),error=$('usernameError');
 if(error.textContent!==text)error.textContent=text;
 if(text)field.setAttribute('aria-invalid','true');else field.removeAttribute('aria-invalid');
}
function validateUsername(){
 const blocked=action==='register'&&inappropriateUsername($('username').value);
 usernameError(blocked?USERNAME_PROFANITY_ERROR:'');
 return !blocked;
}
function mode(next){
 action=next;const creating=next==='register';
 $('loginTab').setAttribute('aria-pressed',String(!creating));$('registerTab').setAttribute('aria-pressed',String(creating));
 $('password').autocomplete=creating?'new-password':'current-password';$('password').value='';$('passwordConfirm').value='';
 $('confirmRow').hidden=!creating;$('passwordConfirm').required=creating;
 const guest=guestImportProgress();$('importRow').hidden=!creating||!(guest.gold||guest.unlocked.length||guest.threshold_cleared||guest.mastery.warrior.xp);
 $('registerNote').hidden=!creating;$('authSubmit').textContent=creating?'CREATE ACCOUNT':'ENTER ACCOUNT';message();validateUsername();
}
function render(){
 const a=getAccount();$('accountLoading').hidden=true;$('accountAuth').hidden=Boolean(a);$('accountProfile').hidden=!a;
 if(a){
  $('profileName').textContent=a.username;$('profileGold').textContent=Number(a.gold).toLocaleString();
  $('profilePowers').textContent=sharedAbilities.filter(u=>a.unlocked.includes(u.id)).length+' / '+sharedAbilities.length;$('profileSkins').textContent=purchasableSkins.filter(s=>a.unlocked.includes(s.id)).length+' / '+purchasableSkins.length;
  const discovered=weapons.filter(w=>!w.starter);
  $('profileWeapons').textContent=discovered.filter(w=>a.unlocked.includes(w.id)).length+' / '+discovered.length;
  const ledger=a.mastery?.warrior;
  for(const id of ['warrior','ranger','sorcerer']){
   const progress=characterProgress(ledger,id);
   $('profileLevel-'+id).textContent='LV '+progress.level+' / '+CHARACTER_LEVEL_CAP;
   $('profileXp-'+id).textContent=progress.xp.toLocaleString()+' lifetime XP'+(progress.maxed?' · MAX LEVEL':'');
  }
  $('profileRuns').textContent=Number(a.runs_finished).toLocaleString();
  $('profileScore').textContent=Number(a.best_score).toLocaleString();$('profileRealm').textContent=a.threshold_cleared?'✓ BROKEN THRESHOLD CONQUERED':'BROKEN THRESHOLD · NOT YET CONQUERED';
  $('profileStatus').textContent=progressStatus();
 }
}
function setBusy(value){
 busy=value;for(const id of ['loginTab','registerTab','authSubmit','guestBtn','logoutBtn'])$(id).disabled=value;
}
$('loginTab').addEventListener('click',()=>mode('login'));$('registerTab').addEventListener('click',()=>mode('register'));
$('username').addEventListener('input',validateUsername);
$('username').addEventListener('change',validateUsername);
$('accountForm').addEventListener('submit',async e=>{
 e.preventDefault();if(busy)return;
 if(!validateUsername()){message();$('username').focus();return;}
 if(action==='register'&&$('password').value!==$('passwordConfirm').value){message('Passwords do not match.');return;}
 setBusy(true);
 try{await signIn(action,$('username').value,$('password').value,!$('importRow').hidden&&$('importGuest').checked,message);$('accountForm').reset();message();render();}
 catch(err){if(action==='register'&&err.message===USERNAME_PROFANITY_ERROR){usernameError(err.message);message();$('username').focus();}else message(err.message);}finally{setBusy(false);}
});
async function leave(guest){
 if(busy)return;setBusy(true);message();
 try{
   if(!guest||getAccount()||progressBlocked())await signOut();if(guest)location.href='/classes.html';else{mode('login');render();message('Signed out. Your cloud progress is saved.');}
 }catch(err){message(err.message);}finally{setBusy(false);}
}
$('logoutBtn').addEventListener('click',()=>leave(false));$('guestBtn').addEventListener('click',()=>leave(true));
window.addEventListener('sg-progress',()=>{if(getAccount())render();});
await initProgress();render();
