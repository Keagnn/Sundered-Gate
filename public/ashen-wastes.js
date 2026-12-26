// Ashen Wastes: bounded deterministic terrain, cached pixel art and timed hazards.
const CELL=320,CHUNK=320,TAU=Math.PI*2;
const hash=(x,y)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;};
const wrap=(v,n)=>((v%n)+n)%n,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const cells=new Map(),queries=new Map(),chunks=new Map(),sprites=new Map();
let activeSeed=null;
function put(cache,key,value,limit){cache.set(key,value);if(cache.size>limit)cache.delete(cache.keys().next().value);return value;}
function groundCell(i,j,seed){
 const key=i+','+j;if(cells.has(key))return cells.get(key);
 const k=hash(i+seed,j-seed),x=i*CELL+58+hash(i+seed+81,j)*204,y=j*CELL+58+hash(i,j+seed-31)*204;
 let item=null;
 if(i===0&&j===0)item={x:274,y:62,r:51,k:.46,geyser:true,solid:false,type:'geyser'};
 else if(x*x+y*y>245**2){
  if(k<.20)item={x,y,r:45+hash(i+17,j+4)*14,k,geyser:true,solid:false,type:'geyser'};
  else if(k<.43)item={x,y,r:20,k,type:'rubble',solid:false};
 }
 return put(cells,key,item,768);
}
export function ashenTerrainNear(x,y,rx=100,ry=rx,seed=0){
 if(seed!==activeSeed){activeSeed=seed;cells.clear();queries.clear();chunks.clear();}
 const x0=Math.floor((x-rx-65)/CELL),x1=Math.floor((x+rx+65)/CELL),y0=Math.floor((y-ry-65)/CELL),y1=Math.floor((y+ry+65)/CELL);
 const key=x0+','+x1+','+y0+','+y1;
 if(queries.has(key))return queries.get(key);
 const out=[];for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const o=groundCell(i,j,seed);if(o)out.push(o);}
 return put(queries,key,out,192);
}
function surface(w,h){
 try{const c=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')?c:null;}catch{return null;}
}
function rect(c,color,x,y,w,h){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);}
function poly(c,color,points){c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();}
// Seamless low-frequency ash tones; no high-contrast tile grid.
function ashTone(x,y,seed){
 const scale=240,u=x/scale,v=y/scale,i=Math.floor(u),j=Math.floor(v);
 const smooth=t=>t*t*(3-2*t),a=smooth(u-i),b=smooth(v-j);
 const n0=hash(i+seed,j-seed)*(1-a)+hash(i+1+seed,j-seed)*a;
 const n1=hash(i+seed,j+1-seed)*(1-a)+hash(i+1+seed,j+1-seed)*a;
 return Math.round(50+7*(n0*(1-b)+n1*b));
}
// Scenery is baked into ground chunks, never added to collision or live entities.
const DETAIL_CELL=260;
function paintAshDune(c,x,y,k){
 const length=55+Math.round(k*35);
 for(let row=0;row<3;row++){
  const span=length-row*12,base=y+row*6;
  for(let i=0;i<Math.ceil(span/12);i++){
   const t=(i+.5)*12/span,yy=base+Math.round(7*Math.sin(t*Math.PI)+t*4);
   const w=Math.min(11,span-i*12);
   rect(c,row===1?'#403c39':'#2e2c2d',x-span/2+i*12,yy,w,2);
  }
 }
}
function paintAshRemains(c,x,y,variant){
 rect(c,'#24232666',x-14,y+4,29,6);
 if(variant===0){
  // A small weathered skull and scattered fragments.
  rect(c,'#777065',x-5,y-6,11,8);rect(c,'#918677',x-3,y-8,7,3);rect(c,'#605952',x-3,y+2,7,4);
  rect(c,'#343033',x-3,y-3,3,3);rect(c,'#343033',x+2,y-3,3,3);
  rect(c,'#696159',x-13,y+3,7,2);rect(c,'#81776b',x+9,y-3,5,2);
 }else if(variant===1){
  // A half-buried broken sword, rendered with a low-contrast steel edge.
  for(let i=0;i<6;i++){rect(c,'#68645f',x-10+i*3,y+7-i*3,5,3);rect(c,'#8c8171',x-10+i*3,y+7-i*3,3,1);}
  rect(c,'#514843',x-11,y+2,3,9);rect(c,'#514843',x-14,y+7,7,3);rect(c,'#79634f',x-12,y+8,3,2);
 }else{
  // Scattered fragments of discarded armor.
  poly(c,'#5b5655',[[x-11,y-6],[x-4,y-10],[x+5,y-7],[x+9,y+1],[x+4,y+7],[x-9,y+5]]);
  rect(c,'#777169',x-5,y-7,8,2);rect(c,'#3e3a3a',x-6,y-2,9,2);
  rect(c,'#625a53',x+10,y+4,5,3);rect(c,'#6d6559',x-16,y+5,4,2);
 }
}
function paintCelestialScorch(c,x,y){
 // Eroded, cold seal; deliberately not a glowing hazard telegraph.
 for(let i=0;i<16;i++){
  if(i%5===0)continue;
  const a=i*Math.PI/8;rect(c,'#665343',x+Math.cos(a)*20-2,y+Math.sin(a)*15-1,4,2);
 }
 for(let i=0;i<5;i++){
  rect(c,'#58483c',x-13+i*3,y-2-i*3,4,2);
  rect(c,'#58483c',x+10-i*3,y-2-i*3,4,2);
  rect(c,'#58483c',x-11+i*3,y+1+i*3,4,2);
  rect(c,'#58483c',x+8-i*3,y+1+i*3,4,2);
 }
 rect(c,'#746049',x-2,y-3,4,6);
}
function paintGroundDetails(c,cx,cy,seed){
 const ox=cx*CHUNK,oy=cy*CHUNK,d=DETAIL_CELL;
 // Sample neighboring anchors so dunes and marks cross cached chunk seams.
 for(let j=Math.floor((oy-60)/d);j<=Math.floor((oy+CHUNK+60)/d);j++)for(let i=Math.floor((ox-60)/d);i<=Math.floor((ox+CHUNK+60)/d);i++){
  const k=hash(i+seed+391,j-seed-785),x=i*d+36+hash(i+seed+25,j-73)*(d-72)-ox,y=j*d+36+hash(i-128,j+seed)*(d-72)-oy;
  if(x<-55||x>CHUNK+55||y<-25||y>CHUNK+25)continue;
  if(k<.48)paintAshDune(c,x,y,k/.48);
  else if(k<.69)paintAshRemains(c,x,y,Math.floor(hash(i+17,j+seed+73)*3));
  else if(k<.75)paintCelestialScorch(c,x,y);
 }
}
function paintGround(c,cx,cy,seed){
 rect(c,'#353334',0,0,CHUNK,CHUNK);
 for(let y=0;y<CHUNK;y+=16)for(let x=0;x<CHUNK;x+=16){
  const n=ashTone(cx*CHUNK+x+8,cy*CHUNK+y+8,seed);
  rect(c,'rgb('+n+','+(n-2)+','+(n-1)+')',x,y,16,16);
 }
 // Sparse, low-contrast ash streaks preserve texture without distracting from combat.
 for(let i=0;i<26;i++){
  const h=hash(cx*200+i+seed,cy-17-seed),x=Math.floor(h*CHUNK),y=Math.floor(hash(cx+29+seed,cy*200+i)*CHUNK);
  const color=i%11===0?'#655247':i%3===0?'#41403f':'#2d2c2d';
  rect(c,color,x,y,2+Math.floor(h*9),1);
 }
 paintGroundDetails(c,cx,cy,seed);
}
function groundChunk(cx,cy,seed){
 const key=seed+':'+cx+','+cy;if(chunks.has(key))return chunks.get(key);
 const s=surface(CHUNK,CHUNK);if(!s)return null;
 paintGround(s.getContext('2d'),cx,cy,seed);
 return put(chunks,key,s,48);
}
function paintProp(c,type,v){
 const col=v?'#68615c':'#756c64',light='#a59a87',dark='#282629';
 rect(c,'#201e2088',-44,-6,88,17);rect(c,'#201e2044',-51,0,102,8);
 if(type==='geyser'){
  poly(c,'#242327',[[-43,-11],[-28,-26],[16,-26],[39,-11],[43,12],[18,24],[-20,23],[-43,12]]);
  poly(c,'#514541',[[-36,-8],[-24,-19],[17,-19],[31,-9],[35,10],[15,17],[-17,17],[-34,10]]);
  poly(c,'#231e20',[[-22,-6],[-9,-12],[12,-11],[24,-1],[16,8],[-15,9],[-23,3]]);
  rect(c,'#a85f32',-13,-4,26,5);rect(c,'#e4a361',-6,-3,13,2);
  for(let i=0;i<5;i++){const x=-38+i*18,y=i%2?14:-12;rect(c,'#937358',x,y,5,3);}
 }else if(type==='tree'){
  // Burned trunk with roots and broken angular branches.
  poly(c,dark,[[-24,5],[-9,-9],[-11,-49],[-5,-78],[4,-78],[13,-49],[8,-5],[26,7],[9,12],[-7,9]]);
  poly(c,'#50403a',[[-8,2],[-6,-46],[-2,-71],[4,-71],[7,-46],[5,4],[14,8],[-5,9]]);
  poly(c,'#343034',[[-6,-28],[-24,-39],[-35,-56],[-31,-59],[-18,-46],[-4,-41]]);
  poly(c,'#393138',[[6,-48],[25,-59],[31,-77],[36,-76],[30,-55],[7,-37]]);
  rect(c,'#827063',-4,-58,3,34);rect(c,'#b46e36',-1,-9,4,3);
 }else if(type==='ruin'){
  // Broken stone doorway and collapsed wall, charred lintel and scattered bricks.
  rect(c,dark,-44,-16,88,25);rect(c,'#514b49',-42,-12,81,17);
  for(const x of [-34,15]){
   const h=x<0?58:39;
   rect(c,dark,x-4,-h-9,24,h+16);rect(c,col,x,-h,17,h+4);rect(c,light,x,-h,4,h);
   for(let y=-h+9;y<0;y+=11)rect(c,'#413b3b',x,y,17,2);
  }
  rect(c,col,-34,-54,34,11);rect(c,'#9b907b',-34,-54,27,3);
  rect(c,'#4a4340',-2,-49,13,7);rect(c,'#6a635a',23,4,15,7);
  rect(c,'#b39a70',-22,-38,5,4);rect(c,'#9b825e',-22,-29,5,4);
 }else if(type==='statue'){
  // Fractured celestial sentinel: pedestal, split wings, faceless hood.
  rect(c,dark,-28,-4,56,17);rect(c,col,-24,-7,48,13);rect(c,light,-24,-7,48,3);
  poly(c,'#5a5552',[[-5,-19],[-29,-31],[-36,-53],[-22,-46],[-13,-32],[-1,-30]]);
  poly(c,'#6c655c',[[5,-19],[24,-34],[31,-48],[37,-46],[29,-23],[10,-13]]);
  poly(c,col,[[-12,-12],[-15,-29],[-11,-46],[11,-46],[15,-29],[12,-12]]);
  rect(c,'#b4a590',-5,-61,10,13);rect(c,'#3f3938',-5,-53,10,3);
  rect(c,'#c0a269',-8,-65,16,3);rect(c,'#3d3535',-1,-43,3,13);
  rect(c,'#746a61',25,4,11,5);
 }else{
  for(let i=0;i<6;i++){const x=-27+i*9,y=-5+(i%3)*4;rect(c,dark,x-2,y,12,9);rect(c,col,x,y-3,9,7);rect(c,light,x,y-3,5,2);}
 }
}
function propSprite(type,v){
 const key=type+':'+v;if(sprites.has(key))return sprites.get(key);
 const c=surface(112,128);if(!c)return null;const p=c.getContext('2d');p.translate(56,94);paintProp(p,type,v);sprites.set(key,c);return c;
}
export function drawAshenBackdrop(c,view,p,time,seed,quality){
 const {w,h}=view,left=p.x-w/2,top=p.y-h/2;
 // Ensure caches track the current run seed before generating ground.
 const terrain=ashenTerrainNear(p.x,p.y,w/2+80,h/2+80,seed);
 rect(c,'#353334',0,0,w,h);c.save();c.translate(-left,-top);
 for(let j=Math.floor(top/CHUNK);j<=Math.floor((top+h)/CHUNK);j++)for(let i=Math.floor(left/CHUNK);i<=Math.floor((left+w)/CHUNK);i++){
  const chunk=groundChunk(i,j,seed);if(chunk)c.drawImage(chunk,i*CHUNK,j*CHUNK);
 }
 for(const o of terrain){
  if(Math.abs(o.x-p.x)>w/2+60||Math.abs(o.y-p.y)>h/2+100)continue;
  const variant=o.k>.5?1:0,sprite=propSprite(o.type,variant);
  if(sprite)c.drawImage(sprite,Math.round(o.x)-56,Math.round(o.y)-94);
  else{c.save();c.translate(o.x,o.y);paintProp(c,o.type,variant);c.restore();}
 }
 c.restore();
}
export function geyserPhase(o,time){
 const period=8+o.k*7,offset=o.k*period;
 return wrap(time+offset,period);
}
export function ashStormPhase(time,forcedAt=null){
 const phase=forcedAt!==null&&time>=forcedAt&&time<forcedAt+13?time-forcedAt:wrap(time-36,92);
 return phase<3?{warning:true,intensity:0}:phase<13?{warning:false,intensity:Math.min(1,(phase-3)/1.2,(13-phase)/2)}:{warning:false,intensity:0};
}
export function advanceAshen(g,damage){
 const p=g.player;
 if(p.invulnerable>0)return;
 for(const o of ashenTerrainNear(p.x,p.y,70,70,g.terrainSeed)){
  if(!o.geyser)continue;
  const phase=geyserPhase(o,g.time),r=o.r+p.r;
  if(phase>=1.3&&phase<2.35&&(p.x-o.x)**2+(p.y-o.y)**2<r*r){damage(18);p.invulnerable=1.1;p.hurtTimer=.28;g.screenShake=Math.max(g.screenShake,4);break;}
 }
}
let ring=null,hot=null,scorch=null,haze=null;
function hazardSprite(kind){
 let c=kind==='ring'?ring:kind==='hot'?hot:scorch;if(c)return c;
 c=surface(128,128);if(!c)return null;const p=c.getContext('2d');
 const glow=p.createRadialGradient(64,64,4,64,64,64);
 glow.addColorStop(0,kind==='ring'?'#ff9a48a0':kind==='hot'?'#f8ba716c':'#703a2740');
 glow.addColorStop(.45,kind==='ring'?'#c96f3346':kind==='hot'?'#df7a3440':'#703a2724');
 glow.addColorStop(1,'#00000000');p.fillStyle=glow;p.fillRect(0,0,128,128);
 if(kind==='ring')ring=c;else if(kind==='hot')hot=c;else scorch=c;return c;
}
function disk(c,kind,o,alpha){
 const sprite=hazardSprite(kind);c.globalAlpha=alpha;
 if(sprite)c.drawImage(sprite,o.x-o.r*1.085,o.y-o.r*1.085,o.r*2.17,o.r*2.17);
 else rect(c,'#ffba6b24',o.x-15,o.y-10,30,20);
 c.globalAlpha=1;
}
export function drawAshenHazards(c,g,w,h,quality){
 const p=g.player;
 for(const o of ashenTerrainNear(p.x,p.y,w/2+70,h/2+80,g.terrainSeed)){
  if(!o.geyser||Math.abs(o.x-p.x)>w/2+o.r||Math.abs(o.y-p.y)>h/2+o.r+85)continue;
  const t=geyserPhase(o,g.time),x=o.x,y=o.y;
  if(t<1.3){disk(c,'ring',o,.30+.70*t/1.3);rect(c,'#ffc479',x-3,y-3,6,3);continue;}
  if(t<2.35){
   disk(c,'hot',o,.9);const q=clamp(Math.min((t-1.3)*7,(2.35-t)*6),0,1);
   // Tall, pixelated steam/fire column; only a handful of primitives per visible vent.
   for(let i=0;i<(quality===0?4:7);i++){
    const dy=(i+1)*12*q,spread=i*3+5,drift=Math.sin(t*10+i)*spread*.5;
    rect(c,i<2?'#ff9d42':i<4?'#e7bf92':'#b0aaa0',x+drift-spread/2,y-dy,spread,Math.max(2,12*q));
   }
   rect(c,'#fff0bb',x-4,y-15*q,8,Math.max(3,20*q));
  }else if(t<4.8)disk(c,'scorch',o,1-(t-2.35)/2.45);
 }
}
export function drawAshenWeather(c,w,h,p,time,stormTime,forcedAt,quality){
 const storm=ashStormPhase(stormTime,forcedAt),a=storm.intensity;
 if(a>0){
  if(!haze){haze=surface(192,192);if(haze){const q=haze.getContext('2d'),grad=q.createRadialGradient(96,96,28,96,96,128);grad.addColorStop(0,'#77716d00');grad.addColorStop(.48,'#77716d18');grad.addColorStop(1,'#77716dc0');q.fillStyle=grad;q.fillRect(0,0,192,192);}}
  c.globalAlpha=a*.9;if(haze)c.drawImage(haze,0,0,w,h);else rect(c,'#77716d33',0,0,w,h);c.globalAlpha=1;
 }
 const count=(quality===0?12:quality===1?22:36)+(a>0?(quality===0?12:28):0);
 for(let i=0;i<count;i++){
  const x=wrap(i*149.39+time*(13+a*105)-p.x*.04,w),y=wrap(i*89.77+time*(4+a*17)-p.y*.04,h);
  c.globalAlpha=(.12+a*.25)*(i%3===0?.65:1);rect(c,i%9===0?'#d4945a':'#c3b6a8',x,y,a>0?5+i%6:1+i%3,1+i%2);
 }
 c.globalAlpha=1;
}
