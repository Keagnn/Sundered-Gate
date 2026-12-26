// Original cached pixel art: cracked earth, articulated bone fingers and fog.
// Fixed frame count and hand count keep late-run costs independent of enemy count.
import {GRASP} from './grasp-of-the-dead.js';
const TAU=Math.PI*2,clamp=v=>Math.max(0,Math.min(1,v)),cache=new Map();
const ease=q=>1-(1-clamp(q))**3;
const palms=[[-.54,-.31,.94,-.12],[.46,-.23,.86,.19],[-.08,.10,1.17,.05],[-.66,.29,.74,.20],[.65,.32,.83,-.18],[-.21,-.66,.77,-.24],[.37,.65,.92,.19],[-.40,.57,.82,.14],[.71,-.55,.72,-.14]];
function poly(c,p,color){c.fillStyle=color;c.beginPath();for(let i=0;i<p.length;i++){const [x,y]=p[i];if(i)c.lineTo(Math.round(x),Math.round(y));else c.moveTo(Math.round(x),Math.round(y));}c.closePath();c.fill();}
function line(c,p,color,w=1){c.strokeStyle=color;c.lineWidth=w;c.beginPath();for(let i=0;i<p.length;i++){const [x,y]=p[i];if(i)c.lineTo(Math.round(x),Math.round(y));else c.moveTo(Math.round(x),Math.round(y));}c.stroke();}
function pt(r,a){return [Math.cos(a)*r,Math.sin(a)*r];}
function rect(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
function bone(c,x1,y1,x2,y2,w){
 line(c,[[x1,y1],[x2,y2]],'#223f35',w+3);
 line(c,[[x1,y1],[x2,y2]],'#8c9b78',w);
 line(c,[[x1-1,y1],[x2-1,y2]],'#e0e9bb',Math.max(1,w*.42));
 rect(c,x2-1,y2-1,3,3,'#b1c18e');
}
function hand(c,close){
 // Five individually articulated fingers, separate knuckles, palm, paired
 // forearm bones and green spectral light in the spaces between joints.
 c.save();
 poly(c,[[-8,0],[-13,-13],[-10,-25],[5,-33],[13,-16],[8,0]],'#112d24b0');
 bone(c,-5,3,-7,-19,5);bone(c,5,3,4,-19,5);
 poly(c,[[-9,-19],[-12,-30],[-8,-36],[8,-38],[13,-28],[9,-19],[4,-15],[-4,-15]],'#1c4030');
 poly(c,[[-8,-20],[-10,-29],[-6,-35],[7,-36],[10,-28],[7,-20],[3,-18],[-4,-18]],'#8eaa84');
 for(let i=0;i<4;i++){
  const x=-7+i*4.7,len=[12,18,20,15][i],splay=(i-1.5)*(3-2*close),j1x=x+splay,j1y=-36-len*.46+close*4,j2x=j1x+(i-1.5)*1.1*(1-close),j2y=-36-len+close*(len*.70),tipx=j2x+(i-1.5)*.6,tipy=j2y-4+close*8;
  bone(c,x,-30,j1x,j1y,4);bone(c,j1x,j1y,j2x,j2y,3);bone(c,j2x,j2y,tipx,tipy,2);
  rect(c,x-1,-34,2,8,'#d2e0ac');
 }
 bone(c,-9,-25,-17+close*4,-30-close*2,4);bone(c,-17+close*4,-30-close*2,-20+close*10,-36+close*6,3);
 line(c,[[-4,-20],[-7,-29],[-4,-34]],'#e2ecc6',2);line(c,[[4,-20],[6,-30]],'#c6e0a1',2);
 rect(c,-1,-26,2,3,'#8af4a0');rect(c,0,-17,2,2,'#7cf2a7');
 c.restore();
}
function paint(c,kind,q){
 if(kind==='ground'){
  // Jagged dark earth plates cut by luminous, branching emerald fissures.
  const edge=Array.from({length:28},(_,i)=>pt(56+(i*7%8),i*TAU/28));
  poly(c,edge,'#122d22a8');
  for(let i=0;i<13;i++){
   const a=i*TAU/13,rr=50+i%4*3,off=.12*Math.sin(i*2.2);
   const pts=[pt(5,a),pt(23,a+off),pt(36,a-.06),pt(rr,a+.04)];
   poly(c,[pt(12,a-.23),pt(31,a-.28),pt(rr,a-.09),pt(rr-4,a+.13),pt(31,a+.16)],i%2?'#294536a9':'#193b2dad');
   line(c,pts,'#0b1f17',6);line(c,pts,'#247a49',4);line(c,pts,'#7be4a2',1.5);
   line(c,[pt(23,a+off),pt(32,a+.20),pt(40,a+.29)],'#56ba70',1);
   const [x,y]=pt(46+i%5,a+.13);poly(c,[[x-4,y],[x-2,y-3],[x+3,y-2],[x+5,y+2],[x,y+3]],'#425745');
  }
  for(let i=0;i<18;i++){const a=i*2.39996,r=17+(i*11)%41,[x,y]=pt(r,a);rect(c,x,y,2+i%2,2,i%4?'#438665':'#aff8b4');}
 }else if(kind==='hand'){
  hand(c,q);
 }else if(kind==='bind'){
  // Small ankle-length grip, readable against large crowds.
  for(const side of [-1,1]){
   poly(c,[[side*11,4],[side*17,0],[side*16,-7],[side*11,-1],[side*6,2]],'#214f36');
   bone(c,side*11,4,side*14,-3,3);bone(c,side*14,-3,side*9,-8,2);
   for(let j=0;j<3;j++)bone(c,side*(9+j*2),-3,side*(6+j*2),-7,2);
  }
  line(c,[[-15,4],[-8,7],[8,7],[15,4]],'#77e9a0',2);
 }else if(kind==='debris'){
  for(let i=0;i<12;i++){
   const a=i*2.39996,d=6+(i%4)*5,[x,y]=pt(d,a);
   poly(c,[[x-3,y-2],[x+3,y-3],[x+5,y+1],[x,y+4]],i%3?'#506a4d':'#9cb98b');
  }
 }
}
const specs={ground:[132,132,66,66,1],hand:[52,76,26,65,12],bind:[42,32,21,16,1],debris:[56,56,28,28,1]};
function sprite(c,kind,q=0){
 const [w,h,x,y,n]=specs[kind],i=Math.min(n-1,Math.round(clamp(q)*(n-1))),key=kind+':'+i;let image=cache.get(key);
 if(!image){try{const s=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas');s.width=w;s.height=h;const sc=s.getContext('2d');if(sc){sc.translate(x,y);paint(sc,kind,n===1?0:i/(n-1));image=s;cache.set(key,s);}}catch{}}
 if(image)c.drawImage(image,-x,-y);else paint(c,kind,n===1?0:i/(n-1));
}
export function drawGraspGround(c,a){
 if(!a||a.t<0||a.t>=GRASP.windup+a.duration+GRASP.release)return;
 const q=clamp(a.t/GRASP.windup),fade=1-clamp((a.t-GRASP.windup-a.duration)/GRASP.release);
 c.save();c.translate(a.x,a.y);const s=a.r/64;c.scale(s,s);c.globalAlpha=fade*(.27+.73*ease(q));sprite(c,'ground');
 // The flash travels along the actual fissures rather than an overlay ring.
 if(q<1){c.globalAlpha=(1-q)*.30;c.scale(.25+.75*q,.25+.75*q);sprite(c,'ground');}
 c.restore();
}
export function drawGraspHands(c,a,quality=2){
 if(!a||a.t<0||a.t>=GRASP.windup+a.duration+GRASP.release)return;
 const age=a.t,collapse=clamp((age-GRASP.windup-a.duration)/GRASP.release),fade=1-collapse;
 c.save();c.translate(a.x,a.y);
 const count=quality===0?6:palms.length;
 for(let i=0;i<count;i++){
  const [dx,dy,size,tilt]=palms[i],delay=i*.024,rising=ease((age-.10-delay)/.30);
  if(rising<=0)continue;
  const x=dx*a.r,y=dy*a.r,scale=size*(.85+.15*Math.min(1.8,a.r/90)),rise=rising*(1-collapse*.84);
  const grab=clamp((age-GRASP.windup-delay*.25)/.16),flex=clamp(grab*(.87+.10*Math.sin(age*7+i))*(1-collapse));
  c.save();c.translate(x,y+5*collapse);c.rotate(tilt+.08*Math.sin(age*5+i)*(1-collapse));c.scale(i%2?-scale:scale,scale*rise);
  c.globalAlpha=fade*Math.min(1,rising*2.7);sprite(c,'hand',flex);c.restore();
  if(age<.65||collapse>0){c.save();c.translate(x,y);const debris=.45+.45*Math.min(1,age/.55)+collapse*.5;c.scale(debris,debris);c.globalAlpha=fade*(age<.65?1-age/.65:collapse)*.75;sprite(c,'debris');c.restore();}
 }
 // Tiny drifting emerald wisps, deterministic and bounded.
 for(let i=0;i<16;i++){
  const a0=i*2.39996,r=a.r*(.18+(i%7)*.10),phase=(age*1.4+i*.17)%1,x=Math.cos(a0+age*.08)*r,y=Math.sin(a0)*r-phase*28;
  c.globalAlpha=fade*Math.min(1,age*4)*Math.sin(phase*Math.PI)*.7;rect(c,x,y,i%3?2:3,i%3?3:5,i%4?'#62d98d':'#d6ffd5');
 }
 c.restore();
}
export function drawGraspBind(c,e,time){
 if(e.hp<=0||e.airborne||e.boss||e.miniBoss||e.guardian||!(e.graspRootUntil>time))return;
 const remaining=e.graspRootUntil-time,age=Math.max(0,(e.graspRootDuration||GRASP.duration)-remaining),scale=Math.max(.65,Math.min(1.7,e.r/14));
 c.save();c.translate(e.x,e.y+e.r*.23);c.scale(scale,scale*(.68+.32*ease(age/.13)));
 c.globalAlpha=Math.min(1,remaining/.15)*.94;sprite(c,'bind');c.restore();
}
