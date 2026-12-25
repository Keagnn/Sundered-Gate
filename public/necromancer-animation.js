// Pixel art, drawn without image assets. Coordinates are relative to the hero's feet.
function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);}
export function drawNecromancer(c,p,g={},img,time=0){
 c.save();c.translate(Math.round(p.x),Math.round(p.y));
 const back=Math.sin(p.turn)<-.5,side=Math.cos(p.turn)<-.35?-1:1,walk=p.moving?Math.sin((p.gaitPhase??time*2)*Math.PI*2)*3:0;
 const cast=g.attackState?Math.sin(Math.min(1,g.attackState.t/g.attackState.duration)*Math.PI)*7:0;
 const r=(x,y,w,h,col)=>rect(c,x,y+walk*.3,w,h,col);
 c.globalAlpha=.3;r(-15,3,30,5,'#000');c.globalAlpha=1;
 r(-11,-4+walk,8,9,'#101618');r(3,-4-walk,8,9,'#101618');
 // Torn charcoal mantle, bone pauldrons and a tall split hood, not a wizard hat.
 r(-14,-31,28,29,'#10191b');r(-12,-29,24,26,'#273337');r(-9,-27,18,26,'#17272a');
 r(-16,-24,6,21,'#172528');r(10,-24,6,21,'#172528');r(-10,-1,4,4,'#172528');r(6,-2,4,5,'#172528');
 r(-17,-30,8,6,'#8b8d77');r(9,-30,8,6,'#8b8d77');r(-15,-29,4,4,'#c7c4a4');r(11,-29,4,4,'#c7c4a4');
 r(-9,-25,18,3,'#54746a');r(-7,-21,14,2,'#35534a');r(-3,-25,6,6,'#70d5a0');r(-1,-24,2,3,'#caffd8');
 r(-11,-44,22,16,'#111c20');r(-8,-48,16,5,'#27373a');r(-12,-42,24,9,'#263639');r(-9,-40,18,13,'#11191c');
 if(!back){r(-6,-39,12,10,'#b1b298');r(-5,-37,4,3,'#203d2d');r(1,-37,4,3,'#203d2d');r(-5,-37,3,2,'#77ff9c');r(2,-37,3,2,'#77ff9c');r(-2,-33,4,3,'#23352d');r(-4,-29,8,2,'#757b66');}
 else{r(-8,-42,16,14,'#27373a');r(-2,-41,4,13,'#3b4d4d');}
 // Bone sceptre: crooked black shaft and captive green spirit.
 c.scale(side,1);r(14,-32-cast,5,34,'#101818');r(16,-32-cast,2,32,'#7e7963');
 r(11,-42-cast,15,12,'#263c31');r(13,-44-cast,11,4,'#b5ad91');r(10,-40-cast,4,8,'#a49e86');r(23,-40-cast,4,8,'#a49e86');r(15,-41-cast,7,8,'#44bc77');r(17,-39-cast,3,4,'#d3ffbf');r(13,-22-cast,7,5,'#b5ad91');
 c.restore();
}
export function drawSkeleton(c,m){
 c.save();c.translate(Math.round(m.x),Math.round(m.y));const side=Math.cos(m.facing||0)<0?-1:1,walk=m.moving?Math.sin(m.clock*10)*3:0;
 const r=(x,y,w,h,color)=>rect(c,x,y,w,h,color);
 c.globalAlpha=.22;r(-9,3,18,4,'#000');c.globalAlpha=1;
 r(-6,-17,12,12,'#414d40');r(-4,-17,8,12,'#b5b69b');for(let y=-15;y<-7;y+=3){r(-7,y,14,2,'#d2d2b5');r(-2,y,4,1,'#495a49');}
 r(-5,-7,3,10+walk,'#d4d3b5');r(2,-7,3,10-walk,'#d4d3b5');r(-9,-16,3,10,'#b5bd9f');r(6,-16,3,10,'#b5bd9f');
 r(-7,-28,14,12,'#4f594a');r(-5,-27,10,10,'#dbd9b9');r(-4,-24,3,3,'#2d5e3b');r(1,-24,3,3,'#2d5e3b');r(-4,-24,2,2,'#82ff9c');r(2,-24,2,2,'#82ff9c');r(-2,-19,4,2,'#67725c');
 c.scale(side,1);const swing=m.swing>0?Math.round(8*Math.sin(m.swing*10)):0;r(8,-20+swing,3,16,'#758e76');r(6,-7+swing,7,2,'#9d9b76');r(8,-6+swing,3,5,'#6c614d');c.restore();
}
export function drawGhostBolt(c,b){
 c.save();c.translate(Math.round(b.x),Math.round(b.y));c.rotate(b.angle);
 rect(c,-20,-2,10,4,'#235746');rect(c,-14,-4,10,8,'#367b5c');rect(c,-8,-6,12,12,'#4fc48a');rect(c,-5,-4,10,8,'#92f4ab');rect(c,0,-2,6,4,'#e4ffe4');c.restore();
}
