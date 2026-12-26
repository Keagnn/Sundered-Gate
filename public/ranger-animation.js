import {makePixelFrame,drawPixelFrame} from './pixel-frame.js';
// Eight-direction pixel rig. All frames use the same articulated bow and hands.
const TAU=Math.PI*2;
const counts={idle:8,run:24,attack:12,skill:16,hurt:6,death:12};
export function rangerView(angle){return ((Math.round(angle/(Math.PI/4))%8)+8)%8;}
export function rangerPose(p,g){
 if(p.hp<=0)return {name:'death',progress:Math.min(1,p.deathTimer??1),angle:p.turn};
 if(g.riftCast)return {name:'skill',progress:Math.min(1,g.riftCast.poseProgress??g.riftCast.t/(g.riftCast.duration||.82)),angle:g.riftCast.angle};
 if(g.attackState)return {name:'attack',progress:Math.min(1,g.attackState.t/g.attackState.duration),angle:g.attackState.angle};
 if(g.skillState)return {name:'skill',progress:Math.min(1,g.skillState.t/(g.skillState.duration||.65)),angle:g.skillState.angle??p.turn};
 const rapid=g.rapidAttackPose;if(rapid&&Number.isFinite(g.time)&&g.time-rapid.startedAt<rapid.duration)return {name:'attack',progress:Math.max(0,Math.min(1,.60+(g.time-rapid.startedAt)/rapid.duration*.40)),angle:rapid.angle};
 if(p.hurtTimer>0)return {name:'hurt',progress:1-p.hurtTimer/.28,angle:p.turn};
 const rain=g.rainZones?.[g.rainZones.length-1];
 if(rain&&Number.isFinite(rain.ox)&&Number.isFinite(rain.oy)&&rain.t>=0&&rain.t<.27)return {name:'skill',progress:Math.min(1,.57+rain.t/.27*.43),angle:Math.atan2(rain.y-rain.oy,rain.x-rain.ox)};
 return {name:p.moving?'run':'idle',progress:p.moving?(p.gaitPhase??p.animationClock/12):p.animationClock/8,angle:p.turn};
}
const cache=new Map();
function frameFor(dir,name,frame,outfit='default',voidBow=false){
 const key=[dir,name,frame,outfit,voidBow].join(':');if(cache.has(key)){const entry=cache.get(key);cache.delete(key);cache.set(key,entry);return entry;}
 const out=[],t=frame/(counts[name]-(name==='run'||name==='idle'?0:1)),angle=dir*Math.PI/4,dx=Math.cos(angle),dy=Math.sin(angle),back=dy<-.3,side=Math.abs(dy)<.3;
 const elf=outfit==='ranger_crystal_elf';
 const ink='#15141a',dark=elf?'#25354e':'#27352e',green=elf?'#547c99':'#435c40',light=elf?'#b6e2f0':'#788b51',leather=elf?'#405269':'#78543b',gold=elf?'#87ddea':'#c9a36a',skin=elf?'#e4bdac':'#c59c78';
 const crystal='#6cd1e6',facetShadow='#365c83',spark='#e3faff',hair='#d8e2ee',hairShade='#879bb7';
 const run=name==='run',attack=name==='attack'||name==='skill',step=run?Math.round(Math.sin(t*TAU)*4):0,bob=run?(!elf?Math.round(Math.abs(Math.sin(t*TAU))*1.5):0):Math.round(Math.sin(t*TAU));
 const rect=(x,y,w,h,c)=>out.push([Math.round(x),Math.round(y-bob),w,h,c]);
 const line=(x,y,xx,yy,c,w=1)=>{const n=Math.max(1,Math.ceil(Math.hypot(xx-x,yy-y)));for(let i=0;i<=n;i++)rect(x+(xx-x)*i/n-w/2,y+(yy-y)*i/n-w/2,w,w,c);};
 const block=(x,y,w,h,c)=>{rect(x,y,w,h,ink);rect(x+1,y+1,w-2,h-2,c);};
 // Gem facets fit inside the standard rig boundaries and are rasterized once per pose.
 const facet=(cx,y,w,h)=>{for(let row=0;row<h;row++){const f=row/(h-1),half=Math.max(1,Math.round(w*.5*(f<.35?f/.35:(1-f)/.65)));rect(cx-half,y+row,half*2+1,1,ink);if(half>1){rect(cx-half+1,y+row,half-1,1,facetShadow);rect(cx,y+row,half,1,crystal);}if(row>0&&row<h-1)rect(cx,y+row,1,1,spark);}};
 const cape=()=>{block(15,15,18,19,dark);for(let i=0;i<4;i++)rect(15+i*4+Math.round(step/3),31,4,5+(i%2?2:0),i%2?green:dark);
 if(!elf){const sway=run?Math.round(Math.sin(t*TAU-.65)*3):Math.round(Math.sin(t*TAU));line(18,18,17+sway,34,'#647b45',2);line(29,18,30+sway,34,'#4d623d',2);line(18+sway,34,28+sway,36,'#85734a',1);rect(20,17,8,2,'#83915a');}
 };
 if(!back)cape();
 for(const k of [-1,1]){
 const phase=(t+(k===1?.5:0))%1;
 const stride=run?(phase<.6?1-2*phase/.6:-Math.cos(Math.PI*(phase-.6)/.4)):0;
 const lift=run&&phase>=.6?Math.sin(Math.PI*(phase-.6)/.4)*3:0;
 const x=24+k*(side?3:5),fx=x+dx*stride*9,fy=38+dy*stride*6-lift;
 const kx=(x+fx)/2+dx*lift,ky=(29+fy)/2;
 line(x,29,kx,ky,ink,6);line(x,29,kx,ky,leather,4);
 line(kx,ky,fx,fy-2,ink,6);line(kx,ky,fx,fy-2,dark,4);
 rect(fx-3+dx,fy-2,7,4,ink);rect(fx-2+dx,fy-2,5,2,leather);
 if(!elf){rect(kx-2,ky-1,4,2,'#99845a');rect(fx-2,fy-6,3,3,'#796345');rect(fx-2+dx,fy,5,1,'#3b3028');}
 if(elf){rect(kx-1,ky,3,2,crystal);line(kx,ky+2,fx,fy-3,facetShadow,3);line(kx,ky+2,fx,fy-3,crystal,1);rect(fx-2+dx,fy-2,3,1,spark);}
 }
 block(side?18:15,15,side?13:18,16,green);rect(18,17,side?9:12,3,light);rect(17,26,14,3,leather);rect(23,26,3,3,gold);
 if(back)cape();
 if(!elf&&!back){
  const cx=side?24+dx:24;
  line(cx-6,17,cx+4,27,'#211b1c',4);line(cx-6,17,cx+4,27,'#a07b50',2);
  rect(cx-2,20,5,4,'#46362b');rect(cx-1,20,3,2,'#b29560');
  rect(cx-7,16,4,4,'#7c8754');rect(cx+4,16,4,4,'#7c8754');rect(cx-5,29,3,3,'#9c7950');rect(cx+3,29,3,3,'#9c7950');
  rect(22,27,4,2,'#c6a36a');
 }
 if(elf){
   // Distinct angular shoulders, a segmented breastplate and a crystal spine on the back.
   const shoulderL=side?19:15,shoulderR=side?29:33;
   facet(shoulderL,14,6,8);facet(shoulderR,14,6,8);
   const chestX=side?24+dx*2:24;
   facet(chestX,17,13,11);if(!back){rect(chestX-1,20,3,3,spark);rect(chestX,19,1,5,'#d6fdff');}else{rect(23,19,2,9,crystal);}
   facet(18,28,5,7);facet(30,28,5,7);rect(20,27,8,2,facetShadow);rect(23,27,3,2,spark);
 }
 // Quiver and visible fletching, worn across the back.
 if(back||side){
   if(elf){line(17,29,29,10,ink,6);line(17,28,28,12,leather,4);for(let i=0;i<3;i++){line(26+i*2,13,29+i*2,6,gold);rect(28+i*2,5,2,3,light);}}
   else{
     // Shoulder-mounted quiver, angled away from the hood and below its crown.
     const q=side?-Math.sign(dx):1,top=24+q*12,bottom=24+q*5;
     line(bottom,30,top,16,ink,6);line(bottom,29,top,16,leather,4);
     line(bottom+q,28,top+q,18,'#a08053',1);
     for(let i=0;i<3;i++){const x=top+q*(i-1)*2;line(x-q,16,x+q,9+i*2,'#a98c60');rect(x+q-1,9+i*2,2,3,'#c8bd95');}
     line(top-2,15,top+2,16,ink,3);line(top-2,15,top+2,16,'#96754f',1);
   }
 }
 const weaponStart=out.length;
 const ease=q=>q*q*(3-2*q);
 const draw=attack?(t<.55?ease(t/.55):t<.64?1:Math.max(0,1-ease((t-.64)/.36))):0;
 const recoil=attack&&!elf&&t>.64?Math.sin(Math.PI*(t-.64)/.36)*2:0;
 const hx=24+dx*(attack?15-recoil:9)+(!attack&&!elf?Math.sin(t*TAU)*.55:0),hy=22+dy*(attack?9-recoil:5)+(!attack&&!elf&&run?Math.sin(t*TAU)*1.2:0);
 const bx=hx-dx*(3+draw*9),by=hy-dy*(3+draw*6);
 const sx=24-dy*5,sy=19+dx*3;
 line(sx,sy,bx,by,ink,6);line(sx,sy,bx,by,leather,4);
 line(24+dy*5,19-dx*3,hx,hy,ink,6);line(24+dy*5,19-dx*3,hx,hy,green,4);
 if(!elf){line((sx+bx)/2,(sy+by)/2,bx,by,'#55402d',3);line((sx+bx)/2,(sy+by)/2,bx,by,'#b79a68',1);rect(hx-2,hy-3,4,3,'#6e583e');}
 if(elf){line((sx+bx)/2,(sy+by)/2,bx,by,crystal,2);line((24+dy*5+hx)/2,(19-dx*3+hy)/2,hx,hy,crystal,2);rect(hx-1,hy-4,3,2,spark);}
 const bowColor=voidBow?'#8751c8':gold,stringColor=voidBow?'#e4a8ff':elf?'#d6f8ff':'#e2d7b4';
 // Bow limbs bend backward as the string is drawn.
 const tx=hx-dx*(4+draw*3),ty=hy-dy*(4+draw*2)-13,ux=hx-dx*(4+draw*3),uy=hy-dy*(4+draw*2)+13;
 line(tx,ty,hx+dx*2,hy-6,ink,3);line(hx+dx*2,hy-6,hx,hy,ink,3);line(hx,hy,hx+dx*2,hy+6,ink,3);line(hx+dx*2,hy+6,ux,uy,ink,3);
 line(tx,ty,hx+dx*2,hy-6,bowColor,2);line(hx+dx*2,hy-6,hx,hy,bowColor,2);line(hx,hy,hx+dx*2,hy+6,bowColor,2);line(hx+dx*2,hy+6,ux,uy,bowColor,2);
 if(!elf&&!voidBow){rect(tx-1,ty-1,3,3,'#cba86b');rect(ux-1,uy-1,3,3,'#cba86b');rect(hx-1,hy-2,2,4,'#51392c');}
 if(voidBow){rect(tx-2,ty-2,5,5,'#36214f');rect(tx-1,ty-1,3,3,'#d1a0ff');rect(ux-2,uy-2,5,5,'#36214f');rect(ux-1,uy-1,3,3,'#d1a0ff');rect(hx+dx*2-1,hy-1,3,3,'#f1c7ff');}
 if(elf&&!voidBow){rect(tx-1,ty-1,3,3,spark);rect(ux-1,uy-1,3,3,spark);rect(hx+dx*2-1,hy-1,3,3,crystal);}
 line(tx,ty,bx,by,stringColor);line(bx,by,ux,uy,stringColor);
 if(attack&&t<.64){line(bx,by,hx+dx*11,hy+dy*7,voidBow?'#b36af5':'#e8c98e');rect(hx+dx*11-1,hy+dy*7-1,3,3,voidBow?'#f1c7ff':'#e9e2cb');}
 rect(hx-2,hy-2,4,4,skin);rect(bx-2,by-2,4,4,skin);
 // Rear-facing bow and hands belong behind the body and quiver, not over the cape.
 if(back){const weapon=out.splice(weaponStart);if(dir!==6||attack)out.unshift(...weapon);}
 // Unhooded elf head uses the same head height and anchor as the default ranger.
 if(elf){
   const faceX=side?24+dx*3:24+dx*1;
   block(18,5,12,14,hairShade);rect(19,6,10,3,hair);
   if(back){rect(18,8,12,11,hair);rect(20,10,2,9,hairShade);rect(26,11,2,9,hairShade);rect(23,8,2,11,spark);}
   else{block(faceX-5,9,10,9,skin);rect(faceX-4,10,7,2,hair);rect(faceX-3,12,2,1,'#307b9c');if(!side)rect(faceX+1,12,2,1,'#307b9c');rect(faceX-1,15,3,1,'#ac827e');rect(faceX-5,15,2,4,hairShade);}
   // Pointed ears, silver swept hair, and a small crystal circlet.
   for(const sign of [-1,1]){if(side&&sign===Math.sign(dx))continue;rect(24+sign*7-1,9,3,4,ink);rect(24+sign*8,9,2,2,ink);rect(24+sign*7,10,2,2,skin);rect(24+sign*6,12,2,2,skin);}
   rect(20,6,8,2,spark);rect(20,8,8,1,facetShadow);rect(23,7,3,3,crystal);rect(24,7,1,2,spark);rect(20,18,8,2,facetShadow);
 }else{
 // A single tailored forest-green hood, with a soft crown and tapered cowl.
 // The crown is one continuous silhouette rather than a stack of hat-like blocks.
 const lean=side?-Math.sign(dx):-Math.round(dx);
 const hoodRows=[[22,26],[20,28],[18,30],[17,31],[16,31],[16,31],[16,31],[16,31],[16,31],[16,31],[17,30],[17,30],[18,29],[18,29],[19,28]];
 for(let i=0;i<hoodRows.length;i++){
   const [l,r]=hoodRows[i],shift=i<5?lean:0,y=5+i;
   rect(l+shift,y,r-l+1,1,ink);
   if(i>0&&i<hoodRows.length-1)rect(l+shift+1,y,r-l-1,1,i<5?'#536b45':green);
 }
 // Cloth folds follow the crown into the shoulder, with no separate top decoration.
 line(21+lean,7,18,12,'#738554',1);line(18,12,18,16,'#60754a',1);
 line(27+lean,7,29,12,'#354733',1);line(29,12,28,17,'#34452f',2);
 if(back){
   line(24+lean,8,24,17,'#364c36',1);line(23+lean,9,23,15,'#62784b',1);
   line(20,14,22,17,'#526840',1);line(27,14,26,17,'#2d412e',1);
 }else{
   const faceX=side?24+Math.sign(dx)*4:24+Math.round(dx*2);
   // Recessed brow, shadowed eye line, angular cheek and dark cloth scarf.
   rect(faceX-4,10,9,2,'#26352b');
   rect(faceX-5,12,10,4,ink);
   rect(faceX-3,12,side?6:7,5,skin);
   rect(faceX-3,12,side?6:7,1,'#917354');
   rect(faceX-2,13,1,1,'#29241e');
   if(!side)rect(faceX+2,13,1,1,'#29241e');
   else rect(faceX+Math.sign(dx)*3,14,1,1,'#d4b28e');
   rect(faceX-2,15,side?3:4,1,'#a88162');
   rect(faceX-1,16,side?2:3,1,'#80634e');
   rect(faceX-4,17,8,1,'#34453a');
 }
 // The hood falls naturally into a layered mantle at the neckline.
 line(18,17,23,20,'#293c2e',2);line(29,17,25,20,'#293c2e',2);
 line(19,17,23,19,'#788b51',1);line(28,17,25,19,'#536b45',1);
 rect(23,19,2,2,'#a68c58');
 }
 const entry=makePixelFrame(out,c=>name==='hurt'&&frame<2&&c===green?'#d5a48c':c);
 cache.set(key,entry);if(cache.size>160)cache.delete(cache.keys().next().value);return entry;
}
export function drawRanger(ctx,p,g={},image,time=0){
 const pose=rangerPose(p,g),n=counts[pose.name],loop=pose.name==='idle'||pose.name==='run';
 const frame=Math.max(0,Math.min(n-1,Math.floor((loop?((pose.progress%1+1)%1):pose.progress)*n)));
 const dir=rangerView(pose.angle??Math.PI/2);
 ctx.save();ctx.translate(p.x,p.y);ctx.fillStyle='#08060988';ctx.beginPath();ctx.ellipse(0,9,15,6,0,0,TAU);ctx.fill();
 ctx.globalAlpha=p.invulnerable>0&&Math.sin(time*32)>0?.55:1;
 if(pose.name==='death'){ctx.rotate(Math.min(1,pose.progress)*1.4);ctx.globalAlpha*=1-.25*pose.progress;}
 if(pose.name==='hurt')ctx.translate(Math.sin(pose.progress*Math.PI)*3,0);
 ctx.scale(1.65,1.65);ctx.translate(-24,-36);ctx.imageSmoothingEnabled=false;
 drawPixelFrame(ctx,frameFor(dir,pose.name,frame,p.outfit,p.weaponId==='ranger_void_bow'));
 ctx.restore();
}
