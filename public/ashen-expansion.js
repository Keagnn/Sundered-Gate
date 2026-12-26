// Ashen Wastes encounter rules, shared by runtime and local tests.
export const BELLKEEPER='bellkeeper';
export const EXPANSION_KINDS=['ashbound_penitent','shattered_oracle',BELLKEEPER];
export const EXPANSION_ATTACKS={
 ashbound_penitent:{windup:.82,recovery:.72,interval:3.5,reach:92,damage:18},
 shattered_oracle:{windup:.83,recovery:.48,interval:3.8,reach:355,damage:12},
 bellkeeper:{windup:1.15,recovery:.8,interval:3.6,reach:440,damage:30}
};
export const BELL_PATTERN=['toll','sweep','silence','toll','sweep'];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const within=(p,h,r)=>Math.hypot(p.x-h.x,p.y-h.y)<r+p.r;
export function bellShouldSpawn(g){return g.time>=840&&!g.bellkeeperSpawned&&!g.enemies.some(e=>e.miniBoss&&e.hp>0);}
export function expansionCast(e,p,s){
 const angle=Math.atan2(p.y-e.y,p.x-e.x),enraged=e.kind===BELLKEEPER&&e.hp<e.maxHp*.5;
 let type=e.kind==='ashbound_penitent'?'censer':'shards';
 if(e.kind===BELLKEEPER){
  type=BELL_PATTERN[(e.bellIndex||0)%BELL_PATTERN.length];e.bellIndex=(e.bellIndex||0)+1;
  if(type==='sweep'&&Math.hypot(p.x-e.x,p.y-e.y)>155)type='toll';
 }
 const a={type,angle,t:0,hit:false,windup:s.windup*(enraged?.78:1),x:p.x,y:p.y};
 if(type==='toll'){
  // Locks in the pattern at cast start, never tracks the player afterwards.
  const nx=-Math.sin(angle),ny=Math.cos(angle);
  a.marks=[{x:p.x,y:p.y},{x:p.x+nx*105,y:p.y+ny*105},{x:p.x-nx*105,y:p.y-ny*105}];
 }
 return a;
}
export function expansionRelease(g,e,a,s,hit,emit){
 const p=g.player,h=g.expansionHazards||(g.expansionHazards=[]),scale=e.hp<e.maxHp*.5&&e.kind===BELLKEEPER?1.12:1;
 if(a.type==='shards'){
  for(const delta of [-.22,0,.22]){if(g.hostileShots.length>=110)break;const angle=a.angle+delta;g.hostileShots.push({x:e.x,y:e.y,vx:Math.cos(angle)*235,vy:Math.sin(angle)*235,r:6,life:2.3,kind:'oracle_shard',damage:s.damage,angle,blockable:!e.elite});}
 }else if(a.type==='toll'){
  for(let i=0;i<a.marks.length&&h.length<24;i++)h.push({...a.marks[i],kind:'toll',age:-i*.32,warning:.8,r:76,damage:s.damage*scale});
 }else if(a.type==='silence'){
  if(h.length<24)h.push({x:a.x,y:a.y,kind:'silence',age:0,warning:.65,r:100,duration:3});
 }else{
  const radius=a.type==='sweep'?150:92,dx=p.x-e.x,dy=p.y-e.y,delta=Math.atan2(Math.sin(Math.atan2(dy,dx)-a.angle),Math.cos(Math.atan2(dy,dx)-a.angle));
  if(Math.hypot(dx,dy)<radius+p.r&&Math.abs(delta)<1.45)hit(s.damage*scale);
  if(a.type==='censer'&&h.length<24)h.push({x:e.x+Math.cos(a.angle)*60,y:e.y+Math.sin(a.angle)*60,kind:'ash',age:0,warning:.18,r:58,duration:2.5});
 }
 emit(a.type,e.x,e.y);
}
export function advanceExpansionHazards(g,dt,hit,emit){
 const h=g.expansionHazards||[],p=g.player;let live=0;
 for(const z of h){
  z.age+=dt;
  if(z.kind==='toll'){
   if(z.age>=z.warning&&!z.hit){z.hit=true;if(within(p,z,z.r))hit(z.damage);emit('toll',z.x,z.y);}
   if(z.age>z.warning+.48)continue;
  }else if(z.age>z.warning+z.duration)continue;
  h[live++]=z;
 }h.length=live;
}
export function expansionZoneMultiplier(g,kind){
 for(const z of g.expansionHazards||[])if(z.kind===kind&&z.age>=z.warning&&within(g.player,z,z.r))return kind==='ash'?.74:1.4;
 return 1;
}
export function drawExpansionHazards(c,g,w,h){
 for(const z of g.expansionHazards||[]){
  if(Math.abs(z.x-g.player.x)>w/2+z.r||Math.abs(z.y-g.player.y)>h/2+z.r)continue;
  if(z.age<0)continue;
  const active=z.age>=z.warning,q=clamp(z.age/z.warning,0,1),f=z.kind==='toll'&&active?clamp((z.age-z.warning)/.48,0,1):0;
  c.save();c.translate(z.x,z.y);
  c.globalAlpha=z.kind==='toll'&&active?1-f:.22+.26*q;
  c.fillStyle=z.kind==='ash'?'#6f594c':z.kind==='silence'?'#7f668c':'#d29c42';
  c.beginPath();c.arc(0,0,z.r,0,Math.PI*2);c.fill();
  c.strokeStyle=z.kind==='silence'?'#d5b6d9':'#ffe2a0';c.lineWidth=active?3:2;
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6+z.age*.4,r=z.r*(active&&z.kind==='toll'?(.3+.7*f):.92);
   c.beginPath();c.arc(0,0,r,a,a+.33);c.stroke();
   const x=Math.cos(a)*r,y=Math.sin(a)*r;c.fillStyle='#ffe5a9';c.fillRect(Math.round(x)-2,Math.round(y)-2,4,4);
  }
  if(z.kind==='ash'&&active)for(let i=0;i<10;i++){const a=i*2.4+z.age*.35,r=z.r*(.3+.6*Math.sin(i+z.age)**2);c.fillStyle=i%2?'#b79772':'#dfc18b';c.fillRect(Math.cos(a)*r,Math.sin(a)*r-z.age*2,4,3);}
  c.restore();
 }
}
export function drawExpansionTell(c,e){
 const a=e.ashAttack;if(!a)return;const q=clamp(a.t/a.windup,0,1),fade=a.hit?Math.max(0,1-(a.t-a.windup)/.5):1;
 c.save();c.translate(e.x,e.y);c.rotate(a.angle);
 if(a.type==='censer'||a.type==='sweep'){
  const r=a.type==='sweep'?150:92;c.globalAlpha=a.hit?.65*fade:.12+.19*q;c.fillStyle='#e1b15d';c.beginPath();c.moveTo(0,0);c.arc(0,0,r,-1.45,1.45);c.closePath();c.fill();
  if(a.hit){
   const age=clamp((a.t-a.windup)/.5,0,1),head=-1.45+2.9*Math.min(1,.24+age*2.1),tail=Math.max(-1.45,head-1.28);
   for(let j=0;j<3;j++){c.globalAlpha=fade*(.75-j*.17);c.fillStyle=['#d18f39','#f1c675','#fff1c8'][j];const rr=r-j*9;c.beginPath();c.arc(0,0,rr,tail,head);c.arc(0,0,rr-7,head,tail,true);c.closePath();c.fill();}
   for(let i=0;i<10;i++){const theta=tail+i*(head-tail)/10,rr=r+Math.sin(i*2.3)*7;c.globalAlpha=fade*.8;c.fillStyle=i%3?'#dcb36d':'#ffedb9';c.fillRect(Math.cos(theta)*rr,Math.sin(theta)*rr,5,3);}
  }
 }else if(a.type==='shards'&&!a.hit){c.globalAlpha=.3+.55*q;c.strokeStyle='#e9d09a';c.lineWidth=2;for(const d of [-.22,0,.22]){c.beginPath();c.moveTo(16,0);c.lineTo(Math.cos(d)*54,Math.sin(d)*54);c.stroke();}}
 else if(!a.hit){c.globalAlpha=.25+.35*q;c.strokeStyle='#e6b85e';c.lineWidth=2;for(let i=0;i<8;i++){const t=i*Math.PI/4;c.beginPath();c.arc(0,0,28+q*9,t,t+.46);c.stroke();}}
 c.restore();
}
