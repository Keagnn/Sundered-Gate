import {drawDemonEngine} from './demon-engine-art.js?v=20261224overload';
import {familiarSpec} from './familiar-catalog.js';
const frames=new Map(),TAU=Math.PI*2,SIZE=112,CENTER=56,MAX_FRAMES=144,DIRS=16,STRIKE_FRAMES=18,WALK_FRAMES=12;
const dirOf=a=>((Math.round((a||0)/TAU*DIRS)%DIRS)+DIRS)%DIRS;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function surface(){
 try{const c=typeof OffscreenCanvas==='function'?new OffscreenCanvas(SIZE,SIZE):document.createElement('canvas');c.width=c.height=SIZE;return c;}catch{return null;}
}
// Sample the same articulated boss rig into a denser, bounded pixel-pose cache.
export function familiarAnimationPose(f){
 const s=familiarSpec(f.id),dir=dirOf(f.facing),facing=dir*TAU/DIRS;
 const phase=((f.walkClock??((f.clock||0)*8))%8+8)%8,walkFrame=Math.floor(phase/8*WALK_FRAMES);
 const gait=Math.round(clamp(f.gaitBlend??(f.moving?1:0),0,1)*3)/3;
 const attacking=f.attackRemaining>0,pose={visualFacing:facing,enraged:false};
 if(attacking){
  const attackDir=dirOf(f.attackAngle??f.facing),angle=attackDir*TAU/DIRS;
  const frame=Math.min(STRIKE_FRAMES-1,Math.floor(clamp(1-f.attackRemaining/s.attackDuration,0,1)*STRIKE_FRAMES));
  const elapsed=frame/(STRIKE_FRAMES-1)*s.attackDuration;
  const recoveryGait=elapsed>s.hitTime?gait:0,steps=recoveryGait>0?walkFrame:0;
  Object.assign(pose,{animClock:elapsed,gaitBlend:recoveryGait,walkClock:steps*8/WALK_FRAMES});
  if(elapsed<s.windup)pose.tell={type:'sweep',angle,halfAngle:s.swingHalfAngle,radius:s.attackRange/.20,duration:s.windup,remaining:s.windup-elapsed};
  else pose.impact={type:'sweep',angle,halfAngle:s.swingHalfAngle,radius:s.attackRange/.20,duration:s.attackDuration-s.windup,remaining:Math.max(0,s.attackDuration-elapsed)};
  return {key:dir+':strike:'+attackDir+':'+frame+':'+recoveryGait+':'+steps,pose};
 }
 if(gait>0){
  Object.assign(pose,{animClock:walkFrame/12,gaitBlend:gait,walkClock:walkFrame*8/WALK_FRAMES});
  return {key:dir+':walk:'+walkFrame+':'+gait,pose};
 }
 const idleFrame=Math.floor((f.clock||0)*4)%4;
 Object.assign(pose,{animClock:idleFrame*.25,gaitBlend:0,walkClock:0});
 return {key:dir+':idle:'+idleFrame,pose};
}
function familiarFrame(f){
 const {key,pose}=familiarAnimationPose(f);
 if(frames.has(key)){const cached=frames.get(key);frames.delete(key);frames.set(key,cached);return cached;}
 const s=surface(),c=s?.getContext('2d');if(!c)return null;
 c.translate(CENTER,CENTER);c.scale(.20,.20);c.imageSmoothingEnabled=false;
 drawDemonEngine(c,pose);frames.set(key,s);
 if(frames.size>MAX_FRAMES)frames.delete(frames.keys().next().value);
 return s;
}
export function drawFamiliarSprite(c,f,x=f.x,y=f.y){
 const sprite=familiarFrame(f);if(!sprite)return;
 c.save();c.imageSmoothingEnabled=false;c.drawImage(sprite,Math.round(x)-CENTER,Math.round(y)-CENTER);c.restore();
}
