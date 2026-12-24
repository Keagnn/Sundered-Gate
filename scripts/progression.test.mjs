import {test} from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';

test('browser progression isolates account and guest data and retries cumulative checkpoints',async()=>{
 const values=new Map();
 globalThis.localStorage={get length(){return values.size;},getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k),key:i=>[...values.keys()][i]??null};
 globalThis.window=new EventTarget();globalThis.document=new EventTarget();
 if(!globalThis.crypto)globalThis.crypto=webcrypto;
 const originalInterval=globalThis.setInterval;globalThis.setInterval=()=>0;
 const user={id:'account-A',username:'exile',gold:500,unlocked:[],threshold_cleared:false,revision:0};
 const seen=new Map();let signedIn=false,dropResponse=false;
 globalThis.fetch=async(_url,opts)=>{
   const b=opts.body?JSON.parse(opts.body):null;let response;
   if(!b)response={account:signedIn?user:null};
   else if(b.action==='login'){signedIn=true;response={account:user};}
   else if(b.action==='logout'){signedIn=false;response={account:null};}
   else if(b.action==='checkpoint'){
     assert.equal(b.accountId,user.id);
     const old=seen.get(b.runId)||0;user.gold+=Math.max(0,b.gold-old);seen.set(b.runId,Math.max(b.gold,old));user.threshold_cleared||=b.cleared;user.revision++;
     if(dropResponse){dropResponse=false;throw Error('response lost');}
     response={account:user};
   }else if(b.action==='purchase'){
     user.gold-=250;user.unlocked.push(b.ability);user.revision++;response={account:user,purchased:true};
   }
   return new Response(JSON.stringify(response),{status:200,headers:{'Content-Type':'application/json'}});
 };
 try{
  const p=await import('../public/progression.js');
  await p.initProgress();assert.equal(p.readProgress().gold,0);
  p.addGold(100);assert.equal(p.readProgress().gold,100);
  await p.signIn('login','exile','test-only-password');
  assert.equal(p.readProgress().gold,500);
  p.beginProgressRun();p.addGold(50);dropResponse=true;
  assert.equal(await p.flushProgress(),false);assert.equal(p.readProgress().gold,550);
  assert.equal(await p.flushProgress(),true);assert.equal(p.readProgress().gold,550);
  p.markThresholdCleared();await p.flushProgress();
  assert.equal(p.readProgress().threshold_cleared,true);
  assert.equal(await p.buyAbility('arrowrain'),true);assert.equal(p.readProgress().gold,300);
  assert.deepEqual(p.readProgress().unlocked,['arrowrain']);
  assert.equal(await p.buyAbility('whirlwind'),false);
  assert.equal(await p.buyAbility('arrowrain'),false);
  await p.signOut();assert.equal(p.readProgress().gold,100);assert.equal(p.readProgress().threshold_cleared,false);
  await p.signIn('login','exile','test-only-password');assert.equal(p.readProgress().gold,300);
 }finally{globalThis.setInterval=originalInterval;}
});
