import {drawDemonEngine} from './demon-engine-art.js?v=20261224overload';
import {ironWardenFamiliar as spec} from './familiar-catalog.js';
const frames=new Map(),TAU=Math.PI*2,SIZE=112,CENTER=56;
function surface(){
 try{const c=typeof OffscreenCanvas==='function'?new OffscreenCanvas(SIZE,SIZE):document.createElement('canvas');c.width=c.height=SIZE;return c;}catch{return null;}
}
function familiarFrame(f){
 const dir=(Math.round((f.facing||0)/TAU*8)+8)%8,facing=dir*TAU/8;
 const attacking=f.attackRemaining>0,walking=!attacking&&f.moving;
 const frame=attacking?Math.min(3,Math.floor((1-Math.min(1,f.attackRemaining/.32))*4)):walking?Math.floor((f.clock||0)*9)%4:0;
 const key=dir+':'+(attacking?'strike':walking?'walk':'idle')+':'+frame;
 if(frames.has(key))return frames.get(key);
 const s=surface(),c=s?.getContext('2d');if(!c)return null;
 c.translate(CENTER,CENTER);c.scale(.20,.20);c.imageSmoothingEnabled=false;
 const pose={visualFacing:facing,animClock:frame*.14,gaitBlend:walking?1:0,walkClock:frame*2,enraged:false};
 if(attacking)pose.impact={type:'sweep',angle:facing,halfAngle:.85,radius:spec.attackRange/.20,duration:.32,remaining:.32*(1-frame/4)};
 drawDemonEngine(c,pose);frames.set(key,s);return s;
}
export function drawFamiliarSprite(c,f,x=f.x,y=f.y){
 const sprite=familiarFrame(f);if(!sprite)return;
 c.save();c.imageSmoothingEnabled=false;c.drawImage(sprite,Math.round(x)-CENTER,Math.round(y)-CENTER);c.restore();
}
