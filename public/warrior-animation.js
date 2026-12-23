import {paletteFor} from './cosmetics.js';
// Shared pixel-art rig. Rasterized once per pose/direction, not per render.
const TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const counts={idle:8,run:24,attack:12,skill:16,smash:16,hurt:6,death:12};
const cache=new Map();
export function warriorView(angle){
 const d=Math.round(angle/(Math.PI/4));
 return {column:((d%8)+8)%8,mirror:false};
}
export function warriorPose(p,g){
 if(g.modeIsOver||p.hp<=0)return {name:'death',progress:1,angle:p.turn};
 if(g.riftCast)return {name:'smash',progress:clamp(g.riftCast.t/.65,0,1),angle:g.riftCast.angle};
 if(g.skillState)return {name:'skill',progress:clamp(g.skillState.t/.53,0,1),angle:(g.skillState.angle??p.turn)+TAU*clamp(g.skillState.t/.53,0,1)};
 if(g.attackState)return {name:'attack',progress:clamp(g.attackState.t/g.attackState.duration,0,1),angle:g.attackState.angle};
 if(p.hurtTimer>0)return {name:'hurt',progress:1-clamp(p.hurtTimer/.28,0,1),angle:p.turn};
 return {name:p.moving?'run':'idle',progress:p.moving?(p.gaitPhase??p.animationClock/TAU):p.animationClock/TAU,angle:p.turn};
}
function sprite(dir,name,frame,outfit='default'){
 const key=dir+':'+name+':'+frame+':'+outfit;
 if(cache.has(key)){const frame=cache.get(key);cache.delete(key);cache.set(key,frame);return frame;}
 const c=typeof OffscreenCanvas==='function'?new OffscreenCanvas(112,112):document.createElement('canvas');c.width=112;c.height=112;
 const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.translate(32,32);
 const t=frame/(counts[name]-(name==='idle'||name==='run'?0:1));
 const wave=Math.sin(t*TAU),run=name==='run',attack=name==='attack',skill=name==='skill',smash=name==='smash';
 const back=dir===5||dir===6||dir===7,side=dir===0||dir===4,diagonal=dir%2===1;
 const step=run?Math.round(wave*4):0;
 const bob=run?0:name==='idle'?Math.round(Math.sin(t*TAU)*.6):0;
 const strike=attack?Math.round(Math.sin(t*Math.PI)*5):skill?Math.round(Math.sin(t*TAU)*4):0;
 const palette=paletteFor('warrior',outfit);
 const ink='#17151e',dark='#33303c',steel='#62616e',light='#a19b9a',gold='#bd9160',red=palette.red||'#87303e',shade=palette.shade||'#48202d';
 function rect(a,b,w,h,col){x.fillStyle=col;x.fillRect(a,b,w,h);}
 function poly(points,col){x.fillStyle=col;x.beginPath();points.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath();x.fill();}
 x.save();
 if(dir===3||dir===4||dir===5){x.translate(48,0);x.scale(-1,1);}
 x.translate(0,-bob+(smash?Math.round(5*Math.max(0,1-Math.abs(t-.5)*4)):0));
 if(name==='hurt')x.translate(Math.round(Math.sin(t*Math.PI)*2),0);
 if(name==='death'){x.translate(24,36);x.rotate(t*1.35);x.scale(1,1-t*.3);x.translate(-24,-36);}
 // Cloak, boots, armor and helmet share the same palette and dimensions in every view.
 const sway=run?Math.round(wave*2):Math.round(Math.sin(t*TAU));
 function cape(){poly([[15,16],[31,16],[34+sway,36],[27+sway,34],[23+sway,38],[12+sway,35]],ink);
 poly([[17,18],[29,18],[32+sway,34],[25+sway,32],[22+sway,36],[14+sway,33]],red);
 poly([[19,19],[22,20],[19+sway,33],[15+sway,33]],shade);}
 if(!back)cape();
 for(const k of [-1,1]){
 const a=side?20+k*3:diagonal?23+k*4:24+k*5;
 const phase=(t+(k===1?.5:0))%1;
 const stride=run?(phase<.6?1-2*phase/.6:-Math.cos(Math.PI*(phase-.6)/.4)):0;
 const lift=run&&phase>=.6?Math.sin(Math.PI*(phase-.6)/.4)*3:0;
 const fx=Math.round(a+(side?1:diagonal?.7:0)*stride*9);
 const fy=Math.round(39+(back?-1:side?0:diagonal?.55:1)*stride*6-lift+(diagonal?k:0));
 const kneeX=Math.round((a+fx)/2+(side?lift:0)),kneeY=Math.round((29+fy)/2);
 function limb(ax,ay,bx,by){for(let j=0;j<=8;j++){const xx=Math.round(ax+(bx-ax)*j/8),yy=Math.round(ay+(by-ay)*j/8);rect(xx-3,yy-2,7,5,ink);rect(xx-2,yy-1,5,3,dark);rect(xx-2,yy-1,2,2,steel);}}
 limb(a,29,kneeX,kneeY);limb(kneeX,kneeY,fx,fy-2);
 rect(fx-4+(side?2:0),fy-2,9,4,ink);rect(fx-3+(side?2:0),fy-2,7,2,light);
 }
 // torso and articulated arms
 rect(side?17:diagonal?16:14,16,side?15:diagonal?18:20,16,ink);
 rect(side?19:diagonal?18:16,17,side?11:diagonal?14:16,13,steel);
 rect(side?20:17,19,side?9:14,10,dark);
 rect(side?19:16,28,side?11:16,3,gold);
 if(back)cape();
 // Weapon and gauntlet share a single articulated grip. Rasterize the blade
 // by sampling pixel centers, keeping the same hard pixel edges as the armor.
 const swing=attack||skill||smash;
 const progress=swing?(t<.18?-.95-.5*t/.18:t<.52?-1.45+2.85*(t-.18)/.34:1.4*(1-(t-.52)/.48)):0;
 const base=side?-.52:diagonal?(back?-.8:.42):back?-1.12:.9;
 const angle=smash?(t<.28?-Math.PI/2:t<.5?-Math.PI/2+Math.PI*(t-.28)/.22:Math.PI/2-(Math.PI/2-base)*Math.max(0,(t-.7)/.3)):base+progress;
 const shoulderX=side?26:diagonal?31:34,shoulderY=19;
 const handX=smash?Math.round(27+Math.cos(angle)*9):Math.round((side?27:diagonal?30:28)+Math.cos(angle)*(swing?9:5));
 const handY=smash?Math.round(t<.28?9:t<.5?9+8*(t-.28)/.22:17+7*Math.max(0,(t-.7)/.3)):Math.round((swing?24:27)+Math.sin(angle)*(swing?7:3))+(run?Math.round(step/3):0);
 const offX=Math.round(handX-Math.cos(angle)*6);
 const offY=Math.round(handY-Math.sin(angle)*6);
 function sword(){
   const ux=Math.cos(angle),uy=Math.sin(angle),vx=-uy,vy=ux;
   for(let yy=handY-34;yy<=handY+34;yy++)for(let xx=handX-34;xx<=handX+34;xx++){
     const dx=xx+.5-handX,dy=yy+.5-handY;
     const along=dx*ux+dy*uy,across=dx*vx+dy*vy,abs=Math.abs(across);
     let color=null;
     if(along>=-11&&along<4&&abs<2.4)color=abs>1.3?ink:shade;
     if(along>=-12&&along<-9&&abs<3)color=abs>2?ink:gold;
     if(along>=3&&along<7&&abs<7)color=along<4||along>6||abs>5.7?ink:gold;
     if(along>=7&&along<32){
       const half=along<26?4.5:4.5*(32-along)/6;
       if(abs<half)color=abs>half-1.1||along<8?ink:across<-.7?light:across>1.5?dark:steel;
     }
     if(color)rect(xx,yy,1,1,color);
   }
 }
 if(back)sword();
 // Both arms reach the same hilt; the support hand stays six pixels behind the lead hand.
 function arm(sx,sy,hx,hy){
   for(let j=0;j<=12;j++){
     const xx=Math.round(sx+(hx-sx)*j/12),yy=Math.round(sy+(hy-sy)*j/12);
     rect(xx-3,yy-3,7,7,ink);rect(xx-2,yy-2,5,5,dark);rect(xx-2,yy-2,2,4,steel);
   }
   rect(sx-4,sy-3,8,5,ink);rect(sx-3,sy-2,6,3,light);
 }
 if(!back){
 arm(side?18:diagonal?17:14,19,offX,offY);
 arm(shoulderX,shoulderY,handX,handY);
 sword();
 for(const [hx,hy] of [[offX,offY],[handX,handY]]){
   rect(hx-2,hy-2,5,5,ink);rect(hx-1,hy-1,3,3,steel);
 }
 }else{
 // Rear view: the cloak occludes the forward-facing arms and hands.
 cape();
 }
 // Helmet is always upright and drawn last, including the rear view.
 rect(19,5,10,2,ink);rect(17,7,14,10,ink);rect(19,17,10,3,ink);
 rect(19,7,10,10,steel);rect(18,9,12,6,steel);rect(20,7,7,2,light);
 rect(19,10,2,5,light);rect(27,10,2,6,dark);
 if(back){rect(diagonal?21:23,9,2,8,dark);rect(20,16,8,2,gold);}
 else if(diagonal){rect(22,11,8,3,ink);rect(23,11,2,1,gold);rect(27,11,2,1,gold);rect(26,14,2,3,light);}
 else if(side){rect(25,11,6,3,ink);rect(27,11,3,1,gold);rect(26,15,4,2,light);}
 else{rect(19,11,10,3,ink);rect(20,11,3,1,gold);rect(25,11,3,1,gold);rect(23,14,2,3,light);}
 x.restore();
 cache.set(key,c);if(cache.size>160)cache.delete(cache.keys().next().value);return c;
}
export function drawWarrior(ctx,p,g,image,time){
 const pose=warriorPose(p,g),n=counts[pose.name];
 const loop=pose.name==='idle'||pose.name==='run';
 const frame=loop?Math.floor(((pose.progress%1+1)%1)*n):Math.min(n-1,Math.floor(pose.progress*n));
 const dir=warriorView(pose.angle).column;
 ctx.save();ctx.translate(p.x,p.y);
 ctx.fillStyle='#08060988';ctx.beginPath();ctx.ellipse(0,9,17,7,0,0,TAU);ctx.fill();
 ctx.globalAlpha=p.invulnerable>0&&Math.sin(time*32)>0?.55:1;
 ctx.imageSmoothingEnabled=false;
 ctx.drawImage(sprite(dir,pose.name,frame,p.outfit),-40-32*80/48,-61-32*80/48,112*80/48,112*80/48);
 ctx.globalAlpha=1;
 if(pose.name==='attack'||pose.name==='skill'){
 const skill=pose.name==='skill',t=pose.progress;
 if(t>.12&&t<.88){
 const phase=clamp((t-.12)/.76,0,1);
 const a=Math.min(1,phase*8)*(1-Math.pow(phase,3));
 const width=skill?TAU:g.cleaveAngle||TAU/3;
 const start=skill?(g.skillState.angle??p.turn):pose.angle-width/2;
 const end=start+width*Math.min(1,.22+phase*1.65);
 const radius=skill?(g.whirlwind?.radius??110):g.meleeRange*.95;
 // Filled crescent: a sharp leading tip, broad belly and tapered trailing edge.
 function crescent(scale,color,opacity){
   ctx.globalAlpha=a*opacity;
   ctx.fillStyle=color;ctx.beginPath();
   const steps=32;
   for(let i=0;i<=steps;i++){
     const u=i/steps,ang=start+(end-start)*u;
     const r=radius+Math.sin(Math.PI*u)*4*scale;
     const x=Math.cos(ang)*r,y=Math.sin(ang)*r;
     if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
   }
   for(let i=steps;i>=0;i--){
     const u=i/steps,ang=start+(end-start)*u;
     const thickness=Math.pow(Math.sin(Math.PI*u),.8)*(skill?24:19)*scale;
     const r=radius+Math.sin(Math.PI*u)*4*scale-thickness;
     ctx.lineTo(Math.cos(ang)*r,Math.sin(ang)*r);
   }
   ctx.closePath();ctx.fill();
 }
 crescent(1.35,'#a74932',.38);
 crescent(1,'#e99a50',.95);
 crescent(.52,'#ffe1a0',1);
 crescent(.16,'#fff8df',1);
 // Short-lived sparks travel outward from the cutting edge.
 for(let i=0;i<7;i++){
   const u=(i+1)/8,ang=start+(end-start)*u;
   const r=radius+phase*(7+(i%3)*5);
   ctx.globalAlpha=a*(1-phase)*.85;
   ctx.fillStyle=i%2?'#f6b86c':'#fff1c7';
   const size=i%3===0?3:2;
   ctx.fillRect(Math.round(Math.cos(ang)*r),Math.round(Math.sin(ang)*r),size,size);
 }
 ctx.globalAlpha=1;
 }
 }
 ctx.restore();
}
