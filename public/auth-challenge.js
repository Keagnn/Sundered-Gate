// Web Crypto is available on the deployed HTTPS site and localhost.
// Keep work asynchronous and bounded so mobile users can still interact.
export async function solveAuthChallenge({token,difficulty,expiresInMs}={}){
 if(typeof token!=='string'||!Number.isInteger(difficulty)||difficulty<1||difficulty>20||!Number.isFinite(expiresInMs)||!globalThis.crypto?.subtle)throw Error('Security verification is unavailable. Use HTTPS or try another browser.');
 const expires=Date.now()+Math.min(expiresInMs,180000),encoder=new TextEncoder();
 const passes=hash=>{
   let remaining=difficulty;
   for(const byte of new Uint8Array(hash)){
     if(remaining<=0)return true;
     const bits=Math.min(remaining,8);
     if(byte>>>(8-bits))return false;
     remaining-=bits;
   }
   return remaining<=0;
 };
 for(let counter=0;counter<0x1000000&&Date.now()<expires;counter+=32){
   const hashes=await Promise.all(Array.from({length:32},(_,i)=>crypto.subtle.digest('SHA-256',encoder.encode(token+':'+(counter+i)))));
   const found=hashes.findIndex(passes);
   if(found>=0&&Date.now()<expires)return {token,counter:counter+found};
   if(counter%1024===0)await new Promise(resolve=>setTimeout(resolve,0));
 }
 throw Error('Security verification expired. Please retry.');
}
