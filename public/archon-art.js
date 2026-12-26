// The Last Archon's two-winged rig. All shape work is done in quantized cached
// frames. Separate phases and cast poses preserve the silhouette at game scale.
const TAU=Math.PI*2,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),smooth=t=>t*t*(3-2*t);
const INK='#17131c',VOID='#2d202c',DARK='#4a3944',STEEL='#76696b',ASH='#a49387',IVORY='#d8c6aa',PALE='#fff0cd',GOLD='#b68b43',BRONZE='#77512f',LIGHT='#f6ca71',FIRE='#f18d41',HOT='#fff2ad';
export const ARCHON_SIZE={w:340,h:242,x:170,y:170};
export function paintArchon(c,form,dir,frame,action,stage,pct,fold=1){
 if(action==='cross')action='beam';
 const corrupted=form===2,mirror=dir>=3&&dir<=5,back=dir>=5,side=dir===0||dir===4,phase=frame/32*TAU;
 const charge=stage==='charge'?smooth(pct):stage==='release'?1-smooth(pct):0,release=stage==='release'?Math.sin(Math.PI*clamp(pct*1.6,0,1)):0,transform=stage==='transform'?Math.sin(Math.PI*pct):0;
 const flare=(action==='wings'||action==='sanctuary'?15:action==='beam'?9:4)*charge+release*9+transform*12;
 const core=corrupted?FIRE:PALE,bodyY=Math.sin(phase)*3-charge*3+release*2,faceX=side?6:dir%2?3:0;
 const P=(pts,col)=>{c.fillStyle=col;c.beginPath();pts.forEach(([x,z],i)=>{x=Math.round(mirror?-x:x);z=Math.round(z+bodyY);i?c.lineTo(x,z):c.moveTo(x,z);});c.closePath();c.fill();};
 const R=(x,z,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(mirror?-x-w:x),Math.round(z+bodyY),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));};
 const L=(a,b,w,col)=>{const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1,x=-dy/d*w/2,z=dx/d*w/2;P([[a[0]+x,a[1]+z],[b[0]+x,b[1]+z],[b[0]-x,b[1]-z],[a[0]-x,a[1]-z]],col);};
 const diamond=(x,z,r,col)=>{P([[x,z-r],[x+r,z],[x,z+r],[x-r,z]],INK);P([[x,z-r+1],[x+r-1,z],[x,z+r-1],[x-r+1,z]],col);R(x-1,z-r+2,2,2,PALE);};
 const plate=(a,b,w,col=IVORY)=>{L(a,b,w+3,INK);L(a,b,w,col);let dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1;L([a[0]-dy/d*w*.25,a[1]+dx/d*w*.25],[b[0]-dy/d*w*.25,b[1]+dx/d*w*.25],2,PALE);L([a[0]+dy/d*w*.27,a[1]-dx/d*w*.27],[b[0]+dy/d*w*.27,b[1]-dx/d*w*.27],2,GOLD);};
 // Two organic swept wings. Each feather has a rounded shoulder, gently
 // tapered tip and asymmetric light/shadow facets. No rigid gold leading rail.
 const plume=(a,b,width,shade,light,torn=false,bend=0)=>{
  const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1,nx=-dy/d,nz=dx/d;
  const q=(t,w)=>[a[0]+dx*t+nx*(w+Math.sin(Math.PI*t)*bend),a[1]+dy*t+nz*(w+Math.sin(Math.PI*t)*bend)];
  const tip=torn?q(.91,0):b;
  P([q(0,-width*.25),q(.25,-width*.78),q(.55,-width*.68),q(.83,-width*.42),tip,q(.88,width*.23),q(.66,width*.72),q(.30,width*.70),q(0,width*.22)],INK);
  P([q(.07,-width*.20),q(.27,-width*.58),q(.57,-width*.48),q(.82,-width*.27),q(torn?.85:.96,0),q(.85,width*.13),q(.65,width*.53),q(.31,width*.51),q(.08,width*.15)],shade);
  P([q(.12,-width*.1),q(.33,-width*.43),q(.63,-width*.29),q(torn?.82:.91,0),q(.57,-width*.02),q(.31,width*.10)],light);
  if(torn){L(q(.61,.4),q(.69,width*.52),1,VOID);R(...q(.78,.1),2,1,FIRE);}
 };
 for(const s of [-1,1]){
  // Wings are offset by a fraction of a beat; a side view foreshortens
  // their far wing rather than giving the body two identical panels.
  const dash=action==='sweepflight',far=side&&s===-1,compress=(far?.58:side?.82:dir%2?.88:1)*(dash?1-.57*fold:1),fly=action==='flight'||dash;
  const lag=phase+s*.28,flap=Math.sin(lag)*(dash?22-15*fold:fly?22:8),burst=action==='wings';
  const spread=(corrupted?5:0)+(burst?-charge*15+release*15:0)+(fly?6:0);
  const lift=(burst?-charge*19+release*15:0)+(dash?-12+21*fold:fly?-12:0),X=(x,z)=>[s*(x+spread*(x/115))*compress,z+flap*(x/115)+lift*(x/115)];
  const tint=corrupted?DARK:IVORY,shade=corrupted?VOID:ASH,highlight=corrupted?STEEL:PALE,light=corrupted?ASH:'#f8e9d0';
  // A sinuous shoulder-to-wrist mantle with a curved leading edge. The
  // outer primary tips sweep upward and outward, not vertically like a fan.
  const root=X(14,-54),elbow=X(37,-76),wrist=X(66,-88),tip=X(111,-112);
  P([root,X(22,-68),X(32,-78),X(45,-83),X(58,-85),X(76,-94),X(92,-105),tip,X(107,-94),X(91,-78),X(74,-52),X(51,-34),X(30,-30),X(19,-39)],INK);
  P([X(17,-54),X(24,-67),X(34,-75),X(46,-80),X(60,-82),X(76,-91),X(92,-102),X(107,-109),X(103,-94),X(89,-78),X(72,-55),X(50,-36),X(31,-33),X(21,-41)],shade);
  // Long outer primaries: each feather has its own direction and curvature.
  // The outer feathers stretch past the wrist while the inner ones point
  // downward toward the body. Their tips make a separated scalloped outline.
  const primaries=[
   [76,-91,126,-117,7.5],[75,-86,132,-98,8.4],[70,-81,131,-79,9.4],
   [65,-77,124,-60,10.2],[59,-73,113,-44,10.4],[53,-69,100,-29,10.6],
   [47,-63,86,-17,10.3],[42,-59,71,-10,9.8],[37,-57,57,-7,9.0],
   [32,-56,43,-9,8.3],[26,-55,30,-16,7.2]
  ];
  for(let i=primaries.length-1;i>=0;i--){
   const [x,z,xx,zz,w]=primaries[i],c=corrupted?(i%3===0?STEEL:i%2?DARK:'#453640'):(i%3===0?'#c0af98':i%2?IVORY:'#e4d3b7');
   plume(X(x,z),X(xx,zz),w*compress,c,corrupted?(i%3===0?ASH:STEEL):light,corrupted&&i%4===1,s*(2+Math.sin(lag+i*.4)*1.4));
  }
  // Secondary feathers lie over the primary roots in two curved shingled
  // rows; their shapes are broad and small, and never form a second wing.
  for(let row=1;row>=0;row--)for(let i=8;i>=0;i--){
   const t=i/8,x=19+68*t,z=-62-36*t*t+row*6,
   ex=x+5+14*t,ez=z+18+row*10-t*6;
   plume(X(x,z),X(ex,ez), (row?5.7:6.5)*compress,corrupted?(i%3?DARK:STEEL):row?IVORY:'#baa78f',corrupted?STEEL:PALE,false,s*1.6);
  }
  // Soft clavicle coverts fill the seam behind the shoulder pauldron.
  for(let i=0;i<5;i++){const x=16+i*5,z=-57-i*4;plume(X(x,z),X(x+8,z+14),6*compress,tint,highlight,false,s);}
  if(corrupted)for(let i=0;i<5;i++){const a=X(50+i*12,-69-i*5),z=a[1]+13+Math.sin(lag+i)*4;R(a[0],z,2,3,FIRE);R(a[0]+1,z+3,1,3,HOT);}
 }
 // Broken elliptical halo, staggered crown segments with gold facets.
 for(let k=0;k<(corrupted?2:1);k++)for(let i=0;i<14;i++){
  if(i===2||i===9||corrupted&&i===6)continue;
  const r=25+k*11+transform*5,angle=i*TAU/14+Math.sin(phase*.5)*.06*(k?1:-1),x=Math.cos(angle)*r,z=-78+Math.sin(angle)*r*.62;
  L([x-3,z],[x+3,z+1],k?3:4,INK);L([x-2,z-1],[x+3,z],2,i%3?GOLD:LIGHT);R(x,z-1,2,1,PALE);
 }
 // Articulated lower armor, opposing hanging sash panels, filigreed clasps.
 for(const s of [-1,1]){const stride=Math.sin(phase+s*.8)*2,k=[s*10,-10+stride],foot=[s*(12+charge*2),12+stride];plate([s*7,-34],k,11,corrupted?STEEL:IVORY);plate(k,foot,9,corrupted?DARK:ASH);P([[foot[0]-7,foot[1]-3],[foot[0]+4,foot[1]-3],[foot[0]+8,foot[1]+4],[foot[0]-7,foot[1]+5]],INK);R(foot[0]-5,foot[1]-1,10,2,GOLD);}
 for(let i=0;i<7;i++){const x=(i-3)*5,sway=Math.sin(phase-i*.55)*4+release*(i-3)*1.5,z=14+(i%3)*6;
  P([[x-4,-34],[x+4,-34],[x+sway+5,z-5],[x+sway+1,z],[x+sway-1,z-6],[x+sway-4,z-2]],INK);
  P([[x-2,-32],[x+2,-32],[x+sway+3,z-6],[x+sway,z-3],[x+sway-2,z-6]],corrupted?(i%2?DARK:VOID):(i%2?IVORY:ASH));L([x,-28],[x+sway,z-8],1,GOLD);
 }
 P([[-23,-60],[-15,-67],[0,-62],[15,-67],[23,-60],[23,-42],[15,-24],[-15,-24],[-23,-42]],INK);
 P([[-20,-59],[-13,-64],[0,-59],[13,-64],[20,-59],[20,-43],[13,-27],[-13,-27],[-20,-43]],corrupted?DARK:IVORY);
 for(let i=0;i<3;i++){const z=-44+i*5,w=17-i*2;P([[-w,z],[0,z+4],[w,z],[w-1,z+4],[0,z+8],[-w+1,z+4]],corrupted?STEEL:ASH);L([-w+1,z+1],[0,z+5],1,PALE);L([0,z+5],[w-1,z+1],1,GOLD);}
 if(!back){
  P([[-16,-59],[-8,-60],[0,-54],[8,-60],[16,-59],[13,-49],[0,-42],[-13,-49]],corrupted?STEEL:PALE);
  P([[-10,-55],[0,-61],[10,-55],[8,-47],[0,-40],[-8,-47]],INK);
  P([[-7,-54],[0,-58],[7,-54],[5,-48],[0,-43],[-5,-48]],GOLD);diamond(0,-51,5,core);
  for(let i=0;i<5;i++){const x=(i-2)*6;R(x,-38,2,3,GOLD);R(x+1,-37,3,1,LIGHT);}
 }else{diamond(0,-53,8,GOLD);L([-15,-60],[15,-32],2,BRONZE);L([15,-60],[-15,-32],2,GOLD);}
 // Cathedral-shaped multi-layer shoulder armor.
 for(const s of [-1,1]){
  P([[s*13,-63],[s*27,-70],[s*38,-61],[s*39,-50],[s*30,-44],[s*18,-50]],INK);
  P([[s*15,-62],[s*26,-67],[s*35,-60],[s*36,-52],[s*29,-47],[s*19,-51]],corrupted?STEEL:IVORY);
  P([[s*17,-61],[s*26,-65],[s*33,-60],[s*26,-56]],PALE);L([s*26,-56],[s*33,-54],3,GOLD);diamond(s*28,-57,3,core);
 }
 // Profile-sensitive mask, crested helm, ornamental brow and chipped face.
 const hx=faceX,z=-77-charge*2;
 P([[hx-14,z+13],[hx-16,z-5],[hx-10,z-16],[hx-4,z-9],[hx,z-18],[hx+5,z-9],[hx+11,z-16],[hx+16,z-3],[hx+14,z+13],[hx+6,z+21],[hx-6,z+21]],INK);
 P([[hx-12,z+12],[hx-13,z-4],[hx-9,z-12],[hx-4,z-6],[hx,z-14],[hx+5,z-6],[hx+10,z-12],[hx+13,z-2],[hx+12,z+12],[hx+5,z+18],[hx-5,z+18]],corrupted?ASH:IVORY);
 P([[hx-9,z-3],[hx,z-9],[hx+10,z-3],[hx+8,z+1],[hx,z-2],[hx-8,z+1]],GOLD);diamond(hx,z-6,3,core);
 if(!back){P([[hx-10,z+2],[hx+10,z+2],[hx+8,z+10],[hx+3,z+15],[hx-4,z+15],[hx-8,z+10]],VOID);R(hx-8,z+5,6,2,core);if(!side)R(hx+2,z+5,6,2,core);P([[hx,z+2],[hx+4,z+10],[hx,z+12],[hx-3,z+10]],PALE);R(hx-4,z+14,8,1,GOLD);}
 else{L([hx,z-11],[hx,z+17],3,GOLD);R(hx-5,z+5,10,2,ASH);}
 // Offhand extends for prayer/judgment and wing burst. Sword arm raises,
 // thrusts and cuts across the body on release; separate elbow and wrist.
 const off=(action==='judgment'||action==='swords'||action==='sanctuary'||action==='beam')?charge:charge*.25;
 const elbowL=[-33-off*7,-43-off*11],handL=[-40-off*10,-29-off*29];
 plate([-25,-54],elbowL,10,corrupted?STEEL:IVORY);plate(elbowL,handL,8,corrupted?STEEL:ASH);diamond(handL[0],handL[1],5,GOLD);
 if(off>.2){diamond(handL[0],handL[1]-8-off*4,3+off*4,PALE);for(let i=0;i<4;i++){const a=i*TAU/4+phase;R(handL[0]+Math.cos(a)*10,handL[1]-8+Math.sin(a)*7,2,2,LIGHT);}}
 const snap=stage==='charge'?smooth(clamp((pct-.8)/.2,0,1)):stage==='release'?1:0,follow=stage==='release'?1-smooth(pct):1;
 const swing=action==='sweepflight'?.35-.97*fold+Math.sin(phase)*.12*(1-fold):action==='flight'?.35+Math.sin(phase)*.12:action==='blade'?(-1.8*charge*(1-snap)+1.6*snap)*follow:action==='beam'?-1.05*charge:action==='sanctuary'?-1.2*charge:-.35*charge;
 const elbowR=[26+Math.cos(.8+swing*.55)*17,-54+Math.sin(.8+swing*.55)*17],hand=[elbowR[0]+Math.cos(.8+swing)*12,elbowR[1]+Math.sin(.8+swing)*12];
 plate([24,-54],elbowR,11,corrupted?STEEL:IVORY);plate(elbowR,hand,9,corrupted?STEEL:ASH);diamond(hand[0],hand[1],5,GOLD);
 const swordAngle=-.55+swing*1.18,dx=Math.cos(swordAngle),dy=Math.sin(swordAngle),nx=-dy,ny=dx,S=(a,b)=>[hand[0]+dx*a+nx*b,hand[1]+dy*a+ny*b];
 const blade=(pts,col)=>P(pts.map(([a,b])=>S(a,b)),col);
 blade([[-10,-4],[4,-6],[9,-5],[42,-6],[60,0],[42,6],[9,5],[4,6],[-10,4]],INK);
 blade([[6,-3],[42,-4],[56,0],[42,4],[6,3]],GOLD);blade([[8,-1],[42,-2],[55,0],[42,2],[8,1]],core);
 blade([[-4,-12],[3,-14],[9,-9],[4,0],[9,9],[3,14],[-4,12],[-1,0]],INK);blade([[-2,-10],[3,-11],[6,-8],[2,0],[6,8],[3,11],[-2,10],[1,0]],GOLD);
 diamond(...S(3,0),4,LIGHT);L(S(-10,0),S(-16,0),5,BRONZE);diamond(...S(-17,0),4,GOLD);
 if(corrupted){
  for(let i=0;i<7;i++){const x=(i%2?1:-1)*(4+i*2),z=-55+i*3;L([x,z],[x+3,z+3],2,VOID);L([x+3,z+3],[x+1,z+6],1,FIRE);}
  for(let i=0;i<6;i++){const a=phase+i*1.7,x=Math.cos(a)*(16+i*2),zz=-47+Math.sin(a)*16-i*2;R(x,zz,2+i%2,2,i%2?HOT:FIRE);}
 }
 if(transform){for(let i=0;i<12;i++){const a=i*TAU/12+phase,rr=22+transform*40;diamond(Math.cos(a)*rr,-50+Math.sin(a)*rr,2+i%2,i%2?PALE:FIRE);}}
}
