import {abilities,getAccount,guestImportProgress,initProgress,signIn,signOut,progressStatus,progressBlocked} from './progression.js';
import {purchasableSkins} from './cosmetics.js';
const $=id=>document.getElementById(id);
let action='login',busy=false;
function message(text=''){$('accountMessage').textContent=text;}
function mode(next){
 action=next;const creating=next==='register';
 $('loginTab').setAttribute('aria-pressed',String(!creating));$('registerTab').setAttribute('aria-pressed',String(creating));
 $('password').autocomplete=creating?'new-password':'current-password';$('password').value='';$('passwordConfirm').value='';
 $('confirmRow').hidden=!creating;$('passwordConfirm').required=creating;
 const guest=guestImportProgress();$('importRow').hidden=!creating||!(guest.gold||guest.unlocked.length||guest.threshold_cleared||guest.mastery.warrior.xp);
 $('registerNote').hidden=!creating;$('authSubmit').textContent=creating?'CREATE ACCOUNT':'ENTER ACCOUNT';message();
}
function render(){
 const a=getAccount();$('accountLoading').hidden=true;$('accountAuth').hidden=Boolean(a);$('accountProfile').hidden=!a;
 if(a){
  $('profileName').textContent=a.username;$('profileGold').textContent=Number(a.gold).toLocaleString();
  $('profilePowers').textContent=abilities.filter(u=>a.unlocked.includes(u.id)).length+' / '+abilities.length;$('profileSkins').textContent=purchasableSkins.filter(s=>a.unlocked.includes(s.id)).length+' / '+purchasableSkins.length;$('profileRuns').textContent=Number(a.runs_finished).toLocaleString();
  $('profileScore').textContent=Number(a.best_score).toLocaleString();$('profileRealm').textContent=a.threshold_cleared?'✓ BROKEN THRESHOLD CONQUERED':'BROKEN THRESHOLD · NOT YET CONQUERED';
  $('profileStatus').textContent=progressStatus();
 }
}
function setBusy(value){
 busy=value;for(const id of ['loginTab','registerTab','authSubmit','guestBtn','logoutBtn'])$(id).disabled=value;
}
$('loginTab').addEventListener('click',()=>mode('login'));$('registerTab').addEventListener('click',()=>mode('register'));
$('accountForm').addEventListener('submit',async e=>{
 e.preventDefault();if(busy)return;
 if(action==='register'&&$('password').value!==$('passwordConfirm').value){message('Passwords do not match.');return;}
 setBusy(true);message('Opening your account…');
 try{await signIn(action,$('username').value,$('password').value,!$('importRow').hidden&&$('importGuest').checked);$('accountForm').reset();message();render();}
 catch(err){message(err.message);}finally{setBusy(false);}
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
