// Hellfire Rift uses deterministic, bounded geometry in combat and previews.
// No per-frame random numbers, gradients, image allocations or blur.
const TAU=Math.PI*2,clamp=v=>Math.max(0,Math.min(1,v));
const rand=i=>{const v=Math.sin(i*127.1+311.7)*43758.5453;return v-Math.floor(v);};
function poly(c,pts,color){c.fillStyle=color;c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);c.closePath();c.fill();}
function band(c,n,reach,width,factor,color,offset=0){
 const node=(i,side)=>{const x=reach*i/n,k=Math.floor(x/14),center=(rand(k+12)-.5)*width*.4,edge=(.62+rand(k+72+side*13)*.35)*width*factor;return [x,center+side*edge+offset];};
 c.fillStyle=color;c.beginPath();c.moveTo(...node(0,-1));
 for(let i=1;i<=n;i++)c.lineTo(...node(i,-1));
 for(let i=n;i>=0;i--)c.lineTo(...node(i,1));
 c.closePath();c.fill();
}
export function drawRiftCharge(c,g,quality=2){
 const cast=g.riftCast;if(!cast||cast.hit||cast.t<0||cast.t>=.32)return;
 const p=g.player,q=clamp(cast.t/.32),pull=1-q;
 for(const angle of cast.angles||[cast.angle]){
 c.save();c.translate(p.x,p.y);c.rotate(angle);
 // Converging embers and slanted scorching strokes, not a magical circle.
 c.globalAlpha=.35+q*.65;
 const n=Math.max(3,Math.ceil((quality===2?12:7)/(cast.angles?.length||1)));
 for(let i=0;i<n;i++){
  const a=i*TAU/n+.6+q*1.4,dist=13+pull*(35+rand(i)*25),x=20+Math.cos(a)*dist,y=Math.sin(a)*dist*.68;
  c.fillStyle=i%2?'#ff6a24':'#fff0a1';c.fillRect(x-2,y-2,3+q*2,3);
 }
 poly(c,[[7,-3],[32,-9*q-3],[42,0],[32,9*q+3],[7,3]],'#ff762a66');
 poly(c,[[18,-2],[35,-3],[42,0],[35,3],[18,2]],'#ffd579');
 c.restore();
 }
}
function reachOf(w){return w.length*clamp(w.t/.48);}
// The expanded bounds include foreground eruption columns and sparks.
function riftVisible(w,bounds){
 if(!bounds)return true;
 const reach=reachOf(w),ex=w.x+Math.cos(w.angle)*reach,ey=w.y+Math.sin(w.angle)*reach,m=w.width+100;
 return Math.max(w.x,ex)+m>=bounds.minX&&Math.min(w.x,ex)-m<=bounds.maxX&&Math.max(w.y,ey)+m>=bounds.minY&&Math.min(w.y,ey)-m<=bounds.maxY;
}
export function drawRiftWaves(c,g,quality=2,bounds){
 for(const w of g.riftWaves||[]){
  if(w.t<0||w.t>=4.5||!riftVisible(w,bounds))continue;
  const reach=reachOf(w);if(reach<=0)continue;
  const fade=clamp((4.5-w.t)/.5),n=Math.max(1,Math.min(quality===2?30:18,Math.ceil(reach/20))),wide=w.width;
  c.save();c.translate(w.x,w.y);c.rotate(w.angle);c.globalAlpha=fade;
  // Fractured crust, deep black chasm, lava bed, flowing bright interior.
  band(c,n,reach,wide,1.08,'#441916a0');
  band(c,n,reach,wide,.90,'#6e3020');
  band(c,n,reach,wide,.70,'#1c1318');
  band(c,n,reach,wide,.53,'#9d3020');
  band(c,n,reach,wide,.34,'#e9571d');
  band(c,n,reach,wide,.15,'#ffb43c');
  // Broken angular rock plates and branches, fixed to world-space along the path.
  const nRocks=Math.min(quality===2?22:11,Math.ceil(reach/23));
  for(let i=0;i<nRocks;i++){
   const x=(i+.35)*reach/nRocks,y=(rand(i+12)-.5)*wide*.22,side=i%2?1:-1,l=Math.min(reach-x,10+rand(i+10)*19),d=wide*(.42+rand(i+4)*.35);
   c.strokeStyle='#fd7725';c.lineWidth=2;c.beginPath();c.moveTo(x,y);c.lineTo(x+l*.35,y+side*d*.5);c.lineTo(x+l,y+side*d);c.stroke();
   poly(c,[[x-5,y+side*d*.7],[x+l*.35,y+side*d],[x+l,y+side*d*.82],[x+l*.25,y+side*d*.32]],i%3?'#35252a':'#4b322f');
   c.strokeStyle='#a4734e';c.lineWidth=1;c.beginPath();c.moveTo(x-5,y+side*d*.7);c.lineTo(x+l*.35,y+side*d);c.stroke();
  }
  const nEmbers=Math.min(quality===2?28:14,Math.ceil(reach/11));
  for(let i=0;i<nEmbers;i++){
   const x=(i+.5)*reach/nEmbers,y=(rand(i+91)-.5)*wide*.44,phase=(w.t*.85+rand(i+51))%1;
   c.globalAlpha=fade*(.35+.65*Math.sin(phase*Math.PI));c.fillStyle=i%3===0?'#fff0a1':'#ff7c24';c.fillRect(x-3,y,3+rand(i+6)*7,2+rand(i+19)*3);
  }
  c.restore();
 }
}
export function drawRiftEruptions(c,g,quality=2,bounds){
 for(const w of g.riftWaves||[]){
  if(w.t<0||w.t>=4.5||!riftVisible(w,bounds))continue;
  const reach=reachOf(w),wide=w.width,fade=clamp((4.5-w.t)/.5);
  c.save();c.translate(w.x,w.y);c.rotate(w.angle);
  // Initial radial debris blast from the sword's impact, not a flat ring.
  const blast=clamp(w.t/.38);
  if(blast<1){
   c.globalAlpha=(1-blast)*.8;
   const n=quality===2?14:8;
   for(let i=0;i<n;i++){
    const a=i*TAU/n+.17,d=(1-(1-blast)**2)*(wide*.9+rand(i)*20),x=Math.cos(a)*d,y=Math.sin(a)*d*.7;
    poly(c,[[x-5,y],[x-2,y-5],[x+5,y-3],[x+9,y+4],[x-3,y+3]],i%3===0?'#ffc168':'#765044');
   }
   if(blast<.32){c.globalAlpha=1-blast/.32;poly(c,[[0,-wide*.46],[13,-8],[wide*.95,0],[13,8],[0,wide*.46],[-9,7],[-wide*.5,0],[-9,-7]],'#fff2b8');}
  }
  // Each location erupts as the gameplay front reaches it. Foreground towers
  // are separate from the ground layer and collapse into hot embers.
  const count=Math.max(3,Math.min(quality===2?14:8,Math.ceil(w.length/42)));
  for(let i=0;i<count;i++){
   const x=(i+.45)*w.length/count;
   if(x>reach)continue;
   const local=w.t-.48*x/w.length;
   const eruption=clamp(local/.62),envelope=local>=0&&local<.62?Math.sin(Math.PI*eruption)**.7:0;
   // Lower-frequency, short, small eruptions on the molten trail as it burns.
   const pulse=local>.62?Math.max(0,1-Math.abs(((local-.62+rand(i)*.28)%.8)-.18)/.18)*.22:0;
   const height=(wide*.95+16+rand(i+2)*20)*(envelope+pulse),half=Math.max(5,Math.min(22,wide*.32))*(.45+.55*envelope);
   if(height>1){
    const y=(rand(i+11)-.5)*wide*.35,lean=(rand(i+37)-.5)*12;
    c.globalAlpha=fade*Math.min(1,.7+envelope*.3);
    c.save();c.translate(x,y);c.rotate(-w.angle);
    poly(c,[[-half,4],[-half*.7,-height*.42],[lean,-height],[half*.55,-height*.65],[half,3]],'#b92b18');
    poly(c,[[-half*.65,2],[-half*.35,-height*.53],[lean*.9,-height*.87],[half*.4,-height*.4],[half*.65,2]],'#ff6921');
    poly(c,[[-half*.34,1],[lean*.7,-height*.68],[half*.32,1]],'#ffe487');
    if(envelope>.12){
     const particles=quality===2?4:2;
     for(let j=0;j<particles;j++){
      const q=clamp((local-j*.035)/.54),px=(rand(i*13+j+20)-.5)*wide*1.4*q,py=-(height*.55+24)*Math.sin(q*Math.PI);
      c.fillStyle=j%2?'#ff9d34':'#ffdf82';c.fillRect(px,py,3+j%2,3+j%2);
     }
    }
    c.restore();
   }
  }
  c.restore();
 }
}
