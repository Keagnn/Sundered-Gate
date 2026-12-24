import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {USERNAME_PROFANITY_ERROR} from '../public/username-filter.js';

test('Registration displays profanity feedback inline and blocks submission without a network request',async()=>{
 const html=await readFile(new URL('../public/account.html',import.meta.url),'utf8');
 assert.match(html,/<input id="username"[^>]+aria-describedby="usernameError">\s*<p id="usernameError"[^>]+role="alert"/);
 const css=await readFile(new URL('../public/account.css',import.meta.url),'utf8');
 assert.match(css,/input\[aria-invalid=true\]/);
 const elements=new Map();
 let focused=null;
 class Element extends EventTarget{
  constructor(id){super();this.id=id;this.value='';this.textContent='';this.hidden=false;this.attrs=new Map();}
  setAttribute(k,v){this.attrs.set(k,v);}
  removeAttribute(k){this.attrs.delete(k);}
  focus(){focused=this.id;}
 }
 const element=id=>{if(!elements.has(id))elements.set(id,new Element(id));return elements.get(id);};
 const documentMock=new EventTarget();documentMock.getElementById=element;
 globalThis.document=documentMock;globalThis.window=new EventTarget();
 globalThis.localStorage={getItem:()=>null};
 const realInterval=globalThis.setInterval,realFetch=globalThis.fetch;
 globalThis.setInterval=()=>0;
 let posts=0;
 globalThis.fetch=async(_url,opts)=>{
   if(!opts.body)return new Response(JSON.stringify({configured:true,account:null}));
   posts++;return new Response(JSON.stringify({error:USERNAME_PROFANITY_ERROR}),{status:400});
 };
 try{
  await import('../public/account.js');
  const click=id=>element(id).dispatchEvent(new Event('click'));
  const type=value=>{element('username').value=value;element('username').dispatchEvent(new Event('input'));};
  const submit=()=>element('accountForm').dispatchEvent(new Event('submit',{cancelable:true}));
  click('registerTab');type('s-h-i-t');
  assert.equal(element('usernameError').textContent,USERNAME_PROFANITY_ERROR);
  assert.equal(element('username').attrs.get('aria-invalid'),'true');
  submit();assert.equal(posts,0);assert.equal(focused,'username');
  type('Warrior1');assert.equal(element('usernameError').textContent,'');assert.equal(element('username').attrs.has('aria-invalid'),false);
  element('password').value=element('passwordConfirm').value='valid-test-password';
  submit();
  // Model an API rejection from a newer server-side filter.
  await new Promise(resolve=>setTimeout(resolve,0));
  assert.equal(posts,1);assert.equal(element('usernameError').textContent,USERNAME_PROFANITY_ERROR);
  click('loginTab');assert.equal(element('usernameError').textContent,'');
  type('shit');assert.equal(element('usernameError').textContent,'');
  click('registerTab');assert.equal(element('usernameError').textContent,USERNAME_PROFANITY_ERROR);
 }finally{globalThis.setInterval=realInterval;globalThis.fetch=realFetch;}
});
