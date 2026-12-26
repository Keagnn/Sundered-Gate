// Bounded, deterministic encounter rules shared by gameplay and tests.
export const SAINT_KIND='hollow_saint',DISCIPLE_KIND='golden_disciple';
export const SAINT_APPEAR_AT=540,MAX_DISCIPLES=6,MAX_SAINT_RINGS=1;
export const SAINT_RING={start:32,end:325,width:12,duration:2,damage:18,gapHalfAngle:55*Math.PI/180,windup:1.3,enragedWindup:1.05};
export const DISCIPLE_BLAST={radius:76,windup:.85,fade:.36,damage:20};
export const SAINT_HEAL_RADIUS=245;
export function saintAttackSpec(e){
 const enraged=e.hp<e.maxHp*.5;
 return {windup:enraged?.78:1.18,recovery:.48,interval:enraged?2.05:3.2,reach:365};
}
export function discipleSlots(g){
 // Pending explosions reserve a slot until resolved, preventing hazard bursts.
 const alive=g.enemies.reduce((n,e)=>n+(e.kind===DISCIPLE_KIND&&e.hp>0?1:0),0);
 const pending=g.saintHazards.reduce((n,h)=>n+(h.kind==='blast'&&!h.hit?1:0),0);
 return Math.max(0,MAX_DISCIPLES-alive-pending);
}
export function saintShouldSpawn(g){
 return g.time>=SAINT_APPEAR_AT&&!g.hollowSaintSpawned&&!g.enemies.some(e=>e.miniBoss&&e.hp>0);
}
export function saintCast(g,e){
 const sequence=['ring','summon','ring','heal'];
 let type=sequence[(e.saintCastIndex||0)%sequence.length];
 e.saintCastIndex=(e.saintCastIndex||0)+1;
 if(type==='summon'&&!discipleSlots(g))type='ring';
 if(type==='heal'&&!g.enemies.some(n=>saintHealEligible(e,n)))type='ring';
 return type;
}
export function saintHealEligible(e,n){
 return n!==e&&!n.boss&&!n.miniBoss&&n.hp>0&&n.hp<n.maxHp&&(n.x-e.x)**2+(n.y-e.y)**2<=SAINT_HEAL_RADIUS**2;
}
export function healSaintAllies(e,enemies){
 const allies=enemies.filter(n=>saintHealEligible(e,n)).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp).slice(0,8);
 for(const n of allies)n.hp=Math.min(n.maxHp,n.hp+Math.max(1,Math.round(n.maxHp*.12)));
 return allies;
}
// Telegraph the opening near the player's bearing; alternate its slight
// left/right offset. The direction is fixed at the start of the cast.
export function saintRingGap(angle,castIndex=0){
 return angle+((castIndex%4)<2?1:-1)*Math.PI/6;
}
export function addSaintRing(g,e,damage,gapAngle=0){
 if(g.saintHazards.filter(h=>h.kind==='ring').length>=MAX_SAINT_RINGS)return false;
 g.saintHazards.push({kind:'ring',x:e.x,y:e.y,t:0,damage,gapAngle,hit:false});return true;
}
export function addDiscipleBlast(g,e,damage){
 if(g.saintHazards.filter(h=>h.kind==='blast').length>=MAX_DISCIPLES*2)return false;
 g.saintHazards.push({kind:'blast',x:e.x,y:e.y,t:0,damage,hit:false});return true;
}
export function ringRadius(t){
 return SAINT_RING.start+(SAINT_RING.end-SAINT_RING.start)*Math.max(0,Math.min(1,t/SAINT_RING.duration));
}
// The pre-rasterized arc scales with its radius; match the visible thickness.
export function ringHalfWidth(radius){return radius/SAINT_RING.end*SAINT_RING.width;}
export function inSaintRingGap(dx,dy,gapAngle){
 const angle=Math.atan2(dy,dx)-gapAngle;
 // Give the player the benefit of the doubt at the opening's edges:
 // a center inside the visible gap is safe even if its sprite clips a tip.
 return Math.abs(Math.atan2(Math.sin(angle),Math.cos(angle)))<=SAINT_RING.gapHalfAngle+1e-9;
}
// Collision uses swept radius + player radius, rather than a frame-dependent
// test against a thin circle. Every individual ring can hurt only once.
export function advanceSaintHazards(g,dt,hit,blast){
 const p=g.player;let live=0;
 for(const h of g.saintHazards){
  const before=h.t;h.t+=dt;
  const dx=p.x-h.x,dy=p.y-h.y,d=Math.hypot(dx,dy);
  if(h.kind==='ring'){
   const inner=ringRadius(before),outer=ringRadius(h.t);
   if(!h.hit&&d+p.r>=inner-ringHalfWidth(inner)&&d-p.r<=outer+ringHalfWidth(outer)&&!inSaintRingGap(dx,dy,h.gapAngle)){
    h.hit=true;hit(h.damage,h);
   }
   if(h.t<SAINT_RING.duration)g.saintHazards[live++]=h;
  }else{
   if(!h.hit&&h.t>=DISCIPLE_BLAST.windup){h.hit=true;blast(h);if(d<=DISCIPLE_BLAST.radius+p.r)hit(h.damage,h);}
   if(h.t<DISCIPLE_BLAST.windup+DISCIPLE_BLAST.fade)g.saintHazards[live++]=h;
  }
 }
 g.saintHazards.length=live;
}
