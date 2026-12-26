// Shared pixel-art rig. Rasterized once per pose/direction, not per render.
const TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const counts={idle:8,run:24,attack:12,skill:16,titan:20,fury:12,smash:16,hurt:6,death:12};
const cache=new Map();
export function warriorView(angle){
 const d=Math.round(angle/(Math.PI/4));
 return {column:((d%8)+8)%8,mirror:false};
}
export function warriorPose(p,g){
 if(g.modeIsOver||p.hp<=0)return {name:'death',progress:1,angle:p.turn};
 if(g.riftCast)return {name:'titan',progress:clamp(g.riftCast.poseProgress??g.riftCast.t/(g.riftCast.duration||.82),0,1),angle:g.riftCast.angle};
 if(g.skillState)return {name:'skill',progress:clamp(g.skillState.t/.53,0,1),angle:(g.skillState.angle??p.turn)+TAU*clamp(g.skillState.t/.53,0,1)};
 if(g.attackState)return {name:p.weaponId==='warrior_maul'?'smash':'attack',progress:clamp(g.attackState.t/g.attackState.duration,0,1),angle:g.attackState.angle};
 const rapid=g.rapidAttackPose;
 if(rapid&&g.time-rapid.startedAt<rapid.duration)return {name:p.weaponId==='warrior_maul'?'smash':'attack',progress:clamp((g.time-rapid.startedAt)/rapid.duration+.24,0,1),angle:rapid.angle};
 if(g.rift?.remaining>0&&Number.isFinite(g.rift.age)&&g.rift.age<.34)return {name:'fury',progress:clamp(g.rift.age/.34,0,1),angle:p.turn};
 if(p.hurtTimer>0)return {name:'hurt',progress:1-clamp(p.hurtTimer/.28,0,1),angle:p.turn};
 return {name:p.moving?'run':'idle',progress:p.moving?(p.gaitPhase??p.animationClock/TAU):p.animationClock/TAU,angle:p.turn};
}
function sprite(dir,name,frame,demon,hammer,fury=false){
 const key=dir+':'+name+':'+frame+':'+Number(demon)+':'+Number(hammer)+':'+Number(fury);
 if(cache.has(key)){const frame=cache.get(key);cache.delete(key);cache.set(key,frame);return frame;}
 const c=typeof OffscreenCanvas==='function'?new OffscreenCanvas(112,112):document.createElement('canvas');c.width=112;c.height=112;
 const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.translate(32,32);
 const t=frame/(counts[name]-(name==='idle'||name==='run'?0:1));
 const wave=Math.sin(t*TAU),run=name==='run',attack=name==='attack',skill=name==='skill',titan=name==='titan',smash=name==='smash',brace=name==='fury';
 const back=dir===5||dir===6||dir===7,side=dir===0||dir===4,diagonal=dir%2===1;
 const step=run?Math.round(wave*4):0;
 const bob=run?(demon?0:Math.round(Math.abs(wave)*1.5)):name==='idle'?Math.round(Math.sin(t*TAU)*.85):0;
 const strike=attack?Math.round(Math.sin(t*Math.PI)*5):skill?Math.round(Math.sin(t*TAU)*4):0;
 const ink='#17151e',dark=fury?'#462b27':demon?'#25232b':'#33303c',steel=fury?'#88533b':demon?'#4d454b':'#62616e',light=fury?'#ffc77c':demon?'#89848a':'#a19b9a',gold=fury?'#ffdb8d':demon?'#9d272f':'#bd9160',red=fury?'#a44528':demon?'#601c27':'#87303e',shade=fury?'#54261f':demon?'#35141c':'#48202d';
 function rect(a,b,w,h,col){x.fillStyle=col;x.fillRect(a,b,w,h);}
 function poly(points,col){x.fillStyle=col;x.beginPath();points.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath();x.fill();}
 x.save();
 if(dir===3||dir===4||dir===5){x.translate(48,0);x.scale(-1,1);}
 x.translate(0,-bob+(smash?Math.round(5*Math.max(0,1-Math.abs(t-.5)*4)):0));
 if(brace){const squat=Math.sin(t*Math.PI);x.translate(24,38);x.scale(1+.13*squat,1-.16*squat);x.translate(-24,-38);}
 if(name==='hurt')x.translate(Math.round(Math.sin(t*Math.PI)*2),0);
 if(name==='death'){x.translate(24,36);x.rotate(t*1.35);x.scale(1,1-t*.3);x.translate(-24,-36);}
 // Cloak, boots, armor and helmet share the same palette and dimensions in every view.
 const sway=run?Math.round(Math.sin(t*TAU-.6)*(demon?2:4)):Math.round(Math.sin(t*TAU));
 function cape(){poly([[15,16],[31,16],[34+sway,36],[27+sway,34],[23+sway,38],[12+sway,35]],ink);
 poly([[17,18],[29,18],[32+sway,34],[25+sway,32],[22+sway,36],[14+sway,33]],red);
 poly([[19,19],[22,20],[19+sway,33],[15+sway,33]],shade);
 if(!demon){poly([[28,19],[30,20],[30+sway,33],[25+sway,35]],'#b04b48');poly([[14+sway,33],[19+sway,34],[25+sway,35],[31+sway,32],[30+sway,35],[25+sway,37],[19+sway,36]],'#bd825c');}
 }
 // Bat wings articulate with the same cached pose as the body. Their membranes
 // stay close to the shoulders so neither the sword nor ground telegraphs are obscured.
 if(demon){
   const flap=Math.round(Math.sin(t*TAU)*(run?3:2)),fold=side?.65:diagonal?.84:1;
   for(const sign of [-1,1]){
     const width=side&&sign===-1?fold*.7:fold;
     const point=(dx,y)=>[Math.round(24+sign*dx*width),y];
     const root=point(6,21),joint=point(15,6+flap),tip=point(29,1+flap),edge=point(27,22+flap),notch=point(20,16+flap),lower=point(17,32),inner=point(12,24);
     poly([root,point(8,10),joint,tip,edge,notch,lower,inner],ink);
     poly([point(8,19),joint,point(27,3+flap),point(25,19+flap),notch,point(16,29),point(12,22)],'#541821');
     poly([point(9,18),joint,point(25,5+flap),notch,point(12,22)],'#7c2430');
     poly([root,point(13,7+flap),joint,point(17,8+flap),point(13,16),inner],'#383139');
     poly([joint,tip,point(25,5+flap),point(17,9+flap)],'#696067');
     poly([joint,point(19,15+flap),edge,notch],'#2c2028');
     poly([point(13,13),notch,lower,point(16,26)],'#2c2028');
     rect(tip[0]-1,tip[1],2,2,'#a9383c');
   }
 }
 if(!back&&!demon)cape();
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
 if(!demon){rect(kneeX-2,kneeY-2,5,4,ink);rect(kneeX-1,kneeY-1,3,2,'#b4b9bc');rect(fx-2,fy-7,3,4,'#87949d');rect(fx-3+(side?2:0),fy-2,6,1,'#c5c0b4');rect(fx-3+(side?2:0),fy,7,1,'#25232b');}
 }
 // torso and articulated arms
 rect(side?17:diagonal?16:14,16,side?15:diagonal?18:20,16,ink);
 rect(side?19:diagonal?18:16,17,side?11:diagonal?14:16,13,steel);
 rect(side?20:17,19,side?9:14,10,dark);
 rect(side?19:16,28,side?11:16,3,gold);
 if(demon){
   // Layered charcoal armor with red seams and angular shoulder plates.
   const cx=side?24:25;
   poly([[side?17:14,17],[cx-5,15],[cx+5,15],[side?32:34,17],[cx+6,23],[cx,27],[cx-6,23]],ink);
   poly([[cx-6,17],[cx+6,17],[cx+5,22],[cx,25],[cx-5,22]],'#52202a');
   poly([[cx-5,17],[cx,19],[cx+5,17],[cx,23]],'#a02c38');
   rect(cx-1,20,2,4,'#e74b49');
   rect(cx-5,28,10,2,'#751e29');
 }else{
  if(!back){
   const cx=side?24:25,hw=side?5:8;
   poly([[cx-hw,17],[cx-2,16],[cx+hw,17],[cx+hw-1,22],[cx,26],[cx-hw+1,22]],'#25232a');
   poly([[cx-hw+1,18],[cx-1,17],[cx+hw-1,18],[cx+hw-2,21],[cx,24],[cx-hw+2,21]],'#89959e');
   poly([[cx-hw+1,18],[cx-1,17],[cx,23],[cx-hw+2,21]],'#bdc4c5');
   rect(cx-1,18,2,3,'#c99a62');rect(cx-4,25,8,2,'#555766');rect(cx-3,28,6,2,'#d5aa70');rect(cx-1,28,2,2,'#47352d');
  }else cape();
 }
 // Weapon and gauntlet share a single articulated grip. Rasterize the blade
 // by sampling pixel centers, keeping the same hard pixel edges as the armor.
 const swing=attack||skill||smash||titan||brace;
 const ease=q=>q*q*(3-2*q);
 const progress=titan?(t<.45?-.8-1.1*ease(t/.45):-1.9+3.85*ease((t-.45)/.55)):swing?(t<.18?-.95-.5*ease(t/.18):t<.32?-1.45+2.85*ease((t-.18)/.14):1.4*(1-ease((t-.32)/.68))):run&&!demon?wave*.11:!demon?wave*.045:0;
 const base=side?-.52:diagonal?(back?-.8:.42):back?-1.12:.9;
 const angle=brace?-Math.PI/2+Math.max(0,(t-.55)/.45)*1.1:smash?(t<.28?-Math.PI/2:t<.5?-Math.PI/2+Math.PI*(t-.28)/.22:Math.PI/2-(Math.PI/2-base)*Math.max(0,(t-.7)/.3)):base+progress;
 const shoulderX=side?26:diagonal?31:34,shoulderY=19;
 const handX=brace?Math.round(29+Math.sin(t*Math.PI)*3):smash?Math.round(27+Math.cos(angle)*9):Math.round((side?27:diagonal?30:28)+Math.cos(angle)*(swing?9:5));
 const handY=brace?Math.round(24-10*Math.sin(t*Math.PI)):smash?Math.round(t<.28?9:t<.5?9+8*(t-.28)/.22:17+7*Math.max(0,(t-.7)/.3)):Math.round((swing?24:27)+Math.sin(angle)*(swing?7:3))+(run?Math.round(step/3):0);
 const offX=Math.round(handX-Math.cos(angle)*6);
 const offY=Math.round(handY-Math.sin(angle)*6);
 function sword(){
   // Fixed weapon palette: skins never recolor or reshape the original sword.
   const ink='#17151e',shade='#48202d',gold='#bd9160',light='#a19b9a',dark='#33303c',steel='#62616e';
   const ux=Math.cos(angle),uy=Math.sin(angle),vx=-uy,vy=ux;
   for(let yy=handY-34;yy<=handY+34;yy++)for(let xx=handX-34;xx<=handX+34;xx++){
     const dx=xx+.5-handX,dy=yy+.5-handY;
     const along=dx*ux+dy*uy,across=dx*vx+dy*vy,abs=Math.abs(across);
     let color=null;
     if(hammer){
       if(along>=-9&&along<17&&abs<2.6)color=abs>1.5?ink:'#754a36';
       if(along>=12&&along<26&&abs<12){color=along<14||along>=24||abs>10?ink:abs>8?'#70646b':'#3d343d';if(along>=16&&along<22&&abs<8&&(Math.floor(across+12)%5===0||along===19))color='#ef6936';if(along>=17&&along<21&&abs<3)color='#ffc36a';}
       if(color)rect(xx,yy,1,1,color);continue;
     }
     if(along>=-11&&along<4&&abs<2.4)color=abs>1.3?ink:shade;
     if(along>=-12&&along<-9&&abs<3)color=abs>2?ink:gold;
     if(along>=3&&along<7&&abs<7)color=along<4||along>6||abs>5.7?ink:gold;
     if(along>=7&&along<32){
       const half=along<26?4.5:4.5*(32-along)/6;
       if(abs<half)color=abs>half-1.1||along<8?ink:across<-.7?light:across>1.5?dark:steel;
     }
     if(fury&&color&&along>=8&&color!==ink)color=abs<1.2?'#fff3c9':across<-.7?'#ffd58b':'#bd7347';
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
   if(!demon){poly([[sx-5,sy-2],[sx-3,sy-6],[sx+2,sy-6],[sx+5,sy-2],[sx+4,sy+2],[sx-4,sy+2]],ink);poly([[sx-4,sy-2],[sx-2,sy-5],[sx+2,sy-5],[sx+4,sy-2],[sx+2,sy]],'#9aa6ac');rect(sx-3,sy,6,1,'#c59b62');rect(sx-3,sy-2,2,1,'#d9dad3');}
   if(demon){poly([[sx-5,sy-2],[sx-4,sy-6],[sx,sy-4],[sx+4,sy-5],[sx+5,sy],[sx,sy+2]],ink);poly([[sx-3,sy-3],[sx,sy-2],[sx+3,sy-3],[sx+2,sy],[sx-2,sy]],'#842630');}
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
 if(!demon)cape();
 }
 // Helmet is always upright and drawn last, including the rear view.
 if(demon){
   // Unmasked demon face, swept horns, and red eyes in all visible views.
   for(const sign of [-1,1]){
     const h=24+sign*5,tip=24+sign*(side?8:11);
     poly([[h-sign*2,8],[h+sign*4,7],[tip+sign*2,1],[tip,-3],[tip-sign*2,1],[h,3]],ink);
     poly([[h,6],[h+sign*3,5],[tip,0],[tip,-1],[tip-sign*2,2],[h-sign,4]],'#777078');
     rect(h,5,2,2,'#a1353c');
   }
   poly([[19,5],[28,5],[31,9],[30,15],[26,20],[22,20],[17,15],[17,9]],ink);
   poly([[20,6],[28,6],[29,10],[28,15],[25,18],[22,18],[19,14],[18,10]],'#62242d');
   if(back){
     rect(21,7,6,9,'#38252d');rect(23,8,2,9,'#9b2934');
   }else{
     const faceX=side?27:diagonal?26:24;
     poly([[faceX-5,9],[faceX+4,9],[faceX+4,15],[faceX,18],[faceX-4,15]],'#31242b');
     rect(faceX-4,11,side?2:3,2,'#ed3a3d');rect(faceX-3,11,1,1,'#ffc098');
     if(!side){rect(faceX+1,11,3,2,'#ed3a3d');rect(faceX+2,11,1,1,'#ffc098');}
     rect(faceX-2,15,4,2,ink);rect(faceX-2,15,1,1,'#aba0a0');rect(faceX+1,15,1,1,'#aba0a0');
   }
 }else{
 rect(19,5,10,2,ink);rect(17,7,14,10,ink);rect(19,17,10,3,ink);
 rect(19,7,10,10,steel);rect(18,9,12,6,steel);rect(20,7,7,2,light);
 rect(23,5,2,6,'#bdc6ca');rect(20,7,5,1,'#dde0d7');rect(18,9,1,5,'#bac2c5');rect(29,10,1,5,'#434d58');rect(21,17,6,1,'#b69061');
 rect(19,10,2,5,light);rect(27,10,2,6,dark);
 if(back){rect(diagonal?21:23,9,2,8,dark);rect(20,16,8,2,gold);}
 else if(diagonal){rect(22,11,8,3,ink);rect(23,11,2,1,gold);rect(27,11,2,1,gold);rect(26,14,2,3,light);}
 else if(side){rect(25,11,6,3,ink);rect(27,11,3,1,gold);rect(26,15,4,2,light);}
 else{rect(19,11,10,3,ink);rect(20,11,3,1,gold);rect(25,11,3,1,gold);rect(23,14,2,3,light);}
 }
 if(fury&&name!=='death'){
  if(!back){const eyeX=side?27:diagonal?23:20;rect(eyeX,11,2,1,'#fff4c5');if(!side)rect(diagonal?27:25,11,2,1,'#fff4c5');}
  rect(side?18:15,16,3,2,'#ffba63');rect(side?30:33,17,3,2,'#ffba63');
  rect(side?19:16,28,3,1,'#ffd58b');
 }
 x.restore();
 cache.set(key,c);if(cache.size>220)cache.delete(cache.keys().next().value);return c;
}
export function drawWarrior(ctx,p,g,image,time){
 const pose=warriorPose(p,g),n=counts[pose.name],fury=g.rift?.remaining>0?g.rift:null;
 const loop=pose.name==='idle'||pose.name==='run';
 const frame=loop?Math.floor(((pose.progress%1+1)%1)*n):Math.min(n-1,Math.floor(pose.progress*n));
 const dir=warriorView(pose.angle).column;
 ctx.save();ctx.translate(p.x,p.y);
 ctx.fillStyle='#08060988';ctx.beginPath();ctx.ellipse(0,9,17,7,0,0,TAU);ctx.fill();
 ctx.globalAlpha=p.invulnerable>0&&Math.sin(time*32)>0?.55:1;
 ctx.imageSmoothingEnabled=false;
 const demon=p.outfit==='warrior_demon';
 ctx.save();
 if(fury&&pose.name!=='death'){
  const pulse=1+.025*Math.sin(time*14),surge=1+Math.max(0,1-(fury.age??1)/.32)*.12;
  ctx.translate(0,8);ctx.scale(1.09*pulse*surge,1.06*surge);ctx.translate(0,-8);
 }
 ctx.drawImage(sprite(dir,pose.name,frame,demon,p.weaponId==='warrior_maul',!!fury&&pose.name!=='death'),-40-32*80/48,-61-32*80/48,112*80/48,112*80/48);
 ctx.restore();
 // Eight deterministic, short-lived embers: no particle allocation, gradients or shadows.
 if(demon&&pose.name!=='death'){
   for(let i=0;i<8;i++){
     const life=((time*.55+i*.137)%1+1)%1,angle=i*2.39996+life*.8;
     const px=Math.round(Math.cos(angle)*(19+life*19)),py=Math.round(4-life*49+Math.sin(angle)*10);
     const fade=(1-life)*Math.min(1,life*7);
     ctx.globalAlpha=fade*.32;ctx.fillStyle='#a6222e';ctx.fillRect(px-2,py-2,5,5);
     ctx.globalAlpha=fade;ctx.fillStyle=i%3===0?'#ff9b69':'#ef4546';ctx.fillRect(px,py,i%3===0?2:1,2);
   }
 }
 ctx.globalAlpha=1;
 if(p.weaponId==='warrior_maul'&&pose.name==='smash'&&pose.progress>.48&&pose.progress<.85){const t=(pose.progress-.48)/.37;ctx.globalAlpha=1-t;ctx.strokeStyle='#ff9c4a';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(Math.cos(pose.angle)*48,Math.sin(pose.angle)*48,12+t*34,7+t*19,0,0,TAU);ctx.stroke();ctx.globalAlpha=1;}
 if(pose.name==='attack'||pose.name==='skill'){
 const skill=pose.name==='skill',t=pose.progress;
 if(t>.12&&t<.88){
 const phase=clamp((t-.12)/.76,0,1);
 const a=Math.min(1,phase*8)*(1-Math.pow(phase,3));
 const width=skill?TAU:Math.min(TAU,(g.cleaveAngle||TAU/3)+(fury?.arc||0));
 const start=skill?(g.skillState.angle??p.turn):pose.angle-width/2;
 const end=start+width*Math.min(1,.22+phase*1.65);
 const radius=skill?(g.whirlwind?.radius??110):Math.min(750,g.meleeRange*(1+(fury?.reach||0)))*.95;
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
     const thickness=Math.pow(Math.sin(Math.PI*u),.8)*(skill?24:fury?27:19)*scale;
     const r=radius+Math.sin(Math.PI*u)*4*scale-thickness;
     ctx.lineTo(Math.cos(ang)*r,Math.sin(ang)*r);
   }
   ctx.closePath();ctx.fill();
 }
 crescent(1.35,fury&&!skill?'#a75a34':'#a74932',.38);
 crescent(1,fury&&!skill?'#e8a363':'#e99a50',.95);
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
