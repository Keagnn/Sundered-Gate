// Broken Threshold environment — deterministic world-space set dressing.
// Shared world-space terrain geometry for rendering and collision.
const TAU=Math.PI*2;
const hash=(x,y)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295};
const wrap=(a,m)=>((a%m)+m)%m;
function crack(c,x,y,k){
  c.beginPath();c.moveTo(x-24,y-17);
  c.lineTo(x-8+k*6,y-5);c.lineTo(x-13+k*3,y+4);
  c.lineTo(x+7,y+15);c.lineTo(x+24,y+10);
  c.strokeStyle='rgba(5,5,8,.6)';c.lineWidth=2;c.stroke();
  c.beginPath();c.moveTo(x-21,y-19);c.lineTo(x-7+k*6,y-7);
  c.lineTo(x-11+k*3,y+2);c.lineTo(x+7,y+13);
  c.strokeStyle='rgba(157,143,122,.19)';c.lineWidth=.9;c.stroke();
}
function rune(c,x,y,seed,t){
  c.save();c.translate(x,y);c.rotate(seed*6.283);
  c.strokeStyle='rgba(205,170,115,.19)';c.lineWidth=1;
  c.beginPath();c.arc(0,0,43,0,TAU);c.stroke();
  c.beginPath();c.arc(0,0,34,0,TAU);c.stroke();
  for(let a=0;a<8;a++){const angle=a*TAU/8;c.beginPath();c.moveTo(Math.cos(angle)*35,Math.sin(angle)*35);c.lineTo(Math.cos(angle)*43,Math.sin(angle)*43);c.stroke();}
  c.beginPath();c.moveTo(0,-31);c.lineTo(17,0);c.lineTo(0,31);c.lineTo(-17,0);c.closePath();c.stroke();
  c.globalAlpha=.25+.12*Math.sin(t*1.3+seed*7);c.strokeStyle='#d2aa77';
  c.beginPath();c.moveTo(-30,0);c.lineTo(30,0);c.moveTo(0,-30);c.lineTo(0,30);c.stroke();
  c.restore();
}
function embers(c,w,h,px,py,t){
  for(let i=0;i<40;i++){
    const x=wrap(i*149.39+Math.sin(t*.3+i)*23-px*.05,w);
    const y=wrap(i*89.77-t*(9+i%4*3)-py*.05,h);
    const a=.12+.16*(.5+.5*Math.sin(t+i));
    c.fillStyle=i%3?'rgba(220,161,94,'+a+')':'rgba(242,201,144,'+a+')';
    c.fillRect(x,y,i%7===0?2:1,i%7===0?2:1);
  }
}
const CELL=400, terrainCache=new Map();
let cachedSeed;
export function terrainNear(x,y,rx=100,ry=rx,seed=0){
  if(cachedSeed!==seed){terrainCache.clear();cachedSeed=seed;}
  const minX=Math.floor((x-rx)/CELL)-1,maxX=Math.floor((x+rx)/CELL)+1,minY=Math.floor((y-ry)/CELL)-1,maxY=Math.floor((y+ry)/CELL)+1;
  const key=[minX,maxX,minY,maxY].join(',');
  if(terrainCache.has(key))return terrainCache.get(key);
  const items=[];
  for(let j=minY;j<=maxY;j++)
  for(let i=minX;i<=maxX;i++){
    const k=hash(i+seed,j-seed);
    if(k>.10)continue;
    const px=i*CELL+100+hash(i+71+seed,j)*120;
    const py=j*CELL+100+hash(i,j+91+seed)*120;
    if(Math.hypot(px,py)<230)continue;
    items.push({x:px,y:py,r:48+hash(i+17,j+4)*15,lava:true,k});
  }
  terrainCache.set(key,items);
  if(terrainCache.size>256)terrainCache.delete(terrainCache.keys().next().value);
  return items;
}
function terrainShape(c,o,scale=1){
  c.beginPath();
  for(let i=0;i<12;i++){
    const a=i*TAU/12,r=o.r*scale*(.9+.1*Math.sin(i*4.7+o.k*19));
    const x=o.x+Math.cos(a)*r,y=o.y+Math.sin(a)*r;
    if(i===0)c.moveTo(x,y);else c.lineTo(x,y);
  }
  c.closePath();
}
function drawTerrain(c,o,t){
  const {x,y,r}=o;
  c.save();
  if(o.lava){
    terrainShape(c,o,1.4);c.fillStyle='#211b1b';c.fill();
    for(let i=0;i<9;i++){
      const a=i*TAU/9+o.k,d=r*(1.35+.35*Math.sin(i*9));
      c.beginPath();c.moveTo(x+Math.cos(a)*r*.9,y+Math.sin(a)*r*.9);
      c.lineTo(x+Math.cos(a+.12)*d,y+Math.sin(a+.12)*d);
      c.lineTo(x+Math.cos(a-.09)*d*1.18,y+Math.sin(a-.09)*d*1.18);
      c.strokeStyle='#100e10';c.lineWidth=3;c.stroke();
      c.strokeStyle='#773522';c.lineWidth=1;c.stroke();
    }
    terrainShape(c,o,1.13);c.fillStyle='#100c0e';c.fill();
    terrainShape(c,o,.96);c.save();c.clip();
    const heat=c.createRadialGradient(x,y,r*.08,x,y,r);
    heat.addColorStop(0,'#e88a29');heat.addColorStop(.65,'#bc4319');heat.addColorStop(1,'#6e2117');
    c.fillStyle=heat;c.fillRect(x-r,y-r,r*2,r*2);
    for(let i=0;i<12;i++){
      const a=i*2.399+t*.035,d=r*(.15+.7*((i*7)%11)/11);
      const xx=x+Math.cos(a)*d,yy=y+Math.sin(a)*d;
      c.beginPath();for(let j=0;j<6;j++){const b=j*TAU/6,rr=7+4*Math.sin(i*3+j*7);const X=xx+Math.cos(b)*rr*1.5,Y=yy+Math.sin(b)*rr;if(!j)c.moveTo(X,Y);else c.lineTo(X,Y);}c.closePath();
      c.fillStyle=i%3?'#71301f':'#4d2922';c.fill();
      c.strokeStyle='rgba(255,164,55,'+(.25+.15*Math.sin(t*1.7+i))+')';c.lineWidth=1.3;c.stroke();
    }
    c.restore();
    terrainShape(c,o,1.05);c.strokeStyle='#514038';c.lineWidth=4;c.stroke();

  }c.restore();
}
const TILE=92, CHUNK=4, chunkCache=new Map(), lavaCache=new Map();
function surface(w,h){
  try{const c=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):typeof document!=='undefined'?document.createElement('canvas'):null;if(!c)return null;c.width=w;c.height=h;return c.getContext('2d')?c:null;}catch{return null;}
}
function drawStaticTile(c,x,y,hv,v){
 const tile=TILE;
    c.fillStyle=['#292725','#302b28','#242427','#302c29','#292528'][Math.floor(hv*5)];
    c.fillRect(x,y,tile,tile);
    c.strokeStyle=hv>.5?'rgba(139,121,100,.21)':'rgba(10,9,11,.53)';
    c.fillStyle=c.strokeStyle;c.fillRect(x,y,tile,1);c.fillRect(x,y+tile-1,tile,1);c.fillRect(x,y+1,1,tile-2);c.fillRect(x+tile-1,y+1,1,tile-2);
    c.fillStyle='rgba(181,150,119,.07)';
    c.fillRect(x+4,y+3,tile-9,1);
    if(v>.37)crack(c,x+tile*.5,y+tile*.5,v);
    if(hv<.13){
      c.fillStyle='#161619';c.beginPath();c.ellipse(x+58,y+58,20,8,-.2,0,TAU);c.fill();
      c.fillStyle='#65594f';c.beginPath();c.moveTo(x+38,y+51);c.lineTo(x+52,y+36);c.lineTo(x+69,y+44);c.lineTo(x+78,y+60);c.lineTo(x+47,y+63);c.closePath();c.fill();
      c.strokeStyle='#8d7b66';c.lineWidth=1;c.stroke();
    }
    if(hv>.81&&v<.32){
      // Subtle lava fissure, far less bright than enemy attack telegraphs.
      c.save();c.shadowBlur=9;c.shadowColor='#9a422d';
      c.strokeStyle='rgba(153,57,35,.6)';c.lineWidth=3;c.beginPath();
      c.moveTo(x+7,y+79);c.lineTo(x+28,y+62);c.lineTo(x+41,y+68);
      c.lineTo(x+63,y+39);c.lineTo(x+87,y+28);c.stroke();
      c.strokeStyle='rgba(231,125,65,.42)';c.lineWidth=.8;c.stroke();c.restore();
    }
}
function groundChunk(cx,cy){
 const key=cx+','+cy;
 if(chunkCache.has(key)){const value=chunkCache.get(key);chunkCache.delete(key);chunkCache.set(key,value);return value;}
 const size=TILE*CHUNK,canvas=surface(size,size);
 if(!canvas)return null;
 const c=canvas.getContext('2d');c.fillStyle='#1a1718';c.fillRect(0,0,size,size);
 for(let y=0;y<CHUNK;y++)for(let x=0;x<CHUNK;x++){const tx=cx*CHUNK+x,ty=cy*CHUNK+y;drawStaticTile(c,x*TILE,y*TILE,hash(tx,ty),hash(tx+63,ty-91));}
 chunkCache.set(key,canvas);if(chunkCache.size>96)chunkCache.delete(chunkCache.keys().next().value);
 return canvas;
}
function drawCachedLava(c,o,time,quality,seed){
 // The pool geometry and gradient are static. Animate only a few tiny surface embers.
 const key=seed+':'+o.x+','+o.y;
 let entry=lavaCache.get(key);
 if(!entry){
   const pad=Math.ceil(o.r*2+8),canvas=surface(pad*2,pad*2);
   if(!canvas){drawTerrain(c,o,0);return;}
   const p=canvas.getContext('2d');p.translate(pad,pad);drawTerrain(p,{...o,x:0,y:0},o.k*100);
   entry={canvas,pad};lavaCache.set(key,entry);
   if(lavaCache.size>24)lavaCache.delete(lavaCache.keys().next().value);
 }else{lavaCache.delete(key);lavaCache.set(key,entry);}
 c.drawImage(entry.canvas,o.x-entry.pad,o.y-entry.pad);
 const n=quality===0?3:6;
 c.fillStyle='#ffb34d';
 for(let i=0;i<n;i++){
   const phase=(time*.55+o.k+i*.167)%1,a=i*2.399+o.k*19,d=o.r*(.18+.55*((i*7)%11)/11);
   c.globalAlpha=.22+.4*Math.sin(phase*Math.PI);
   c.fillRect(Math.round(o.x+Math.cos(a)*d),Math.round(o.y+Math.sin(a)*d-phase*4),2,2);
 }
 c.globalAlpha=1;
}
let warmCursor=0;
function warmGround(left,top,w,h,size){
  const x0=Math.floor(left/size),x1=Math.floor((left+w)/size),y0=Math.floor(top/size),y1=Math.floor((top+h)/size);
  const pending=[];
  for(let y=y0-1;y<=y1+1;y++)for(let x=x0-1;x<=x1+1;x++){
    if(x>=x0&&x<=x1&&y>=y0&&y<=y1)continue;
    if(!chunkCache.has(x+','+y))pending.push([x,y]);
  }
  if(!pending.length)return;
  // At most one speculative chunk per frame; visible terrain always takes priority.
  const p=pending[warmCursor++%pending.length];groundChunk(p[0],p[1]);
}
export function drawArenaBackdrop(c,view,player,time,seed=0,quality=2){
  if(!Number.isFinite(player.x)||!Number.isFinite(player.y))player={...player,x:Number.isFinite(player.x)?player.x:0,y:Number.isFinite(player.y)?player.y:0};
  const {w,h}=view,cx=w/2,cy=h/2;
  c.fillStyle='#1a1718';c.fillRect(0,0,w,h);
  const tile=TILE;
  const left=player.x-cx,top=player.y-cy;
  const minTX=Math.floor(left/tile)-1,maxTX=Math.ceil((left+w)/tile)+1;
  const minTY=Math.floor(top/tile)-1,maxTY=Math.ceil((top+h)/tile)+1;
  // Snap ground raster boundaries in backing-store pixels, not CSS pixels.
  const transform=typeof c.getTransform==='function'?c.getTransform():null;
  const sx=transform?.a||1,sy=transform?.d||1;
  const ox=transform?.e||0,oy=transform?.f||0;
  const snapX=x=>(Math.round(x*sx+ox)-ox)/sx;
  const snapY=y=>(Math.round(y*sy+oy)-oy)/sy;
  c.save();c.imageSmoothingEnabled=false;
  const chunkSize=tile*CHUNK;
  for(let cy=Math.floor(top/chunkSize);cy<=Math.floor((top+h)/chunkSize);cy++)for(let cx=Math.floor(left/chunkSize);cx<=Math.floor((left+w)/chunkSize);cx++){
    const chunk=typeof c.drawImage==='function'?groundChunk(cx,cy):null;
    const x0=snapX(cx*chunkSize-left),x1=snapX((cx+1)*chunkSize-left);
    const y0=snapY(cy*chunkSize-top),y1=snapY((cy+1)*chunkSize-top);
    if(chunk)c.drawImage(chunk,x0,y0,x1-x0,y1-y0);
    else {c.save();c.translate(x0,y0);c.scale((x1-x0)/chunkSize,(y1-y0)/chunkSize);
      for(let y=0;y<CHUNK;y++)for(let x=0;x<CHUNK;x++){const tx=cx*CHUNK+x,ty=cy*CHUNK+y;drawStaticTile(c,x*tile,y*tile,hash(tx,ty),hash(tx+63,ty-91));}
      c.restore();}

  }
  warmGround(left,top,w,h,chunkSize);
  c.translate(snapX(-left),snapY(-top));
  for(let ty=minTY;ty<=maxTY;ty++)for(let tx=minTX;tx<=maxTX;tx++)if(hash(tx,ty)>.93)rune(c,tx*tile+tile*.52,ty*tile+tile*.5,hash(tx+63,ty-91),quality===0?0:time);
  c.restore();
  c.save();c.translate(cx-player.x,cy-player.y);
  for(const o of terrainNear(player.x,player.y,w/2+100,h/2+100,seed)){
    if(Math.abs(o.x-player.x)>w/2+o.r*2||Math.abs(o.y-player.y)>h/2+o.r*2)continue;
    if(typeof c.drawImage==='function')drawCachedLava(c,o,time,quality,seed);else drawTerrain(c,o,time);
  }
  c.restore();
  // Soft local illumination varies as the player travels through the world.
  if(quality>0){
  const warmth=.07+.035*Math.sin(player.x/310)*Math.cos(player.y/270);
  const light=c.createRadialGradient(cx,cy,0,cx,cy,Math.max(180,Math.min(w,h)*.7));
  light.addColorStop(0,'rgba(235,190,130,'+warmth+')');
  light.addColorStop(1,'rgba(235,190,130,0)');
  c.fillStyle=light;c.fillRect(0,0,w,h);
  }
  if(quality>0)embers(c,w,h,player.x,player.y,time);
}
export function drawArenaForeground(c,w,h,time){
  // Keep the actor layer clear of screen-wide lighting overlays.
}
