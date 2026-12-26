// Original Ashen Wastes pixel rigs. All articulation is sampled into the
// shared bounded sprite cache; no procedural per-entity work after cache hit.
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=v=>v*v*(3-2*v);
const INK='#18141c',DARK='#332934',IRON='#55474d',MID='#86736b',BONE='#d4c4a9',PALE='#eddec0',GOLD='#b48a43',BRONZE='#79552d',LIGHT='#f4cc77',WHITE='#fff2c7';
export const expansionCanvas=kind=>kind==='bellkeeper'?{w:220,h:190,x:110,y:132}:{w:128,h:120,x:64,y:88};
export function paintExpansion(c,kind,dir,pose,frame){
 const enraged=pose.endsWith('-enraged');pose=pose.replace('-enraged','');
 const bell=kind==='bellkeeper',oracle=kind==='shattered_oracle',mirror=dir===3||dir===4||dir===5,back=dir>=5,side=dir===0||dir===4,
  attacking=pose.startsWith('attack'),type=pose.split(':')[1]||'sweep',phase=frame/32*TAU;
 const wind=bell?.59:oracle?.63:.53,u=attacking?frame/(bell?47:31):0,
  q=attacking?ease(clamp(u/wind,0,1)):0,release=attacking?clamp((u-wind)/(1-wind),0,1):0,
  charge=q*(1-ease(release)),impact=attacking?Math.sin(Math.PI*clamp(release*2.2,0,1)):0;
 const gait=pose==='walk'?1:0,step=Math.sin(phase)*gait,hover=oracle?Math.sin(phase)*3:0,
  y=hover-Math.abs(step)*2.2+(pose==='hurt'?2:0)+impact*2;
 const lean=side?4:dir%2?2:0;
 const R=(x,z,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(mirror?-x-w:x),Math.round(z+y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));};
 const P=(pts,col)=>{c.fillStyle=col;c.beginPath();for(let i=0;i<pts.length;i++){let [x,z]=pts[i];x=Math.round(mirror?-x:x);z=Math.round(z+y);i?c.lineTo(x,z):c.moveTo(x,z);}c.closePath();c.fill();};
 const line=(a,b,width,col)=>{const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1,xx=-dy/d*width/2,yy=dx/d*width/2;P([[a[0]+xx,a[1]+yy],[b[0]+xx,b[1]+yy],[b[0]-xx,b[1]-yy],[a[0]-xx,a[1]-yy]],col);};
 const gem=(x,z,r,col)=>{P([[x,z-r],[x+r,z],[x,z+r],[x-r,z]],INK);P([[x,z-r+1],[x+r-1,z],[x,z+r-1],[x-r+1,z]],col);R(x-1,z-r+2,2,2,WHITE);};
 const armor=(a,b,w)=>{line(a,b,w+3,INK);line(a,b,w,IRON);const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1;line([a[0]-dy/d*w*.25,a[1]+dx/d*w*.25],[b[0]-dy/d*w*.25,b[1]+dx/d*w*.25],Math.max(1,w*.22),MID);};
 const chain=(a,b,n,sag=4)=>{for(let i=0;i<=n;i++){let t=i/n,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t+Math.sin(t*Math.PI)*sag;R(x-2,z-2,5,5,INK);R(x-1,z-2,3,i%2?4:2,i%2?BRONZE:GOLD);R(x,z,1,2,INK);}};
 const runes=(x,z,n,spacing=4,col=LIGHT)=>{for(let i=0;i<n;i++){R(x+i*spacing,z+(i%2),1,3,col);R(x+i*spacing+1,z+1+(i%2),2,1,col);}};
 if(oracle){
  // A floating, fractured reliquary mask with a dark central cavity, layered
  // ceramic cheeks, distinct profiles and independently rotating glass leaves.
  const rotation=phase+(attacking?charge*.9:0),radius=26+charge*8,maskX=lean,maskY=-29-charge*4;
  const shard=(i,front)=>{const a=rotation+i*TAU/8,z=Math.sin(a),x=Math.cos(a)*radius;if((z>0)!==front)return;
   const yy=maskY+z*22,sz=3+i%3,tilt=Math.sin(a+.7)*3;
   P([[x+tilt,yy-sz-6],[x+sz+2,yy-2],[x+1,yy+sz+7],[x-sz-1,yy+2]],INK);
   P([[x+tilt,yy-sz-4],[x+sz,yy-2],[x+1,yy+sz+5],[x-sz+1,yy+1]],i%3===0?'#9d808f':i%3===1?'#d2a65c':'#a7a4af');
   P([[x+tilt,yy-sz-3],[x+1,yy],[x+1,yy+sz+3],[x-sz+2,yy+1]],i%3===0?'#574d65':BRONZE);
   line([x+tilt,yy-sz-3],[x+sz-1,yy-1],1,PALE);R(x-1,yy-1,2,3,LIGHT);
  };
  for(let i=0;i<8;i++)shard(i,false);
  const X=maskX,Z=maskY;
  P([[X-17,Z-8],[X-15,Z-22],[X-6,Z-26],[X+1,Z-20],[X+9,Z-26],[X+17,Z-16],[X+17,Z+1],[X+9,Z+15],[X,Z+21],[X-10,Z+14],[X-17,Z+3]],INK);
  P([[X-14,Z-8],[X-12,Z-20],[X-6,Z-23],[X,Z-17],[X+9,Z-23],[X+14,Z-15],[X+14,Z],[X+7,Z+13],[X,Z+18],[X-8,Z+12],[X-14,Z+2]],BONE);
  P([[X-12,Z-18],[X-6,Z-21],[X-1,Z-14],[X-4,Z-7],[X-11,Z-4]],PALE);
  P([[X+3,Z-15],[X+10,Z-19],[X+13,Z-12],[X+10,Z-5],[X+4,Z-7]],GOLD);
  if(!back){
   P([[X-12,Z-5],[X-5,Z-9],[X-2,Z-2],[X-7,Z+1],[X-12,Z-1]],INK);
   if(!side)P([[X+2,Z-4],[X+10,Z-8],[X+12,Z-2],[X+8,Z+1],[X+3,Z]],INK);
   R(X-10,Z-4,5,2,charge>.1?WHITE:LIGHT);if(!side)R(X+5,Z-3,5,2,charge>.1?WHITE:LIGHT);
   P([[X,Z-7],[X+3,Z+4],[X+1,Z+8],[X-3,Z+4]],MID);R(X,Z-3,1,7,PALE);
   P([[X-7,Z+8],[X-2,Z+6],[X+3,Z+8],[X+7,Z+7],[X+5,Z+12],[X,Z+15],[X-4,Z+12]],DARK);
   R(X-4,Z+9,8,1,GOLD);R(X-2,Z+11,4,1,LIGHT);
  }else{P([[X-8,Z-16],[X+7,Z-14],[X+9,Z+7],[X,Z+14],[X-10,Z+4]],MID);gem(X,Z-5,5,GOLD);runes(X-6,Z+3,4);}
  // Gold staplework and visible fissures in the reliquary.
  line([X-12,Z-15],[X-6,Z-7],2,BRONZE);line([X-6,Z-7],[X-10,Z+5],1,DARK);
  line([X+12,Z-14],[X+7,Z-9],1,WHITE);line([X+11,Z+4],[X+4,Z+13],2,GOLD);
  gem(X,Z-15,4,LIGHT);
  for(let i=0;i<4;i++){const dx=(i-1.5)*6,tail=Math.sin(phase+i)*4;P([[X+dx-1,Z+15],[X+dx+2,Z+15],[X+dx+tail+1,Z+24+i%2*5],[X+dx+tail-1,Z+26+i%2*5]],i%2?GOLD:PALE);}
  for(let i=0;i<8;i++)shard(i,true);
  // The three firing shards visibly gather, then fan outward at release.
  if(attacking&&u>.1){for(let i=-1;i<=1;i++){const xx=X+i*(9+release*13),zz=Z+18-charge*10+release*12;gem(xx,zz,3+charge*2,WHITE);if(release>0&&release<.6)line([xx,zz],[xx-i*8,zz-10],2,LIGHT);}}
  return;
 }
 const w=bell?19:12,hip=-20,shoulder=bell?-51:-39,torsoTop=shoulder-3,sway=Math.sin(phase-.7)*gait*4,breath=Math.sin(phase)*.75;
 // Opposing legs actually bend at knee and ankle. Front/back leg ordering
 // changes with facing rather than simply bouncing the entire model.
 for(const s of (back?[1,-1]:[-1,1])){
  const stride=step*s,xx=s*(bell?9:6)+(side?lean:0),a=[xx,hip],k=[xx+stride*4,hip+9+Math.max(0,-stride)*2],foot=[xx+stride*7,1-Math.max(0,stride)*4];
  armor(a,k,bell?10:7);armor(k,foot,bell?9:6);
  P([[foot[0]-5,foot[1]-3],[foot[0]+4,foot[1]-3],[foot[0]+7,foot[1]+1],[foot[0]+5,foot[1]+4],[foot[0]-6,foot[1]+4]],INK);
  R(foot[0]-4,foot[1]-2,8,2,MID);R(foot[0]-3,foot[1],6,1,GOLD);
 }
 // Individual shredded coat panels trail behind stride and recoil.
 for(let i=0;i<7;i++){
  const x=(i-3)*w/3.1,flap=sway+Math.sin(phase-i*.46)*2+impact*(i-3),length=12+(i%3)*3;
  P([[x-4,hip-14],[x+5,hip-14],[x+flap+5,length-9],[x+flap+1,length-5],[x+flap-2,length-11],[x+flap-5,length-7]],INK);
  P([[x-2,hip-12],[x+3,hip-12],[x+flap+3,length-10],[x+flap,length-8],[x+flap-3,length-10]],i%2?IRON:DARK);
  line([x-1,hip-9],[x+flap-1,length-12],1,i%2?BRONZE:MID);
  if(bell)R(x+flap-1,length-13,2,3,GOLD);
 }
 const bend=impact*3-charge*2,sy=shoulder+bend+breath,hx=lean;
 // Segmented cuirass with three overlapping rib plates and carved border.
 P([[-w-2,sy-8],[-w*.55,sy-12],[0,sy-6],[w*.55,sy-12],[w+2,sy-8],[w+1,sy+8],[w*.55,hip-3],[-w*.55,hip-3],[-w-1,sy+8]],INK);
 P([[-w,sy-7],[-w*.5,sy-9],[0,sy-4],[w*.5,sy-9],[w,sy-7],[w-2,sy+7],[w*.5,hip-5],[-w*.5,hip-5],[-w+2,sy+7]],IRON);
 for(let i=0;i<3;i++){const zz=sy+3+i*(bell?7:5),ww=w-3-i*2;P([[-ww,zz],[-ww*.4,zz+3],[0,zz+5],[ww*.4,zz+3],[ww,zz],[ww-1,zz+5],[0,zz+8],[-ww+1,zz+5]],DARK);line([-ww+1,zz+1],[0,zz+5],2,MID);line([0,zz+5],[ww-1,zz+1],1,GOLD);}
 if(!back){P([[-w+3,sy-6],[0,sy-1],[w-3,sy-6],[w-6,sy+3],[0,sy+9],[-w+6,sy+3]],bell?BONE:MID);P([[-w+6,sy-4],[0,sy+1],[w-6,sy-4],[0,sy+5]],bell?PALE:GOLD);gem(0,sy+4,bell?5:3,enraged?WHITE:LIGHT);if(bell){runes(-10,sy+11,5,4);R(-2,sy+9,4,7,GOLD);}}
 else{gem(0,sy+1,bell?5:3,GOLD);chain([-w+3,sy-5],[w-3,hip-7],7);chain([w-3,sy-5],[-w+3,hip-7],7);}
 R(-w*.65,hip-7,w*1.3,5,INK);R(-w*.65+1,hip-6,w*1.3-2,2,BRONZE);gem(0,hip-4,4,LIGHT);
 // Shoulder silhouettes are tapered multilayer pauldrons, not boxes.
 const pauldron=s=>{const x=s*w,zz=sy-5;P([[x-s*7,zz-7],[x+s*5,zz-10],[x+s*12,zz-1],[x+s*9,zz+9],[x-s*4,zz+6]],INK);P([[x-s*5,zz-5],[x+s*4,zz-7],[x+s*9,zz-1],[x+s*7,zz+6],[x-s*3,zz+4]],bell?MID:IRON);line([x-s*4,zz-5],[x+s*4,zz-7],2,BONE);line([x+s*6,zz-4],[x+s*8,zz+2],2,GOLD);R(x+s*4-1,zz+1,2,2,LIGHT);};
 pauldron(-1);pauldron(1);
 if(bell){
  // Headless reliquary neck with ragged torn halo and an open, cracked collar.
  P([[-11,sy-10],[-9,sy-17],[9,sy-17],[11,sy-10],[6,sy-5],[-6,sy-5]],INK);P([[-9,sy-12],[-6,sy-15],[6,sy-15],[9,sy-12],[5,sy-8],[-5,sy-8]],BRONZE);R(-5,sy-13,10,4,INK);R(-3,sy-13,6,2,enraged?WHITE:LIGHT);
  for(let i=0;i<8;i++){const a=i*TAU/9+phase*.06,xx=Math.cos(a)*17,zz=sy-20+Math.sin(a)*7;if(i===2)continue;line([xx-2,zz],[xx+3,zz+1],3,i%2?GOLD:LIGHT);}
  if(enraged){for(let i=0;i<4;i++){const x=(i-1.5)*4,z=sy-18-Math.sin(phase+i)*3;P([[x-2,z+5],[x,z-5],[x+2,z+4]],i%2?LIGHT:WHITE);}}
 }else{
  // Charred pilgrim hood, mask, stitches and side-profile nose.
  const zz=sy-13;
  P([[hx-12,zz+6],[hx-13,zz-8],[hx-7,zz-17],[hx+3,zz-18],[hx+11,zz-10],[hx+13,zz+4],[hx+7,zz+10],[hx-7,zz+10]],INK);
  P([[hx-10,zz+4],[hx-11,zz-7],[hx-6,zz-14],[hx+2,zz-15],[hx+9,zz-9],[hx+10,zz+3],[hx+6,zz+7],[hx-6,zz+7]],DARK);
  P([[hx-7,zz-11],[hx+3,zz-13],[hx+8,zz-7],[hx+8,zz+3],[hx+1,zz+7],[hx-6,zz+4]],MID);
  P([[hx-6,zz-7],[hx+7,zz-8],[hx+9,zz-2],[hx+4,zz+4],[hx-5,zz+4]],INK);
  if(!back){R(hx-5,zz-5,4,2,LIGHT);if(!side)R(hx+2,zz-5,4,2,LIGHT);P([[hx+1,zz-5],[hx+5,zz],[hx+1,zz+2],[hx-2,zz]],BONE);R(hx-4,zz+2,7,2,BRONZE);}
  line([hx-7,zz-12],[hx+2,zz-14],1,BONE);R(hx-1,zz-14,2,7,GOLD);for(let i=0;i<3;i++)R(hx-8,zz-4+i*3,2,1,GOLD);
  chain([-w+2,sy-2],[w-2,hip-8],5);chain([w-2,sy-2],[-w+2,hip-8],5);
 }
 // Counter-arm trails the swing, with separate elbow and gauntlet.
 const counter=[-w-5+charge*3,sy+14+step*3],counterHand=[-w-1+charge*5,sy+26-step*4];
 armor([-w,sy+2],counter,bell?10:7);armor(counter,counterHand,bell?8:6);R(counterHand[0]-4,counterHand[1]-4,bell?9:7,7,INK);R(counterHand[0]-2,counterHand[1]-3,bell?6:4,4,MID);
 // Weapon swing uses smooth charge, rapid contact and follow-through. The
 // bell's three moves each have different silhouettes and arm trajectories.
 const pull=ease(clamp(u/(wind*.78),0,1)),snap=ease(clamp((u/wind-.78)/.22,0,1)),follow=1-ease(release);
 const swing=attacking?(type==='toll'?(-1.55*pull*(1-snap)+1.25*snap)*follow:type==='silence'?-1.25*charge:(-2.15*pull*(1-snap)+1.85*snap)*follow):.24*Math.sin(phase)*gait;
 const arm=bell?16:10,ax=w+3,az=sy+2,elbow=[ax+Math.cos(.9+swing*.45)*arm,az+Math.sin(.9+swing*.45)*arm],hand=[elbow[0]+Math.cos(.8+swing)*arm*.75,elbow[1]+Math.sin(.8+swing)*arm*.75];
 armor([ax,az],elbow,bell?11:7);armor(elbow,hand,bell?9:6);R(hand[0]-4,hand[1]-4,bell?9:7,7,INK);R(hand[0]-2,hand[1]-3,bell?5:4,4,GOLD);
 const angle=.9+swing*1.1,len=bell?22:15,ex=hand[0]+Math.cos(angle)*len,ez=hand[1]+Math.sin(angle)*len;
 chain(hand,[ex,ez],bell?7:6,2+Math.abs(Math.sin(phase))*2);
 if(bell){
  // Cast bronze bell: separate crown, rim seen as an ellipse, engraved
  // bands, layered metal facets, and an irregular luminous fracture.
  const rot=swing*.46,cs=Math.cos(rot),sn=Math.sin(rot),tx=(x,z)=>[ex+x*cs-z*sn,ez+x*sn+z*cs],B=(pts,col)=>P(pts.map(([x,z])=>tx(x,z)),col),L=(a,b,w,col)=>line(tx(...a),tx(...b),w,col);
  B([[-7,-17],[-5,-22],[5,-22],[8,-17],[9,-12],[13,0],[17,10],[22,15],[22,20],[13,24],[-14,24],[-22,20],[-22,15],[-17,10],[-13,0],[-9,-12]],INK);
  B([[-6,-16],[-4,-20],[4,-20],[6,-16],[7,-11],[11,0],[15,10],[20,15],[20,18],[12,21],[-12,21],[-20,18],[-20,15],[-15,10],[-11,0],[-7,-11]],BRONZE);
  B([[-5,-15],[3,-15],[6,-10],[9,0],[12,9],[17,15],[-17,15],[-12,9],[-9,0],[-6,-10]],GOLD);
  B([[-5,-14],[-2,-14],[-4,-3],[-7,7],[-13,14],[-16,14],[-11,6],[-8,-3]],BONE);
  B([[5,-12],[8,-8],[12,4],[16,12],[18,15],[8,15],[6,6],[4,-4]],'#916235');
  B([[-19,15],[19,15],[17,18],[10,20],[-10,20],[-17,18]],LIGHT);
  B([[-15,20],[-9,22],[10,22],[15,20],[8,24],[-7,24]],DARK);
  B([[-3,19],[3,19],[4,25],[2,28],[-2,28],[-4,25]],INK);B([[-2,20],[2,20],[2,25],[-2,25]],GOLD);
  L([-7,-12],[7,-12],2,PALE);L([-12,8],[12,8],2,BRONZE);L([-13,10],[13,10],1,LIGHT);
  for(let i=0;i<5;i++){const x=(i-2)*4;L([x,3],[x+1,6],1,PALE);L([x-1,4],[x+2,4],1,BRONZE);}
  const crack=enraged||charge>.6?WHITE:DARK;
  for(const [a,b] of [[[2,-15],[0,-8]],[[0,-8],[5,-3]],[[5,-3],[1,4]],[[1,4],[7,11]],[[7,11],[5,15]],[[5,-3],[9,-5]]])L(a,b,enraged?2:1,crack);
  if(enraged||charge>.3){for(let i=0;i<6;i++){const a=i*1.7+phase,xx=ex+Math.cos(a)*(12+i%3*5),zz=ez-13-i*2+Math.sin(a)*5;R(xx,zz,2+i%2,2,i%2?WHITE:LIGHT);}}
 }else{
  // Smoldering filigree censer with pierced vents and a swaying smoke plume.
  P([[ex-3,ez-8],[ex+3,ez-8],[ex+7,ez-4],[ex+10,ez+1],[ex+8,ez+8],[ex+4,ez+11],[ex-4,ez+11],[ex-8,ez+8],[ex-10,ez+1],[ex-7,ez-4]],INK);
  P([[ex-2,ez-6],[ex+2,ez-6],[ex+6,ez-3],[ex+8,ez+1],[ex+6,ez+7],[ex+3,ez+9],[ex-3,ez+9],[ex-6,ez+7],[ex-8,ez+1],[ex-6,ez-3]],GOLD);
  R(ex-6,ez-1,12,2,PALE);R(ex-6,ez+5,12,2,BRONZE);for(let i=0;i<3;i++){R(ex-4+i*4,ez+2,2,3,INK);R(ex-4+i*4,ez+3,1,1,WHITE);}
  gem(ex,ez+9,3,LIGHT);for(let i=0;i<5;i++){const a=phase+i*.8,x=ex+Math.sin(a)*4+i*1.4,z=ez-9-i*3;R(x,z,2+i%3,2,i%2?MID:BRONZE);}
 }
}
