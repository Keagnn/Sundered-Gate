// Original pixel art; the crescent is cached and reused for every projectile.
function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);}
const TAU=Math.PI*2;
export function drawNecromancer(c,p,g={},img,time=0){
 c.save();c.translate(Math.round(p.x),Math.round(p.y));
 const turn=g.riftCast?.angle??p.turn??Math.PI/2,back=Math.sin(turn)<-.5,side=Math.cos(turn)<-.35?-1:1;
 const profile=Math.abs(Math.cos(turn))>.75,blend=p.necroMotion??(p.moving?1:0),phase=(p.gaitPhase??time*2)*TAU;
 const walk=Math.sin(phase)*blend,step=walk*4,bob=-Math.abs(walk)*1.5+Math.sin(time*2.4)*.45*(1-blend);
 const attack=g.riftCast?{t:g.riftCast.t,duration:g.riftCast.duration||.82,angle:g.riftCast.angle}:g.attackState,progress=attack?Math.min(1,attack.t/attack.duration):0;
 const summon=Math.max(0,g.raiseDead?.castRemaining??0),ritualPhase=summon>0?Math.min(1,1-summon/.72):0;
 const ritual=summon>0?Math.sin(ritualPhase*Math.PI):0;
 const cast=summon>0?0:attack?Math.sin(progress*Math.PI):0,aim=attack?.angle??turn;
 if(summon>0){
  c.globalAlpha=.45*ritual;c.strokeStyle='#75f2a6';c.lineWidth=1.5;
  c.beginPath();c.ellipse(0,5,18+ritual*18,6+ritual*8,0,0,TAU);c.stroke();
  c.fillStyle='#a2ffc1';for(let i=0;i<6;i++){const a=i*TAU/6+ritualPhase;const radius=19+ritual*15;rect(c,Math.cos(a)*radius,5+Math.sin(a)*radius*.38,2,2);}
  c.globalAlpha=1;
 }
 const r=(x,y,w,h,col)=>rect(c,x,y+bob,w,h,col);
 c.globalAlpha=.3;rect(c,-15,3,30,5,'#000');c.globalAlpha=1;
 // Opposing footfalls remain tucked under the trailing mantle.
 rect(c,-10+(profile?step:0),-4+Math.min(0,step),8,7,'#101618');
 rect(c,2-(profile?step:0),-4+Math.min(0,-step),8,7,'#101618');
 r(-14,-31,28,29,'#10191b');r(-12,-29,24,26,'#273337');r(-9,-27,18,26,'#17272a');
 r(-16,-24,6,21,'#172528');r(10,-24,6,21,'#172528');
 r(-10-walk,-1,4,4,'#172528');r(6-walk,-2,4,5,'#172528');
 r(-17,-30,8,6,'#8b8d77');r(9,-30,8,6,'#8b8d77');r(-15,-29,4,4,'#c7c4a4');r(11,-29,4,4,'#c7c4a4');
 r(-9,-25,18,3,'#54746a');r(-7,-21,14,2,'#35534a');if(!back){r(-3,-25,6,6,'#70d5a0');r(-1,-24,2,3,'#caffd8');}
 r(-11,-44,22,16,'#111c20');r(-8,-48,16,5,'#27373a');r(-12,-42,24,9,'#263639');r(-9,-40,18,13,'#11191c');
 if(!back){
  const hx=profile?side*2:0;
  r(-6+hx,-39,12,10,'#b1b298');r(-5+hx,-37,4,3,'#203d2d');r(1+hx,-37,4,3,'#203d2d');r(-5+hx,-37,3,2,'#77ff9c');r(2+hx,-37,3,2,'#77ff9c');r(-2+hx,-33,4,3,'#23352d');r(-4+hx,-29,8,2,'#757b66');
 }else{r(-8,-42,16,14,'#27373a');r(-2,-41,4,13,'#3b4d4d');}
 // Both arms follow the gait; the weapon is anchored at its gripping hand.
 c.save();c.scale(side,1);c.translate(-12,-25+bob);c.rotate(walk*.20+ritual*1.55);
 rect(c,-3,0,6,13,'#1b292c');rect(c,-3,10,6,5,'#a4aa90');c.restore();
 c.save();c.scale(side,1);c.translate(12,-25+bob);c.rotate(-walk*.16-cast*.43*(Math.cos(aim)*side<-.2?-1:1)-ritual*1.45);
 rect(c,-1,0,7,13,'#27383a');rect(c,1,7,6,5,'#b5ad91');
 c.translate(4,9);c.rotate(cast*.70+walk*.08+ritual*1.45);c.translate(0,-6);
 // Long green staff extends to the feet; compact crystal reads cleanly at small scale.
 const glow=cast>.55||ritual>.25?'#e2ffd0':'#a6ffb4';
 c.globalAlpha=.18;rect(c,-4,-34,9,59,'#48dc85');rect(c,-7,-35,15,15,'#48dc85');c.globalAlpha=1;
 rect(c,-2,-24,5,48,'#101818');rect(c,-1,-23,3,46,'#214735');rect(c,0,-23,2,45,'#63d38b');
 rect(c,-3,-34,7,3,'#2d7752');rect(c,-5,-31,11,10,'#174c36');
 rect(c,-3,-32,7,11,'#3fce7a');rect(c,-2,-30,5,7,glow);rect(c,0,-29,2,4,'#e5ffe2');
 rect(c,-3,-21,7,3,'#50ad70');rect(c,-3,1,7,5,'#b5ad91');
 c.restore();c.restore();
}
let skeletonAura;
function getSkeletonAura(){
 if(skeletonAura)return skeletonAura;
 const c=document.createElement('canvas');c.width=34;c.height=18;const x=c.getContext('2d');
 x.fillStyle='#32b86c47';x.beginPath();x.ellipse(17,9,15,7,0,0,TAU);x.fill();
 x.strokeStyle='#7eeaa399';x.lineWidth=1.2;x.beginPath();x.ellipse(17,9,13,5.5,0,0,TAU);x.stroke();
 skeletonAura=c;return c;
}
export function drawSkeleton(c,m){
 c.save();c.translate(Math.round(m.x),Math.round(m.y));const side=Math.cos(m.facing||0)<0?-1:1;
 const blend=m.motion??(m.moving?1:0),walk=Math.sin((m.clock||0)*10)*blend,bob=-Math.abs(walk)*1.2;
 const r=(x,y,w,h,color)=>rect(c,x,y+bob,w,h,color);
 // Friendly marker, cached and shared by the entire army.
 c.drawImage(getSkeletonAura(),-17,-4);
 const rise=Math.max(0,m.rise||0),q=Math.min(1,1-rise/.48);
 if(rise>0){
  const radius=9+q*16;
  c.globalAlpha=(1-q)*.6;c.strokeStyle='#7bffa8';c.lineWidth=2;c.beginPath();c.ellipse(0,5,radius,4+radius*.27,0,0,TAU);c.stroke();
  c.fillStyle='#9affb9';for(let i=0;i<6;i++){const a=i*2.39996,age=(q+i*.15)%1;rect(c,Math.cos(a)*radius*.7,5+Math.sin(a)*radius*.25-age*24,2,3);}
  c.globalAlpha=1;
 }
 c.save();
 if(rise>0){c.beginPath();c.rect(-24,-52,48,58);c.clip();c.translate(0,30*(1-q)**2);}
 rect(c,-6+walk*1.5,-7,3,10+walk*2,'#d4d3b5');rect(c,3-walk*1.5,-7,3,10-walk*2,'#d4d3b5');
 r(-6,-17,12,12,'#414d40');r(-4,-17,8,12,'#b5b69b');for(let y=-15;y<-7;y+=3){r(-7,y,14,2,'#d2d2b5');r(-2,y,4,1,'#495a49');}
 r(-7,-28,14,12,'#4f594a');r(-5,-27,10,10,'#dbd9b9');r(-4,-24,3,3,'#2d5e3b');r(1,-24,3,3,'#2d5e3b');r(-4,-24,2,2,'#82ff9c');r(2,-24,2,2,'#82ff9c');r(-2,-19,4,2,'#67725c');
 if(m.hp<m.maxHp&&m.hp>0){rect(c,-9,-33,18,3,'#18241c');rect(c,-8,-32,Math.max(1,Math.round(16*m.hp/m.maxHp)),1,'#78f594');}
 c.scale(side,1);c.save();c.translate(-7,-16+bob);c.rotate(walk*.28);rect(c,-2,0,3,10,'#b5bd9f');c.restore();
 const swing=m.swing>0?Math.sin(Math.PI*Math.max(0,Math.min(1,1-m.swing/.32))):0;
 c.translate(7,-16+bob);c.rotate(-walk*.2-swing*1.65);rect(c,-1,0,3,9,'#b5bd9f');
 c.translate(1,7);rect(c,-1,-16,3,18,'#758e76');rect(c,0,-16,1,15,'#c0cbb8');rect(c,-3,-2,7,2,'#9d9b76');rect(c,-1,0,3,5,'#6c614d');c.restore();c.restore();
}
let crescentSprite;
function getCrescent(){
 if(crescentSprite)return crescentSprite;
 const c=document.createElement('canvas');c.width=32;c.height=38;const x=c.getContext('2d');x.translate(16,19);
 // Open trailing edge, luminous convex edge, stepped tips.
 const rows=[[-16,-10,-5],[-14,-8,0],[-12,-5,4],[-10,-2,7],[-8,0,9],[-6,2,11],[-4,3,12],[-2,4,13],[0,4,13],[2,3,12],[4,2,11],[6,0,9],[8,-2,7],[10,-5,4],[12,-8,0],[14,-10,-5]];
 for(const [y,l,r] of rows){rect(x,l-2,y-1,r-l+4,4,'#244c3c');}
 for(const [y,l,r] of rows){rect(x,l,y,r-l+1,2,'#3fba79');rect(x,Math.max(l,r-3),y,Math.min(4,r-l+1),2,'#9df5b5');if(Math.abs(y)<9)rect(x,r-1,y,1,2,'#e0ffe4');}
 crescentSprite=c;return c;
}
export function drawGhostBolt(c,b){
 c.save();c.translate(Math.round(b.x),Math.round(b.y));c.rotate(b.angle);c.drawImage(getCrescent(),-16,-19);c.restore();
}
