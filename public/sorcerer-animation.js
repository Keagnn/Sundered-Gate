// Eight-direction pixel rig. All frames use the same articulated bow and hands.
const TAU=Math.PI*2;
const counts={idle:8,run:24,attack:12,skill:16,hurt:6,death:12};
export function sorcererView(angle){return ((Math.round(angle/(Math.PI/4))%8)+8)%8;}
export function sorcererPose(p,g){
 if(p.hp<=0)return {name:'death',progress:Math.min(1,p.deathTimer??1),angle:p.turn};
 if(g.attackState)return {name:g.attackState.t<g.attackState.hitAt?'skill':'attack',progress:Math.min(1,g.attackState.t/g.attackState.duration),angle:g.attackState.angle};
 if(g.skillState)return {name:'skill',progress:Math.min(1,g.skillState.t/(g.skillState.duration||.65)),angle:g.skillState.angle??p.turn};
 if(p.hurtTimer>0)return {name:'hurt',progress:1-p.hurtTimer/.28,angle:p.turn};
 return {name:p.moving?'run':'idle',progress:p.moving?(p.gaitPhase??p.animationClock/12):p.animationClock/8,angle:p.turn};
}
const cache=new Map();
function frameFor(dir,name,frame){
 const key=[dir,name,frame].join(':');if(cache.has(key))return cache.get(key);
 const out=[],t=frame/(counts[name]-(name==='run'||name==='idle'?0:1)),angle=dir*Math.PI/4,dx=Math.cos(angle),dy=Math.sin(angle),back=dy<-.3,side=Math.abs(dy)<.3;
 const ink='#15141a',dark='#30243f',green='#594174',light='#9273ad',leather='#62475c',gold='#c9a36a',skin='#c59c78';
 const run=name==='run',attack=name==='attack'||name==='skill',step=run?Math.round(Math.sin(t*TAU)*4):0,bob=run?0:Math.round(Math.sin(t*TAU));
 const rect=(x,y,w,h,c)=>out.push([Math.round(x),Math.round(y-bob),w,h,c]);
 const line=(x,y,xx,yy,c,w=1)=>{const n=Math.max(1,Math.ceil(Math.hypot(xx-x,yy-y)));for(let i=0;i<=n;i++)rect(x+(xx-x)*i/n-w/2,y+(yy-y)*i/n-w/2,w,w,c);};
 const block=(x,y,w,h,c)=>{rect(x,y,w,h,ink);rect(x+1,y+1,w-2,h-2,c);};
 const cape=()=>{block(15,15,18,19,dark);for(let i=0;i<4;i++)rect(15+i*4+Math.round(step/3),31,4,5+(i%2?2:0),i%2?green:dark);};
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
 }
 block(side?18:15,15,side?13:18,16,green);rect(18,17,side?9:12,3,light);rect(17,26,14,3,leather);rect(23,26,3,3,gold);
 if(back)cape();
 // Staff and articulated casting arm; rear-facing weapon is layered behind the robe.
 const weaponStart=out.length;
 const cast=attack?Math.sin(Math.PI*Math.min(1,t)):0;
 const hx=24+dx*(9+cast*8),hy=22+dy*(5+cast*5);
 line(24+dy*5,19-dx*3,hx,hy,ink,6);line(24+dy*5,19-dx*3,hx,hy,green,4);
 const tx=hx+dx*cast*10,ty=hy-19+dy*cast*6;
 line(hx-dx*cast*6,hy+15,tx,ty,ink,4);line(hx-dx*cast*6,hy+15,tx,ty,gold,2);
 rect(tx-4,ty-5,9,9,ink);rect(tx-3,ty-4,7,7,'#7649a9');rect(tx-2,ty-3,5,5,'#c49aff');rect(tx-1,ty-3,2,3,'#fff0ff');
 if(attack){const r=4+Math.round(cast*5);for(let i=0;i<8;i++){const a=i*TAU/8+t*TAU;rect(tx+Math.cos(a)*r,ty+Math.sin(a)*r,2,2,'#d9b4ff');}}
 rect(hx-2,hy-2,4,4,skin);
 if(back){const weapon=out.splice(weaponStart);out.unshift(...weapon);}
 // Shadowed face, silver beard and tall crooked pointed hat.
 block(18,9,12,12,dark);
 if(!back){const x=24+dx*3;rect(x-4,12,8,5,skin);rect(x-3,13,2,1,'#fff0c8');rect(x+1,13,2,1,'#fff0c8');rect(x-3,17,6,5,'#b5a7b9');rect(x-1,22,2,2,'#81778c');}
 const tilt=Math.round(dx*2+step*.25);
 rect(11,9,27,4,ink);rect(12,9,25,2,gold);rect(15,6,19,4,dark);rect(18,1,13,6,green);rect(20,-4,9,6,green);rect(22+tilt,-9,6,6,light);rect(25+tilt,-12,7,4,green);rect(30+tilt,-13,4,3,dark);rect(18,5,14,2,gold);rect(23,4,4,4,'#c49aff');
 cache.set(key,out);return out;
}
export function drawSorcerer(ctx,p,g={},image,time=0){
 const pose=sorcererPose(p,g),n=counts[pose.name],loop=pose.name==='idle'||pose.name==='run';
 const frame=Math.max(0,Math.min(n-1,Math.floor((loop?((pose.progress%1+1)%1):pose.progress)*n)));
 const dir=sorcererView(pose.angle??Math.PI/2);
 ctx.save();ctx.translate(p.x,p.y);ctx.fillStyle='#08060988';ctx.beginPath();ctx.ellipse(0,9,15,6,0,0,TAU);ctx.fill();
 ctx.globalAlpha=p.invulnerable>0&&Math.sin(time*32)>0?.55:1;
 if(pose.name==='death'){ctx.rotate(Math.min(1,pose.progress)*1.4);ctx.globalAlpha*=1-.25*pose.progress;}
 if(pose.name==='hurt')ctx.translate(Math.sin(pose.progress*Math.PI)*3,0);
 ctx.scale(1.4,1.4);ctx.translate(-24,-39);ctx.imageSmoothingEnabled=false;
 for(const [x,y,w,h,c] of frameFor(dir,pose.name,frame)){ctx.fillStyle=pose.name==='hurt'&&frame<2&&c==='#594174'?'#d5a48c':c;ctx.fillRect(x,y,w,h);}
 ctx.restore();
}
