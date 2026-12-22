// Distinct demon, celestial and boss silhouettes — procedural placeholder actors.
// These are compatible with the future rendered atlas pipeline.
const TWO_PI=Math.PI*2;
const path=(c,pts,fill,stroke,width=1)=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}};
function demon(c,r,t,elite){
 const s=r/15; c.scale(s,s);
 c.fillStyle='#08070866';c.beginPath();c.ellipse(0,10,18,7,0,0,TWO_PI);c.fill();
 const breathe=Math.sin(t*3)*1.5;
 // Horns, armored shoulders and exposed infernal core.
 path(c,[[-7,-10],[-13,-25],[-18,-29],[-13,-17],[-12,-7]],'#a69881','#42332d',1);
 path(c,[[7,-10],[13,-25],[18,-29],[13,-17],[12,-7]],'#a69881','#42332d',1);
 path(c,[[-10,0],[-16,8],[-12,14],[-5,9]],'#40282a','#9b5d4e',1);
 path(c,[[10,0],[16,8],[12,14],[5,9]],'#40282a','#9b5d4e',1);
 path(c,[[-13,-10],[-4,-15],[6,-14],[14,-8],[11,7],[2,12],[-8,9]],elite?'#6d4640':'#513338','#ad7155',1.4);
 path(c,[[-10,-11],[-14,-4],[-5,0],[-2,-9]],'#292229','#866255');
 path(c,[[10,-11],[14,-4],[5,0],[2,-9]],'#292229','#866255');
 c.save();c.shadowColor=elite?'#ffc389':'#e66d42';c.shadowBlur=elite?13:8;
 c.fillStyle=elite?'#ffd9a0':'#e07a50';c.beginPath();c.ellipse(0,-2,3.5+breathe*.2,6,0,0,TWO_PI);c.fill();c.restore();
 c.fillStyle='#24191b';c.beginPath();c.ellipse(0,-13,7,5,0,0,TWO_PI);c.fill();
 c.fillStyle='#f0aa78';c.fillRect(-5,-14,3,1.5);c.fillRect(2,-14,3,1.5);
}
function angel(c,r,t,elite){
 const s=r/15;c.scale(s,s);
 c.fillStyle='#0008';c.beginPath();c.ellipse(0,11,17,6,0,0,TWO_PI);c.fill();
 const flutter=Math.sin(t*4)*2;
 path(c,[[-5,-5],[-19,-22-flutter],[-16,-4],[-26,2],[-11,3]],'#a4a49b','#e6cfad',1);
 path(c,[[5,-5],[19,-22-flutter],[16,-4],[26,2],[11,3]],'#a4a49b','#e6cfad',1);
 path(c,[[-8,1],[-13,13],[-5,11],[0,4]],'#77736b','#cec6aa');
 path(c,[[8,1],[13,13],[5,11],[0,4]],'#77736b','#cec6aa');
 path(c,[[-10,-12],[-2,-16],[9,-12],[11,4],[0,11],[-11,3]],elite?'#e7d8b2':'#bfb8a6','#897b67',1.2);
 path(c,[[-6,-12],[0,-4],[6,-12]],'#f5ecd4','#bca47b');
 c.fillStyle='#2c343b';c.beginPath();c.ellipse(0,-14,5.5,6,0,0,TWO_PI);c.fill();
 c.save();c.shadowBlur=8;c.shadowColor='#ffe9a7';c.strokeStyle='#f8e5b4';c.lineWidth=2;
 c.beginPath();c.ellipse(0,-23,9,3,0,0,TWO_PI);c.stroke();c.restore();
 c.fillStyle='#edcc90';c.fillRect(-4,-15,8,1.7);
}
function boss(c,r,t){
 c.scale(r/34,r/34);
 const pulse=Math.sin(t*2.3)*2;
 c.fillStyle='#09070b88';c.beginPath();c.ellipse(0,21,48,17,0,0,TWO_PI);c.fill();
 // Fallen infernal executioner silhouette with long horns, cape and axe.
 path(c,[[-22,-16],[-29,-42],[-42,-52],[-32,-27],[-24,0]],'#665a59','#d2a982',2);
 path(c,[[22,-16],[29,-42],[42,-52],[32,-27],[24,0]],'#665a59','#d2a982',2);
 path(c,[[-18,-5],[-34,30],[-8,21],[0,37],[18,19],[35,29],[20,-5]],'#49202a','#a44f3c',2);
 path(c,[[-28,-14],[-12,-28],[15,-28],[30,-12],[27,12],[10,26],[-14,23],[-28,10]],'#342b2c','#bf9470',2);
 for(const a of [-1,1]){
  path(c,[[a*17,-20],[a*32,-16],[a*30,1],[a*16,0]],'#70615b','#d7b889',1.3);
 }
 c.save();c.shadowBlur=22;c.shadowColor='#fb6339';c.fillStyle='#df663f';c.beginPath();c.arc(0,-9,6+pulse*.25,0,TWO_PI);c.fill();c.restore();
 c.fillStyle='#171518';c.beginPath();c.ellipse(0,-29,14,11,0,0,TWO_PI);c.fill();
 c.fillStyle='#ffb689';c.fillRect(-9,-31,6,2);c.fillRect(3,-31,6,2);
 // Great axe held above torso.
 c.save();c.rotate(Math.sin(t*1.7)*.08);
 c.strokeStyle='#c1a076';c.lineWidth=4;c.beginPath();c.moveTo(28,21);c.lineTo(44,-49);c.stroke();
 path(c,[[39,-48],[48,-63],[62,-53],[59,-30],[44,-37]],'#a1a0a0','#f1c48e',2);c.restore();
}
export function drawEnemy(c,e,time){
 c.save();c.translate(e.x,e.y);
 const t=time+e.spin*.4;
 if(e.boss)boss(c,e.r,t);
 else if(e.kind==='celestial')angel(c,e.r,t,e.elite);
 else demon(c,e.r,t,e.elite);
 if(e.flash>0){c.globalCompositeOperation='screen';c.globalAlpha=Math.min(.8,e.flash*6);c.fillStyle='#fff2da';c.beginPath();c.ellipse(0,-e.r*.35,e.r*.8,e.r*1.1,0,0,TWO_PI);c.fill();}
 c.restore();
 if(e.boss||e.elite){
  const y=e.y-e.r-20,w=e.r*2.25;
  c.fillStyle='#140f11eb';c.fillRect(e.x-w/2-2,y-2,w+4,7);
  c.fillStyle=e.boss?'#e17b51':e.kind==='celestial'?'#e2c993':'#bd7654';
  c.fillRect(e.x-w/2,y,w*Math.max(0,e.hp/e.maxHp),3);
 }
}
