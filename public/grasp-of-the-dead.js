// Shared, account-unlocked crowd control. Cast selection is bounded; damage
// is resolved once, and roots expire using the run clock (not frame counts).
export const GRASP=Object.freeze({interval:8,damage:85,radius:90,duration:1.5,range:420,windup:.36,release:.38,minInterval:4,maxDuration:3,maxRadius:380});
export function createGrasp(){return {interval:GRASP.interval,timer:0,damage:GRASP.damage,radius:GRASP.radius,duration:GRASP.duration,cast:null};}
const dist2=(x,y,e)=>(x-e.x)**2+(y-e.y)**2;
const targetable=e=>e.hp>0&&!e.dead&&!e.airborne;
export function graspRooted(g,e){return !e.boss&&!e.miniBoss&&!e.guardian&&!e.airborne&&(e.graspRootUntil||0)>g.time;}
export function graspTarget(g,radius){
 // Nearest eight viable centers, then evaluate their local enemy counts.
 // At most eight linear scans per cast, even in enormous late-wave crowds.
 const p=g.player,candidates=[];
 for(const e of g.enemies){
  if(!targetable(e))continue;
  const d=dist2(p.x,p.y,e);if(d>(GRASP.range+(e.r||0))**2)continue;
  let i=candidates.length;while(i>0&&candidates[i-1].d>d)i--;
  if(i>=8)continue;candidates.splice(i,0,{e,d});if(candidates.length>8)candidates.pop();
 }
 let best=null,score=-1;
 for(const {e} of candidates){
  let count=0;for(const n of g.enemies)if(targetable(n)&&dist2(e.x,e.y,n)<=(radius+(n.r||0))**2)count++;
  if(count>score){score=count;best=e;}
 }
 return best;
}
export function advanceGrasp(g,dt,hit,cue){
 const s=g.grasp;if(!s)return;
 s.timer=Math.max(0,s.timer-dt);
 if(s.cast){
  const c=s.cast;c.t+=dt;
  if(!c.hit&&c.t>=GRASP.windup){
   c.hit=true;cue('grasp_rise');
   // Root duration starts on the actual hit. No repeated damage or rooting
   // when enemies enter the area after the hands have closed.
   for(const e of g.enemies){
    if(!targetable(e)||dist2(c.x,c.y,e)>(c.r+(e.r||0))**2)continue;
    hit(e,c.damage);
    if(e.hp>0&&!e.dead&&!e.boss&&!e.miniBoss&&!e.guardian){e.graspRootUntil=Math.max(e.graspRootUntil||0,g.time+c.duration);e.graspRootDuration=c.duration;}
   }
  }
  if(!c.released&&c.t>=GRASP.windup+c.duration){c.released=true;cue('grasp_release');}
  if(c.t>=GRASP.windup+c.duration+GRASP.release)s.cast=null;
  return;
 }
 if(s.timer>0)return;
 const target=graspTarget(g,s.radius);
 if(!target){s.timer=.25;return;}
 s.timer=s.interval;s.cast={x:target.x,y:target.y,r:s.radius,damage:s.damage,duration:s.duration,t:0,hit:false,released:false};cue('grasp_gather');
}
