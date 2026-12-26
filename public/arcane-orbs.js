// Orb evolution counts actual upgrade picks, not rarity multipliers.
export const ORB_SPEC=Object.freeze({count:2,maxCount:6,damage:32,radius:76,speed:2.4,hitRadius:16,maxHitRadius:40,unstableRank:3,singularityRank:6,recharge:1,novaRadius:48,burstRadius:85,scan:.08});
export function createArcaneOrbs(){
 const s=ORB_SPEC;
 return {count:s.count,radius:s.radius,damage:s.damage,speed:s.speed,hitRadius:s.hitRadius,angle:0,scan:0,ranks:0,hitCount:0,recharge:Array(s.maxCount).fill(0),blasts:[],lastScan:null,nextSoundAt:0};
}
export const orbStage=o=>o.ranks>=ORB_SPEC.singularityRank?3:o.ranks>=ORB_SPEC.unstableRank?2:1;
export function recordOrbUpgrade(g){g.arcaneOrbs.ranks=Math.min(ORB_SPEC.singularityRank,g.arcaneOrbs.ranks+1);}
export function orbUpgradeText(g){
 const n=g.arcaneOrbs.ranks;
 if(n>=6)return 'Arcane Singularity active.';
 if(n===5)return 'Unlocks Arcane Singularity!';
 if(n===2)return 'Unlocks Unstable Orbs!';
 return n<3?`Unstable Orbs: ${n+1}/3 upgrades.`:`Arcane Singularity: ${n+1}/6 upgrades.`;
}
export const orbBlastDuration=stage=>stage===3?.58:stage===2?.44:.23;
function segmentDistance2(x,y,x0,y0,x1,y1){
 const dx=x1-x0,dy=y1-y0,l=dx*dx+dy*dy;
 const f=l?Math.max(0,Math.min(1,((x-x0)*dx+(y-y0)*dy)/l)):0;
 return (x-x0-f*dx)**2+(y-y0-f*dy)**2;
}
function burst(o,x,y,stage,r){if(o.blasts.length>=24)o.blasts.shift();o.blasts.push({x,y,t:0,stage,r});}
// Applies only base ability damage; the caller supplies level and armor scaling.
export function tickArcaneOrbs(g,dt,hit,cue){
 const o=g.arcaneOrbs;if(!o)return;
 o.angle=(o.angle+o.speed*dt)%(Math.PI*2);
 for(let i=o.blasts.length-1;i>=0;i--){const b=o.blasts[i];b.t+=dt;if(b.t>=orbBlastDuration(b.stage))o.blasts.splice(i,1);}
 o.scan-=dt;if(o.scan>0)return;o.scan=Math.max(0,o.scan+ORB_SPEC.scan);
 const p=g.player,stage=orbStage(o),prev=o.lastScan;
 const swept=prev&&prev.count===o.count&&((p.x-prev.x)**2+(p.y-prev.y)**2)<6400&&g.time-prev.time<=.16;
 let strongest=0;
 for(let i=0;i<o.count;i++){
  if(o.recharge[i]>g.time)continue;
  const offset=i*Math.PI*2/o.count,a=o.angle+offset,x=p.x+Math.cos(a)*o.radius,y=p.y+Math.sin(a)*o.radius;
  const sweep=swept&&o.recharge[i]<=prev.time;
  const x0=sweep?prev.x+Math.cos(prev.angle+offset)*o.radius:x,y0=sweep?prev.y+Math.sin(prev.angle+offset)*o.radius:y;
  for(const e of g.enemies){
   if(e.hp<=0||e.airborne||(e.orbHitAt||0)>g.time||segmentDistance2(e.x,e.y,x0,y0,x,y)>(e.r+o.hitRadius)**2)continue;
   e.orbHitAt=g.time+.5;hit(e,o.damage);
   strongest=Math.max(strongest,1);
   let explosion=stage===3?3:0;
   if(stage===2&&++o.hitCount%3===0)explosion=2;
   if(!explosion){burst(o,e.x,e.y,1,o.hitRadius);continue;}
   const r=explosion===3?ORB_SPEC.burstRadius:ORB_SPEC.novaRadius;
   const bx=e.x,by=e.y;
   burst(o,bx,by,explosion,r);strongest=Math.max(strongest,explosion);
   for(const other of g.enemies){
    if(other.hp<=0||other.airborne||(other.x-bx)**2+(other.y-by)**2>(r+other.r)**2)continue;
    hit(other,o.damage*(explosion===3?1.5:.65));
   }
   if(explosion===3){o.recharge[i]=g.time+ORB_SPEC.recharge;break;}
  }
 }
 o.lastScan={x:p.x,y:p.y,angle:o.angle,count:o.count,time:g.time};
 if(strongest&&g.time>=o.nextSoundAt){
  cue(['','orb_contact','orb_nova','orb_singularity'][strongest]);
  o.nextSoundAt=g.time+(strongest===3?.5:strongest===2?.32:.22);
 }
}
