// Rasterize animation frames once; bounded cache keeps long runs from accumulating sprites.
const cache=new Map(),MAX_FRAMES=512;
const palettes={
 frost:['#101926','#20344f','#38617b','#56a3bb','#9ce1ec','#e8fbff'],
 charger:['#160e17','#42202b','#762b35','#bc4144','#f77959','#ffe1ac'],
 bombardier:['#1b101e','#40243c','#71354e','#ac4962','#f17d83','#ffe1ac'],
 runner:['#171019','#40252b','#713139','#c05242','#ee9261','#ffe0a0'],
 armored:['#17151e','#30323c','#515968','#777e8c','#b5bac3','#f3d8a0'],
 exploder:['#241019','#54242b','#993b24','#d85c24','#ff9c38','#fff0a0'],
 shield:['#17151e','#342e38','#625660','#a28b6a','#d6bc88','#fff1b5'],
 summoner:['#171019','#33203e','#593568','#8653a0','#bf87d0','#f2c9ff'],
 brute:['#160e17','#43252b','#75403b','#a95b42','#db8a56','#ffcb8c'],
 boss2:['#22212c','#504956','#918479','#c9bda0','#f0e4c8','#fff4b0'],
 boss3:['#160e17','#42202b','#88352c','#cf5530','#ff9c45','#fff0a0'],
 infernal:['#171019','#39212b','#623039','#984b40','#d27b51','#ffd18a'],
 celestial:['#22212c','#504956','#918479','#c9bda0','#f0e4c8','#fff4b0'],
 boss:['#160e17','#38232e','#68504b','#a68162','#d8ac79','#ffb36b']
};
function makeFrame(kind,elite,dir,pose,frame){
 const p=palettes[kind],out=[],back=dir>=5,side=dir===0||dir===4,mirror=dir>=3&&dir<=5;
 const walk=pose==='walk',charge=pose==='charge',hurt=pose==='hurt';
 const step=walk?Math.round(Math.sin(frame*Math.PI/4)*3):0;
 const bob=walk?Math.abs(step)%2:Math.round(Math.sin(frame*Math.PI/4));
 const rect=(x,y,w,h,color)=>{if(w>0&&h>0)out.push([mirror?-x-w:x,y,w,h,color]);};
 const block=(x,y,w,h,c=2)=>{rect(x,y,w,h,p[0]);rect(x+1,y+1,w-2,h-2,p[c]);rect(x+1,y+1,w-2,1,p[Math.min(c+1,5)]);rect(x+w-2,y+2,1,h-3,p[1]);};
 const y=-bob+(hurt?1:0),face=side?3:dir%2?2:0;
 const angel=kind==='celestial',boss=kind.startsWith('boss');
 if(angel){
   const flap=Math.round(Math.sin(frame*Math.PI/4)*3);
   for(const sign of [-1,1]){
     for(let i=0;i<5;i++){
       const x=sign<0?-11-i*3:7+i*3;
       const yy=-19+i*2+flap*(i+1)/5;
       block(x,Math.round(yy),5,13-i,p===palettes.celestial?3:2);
       rect(x+1,Math.round(yy)+2,2,8-i,p[4]);
     }
   }
   rect(-8,-29+y,16,2,p[0]);rect(-6,-30+y,12,2,p[4]);rect(-9,-27+y,3,2,p[3]);rect(6,-27+y,3,2,p[5]);
 }else{
   // Ragged mantle, with separate moving hem strips.
   rect(-10,-13+y,20,18,p[0]);rect(-9,-12+y,18,15,p[1]);
   for(let i=0;i<5;i++)rect(-9+i*4,1+y,3,5+(i%2?step:-step),p[2]);
 }
 // Boots and greaves articulate independently.
 for(const sign of [-1,1]){
   const x=sign<0?-8:2,dy=sign*step;
   block(x,0+y+dy,6,9,2);rect(x-1,7+y+dy,8,3,p[0]);rect(x,7+y+dy,5,1,p[3]);
 }
 // Shoulder armor, chest plates, belt and layered tassets.
 block(-10,-16+y,20,19,2);
 rect(-7,-14+y,14,3,p[3]);rect(-6,-10+y,12,2,p[1]);
 rect(-8,-6+y,16,2,p[3]);rect(-8,-2+y,16,3,p[0]);rect(-2,-2+y,4,3,p[4]);
 if(!back){rect(-2+face,-12+y,4,7,p[4]);rect(-1+face,-11+y,2,4,p[5]);}
 else {rect(-1,-14+y,2,12,p[3]);}
 for(const sign of [-1,1]){
   const x=sign<0?-15:8,arm=charge?-5:sign*step;
   block(x,-16+y,7,7,elite?4:3);
   block(x+1,-10+y+arm,5,10,2);
   rect(x,-2+y+arm,7,4,p[0]);rect(x+1,-2+y+arm,5,2,p[3]);
   if(!angel){for(let i=0;i<3;i++)rect(x+i*2,2+y+arm,1,3,p[4]);}
 }
 // Helmet and stepped horns, visor or rear seam.
 block(-7+face,-25+y,14,12,elite?3:2);
 rect(-5+face,-24+y,10,2,p[4]);
 if(back){rect(face,-22+y,2,7,p[3]);}
 else {rect(-5+face,-21+y,10,4,p[0]);rect(-4+face,-20+y,3,1,p[5]);rect(2+face,-20+y,2,1,p[5]);rect(-1+face,-16+y,3,2,p[3]);}
 if(!angel){
   for(const sign of [-1,1]){
     for(let i=0;i<5;i++){
       const xx=sign<0?-8-i:5+i;
       rect(xx+face,-25+y-i*2,4,3,p[0]);rect(xx+face+1,-25+y-i*2,2,2,p[3]);rect(xx+face+1,-26+y-i*2,1,1,p[4]);
     }
   }
 }
 if(kind==='charger'){block(-16,-18+y,10,10,3);block(6,-18+y,10,10,3);for(const sign of [-1,1]){for(let i=0;i<7;i++)rect(sign<0?-9-i:6+i,-26+y-i*2,4,3,p[4]);}rect(-5+face,-21+y,10,2,p[5]);}
 if(kind==='frost'){
   // Jagged frozen crown, torn black mantle, crystal shoulder spikes and red eyes.
   for(const sign of [-1,1]){
     const x=sign<0?-16:10;
     block(x,-17+y,7,10,3);
     for(let i=0;i<6;i++){
       const xx=sign<0?-13-i:9+i;
       rect(xx,-19+y-i*2,4,3,p[0]);rect(xx+1,-20+y-i*2,2,3,p[4]);
     }
     rect(x+1,-11+y,2,6,p[5]);rect(x+2,4+y,3,5,p[3]);
   }
   for(let i=0;i<3;i++){const x=-5+i*4+face,h=i===1?9:6;rect(x,-25+y-h,3,h,p[3]);rect(x+1,-25+y-h,1,h,p[5]);}
   rect(-4,-13+y,8,10,p[0]);rect(-2,-12+y,4,7,p[4]);rect(-1,-11+y,2,4,p[5]);
   if(!back){rect(-5+face,-21+y,10,4,p[0]);rect(-4+face,-20+y,3,1,'#ff6478');rect(2+face,-20+y,2,1,'#ff6478');}
   if(charge){const n=4+Math.floor(frame/2);rect(14,-10+y,n+2,n+2,p[2]);rect(15,-9+y,n,n,p[4]);rect(16,-8+y,Math.max(1,n-2),Math.max(1,n-2),p[5]);}
 }
 if(kind==='shield'){block(7,-15+y,12,21,3);rect(11,-12+y,4,14,p[4]);}
 if(kind==='bombardier'){block(-13,-17+y,8,10,3);block(5,-17+y,8,10,3);block(10,-14+y,10,12,4);rect(13,-11+y,4,6,p[5]);if(charge){const n=4+Math.floor(frame/2);rect(15,-9+y,n,n,p[5]);}}
 if(kind==='summoner'){rect(15,-26+y,3,34,p[3]);block(12,-30+y,9,9,4);}
 if(kind==='exploder'){block(-6,-12+y,12,12,4);rect(-3,-9+y,6,6,p[5]);}
 if(kind==='armored'||kind==='brute'){block(-13,-16+y,8,8,3);block(5,-16+y,8,8,3);}
 if(elite){rect(-11,-17+y,3,2,p[5]);rect(8,-17+y,3,2,p[5]);rect(-2+face,-26+y,4,2,p[4]);}
 if(angel&&charge){
   const size=3+Math.floor(frame/2);
   rect(13,-12+y,size,size,p[3]);rect(14,-11+y,Math.max(1,size-2),Math.max(1,size-2),p[5]);
 }
 if(boss){
   // Pixel axe, raised during the existing slam telegraph.
   const lift=charge?Math.round(frame*1.4):0;
   for(let i=0;i<25;i++)rect(12+Math.floor(i/5),8-i-lift,2,2,p[3]);
   block(12,-22-lift,12,10,3);rect(22,-21-lift,3,8,p[4]);rect(14,-20-lift,7,2,p[4]);
   rect(11,-5-lift,5,4,p[2]);rect(12,-4-lift,3,2,p[4]);
 }
 return out;
}
function cachedFrame(key,kind,elite,dir,pose,frame){
 let entry=cache.get(key);
 if(entry){cache.delete(key);cache.set(key,entry);return entry;}
 const commands=makeFrame(kind,elite,dir,pose,frame);
 const x=Math.floor(Math.min(...commands.map(r=>r[0]))),y=Math.floor(Math.min(...commands.map(r=>r[1])));
 const w=Math.ceil(Math.max(...commands.map(r=>r[0]+r[2])))-x,h=Math.ceil(Math.max(...commands.map(r=>r[1]+r[3])))-y;
 let sprite=null;
 try{
   sprite=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):typeof document!=='undefined'?document.createElement('canvas'):null;
   if(sprite){sprite.width=w;sprite.height=h;const ctx=sprite.getContext('2d');if(!ctx)sprite=null;else{
     for(const [rx,ry,rw,rh,color] of commands){ctx.fillStyle=pose==='hurt'&&color===palettes[kind][3]?'#fff0cf':color;ctx.fillRect(rx-x,ry-y,rw,rh);}
   }}
 }catch{sprite=null;}
 entry={sprite,x,y,commands:sprite?null:commands};
 cache.set(key,entry);
 if(cache.size>MAX_FRAMES)cache.delete(cache.keys().next().value);
 return entry;
}
let shadowSprite;
function enemyShadow(){
 if(shadowSprite!==undefined)return shadowSprite;
 try{shadowSprite=typeof OffscreenCanvas==='function'?new OffscreenCanvas(32,16):typeof document!=='undefined'?document.createElement('canvas'):null;if(shadowSprite){shadowSprite.width=32;shadowSprite.height=16;const c=shadowSprite.getContext('2d');if(!c)shadowSprite=null;else{c.fillStyle='#09070b88';c.beginPath();c.ellipse(16,8,16,8,0,0,Math.PI*2);c.fill();}}}catch{shadowSprite=null;}
 return shadowSprite;
}
export function drawEnemy(c,e,time){
 const kind=e.boss?(e.bossIndex===2?'boss2':e.bossIndex===3?'boss3':'boss'):(palettes[e.kind]?e.kind:'infernal');
 const dir=((Math.round((e.facing??Math.PI/2)/(Math.PI/4))%8)+8)%8;
 const charge=e.windup>0||e.slamWindup>0||e.chargePhase==='windup';
 const pose=e.flash>0?'hurt':charge?'charge':e.moving===false?'idle':'walk';
 const frame=e.chargePhase==='windup'?Math.min(7,Math.floor(e.chargeProgress*8)):charge?Math.min(7,Math.floor((1-(e.boss?e.slamWindup/1.15:e.windup/(e.kind==='frost'?.85:e.kind==='bombardier'?1.1:.6)))*8)):Math.floor((e.animClock??time*8)%8+8)%8;
 const key=[kind,!!e.elite,dir,pose,frame].join(':');
 const entry=cachedFrame(key,kind,e.elite,dir,pose,frame);
 const scale=e.r/(e.boss?17:11);
 const x=Math.round(e.x),y=Math.round(e.y),shadow=enemyShadow();
 if(entry.sprite&&typeof c.drawImage==='function'){
   if(shadow)c.drawImage(shadow,x-e.r*1.1,y+e.r*.12,e.r*2.2,e.r*.72);
   else{c.fillStyle='#09070b88';c.beginPath();c.ellipse(x,y+e.r*.48,e.r*1.1,e.r*.36,0,0,Math.PI*2);c.fill();}
   c.drawImage(entry.sprite,x+entry.x*scale,y+entry.y*scale,entry.sprite.width*scale,entry.sprite.height*scale);
 }else{
   c.save();c.translate(x,y);c.fillStyle='#09070b88';c.beginPath();c.ellipse(0,e.r*.48,e.r*1.1,e.r*.36,0,0,Math.PI*2);c.fill();c.scale(scale,scale);c.imageSmoothingEnabled=false;
   for(const [rx,ry,w,h,color] of entry.commands||makeFrame(kind,e.elite,dir,pose,frame)){c.fillStyle=pose==='hurt'&&color===palettes[kind][3]?'#fff0cf':color;c.fillRect(rx,ry,w,h);}c.restore();
 }
 if(e.boss||e.elite){
   const y=e.y-36*scale-9,w=e.r*2.25;
   c.fillStyle='#140f11';c.fillRect(e.x-w/2-2,y-2,w+4,7);
   c.fillStyle=e.boss?'#e17b51':e.kind==='celestial'?'#e2c993':'#bd7654';
   c.fillRect(e.x-w/2,y,w*Math.max(0,e.hp/e.maxHp),3);
 }
}

