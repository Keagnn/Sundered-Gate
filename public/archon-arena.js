// A separate, deterministic Ashen Wastes mega encounter. It shares the
// Warden chamber's run cleanup, boundary and reward pipeline, not its attacks.
const TAU=Math.PI*2,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),edge=360;
const turn=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const phaseOne=['blade','judgment','swords','wings'],phaseTwo=['beam','swords','blade','sanctuary','judgment','wings'];
export function createArchon(scale=1){
 const b={kind:'archon',guardian:true,archon:true,boss:true,bossIndex:4,bossName:'THE LAST ARCHON',form:1,phase:'ready',r:56,speed:80,maxHp:Math.round(46000*scale),entryHealthScale:scale,elapsed:0,clock:0,attackStep:0,flash:0,spin:0,x:0,y:0,facing:Math.PI/2,moveVX:0,moveVY:0,tell:null,impact:null,audioCues:[]};
 let hp=b.maxHp,x=0,y=0;
 Object.defineProperties(b,{hp:{enumerable:true,get:()=>hp,set:v=>{if(Number.isFinite(v)&&!(b.shellClosed&&v<hp))hp=clamp(v,0,b.maxHp);}},x:{enumerable:true,get:()=>x,set:()=>{}},y:{enumerable:true,get:()=>y,set:()=>{}},shellClosed:{get:()=>b.phase==='transforming'},moveTo:{value:(nx,ny)=>{x=clamp(nx,-220,220);y=clamp(ny,-220,220);}}});
 return b;
}
export function beginArchonPhaseTwo(b){
 if(!b.archon||b.form!==1||b.hp>0)return false;
 Object.assign(b,{form:2,phase:'transforming',elapsed:0,maxHp:Math.round(65000*b.entryHealthScale),bossName:'THE LAST ARCHON · ASCENSION OF RUIN',tell:null,impact:null,attackStep:0,r:62});b.hp=b.maxHp;b.audioCues.push('enrage');return true;
}
const safePoint=(x,y)=>({x:clamp(x,-edge+58,edge-58),y:clamp(y,-edge+58,edge-58)});
function makeTell(b,p,type){
 const angle=Math.atan2(p.y-b.y,p.x-b.x),phase=b.form===2,base={type,x:b.x,y:b.y,angle,age:0,duration:phase?1.05:1.3,damage:phase?42:30};
 if(type==='blade')return {...base,r:180,half:1.08,label:'DIVINE BLADE — FLANK',duration:phase?.88:1.1};
 if(type==='wings')return {...base,r:148,label:'WING BURST — BACK AWAY',duration:1.15};
 if(type==='judgment')return {...base,marks:[safePoint(p.x,p.y),safePoint(p.x+Math.cos(angle+Math.PI/2)*105,p.y+Math.sin(angle+Math.PI/2)*105)],r:72,label:'DIVINE JUDGMENT — KEEP MOVING'};
 if(type==='swords')return {...base,marks:[safePoint(p.x,p.y),safePoint(p.x+Math.cos(angle)*115,p.y+Math.sin(angle)*115),safePoint(p.x+Math.cos(angle+Math.PI/2)*115,p.y+Math.sin(angle+Math.PI/2)*115)],r:53,label:'FALLING SWORDS — DODGE',duration:1.25};
 if(type==='beam')return {...base,half:.23,r:1000,label:'RUIN BEAM — MOVE SIDEWAYS',duration:1.3};
 const theta=angle+Math.PI/2;
 return {...base,safe:{...safePoint(b.x+Math.cos(theta)*175,b.y+Math.sin(theta)*175),r:78},label:'SANCTUARY — SEEK THE LIGHT',duration:2.2,damage:54};
}
export function archonHits(t,p){
 const d=Math.hypot(p.x-t.x,p.y-t.y),a=Math.atan2(p.y-t.y,p.x-t.x),pad=p.r*.6;
 if(t.type==='blade')return d<t.r+pad&&Math.abs(turn(a,t.angle))<t.half;
 if(t.type==='wings')return d<t.r+pad;
 if(t.type==='beam')return Math.abs(turn(a,t.angle))<t.half&&d<t.r;
 if(t.type==='sanctuary')return Math.hypot(p.x-t.safe.x,p.y-t.safe.y)>t.safe.r-pad;
 return t.marks.some(m=>Math.hypot(p.x-m.x,p.y-m.y)<t.r+pad);
}
export function advanceArchon(b,p,dt,onHit){
 if(b.hp<=0)return;
 b.clock+=dt;b.flash=Math.max(0,b.flash-dt);b.elapsed+=dt;
 if(b.impact){b.impact.age+=dt;if(b.impact.age>=.55)b.impact=null;}
 if(b.phase==='transforming'){if(b.elapsed>=1.8){b.phase='ready';b.elapsed=0;}return;}
 if(b.tell){
  const t=b.tell;t.age+=dt;
  if(t.age>=t.duration){
   if(archonHits(t,p)){onHit(t.damage);if(t.type==='wings'){const a=Math.atan2(p.y-b.y,p.x-b.x);p.x+=Math.cos(a)*38;p.y+=Math.sin(a)*38;}}
   b.impact={...t,age:0};b.tell=null;b.elapsed=0;b.phase='recover';b.audioCues.push(t.type==='blade'?'sweep':t.type==='swords'?'shards':'toll');
  }return;
 }
 b.facing+=clamp(turn(Math.atan2(p.y-b.y,p.x-b.x),b.facing),-dt*4,dt*4);
 if(b.phase==='recover'&&b.elapsed<(b.form===2?.5:.8))return;
 const dist=Math.hypot(p.x-b.x,p.y-b.y),speed=b.form===2?108:76;
 if(dist>145){b.moveTo(b.x+Math.cos(b.facing)*speed*dt,b.y+Math.sin(b.facing)*speed*dt);}
 if(b.elapsed<(b.form===2?1.05:1.5))return;
 const pattern=b.form===2?phaseTwo:phaseOne;
 let type=pattern[b.attackStep++%pattern.length];if(type==='blade'&&dist>215)type='judgment';if(type==='wings'&&dist>195)type='swords';
 b.tell=makeTell(b,p,type);b.phase='casting';b.elapsed=0;b.audioCues.push('bellcast');
}
export function archonStatus(b){return b.phase==='transforming'?'ASCENSION OF RUIN — ARMOR SHATTERS':b.tell?.label||(b.form===2?'PHASE II — ASCENSION OF RUIN':'PHASE I — DIVINE JUDGMENT');}
const cache=new Map();
function surface(w,h){try{const c=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas');c.width=w;c.height=h;return c;}catch{return null;}}
function paint(c,form,dir,frame,action,charge){
 const phase=frame/24*TAU,flip=dir>=3&&dir<=5,back=dir>4,side=dir===0||dir===4,corrupt=form===2;
 const y=Math.sin(phase)*2,spread=charge*6+(corrupt?5:0),ink='#18151c',dark='#3d3036',iron='#71666a',ivory='#d4c5af',gold='#b58b45',bright='#ffe4a1',core=corrupt?'#f7a04a':'#fff6cf';
 const P=(pts,col)=>{c.fillStyle=col;c.beginPath();pts.forEach(([x,z],i)=>{x=Math.round(flip?-x:x);z=Math.round(z+y);i?c.lineTo(x,z):c.moveTo(x,z);});c.closePath();c.fill();};
 const R=(x,z,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(flip?-x-w:x),Math.round(z+y),w,h);};
 // Six independently articulated, ragged feathered wings.
 for(let pair=0;pair<3;pair++)for(const s of [-1,1]){
  const flap=Math.sin(phase-pair*.7)*5,rootX=s*(10+pair*2),rootY=-38+pair*10,tipX=s*(61-pair*6+spread+flap),tipY=-65+pair*27+flap*.6;
  P([[rootX,rootY],[s*(29+spread/2),rootY-18],[tipX,tipY],[tipX-s*7,tipY+18],[tipX-s*3,tipY+21],[tipX-s*17,tipY+32],[rootX,rootY+12]],ink);
  P([[rootX,rootY],[s*(28+spread/2),rootY-15],[tipX-s*3,tipY+3],[tipX-s*10,tipY+18],[tipX-s*18,tipY+27],[rootX,rootY+9]],corrupt?dark:iron);
  for(let f=0;f<6;f++){const t=f/6,x=rootX+(tipX-rootX)*t,z=rootY+(tipY-rootY)*t;P([[x,z-6],[x+s*11,z-9],[x+s*8,z+13+(5-f)*1.6],[x+s*3,z+19-f],[x+s*2,z+3]],corrupt?(f%2?iron:dark):(f%2?ivory:'#a99a87'));P([[x+s*3,z-5],[x+s*8,z-6],[x+s*5,z+12],[x+s*3,z+7]],f%3===0?gold:dark);}
 }
 // Fragmented halo expands into a second crown in phase II.
 for(let k=0;k<(corrupt?2:1);k++)for(let i=0;i<12;i++){if(i===2||i===8)continue;const a=i*TAU/12+phase*.07*(k?1:-1),r=21+k*10;R(Math.cos(a)*r-2,-61+Math.sin(a)*r*.55-1,5,3,i%3?gold:bright);}
 // Segmented greaves, torn tabard, chest and shoulder armor.
 for(const s of [-1,1]){P([[s*5,-10],[s*14,-10],[s*14,9],[s*9,14],[s*3,10]],ink);P([[s*6,-9],[s*12,-9],[s*12,7],[s*8,11],[s*5,8]],iron);R(s*8-2,1,4,5,gold);}
 P([[-15,-35],[15,-35],[20,-10],[14,6],[4,1],[0,9],[-7,2],[-17,6],[-20,-12]],ink);
 P([[-12,-33],[12,-33],[16,-10],[12,3],[3,-2],[0,6],[-7,-2],[-14,2],[-16,-10]],corrupt?dark:ivory);
 for(let i=0;i<5;i++){const x=(i-2)*5;P([[x-2,-24],[x+2,-24],[x+3+Math.sin(phase+i)*2,1],[x-1,4]],i%2?gold:dark);}
 P([[-16,-45],[0,-39],[16,-45],[19,-31],[10,-19],[-10,-19],[-19,-31]],ink);
 P([[-13,-42],[0,-36],[13,-42],[16,-31],[8,-22],[-8,-22],[-16,-31]],corrupt?iron:ivory);
 P([[-8,-36],[0,-41],[8,-36],[6,-27],[0,-23],[-6,-27]],gold);P([[-5,-35],[0,-39],[5,-35],[3,-28],[0,-25],[-3,-28]],core);
 for(const s of [-1,1]){P([[s*10,-45],[s*25,-47],[s*31,-37],[s*24,-28],[s*14,-31]],ink);P([[s*13,-43],[s*24,-44],[s*27,-37],[s*22,-31],[s*15,-33]],ivory);P([[s*16,-41],[s*24,-41],[s*25,-38],[s*19,-35]],gold);}
 // Mask and broken crown.
 const hx=side?4:0;P([[hx-11,-43],[hx-13,-58],[hx-8,-65],[hx,-59],[hx+8,-65],[hx+13,-58],[hx+11,-43],[hx,-38]],ink);
 P([[hx-9,-44],[hx-10,-57],[hx-7,-61],[hx,-55],[hx+7,-61],[hx+10,-57],[hx+9,-44],[hx,-41]],ivory);
 if(!back){P([[hx-8,-53],[hx+8,-53],[hx+6,-46],[hx,-42],[hx-6,-46]],dark);R(hx-6,-51,4,2,core);R(hx+2,-51,4,2,core);R(hx-1,-49,2,4,gold);}
 // Sword pose articulates from low guard into raised charge and strike.
 const arm=action==='blade'?charge*1.8:charge*.35,ax=23,az=-30,handX=ax+Math.cos(-.4-arm)*13,handY=az+Math.sin(-.4-arm)*13;
 P([[19,-32],[25,-33],[handX+4,handY-3],[handX+3,handY+5],[handX-5,handY+4]],ink);P([[21,-31],[24,-30],[handX+2,handY-1],[handX+1,handY+3],[handX-3,handY+2]],ivory);
 const angle=-.48-arm,dx=Math.cos(angle),dy=Math.sin(angle),nx=-dy,ny=dx;
 const sword=(length,width,col)=>P([[handX+nx*width,handY+ny*width],[handX+dx*length,handY+dy*length],[handX-nx*width,handY-ny*width],[handX-dx*9,handY-dy*9]],col);
 sword(42,6,ink);sword(39,4,gold);sword(36,2,core);
 if(corrupt){for(let i=0;i<6;i++){const x=(i%2?1:-1)*(4+i*2),z=-32+i*3;R(x,z,2,5,i%2?core:dark);}}
}
export function drawArchon(c,b){
 const dir=(Math.round(b.facing/(Math.PI/4))+8)%8,frame=Math.floor(b.clock*15)%24,action=b.tell?.type||b.impact?.type||'idle',charge=b.tell?Math.floor(clamp(b.tell.age/b.tell.duration,0,1)*12):b.impact?Math.floor(12*Math.max(0,1-b.impact.age/.55)):0;
 // Idle has 24 frames; combat poses are keyed by charge only to bound memory.
 const f=action==='idle'?frame:charge,key=[b.form,dir,action==='blade'?'blade':'other',f,action==='idle'].join(':');
 let sprite=cache.get(key);if(!sprite){sprite=surface(184,144);if(sprite){const q=sprite.getContext('2d');q.translate(92,96);paint(q,b.form,dir,action==='idle'?frame:charge*2,action,charge/12);cache.set(key,sprite);if(cache.size>192)cache.delete(cache.keys().next().value);}}
 c.save();c.translate(Math.round(b.x),Math.round(b.y));c.fillStyle='#140c16aa';c.beginPath();c.ellipse(0,12,56,18,0,0,TAU);c.fill();c.scale(1.65,1.65);if(sprite)c.drawImage(sprite,-92,-96);else paint(c,b.form,dir,frame,action,charge/12);c.restore();
}
export function drawArchonTelegraphs(c,b){
 const t=b.tell||b.impact;if(!t)return;
 const hit=!b.tell,q=clamp(t.age/(hit?.55:t.duration),0,1);
 c.save();c.globalAlpha=hit?1-q:.17+q*.36;c.fillStyle=hit?'#ffe5a0':'#d6a150';c.strokeStyle='#fff1c6';c.lineWidth=hit?5:2;
 if(t.type==='blade'||t.type==='beam'){c.beginPath();c.moveTo(t.x,t.y);c.arc(t.x,t.y,t.r,t.angle-t.half,t.angle+t.half);c.closePath();c.fill();c.stroke();}
 else if(t.type==='sanctuary'){
  c.beginPath();c.rect(-360,-360,720,720);c.arc(t.safe.x,t.safe.y,t.safe.r,0,TAU,true);c.fill('evenodd');c.globalAlpha=.8;c.strokeStyle='#fff6c4';c.beginPath();c.arc(t.safe.x,t.safe.y,t.safe.r,0,TAU);c.stroke();
 }else{
  const marks=t.marks||[t];for(const m of marks){c.beginPath();c.arc(m.x,m.y,t.r,0,TAU);c.fill();c.stroke();if(hit&&t.marks){c.fillStyle='#fff2c5';c.fillRect(m.x-4,m.y-130*(1-q),8,130*(1-q));}for(let i=0;i<8;i++){const a=i*TAU/8+q,x=m.x+Math.cos(a)*t.r,y=m.y+Math.sin(a)*t.r;c.fillRect(x-2,y-2,4,4);}}
 }
 c.restore();
}

let floor=null;
export function drawArchonFloor(c,view,p){
 if(!floor){floor=surface(720,720);if(floor){const q=floor.getContext('2d');q.fillStyle='#302730';q.fillRect(0,0,720,720);for(let y=0;y<720;y+=40)for(let x=0;x<720;x+=40){const n=((x*73856093)^(y*19349663))>>>0;q.fillStyle=['#322931','#392e34','#413339','#352a31'][n%4];q.fillRect(x+1,y+1,38,38);q.fillStyle='#4c3c3b';q.fillRect(x+2,y+2,36,1);if(n%5===0){q.fillStyle='#211b23';q.fillRect(x+12,y+10,2,21);q.fillRect(x+14,y+29,11,2);}}q.translate(360,360);for(const r of [92,180,280,338]){q.strokeStyle=r===338?'#b68b4d':'#755a43';q.lineWidth=r===338?6:2;q.beginPath();q.arc(0,0,r,0,TAU);q.stroke();for(let i=0;i<16;i++){const a=i*TAU/16;q.fillStyle='#b38b55';q.fillRect(Math.cos(a)*r-3,Math.sin(a)*r-3,6,6);}}for(let i=0;i<8;i++){q.save();q.rotate(i*TAU/8);q.fillStyle='#8b704b';q.fillRect(272,-3,54,6);q.fillStyle='#e1bd70';q.fillRect(305,-1,19,2);q.restore();}}}
 c.fillStyle='#17131a';c.fillRect(0,0,view.w,view.h);if(floor)c.drawImage(floor,Math.round(view.w/2-p.x-360),Math.round(view.h/2-p.y-360));
}
