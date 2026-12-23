// Compact, bounded pixel-frame cache for character rigs.
export function makePixelFrame(commands,replaceColor){
 const x=Math.floor(Math.min(...commands.map(r=>r[0]))),y=Math.floor(Math.min(...commands.map(r=>r[1])));
 const w=Math.ceil(Math.max(...commands.map(r=>r[0]+r[2])))-x,h=Math.ceil(Math.max(...commands.map(r=>r[1]+r[3])))-y;
 let sprite=null;
 try{
   sprite=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):typeof document!=='undefined'?document.createElement('canvas'):null;
   if(sprite){sprite.width=w;sprite.height=h;const ctx=sprite.getContext('2d');if(!ctx)sprite=null;else for(const [rx,ry,rw,rh,color] of commands){ctx.fillStyle=replaceColor(color);ctx.fillRect(rx-x,ry-y,rw,rh);}}
 }catch{sprite=null;}
 return {sprite,x,y,commands,replaceColor};
}
export function drawPixelFrame(ctx,entry){
 if(entry.sprite&&typeof ctx.drawImage==='function'){ctx.drawImage(entry.sprite,entry.x,entry.y);return;}
 for(const [x,y,w,h,color] of entry.commands){ctx.fillStyle=entry.replaceColor(color);ctx.fillRect(x,y,w,h);}
}
