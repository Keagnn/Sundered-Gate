import {ARCHON_SWEEP,beginArchonSweep,advanceArchonSweep,drawArchonSweep} from './archon-sweep.js';
export {beginArchonSweep} from './archon-sweep.js';
import {ARCHON_FLIGHT,beginArchonFlight,advanceArchonFlight,drawArchonFlight} from './archon-flight.js?v=sweep1';
export {beginArchonFlight} from './archon-flight.js?v=sweep1';
import {ARCHON_SIZE,paintArchon} from './archon-art.js?v=sweepFlight1';
// A separate, deterministic Ashen Wastes mega encounter. It shares the
// Warden chamber's run cleanup, boundary and reward pipeline, not its attacks.
const TAU=Math.PI*2,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),edge=360;
const turn=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
export const ARCHON_HEALTH=Object.freeze({one:30000,two:42000});
export const ARCHON_DAMAGE=Object.freeze({one:Object.freeze({blade:30,judgment:26,swords:24,wings:22}),two:Object.freeze({blade:42,judgment:34,swords:32,wings:28,beam:44,cross:40,sanctuary:48})});
const phaseOne=['blade','judgment','swords','wings','judgment'],phaseTwo=['beam','swords','ascend','blade','sanctuary','judgment','sweep','wings','cross','blade'];
// Combos are consecutive, independently telegraphed blows. No overlapping damage windows.
const comboCount=(form,type)=>form===2?(type==='judgment'?3:['blade','beam','swords','cross'].includes(type)?2:1):type==='judgment'?2:1;
export function createArchon(scale=1){
 const b={kind:'archon',guardian:true,archon:true,boss:true,bossIndex:4,bossName:'THE LAST ARCHON',form:1,phase:'ready',r:56,speed:80,maxHp:Math.round(ARCHON_HEALTH.one*scale),entryHealthScale:scale,elapsed:0,clock:0,attackStep:0,comboLeft:0,comboIndex:0,flash:0,spin:0,x:0,y:0,facing:Math.PI/2,moveVX:0,moveVY:0,tell:null,impact:null,audioCues:[]};
 let hp=b.maxHp,x=0,y=0;
 Object.defineProperties(b,{hp:{enumerable:true,get:()=>hp,set:v=>{if(Number.isFinite(v)&&!(b.shellClosed&&v<hp))hp=clamp(v,0,b.maxHp);}},x:{enumerable:true,get:()=>x,set:()=>{}},y:{enumerable:true,get:()=>y,set:()=>{}},shellClosed:{get:()=>b.phase==='transforming'||b.airborne===true},moveTo:{value:(nx,ny)=>{x=clamp(nx,-220,220);y=clamp(ny,-220,220);}}});
 return b;
}
export function beginArchonPhaseTwo(b){
 if(!b.archon||b.form!==1||b.hp>0)return false;
 Object.assign(b,{form:2,phase:'transforming',elapsed:0,maxHp:Math.round(ARCHON_HEALTH.two*b.entryHealthScale),bossName:'THE LAST ARCHON · ASCENSION OF RUIN',tell:null,impact:null,attackStep:0,comboLeft:0,comboIndex:0,flight:null,sweep:null,airborne:false,r:62});b.hp=b.maxHp;b.audioCues.push('enrage');return true;
}
const safePoint=(x,y)=>({x:clamp(x,-edge+58,edge-58),y:clamp(y,-edge+58,edge-58)});
// Sanctuary is chosen at cast time from reachable paths, not an arbitrary
// boss-relative perpendicular. It does not follow the player after locking.
// Keep the entire refuge inside the chamber and out of the boss collision disk.
export function archonSanctuary(b,p){
 const r=54,limit=edge-r-8,min=b.r+p.r-.25,angle=Math.atan2(p.y-b.y,p.x-b.x),side=b.attackStep%2?1:-1;
 let best=null,score=-Infinity;
 for(const distance of [245,220,180,140,110])for(let i=0;i<16;i++){
  const a=angle+side*(Math.PI/2+i*TAU/16),x=clamp(p.x+Math.cos(a)*distance,-limit,limit),y=clamp(p.y+Math.sin(a)*distance,-limit,limit);
  const dx=x-p.x,dy=y-p.y,len2=dx*dx+dy*dy;if(len2<1)continue;
  const t=clamp(((b.x-p.x)*dx+(b.y-p.y)*dy)/len2,0,1);
  const clearance=Math.hypot(p.x+dx*t-b.x,p.y+dy*t-b.y);
  if(clearance<min-.01||Math.hypot(x-b.x,y-b.y)<b.r+r+5)continue;
  const d=Math.sqrt(len2),value=-Math.abs(d-230)+Math.min(30,clearance-min)*.2;
  if(value>score){score=value;best={x,y,r};}
 }
 // Only reached for unusual collision states; a player-adjacent refuge is
 // safer than an impossible attack. This never relocates the player.
 return best||{x:clamp(p.x,-limit,limit),y:clamp(p.y,-limit,limit),r};
}
export function makeArchonTell(b,p,type){
 const angle=Math.atan2(p.y-b.y,p.x-b.x),phase=b.form===2,base={type,x:b.x,y:b.y,angle,age:0,duration:phase?.94:1.12,damage:ARCHON_DAMAGE[phase?'two':'one'][type]};
 if(type==='blade')return {...base,r:190,half:1.02,label:phase?'DIVINE BLADE':'DIVINE BLADE — FLANK',duration:phase?1.12:1.17};
 if(type==='wings')return {...base,r:phase?165:158,label:phase?'WING BURST':'WING BURST — BACK AWAY',duration:phase?1.06:1.10};
 if(type==='judgment'){
  const vx=p.moveVX||0,vy=p.moveVY||0,v=Math.hypot(vx,vy),direction=v>20?Math.atan2(vy,vx):angle+Math.PI/2*(b.attackStep%2?1:-1),lead=phase?106:90;
  return {...base,marks:[safePoint(p.x,p.y),safePoint(p.x+Math.cos(direction)*lead,p.y+Math.sin(direction)*lead)],r:phase?74:72,label:phase?'JUDGMENT BARRAGE':'DIVINE JUDGMENT — KEEP MOVING'};
 }
 if(type==='swords'){
  const v=Math.hypot(p.moveVX||0,p.moveVY||0),heading=v>20?Math.atan2(p.moveVY||0,p.moveVX||0):angle,side=b.attackStep%2?1:-1;
  return {...base,marks:[safePoint(p.x,p.y),safePoint(p.x+Math.cos(heading)*105,p.y+Math.sin(heading)*105),safePoint(p.x+Math.cos(heading+side*Math.PI/2)*96,p.y+Math.sin(heading+side*Math.PI/2)*96)],r:phase?59:55,label:phase?'FALLING SWORDS':'FALLING SWORDS — DODGE',duration:phase?1.02:1.13};
 }
 if(type==='beam'||type==='cross'){const d=Math.hypot(p.x-b.x,p.y-b.y);return {...base,half:type==='cross'?.16:.23,r:1000,label:type==='cross'?'DIVINE CROSS':'RUIN BEAM',duration:type==='cross'?clamp(.76+d*.0009,.94,1.36):clamp(.78+d*.0011,.94,1.45)};}
 return {...base,safe:archonSanctuary(b,p),label:'SANCTUARY',duration:1.48};
}
export function archonHits(t,p){
 const d=Math.hypot(p.x-t.x,p.y-t.y),a=Math.atan2(p.y-t.y,p.x-t.x),pad=p.r*.6;
 if(t.type==='blade')return d<t.r+pad&&Math.abs(turn(a,t.angle))<t.half;
 if(t.type==='wings')return d<t.r+pad;
 if(t.type==='beam')return Math.abs(turn(a,t.angle))<t.half&&d<t.r;
 if(t.type==='cross')return d<t.r&&[0,1,2,3].some(i=>Math.abs(turn(a,t.angle+i*Math.PI/2))<t.half);
 if(t.type==='sanctuary')return Math.hypot(p.x-t.safe.x,p.y-t.safe.y)>t.safe.r-pad;
 return t.marks.some(m=>Math.hypot(p.x-m.x,p.y-m.y)<t.r+pad);
}
export function advanceArchon(b,p,dt,onHit){
 if(b.hp<=0)return;
 b.clock+=dt;b.flash=Math.max(0,b.flash-dt);b.elapsed+=dt;
 if(b.sweep){advanceArchonSweep(b,p,dt,onHit);return;}
 if(b.flight){advanceArchonFlight(b,p,dt,onHit);return;}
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
 // A combo locks a new aim for each strike; brief recovery between
 // blows prevents overlapping hitboxes while removing safe autopilot circles.
 if(b.phase==='recover'&&b.comboLeft>0){
  if(b.elapsed<.25)return;
  let type=b.comboType;
  const d=Math.hypot(p.x-b.x,p.y-b.y);
  if(type==='blade'&&d>205)type='judgment';
  b.comboLeft--;b.comboIndex++;b.tell=makeArchonTell(b,p,type);
  b.tell.label+=' · '+(b.comboIndex+1)+'/'+b.comboTotal;b.facing=b.tell.angle;
  b.phase='casting';b.elapsed=0;b.audioCues.push('bellcast');return;
 }
 if(b.phase==='recover'&&b.elapsed<(b.form===2?.48:.7))return;
 const dist=Math.hypot(p.x-b.x,p.y-b.y),speed=b.form===2?142:96;
 if(dist>(b.form===2?118:140)){b.moveTo(b.x+Math.cos(b.facing)*speed*dt,b.y+Math.sin(b.facing)*speed*dt);}
 if(b.elapsed<(b.form===2?.88:1.28))return;
 const pattern=b.form===2?phaseTwo:phaseOne;
 let type=pattern[b.attackStep++%pattern.length];if(type==='ascend'){beginArchonFlight(b);return;}if(type==='sweep'){beginArchonSweep(b,p);return;}if(type==='blade'&&dist>205)type='judgment';if(type==='wings'&&dist>195)type='swords';
 b.comboType=type;b.comboTotal=comboCount(b.form,type);b.comboLeft=b.comboTotal-1;b.comboIndex=0;
 b.tell=makeArchonTell(b,p,type);if(b.comboTotal>1)b.tell.label+=' · 1/'+b.comboTotal;b.facing=b.tell.angle;b.phase='casting';b.elapsed=0;b.audioCues.push('bellcast');
}
// Explicit disposable wave-16 preset. In real runs the boss never scales down
// to player stats, so strong builds and progression remain meaningful.
export function prepareArchonPlaytest(g,classId,upgradeCatalog){
 const weapon=g.player.weaponId,ranged=classId!=='warrior';
 const stats={warrior:[220,.46,235],ranger:[155,.52,205],sorcerer:[165,.62,195],necromancer:[115,.60,200]}[classId]||[220,.46,235];
 Object.assign(g,{level:28,xp:0,xpRequired:162,wave:16,time:900,basicAttackDamage:stats[0],attackCooldown:stats[1],meleeRange:ranged?385:138,abilityDamageMultiplier:1.25,arrowCount:1,arrowPierce:1,cleaveAngle:Math.PI*2/3,blastRadius:48,pickupRange:100,fireTimer:.3,spawnTimer:999,forsakenSpawned:true,hollowSaintSpawned:true,bellkeeperSpawned:true,bellkeeperDefeated:true});
 Object.assign(g.player,{maxHp:stats[2],hp:stats[2],speed:235});
 g.passives=Object.fromEntries(Object.keys(g.passives||{}).map(key=>[key,0]));
 const skill={warrior_sword:'whirlwind',warrior_maul:'rift',ranger_void_bow:'void_arrow',sorcerer_staff:'arcane_beam'}[weapon]||'arrowrain';
 const skills=[skill,'firebolt','aegis'];g.runAbilities=new Set(g.raiseDead?['raise_dead']:[]);g.unlockedAbilities=skills;
 for(const id of skills){const u=upgradeCatalog.find(u=>u.id===id);if(u&&u.eligible(g)){u.apply(g,1);g.runAbilities.add(id);}}
 g.portal={x:g.player.x+145,y:g.player.y,openedAt:g.time};g.runBuildDirty=true;
 return g;
}
export function archonStatus(b){return b.sweep?'SERAPHIC SWEEP · '+b.sweep.pass+'/'+ARCHON_SWEEP.passes:b.flight?(b.flight.stage==='barrage'?'CELESTIAL DOWNPOUR · '+b.flight.emitted+'/'+ARCHON_FLIGHT.volleys:b.flight.stage==='takeoff'?'CELESTIAL ASCENSION':'ARCHON DESCENT'):b.phase==='transforming'?'ASCENSION OF RUIN — ARMOR SHATTERS':b.tell?.label||(b.form===2?'PHASE II — ASCENSION OF RUIN':'PHASE I — DIVINE JUDGMENT');}
const cache=new Map();
function surface(w,h){try{const c=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas');c.width=w;c.height=h;return c;}catch{return null;}}
export function drawArchon(c,b){
 if(b.flight?.stage==='barrage')return;
 const dir=(Math.round(b.facing/(Math.PI/4))+8)%8,action=b.sweep?'sweepflight':b.flight?'flight':b.phase==='transforming'?'transform':b.tell?.type||b.impact?.type||'idle';
 const stage=b.flight||b.sweep?'idle':b.phase==='transforming'?'transform':b.tell?'charge':b.impact?'release':'idle';
 const time=stage==='transform'?b.elapsed/1.8:stage==='charge'?b.tell.age/b.tell.duration:stage==='release'?b.impact.age/.55:0;
 const poseFrame=Math.min(31,Math.floor(clamp(time,0,1)*32)),frame=stage==='idle'?Math.floor((b.clock||0)*(b.flight||b.sweep?28:20))%32:poseFrame;
 const sw=b.sweep,fold=sw?Math.round(6*(sw.stage==='charge'?1:sw.stage==='return'?1-clamp(sw.age/.25,0,1):Math.max(sw.pass>1?1-clamp(sw.age/.22,0,1):0,clamp((sw.age-.58)/.34,0,1))))/6:0;
 const key=[b.form,dir,action,stage,frame,fold].join(':');let sprite=cache.get(key);
 if(sprite){cache.delete(key);cache.set(key,sprite);}
 else{sprite=surface(ARCHON_SIZE.w,ARCHON_SIZE.h);if(sprite){const q=sprite.getContext('2d');q.translate(ARCHON_SIZE.x,ARCHON_SIZE.y);paintArchon(q,b.form,dir,frame,action,stage,poseFrame/31,fold);cache.set(key,sprite);if(cache.size>68)cache.delete(cache.keys().next().value);}}
 c.save();c.translate(Math.round(b.sweep?.x??b.x),Math.round(b.sweep?.y??b.y));const height=b.sweep?.height??b.flight?.height??0;c.fillStyle='#140c16aa';c.globalAlpha=1-Math.min(.9,height/180);c.beginPath();c.ellipse(0,12,56,18,0,0,TAU);c.fill();c.globalAlpha=1;c.translate(0,-height);if(sw){const l=sw.lane;c.rotate(l.axis==='x'?.34*l.sign*fold:0);c.scale(1,l.axis==='y'?1-.18*fold:1);}c.scale(1.42,1.42);if(sprite)c.drawImage(sprite,-ARCHON_SIZE.x,-ARCHON_SIZE.y);else paintArchon(c,b.form,dir,frame,action,stage,poseFrame/31,fold);c.restore();
}
export function drawArchonTelegraphs(c,b){
 if(b.sweep){drawArchonSweep(c,b);return;}
 if(b.flight){drawArchonFlight(c,b);return;}
 if(b.impact)drawArchonEffect(c,b.impact,true);
 if(b.tell)drawArchonEffect(c,b.tell,false);
}
function drawArchonEffect(c,t,hit,angle=t.angle,ray=false){
 if(t.type==='cross'&&!ray){for(let i=0;i<4;i++)drawArchonEffect(c,t,hit,t.angle+i*Math.PI/2,true);return;}
 const q=clamp(t.age/(hit?.55:t.duration),0,1),fade=1-q;
 const poly=(pts,col)=>{c.fillStyle=col;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();};
 const sigil=(x,y,r)=>{c.save();c.translate(x,y);c.globalAlpha=hit?fade*.85:.25+q*.45;c.strokeStyle='#f1cd83';c.lineWidth=2;for(let i=0;i<12;i++){const a=i*TAU/12+q*.14;c.beginPath();c.arc(0,0,r,a,a+.32);c.stroke();const xx=Math.cos(a)*r,yy=Math.sin(a)*r;c.fillStyle='#fff3c6';c.fillRect(xx-2,yy-2,4,4);}c.restore();};
 c.save();
 if(t.type==='blade'||t.type==='beam'||ray){
  c.translate(t.x,t.y);c.rotate(angle);
  if(!hit){c.globalAlpha=.095+q*q*.22;c.fillStyle='#d6a150';c.beginPath();c.moveTo(0,0);c.arc(0,0,t.r,-t.half,t.half);c.closePath();c.fill();
   c.strokeStyle='#e8c67e';c.lineWidth=2;c.beginPath();c.arc(0,0,Math.min(t.r,65),-t.half,t.half);c.stroke();
  }else if(t.type==='blade'){
   const head=-t.half+2*t.half*Math.min(1,q*2.8+.3),tail=Math.max(-t.half,head-1.45);
   for(let j=0;j<3;j++){const r=t.r-j*12;c.globalAlpha=fade*(.55-j*.12);c.fillStyle=['#f0ad49','#ffe6a5','#fff9e8'][j];c.beginPath();c.arc(0,0,r,tail,head);c.arc(0,0,r-12,head,tail,true);c.closePath();c.fill();}
   for(let i=0;i<18;i++){const a=tail+(head-tail)*i/17,r=t.r-10+q*16*Math.sin(i*3);c.globalAlpha=fade*.8;c.fillStyle=i%3?'#efbf64':'#fff8db';c.fillRect(Math.cos(a)*r,Math.sin(a)*r,6,3);}
  }else{
   // Triangular gold beam, luminous central lances and moving fragments.
   const len=t.r,wide=Math.tan(t.half)*len;c.globalAlpha=fade*.42;poly([[0,0],[len,-wide],[len,wide]],'#e4a54c');
   c.globalAlpha=fade*.84;poly([[0,-7],[len,-wide*.42],[len,wide*.42],[0,7]],'#ffe1a0');
   c.globalAlpha=fade;poly([[0,-3],[len,-wide*.12],[len,wide*.12],[0,3]],'#fff6d6');
   for(let i=0;i<18;i++){const x=(i*71+q*470)%len,y=Math.sin(i*2.7+q*14)*x*.12;c.fillStyle=i%2?'#fffef0':'#e2af53';c.fillRect(x,y,12+i%3*4,2);}
  }
 }else if(t.type==='sanctuary'){
  c.globalAlpha=hit?fade*.62:.15+q*.32;c.fillStyle='#dca853';c.beginPath();c.rect(-360,-360,720,720);c.arc(t.safe.x,t.safe.y,t.safe.r,0,TAU,true);c.fill('evenodd');
  sigil(t.safe.x,t.safe.y,t.safe.r);c.globalAlpha=.35+.35*q;c.strokeStyle='#fff4bc';c.lineWidth=3;c.beginPath();c.arc(t.safe.x,t.safe.y,t.safe.r,0,TAU);c.stroke();
  for(let i=0;i<8;i++){const a=i*TAU/8+q*.2,x=t.safe.x+Math.cos(a)*t.safe.r*.68,y=t.safe.y+Math.sin(a)*t.safe.r*.68;c.fillStyle='#fff3cc';c.fillRect(x-1,y-13*q,3,13*q);}
 }else{
  const marks=t.marks||[t];for(const m of marks){
   if(!hit){c.globalAlpha=.10+q*q*.23;c.fillStyle='#d9a95e';c.beginPath();c.arc(m.x,m.y,t.r,0,TAU);c.fill();sigil(m.x,m.y,t.r);}
   else if(t.type==='wings'){
    for(let j=0;j<3;j++){const radius=t.r*(.36+.64*q)-j*8;c.globalAlpha=fade*(.8-j*.16);c.strokeStyle=j?'#e1a649':'#fff3c6';c.lineWidth=4-j;for(let i=0;i<12;i++){const a=i*TAU/12+q*.3;c.beginPath();c.arc(m.x,m.y,Math.max(1,radius),a,a+.39);c.stroke();}}
    for(let i=0;i<16;i++){const a=i*TAU/16,r=t.r*q;c.globalAlpha=fade*.85;c.fillStyle='#f4c66d';c.fillRect(m.x+Math.cos(a)*r,m.y+Math.sin(a)*r,4,4);}
   }else{
    const h=150*fade;c.globalAlpha=fade*.30;poly([[m.x-22,m.y],[m.x-12,m.y-h],[m.x+12,m.y-h],[m.x+22,m.y]],'#dea745');
    c.globalAlpha=fade*.85;if(t.type==='swords'){poly([[m.x-7,m.y-h],[m.x+7,m.y-h],[m.x+6,m.y-16],[m.x,m.y],[m.x-6,m.y-16]],'#fff1bf');poly([[m.x-13,m.y-h],[m.x+13,m.y-h],[m.x+10,m.y-h+5],[m.x-10,m.y-h+5]],'#efbd65');}
    else{poly([[m.x-7,m.y],[m.x-5,m.y-h],[m.x+5,m.y-h],[m.x+7,m.y]],'#fff5d9');}
    sigil(m.x,m.y,t.r*(.45+.55*q));for(let i=0;i<10;i++){const a=i*TAU/10+q,r=t.r*q;c.globalAlpha=fade;c.fillStyle=i%2?'#efbc66':'#fff2c6';c.fillRect(m.x+Math.cos(a)*r,m.y+Math.sin(a)*r-q*18,4,3);}
   }
  }
 }
 c.restore();
}

let floor=null;
export function drawArchonFloor(c,view,p){
 if(!floor){floor=surface(720,720);if(floor){const q=floor.getContext('2d');q.fillStyle='#302730';q.fillRect(0,0,720,720);for(let y=0;y<720;y+=40)for(let x=0;x<720;x+=40){const n=((x*73856093)^(y*19349663))>>>0;q.fillStyle=['#322931','#392e34','#413339','#352a31'][n%4];q.fillRect(x+1,y+1,38,38);q.fillStyle='#4c3c3b';q.fillRect(x+2,y+2,36,1);if(n%5===0){q.fillStyle='#211b23';q.fillRect(x+12,y+10,2,21);q.fillRect(x+14,y+29,11,2);}}q.translate(360,360);for(const r of [92,180,280,338]){q.strokeStyle=r===338?'#b68b4d':'#755a43';q.lineWidth=r===338?6:2;q.beginPath();q.arc(0,0,r,0,TAU);q.stroke();for(let i=0;i<16;i++){const a=i*TAU/16;q.fillStyle='#b38b55';q.fillRect(Math.cos(a)*r-3,Math.sin(a)*r-3,6,6);}}for(let i=0;i<8;i++){q.save();q.rotate(i*TAU/8);q.fillStyle='#8b704b';q.fillRect(272,-3,54,6);q.fillStyle='#e1bd70';q.fillRect(305,-1,19,2);q.restore();}}}
 c.fillStyle='#17131a';c.fillRect(0,0,view.w,view.h);if(floor)c.drawImage(floor,Math.round(view.w/2-p.x-360),Math.round(view.h/2-p.y-360));
}
