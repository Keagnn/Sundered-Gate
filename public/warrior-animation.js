// Shared pixel-art rig. Rasterized once per pose/direction, not per render.
const TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const counts={idle:8,run:12,attack:12,skill:16,hurt:6,death:12};
const cache=new Map();
export function warriorView(angle){
 const d=Math.round(angle/(Math.PI/2));
 return {column:((d%4)+4)%4,mirror:false};
}
export function warriorPose(p,g){
 if(g.modeIsOver||p.hp<=0)return {name:'death',progress:1,angle:p.turn};
 if(g.skillState)return {name:'skill',progress:clamp(g.skillState.t/.53,0,1),angle:p.turn};
 if(g.attackState)return {name:'attack',progress:clamp(g.attackState.t/g.attackState.duration,0,1),angle:g.attackState.angle};
 if(p.hurtTimer>0)return {name:'hurt',progress:1-clamp(p.hurtTimer/.28,0,1),angle:p.turn};
 return {name:p.moving?'run':'idle',progress:p.animationClock/TAU,angle:p.turn};
}
function sprite(dir,name,frame){
 const key=dir+':'+name+':'+frame;
 if(cache.has(key))return cache.get(key);
 const c=document.createElement('canvas');c.width=112;c.height=112;
 const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.translate(32,32);
 const t=frame/(counts[name]-(name==='idle'||name==='run'?0:1));
 const wave=Math.sin(t*TAU),run=name==='run',attack=name==='attack',skill=name==='skill';
 const back=dir===3,side=dir===0||dir===2;
 const step=run?Math.round(wave*4):0;
 const bob=run?Math.round(Math.abs(wave)):name==='idle'?Math.round(Math.sin(t*TAU)*.6):0;
 const strike=attack?Math.round(Math.sin(t*Math.PI)*5):skill?Math.round(Math.sin(t*TAU)*4):0;
 const ink='#17151e',dark='#33303c',steel='#62616e',light='#a19b9a',gold='#bd9160',red='#87303e',shade='#48202d';
 function rect(a,b,w,h,col){x.fillStyle=col;x.fillRect(a,b,w,h);}
 function poly(points,col){x.fillStyle=col;x.beginPath();points.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath();x.fill();}
 x.save();
 if(dir===2){x.translate(48,0);x.scale(-1,1);}
 x.translate(0,-bob);
 if(name==='hurt')x.translate(Math.round(Math.sin(t*Math.PI)*2),0);
 if(name==='death'){x.translate(24,36);x.rotate(t*1.35);x.scale(1,1-t*.3);x.translate(-24,-36);}
 // Cloak, boots, armor and helmet share the same palette and dimensions in every view.
 const sway=run?Math.round(wave*2):Math.round(Math.sin(t*TAU));
 function cape(){poly([[15,16],[31,16],[34+sway,36],[27+sway,34],[23+sway,38],[12+sway,35]],ink);
 poly([[17,18],[29,18],[32+sway,34],[25+sway,32],[22+sway,36],[14+sway,33]],red);
 poly([[19,19],[22,20],[19+sway,33],[15+sway,33]],shade);}
 if(!back)cape();
 for(const k of [-1,1]){
 const a=side?20+k*3:24+k*5;
 const y=30+k*step;
 rect(a-4,y,8,10,ink);rect(a-3,y+1,6,7,dark);rect(a-2,y+1,3,5,steel);
 rect(a-4+(side?2:0),y+7,9,4,ink);rect(a-3+(side?2:0),y+7,7,2,light);
 }
 // torso and articulated arms
 rect(side?17:14,16,side?15:20,16,ink);
 rect(side?19:16,17,side?11:16,13,steel);
 rect(side?20:17,19,side?9:14,10,dark);
 rect(side?19:16,28,side?11:16,3,gold);
 if(back)cape();
 // Weapon and gauntlet share a single articulated grip. Rasterize the blade
 // by sampling pixel centers, keeping the same hard pixel edges as the armor.
 const swing=attack||skill;
 const progress=swing?(t<.18?-.95-.5*t/.18:t<.52?-1.45+2.85*(t-.18)/.34:1.4*(1-(t-.52)/.48)):0;
 const base=side?-.52:back?-1.12:.9;
 const angle=base+progress;
 const shoulderX=side?26:34,shoulderY=19;
 const handX=swing?Math.round(shoulderX+Math.cos(angle)*10):shoulderX;
 const handY=swing?Math.round(shoulderY+Math.sin(angle)*10):29+(run?Math.round(step/2):0);
 function sword(){
   const ux=Math.cos(angle),uy=Math.sin(angle),vx=-uy,vy=ux;
   for(let yy=handY-34;yy<=handY+34;yy++)for(let xx=handX-34;xx<=handX+34;xx++){
     const dx=xx+.5-handX,dy=yy+.5-handY;
     const along=dx*ux+dy*uy,across=dx*vx+dy*vy,abs=Math.abs(across);
     let color=null;
     if(along>=-7&&along<4&&abs<2.4)color=abs>1.3?ink:shade;
     if(along>=-8&&along<-5&&abs<3)color=abs>2?ink:gold;
     if(along>=3&&along<7&&abs<7)color=along<4||along>6||abs>5.7?ink:gold;
     if(along>=7&&along<32){
       const half=along<26?4.5:4.5*(32-along)/6;
       if(abs<half)color=abs>half-1.1||along<8?ink:across<-.7?light:across>1.5?dark:steel;
     }
     if(color)rect(xx,yy,1,1,color);
   }
 }
 if(back)sword();
 for(const k of [-1,1]){
 const a=side?22+k*4:24+k*10;
 const y=20+(run?k*Math.round(step/2):0)-(attack||skill?k*strike:0);
 if(k===1){
   // Shoulder, forearm and glove move together through the swing.
   const ax=handX-shoulderX,ay=handY-shoulderY;
   for(let j=0;j<=10;j++){
     const xx=Math.round(shoulderX+ax*j/10),yy=Math.round(shoulderY+ay*j/10);
     rect(xx-3,yy-3,7,7,ink);rect(xx-2,yy-2,5,5,dark);rect(xx-2,yy-2,2,4,steel);
   }
   rect(shoulderX-4,shoulderY-3,8,5,ink);rect(shoulderX-3,shoulderY-2,6,3,light);
 }else{
 rect(a-4,y,8,11,ink);rect(a-3,y+1,6,8,dark);rect(a-3,y+1,3,6,steel);
 rect(a-4,y-3,8,5,ink);rect(a-3,y-2,6,3,light);rect(a-2,y+8,4,2,gold);
 }
 }
 if(!back)sword();
 rect(handX-2,handY-2,5,5,ink);rect(handX-1,handY-1,3,3,steel);
 // Helmet is always upright and drawn last, including the rear view.
 rect(19,5,10,2,ink);rect(17,7,14,10,ink);rect(19,17,10,3,ink);
 rect(19,7,10,10,steel);rect(18,9,12,6,steel);rect(20,7,7,2,light);
 rect(19,10,2,5,light);rect(27,10,2,6,dark);
 if(back){rect(23,9,2,8,dark);rect(20,16,8,2,gold);}
 else if(side){rect(25,11,6,3,ink);rect(27,11,3,1,gold);rect(26,15,4,2,light);}
 else{rect(19,11,10,3,ink);rect(20,11,3,1,gold);rect(25,11,3,1,gold);rect(23,14,2,3,light);}
 x.restore();
 cache.set(key,c);return c;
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
 ctx.drawImage(sprite(dir,pose.name,frame),-40-32*80/48,-61-32*80/48,112*80/48,112*80/48);
 ctx.globalAlpha=1;
 if(pose.name==='attack'||pose.name==='skill'){
 const skill=pose.name==='skill',t=pose.progress;
 if(t>.12&&t<.88){
 const phase=clamp((t-.12)/.76,0,1);
 const a=Math.min(1,phase*8)*(1-Math.pow(phase,3));
 const width=skill?Math.PI*1.5:g.cleaveAngle||TAU/3;
 const start=pose.angle-width/2;
 const end=start+width*Math.min(1,.22+phase*1.65);
 const radius=skill?110:g.meleeRange*.95;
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
