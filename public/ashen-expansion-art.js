// Original pixel silhouettes with independent articulated cloth, hardware and weapons.
// Rasterized through the shared bounded sprite cache, never rebuilt per draw.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function paintExpansion(c,kind,dir,pose,frame){
 const enraged=pose.endsWith('-enraged');pose=pose.replace('-enraged','');
 const bell=kind==='bellkeeper',oracle=kind==='shattered_oracle',mirror=dir>=3&&dir<=5,back=dir>4;
 const phase=frame/16*Math.PI*2,attack=pose==='attack',u=attack?frame/(bell?47:15):0;
 const wind=bell?.59:oracle?.63:.53,charge=attack?Math.sin(Math.PI/2*clamp(u/wind,0,1))*(1-clamp((u-wind)/(1-wind),0,1)):0;
 const swing=attack?(-1.3*charge+2.1*Math.sin(Math.PI*clamp((u-wind)/(1-wind),0,1))):.11*Math.sin(phase);
 const step=pose==='walk'?Math.sin(phase):0,y=oracle?Math.sin(phase)*2.5:-Math.abs(step)*2;
 const ink='#1c161c',iron='#51464a',mid='#88766a',bone='#d3c4a7',gold='#b98c44',light='#f9d98a',white='#fff0c3',dark='#35292b';
 const rect=(x,z,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(mirror?-x-w:x),Math.round(z+y),Math.round(w),Math.round(h));};
 const poly=(pts,col)=>{c.fillStyle=col;c.beginPath();pts.forEach(([x,z],i)=>{x=Math.round(mirror?-x:x);z=Math.round(z+y);i?c.lineTo(x,z):c.moveTo(x,z);});c.closePath();c.fill();};
 const plate=(x,z,w,h)=>{rect(x,z,w,h,ink);rect(x+1,z+1,w-2,h-2,iron);rect(x+2,z+2,w-4,2,bone);rect(x+2,z+4,2,h-5,mid);rect(x+w-3,z+3,2,h-5,dark);};
 const chain=(x,z,ex,ez,n)=>{for(let i=0;i<=n;i++){const t=i/n,xx=x+(ex-x)*t,zz=z+(ez-z)*t+Math.sin(t*Math.PI)*3;rect(xx-2,zz-2,5,5,ink);rect(xx-1,zz-2,3,3,i%2?gold:mid);rect(xx,zz,1,2,ink);}};
 if(oracle){
  // Orbiting stained-glass fragments with different silhouettes and depth.
  const tilt=charge*5;
  for(let i=0;i<7;i++){const a=i*Math.PI*2/7+phase*.38;const x=Math.cos(a)*(24+tilt),z=-24+Math.sin(a)*17;const s=3+i%3;poly([[x,z-s-4],[x+s,z],[x-1,z+s+4],[x-s,z]],ink);poly([[x,z-s-2],[x+s-1,z],[x,z+s+2],[x-s+1,z]],i%2?gold:'#877f8d');rect(x-1,z-s,2,4,light);}
  poly([[-13,-33],[-7,-43],[8,-42],[14,-34],[10,-19],[2,-10],[-4,-12],[-12,-22]],ink);
  poly([[-10,-33],[-6,-40],[7,-39],[11,-33],[8,-21],[1,-14],[-8,-22]],bone);
  poly([[-9,-33],[-4,-37],[-2,-27],[-5,-21],[-8,-24]],mid);poly([[3,-38],[8,-35],[9,-29],[4,-25]],gold);
  if(!back){rect(-7,-30,5,3,ink);rect(3,-30,5,3,ink);rect(-6,-29,3,1,white);rect(4,-29,3,1,white);poly([[0,-29],[3,-22],[-2,-22]],dark);}
  rect(-1,-40,2,10,gold);poly([[-4,-16],[0,-5],[4,-17]],gold);
  if(charge>.15){rect(-2,-3-charge*2,4,5,white);rect(-7,-2,14,2,light);}
  return;
 }
 const w=bell?16:10,feet=bell?8:5;
 for(const s of [-1,1]){const shift=step*s*4;plate(s*feet-4,-12+shift,8,14);rect(s*feet-5,shift,10,4,ink);rect(s*feet-4,shift,8,2,mid);}
 const sway=Math.sin(phase-.6)*3;
 poly([[-w,-34],[w,-34],[w+4+sway,-5],[w-2+sway,6],[2+sway,1],[-w+sway,7],[-w-5,-4]],ink);
 poly([[-w+2,-32],[w-2,-32],[w+sway,-5],[w-3+sway,3],[0+sway,-1],[-w+sway,4],[-w-2,-5]],dark);
 for(let i=0;i<5;i++){const x=(i-2)*w*.35;poly([[x-2,-28],[x+3,-28],[x+sway+4,-4],[x+sway-1,2]],i%2?iron:mid);}
 if(bell){
  poly([[-19,-47],[-10,-51],[0,-46],[10,-51],[19,-47],[20,-34],[12,-21],[-12,-21],[-20,-34]],ink);
  poly([[-16,-45],[-9,-47],[0,-42],[9,-47],[16,-45],[16,-34],[10,-24],[-10,-24],[-16,-34]],iron);
  poly([[-11,-43],[0,-38],[11,-43],[8,-33],[0,-28],[-8,-33]],bone);
  rect(-1,-39,2,12,gold);rect(-4,-32,8,3,gold);rect(-2,-31,4,2,white);
  for(const s of [-1,1]){rect(s*12-1,-39,2,7,gold);rect(s*9-1,-25,2,4,mid);rect(s*21-2,-44,4,2,gold);rect(s*21-1,-40,2,4,light);}
  for(let i=0;i<5;i++){const x=(i-2)*5;rect(x-1,-17,2,8,gold);rect(x+sway-1,-3,2,3,bone);}
  if(enraged){rect(-2,-52,4,7,white);rect(-6,-49,2,7,light);rect(4,-49,2,7,light);}
  // Empty collar, no head; burning socket and shattered halo fragments.
  poly([[-9,-51],[-6,-57],[6,-57],[9,-51],[5,-47],[-5,-47]],ink);
  rect(-5,-54,10,4,gold);rect(-3,-54,6,2,white);
  for(let i=0;i<5;i++){const a=Math.PI+i*.78;rect(Math.cos(a)*15-2,-51+Math.sin(a)*13,4,2,i%2?gold:light);}
  plate(-24,-47,12,13);plate(13,-47,12,13);plate(-23,-34,8,17);
 }else{
  plate(-13,-33,26,19);plate(-19,-33,10,10);plate(10,-33,10,10);
  poly([[-9,-33],[-10,-43],[-6,-48],[6,-46],[10,-40],[8,-33],[0,-29]],ink);
  poly([[-7,-34],[-7,-42],[-4,-45],[5,-43],[7,-36],[1,-31]],mid);
  if(!back){rect(-5,-39,11,5,ink);rect(-4,-38,3,1,light);rect(2,-38,3,1,light);}
  rect(-1,-45,2,10,gold);chain(-10,-29,9,-17,5);chain(-8,-16,7,-27,5);
  plate(-17,-23,8,12);
 }
 const ax=bell?20:13,az=bell?-38:-25,len=bell?25:15,ang=.8+swing,ex=ax+Math.cos(ang)*len,ez=az+Math.sin(ang)*len;
 plate(ax-3,az-2,8,11);chain(ax+3,az+6,ex,ez,5);
 if(bell){
  // Huge cracked cathedral bell, hammerlike chain, animated with arm swing.
  const tilt=Math.sin(swing)*5,pts=(arr)=>arr.map(([x,z])=>[ex+x+z*.12*tilt,ez+z]);
  poly(pts([[-5,-14],[5,-14],[9,-9],[12,3],[17,11],[17,15],[-17,15],[-17,11],[-12,3],[-9,-9]]),ink);
  poly(pts([[-4,-12],[4,-12],[7,-8],[10,4],[15,11],[-15,11],[-10,4],[-7,-8]]),gold);
  poly(pts([[-5,-10],[-2,-10],[-4,3],[-8,10],[-12,10],[-7,2]]),bone);
  poly(pts([[2,-11],[1,-4],[5,0],[2,4],[7,11],[4,11],[-1,4],[2,0],[-2,-4]]),enraged||charge>.4?white:dark);
  poly(pts([[-15,11],[15,11],[12,14],[-12,14]]),light);
  rect(ex-3,ez+14,6,5,ink);rect(ex-2,ez+14,4,3,gold);
  for(let i=0;i<4;i++){const x=ex-9+i*6;rect(x,ez+8,3,1,dark);rect(x,ez+9,3,1,light);}
  if(enraged){for(let i=0;i<5;i++){const a=phase+i*1.9;rect(ex+Math.sin(a)*13,ez-7-i*3,2,3,i%2?light:white);}}
 }else{
  poly([[ex-6,ez-5],[ex+6,ez-5],[ex+8,ez+3],[ex+4,ez+9],[ex-4,ez+9],[ex-8,ez+3]],ink);
  rect(ex-5,ez-3,10,9,gold);rect(ex-3,ez,6,3,light);rect(ex-1,ez-2,2,8,dark);
  for(let i=0;i<4;i++){const t=(phase+i*.5)%Math.PI*2;rect(ex+Math.sin(t)*7,ez-8-i*3,2+i%2,2,i%2?mid:light);}
 }
}
