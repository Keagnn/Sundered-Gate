// Broken Threshold environment — deterministic world-space set dressing.
// Shared world-space terrain geometry for rendering and collision.
const TAU=Math.PI*2;
const hash=(x,y)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295};
const wrap=(a,m)=>((a%m)+m)%m;
function crack(c,x,y,k){
  c.beginPath();c.moveTo(x-24,y-17);
  c.lineTo(x-8+k*6,y-5);c.lineTo(x-13+k*3,y+4);
  c.lineTo(x+7,y+15);c.lineTo(x+24,y+10);
  c.strokeStyle='rgba(5,5,8,.6)';c.lineWidth=2;c.stroke();
  c.beginPath();c.moveTo(x-21,y-19);c.lineTo(x-7+k*6,y-7);
  c.lineTo(x-11+k*3,y+2);c.lineTo(x+7,y+13);
  c.strokeStyle='rgba(157,143,122,.19)';c.lineWidth=.9;c.stroke();
}
function rune(c,x,y,seed,t){
  c.save();c.translate(x,y);c.rotate(seed*6.283);
  c.strokeStyle='rgba(205,170,115,.19)';c.lineWidth=1;
  c.beginPath();c.arc(0,0,43,0,TAU);c.stroke();
  c.beginPath();c.arc(0,0,34,0,TAU);c.stroke();
  for(let a=0;a<8;a++){const angle=a*TAU/8;c.beginPath();c.moveTo(Math.cos(angle)*35,Math.sin(angle)*35);c.lineTo(Math.cos(angle)*43,Math.sin(angle)*43);c.stroke();}
  c.beginPath();c.moveTo(0,-31);c.lineTo(17,0);c.lineTo(0,31);c.lineTo(-17,0);c.closePath();c.stroke();
  c.globalAlpha=.25+.12*Math.sin(t*1.3+seed*7);c.strokeStyle='#d2aa77';
  c.beginPath();c.moveTo(-30,0);c.lineTo(30,0);c.moveTo(0,-30);c.lineTo(0,30);c.stroke();
  c.restore();
}
function embers(c,w,h,px,py,t){
  for(let i=0;i<40;i++){
    const x=wrap(i*149.39+Math.sin(t*.3+i)*23-px*.05,w);
    const y=wrap(i*89.77-t*(9+i%4*3)-py*.05,h);
    const a=.12+.16*(.5+.5*Math.sin(t+i));
    c.fillStyle=i%3?'rgba(220,161,94,'+a+')':'rgba(242,201,144,'+a+')';
    c.fillRect(x,y,i%7===0?2:1,i%7===0?2:1);
  }
}
const CELL=400;
export function terrainNear(x,y,rx=100,ry=rx,seed=0){
  const items=[];
  for(let j=Math.floor((y-ry)/CELL)-1;j<=Math.floor((y+ry)/CELL)+1;j++)
  for(let i=Math.floor((x-rx)/CELL)-1;i<=Math.floor((x+rx)/CELL)+1;i++){
    const k=hash(i+seed,j-seed);
    if(k>.82)continue;
    const px=i*CELL+100+hash(i+71+seed,j)*120;
    const py=j*CELL+100+hash(i,j+91+seed)*120;
    if(Math.hypot(px,py)<230)continue;
    const lava=k<.25;
    if(lava)items.push({x:px,y:py,r:48+hash(i+17,j+4)*15,lava,k});
    else {
      const vertical=hash(i+seed,j+43)>.55,count=4+Math.floor(hash(i+12,j+seed)*3);
      for(let n=0;n<count;n++){
        const offset=(n-(count-1)/2)*28;
        items.push({x:px+(vertical?0:offset),y:py+(vertical?offset:0),r:17,lava:false,k,n,vertical});
      }
    }
  }
  return items;
}
function terrainShape(c,o,scale=1){
  c.beginPath();
  for(let i=0;i<12;i++){
    const a=i*TAU/12,r=o.r*scale*(.9+.1*Math.sin(i*4.7+o.k*19));
    const x=o.x+Math.cos(a)*r,y=o.y+Math.sin(a)*r;
    if(i===0)c.moveTo(x,y);else c.lineTo(x,y);
  }
  c.closePath();
}
function drawTerrain(c,o,t){
  const {x,y,r}=o;
  c.save();
  if(o.lava){
    terrainShape(c,o,1.4);c.fillStyle='#211b1b';c.fill();
    for(let i=0;i<9;i++){
      const a=i*TAU/9+o.k,d=r*(1.35+.35*Math.sin(i*9));
      c.beginPath();c.moveTo(x+Math.cos(a)*r*.9,y+Math.sin(a)*r*.9);
      c.lineTo(x+Math.cos(a+.12)*d,y+Math.sin(a+.12)*d);
      c.lineTo(x+Math.cos(a-.09)*d*1.18,y+Math.sin(a-.09)*d*1.18);
      c.strokeStyle='#100e10';c.lineWidth=3;c.stroke();
      c.strokeStyle='#773522';c.lineWidth=1;c.stroke();
    }
    terrainShape(c,o,1.13);c.fillStyle='#100c0e';c.fill();
    terrainShape(c,o,.96);c.save();c.clip();
    const heat=c.createRadialGradient(x,y,r*.08,x,y,r);
    heat.addColorStop(0,'#e88a29');heat.addColorStop(.65,'#bc4319');heat.addColorStop(1,'#6e2117');
    c.fillStyle=heat;c.fillRect(x-r,y-r,r*2,r*2);
    for(let i=0;i<12;i++){
      const a=i*2.399+t*.035,d=r*(.15+.7*((i*7)%11)/11);
      const xx=x+Math.cos(a)*d,yy=y+Math.sin(a)*d;
      c.beginPath();for(let j=0;j<6;j++){const b=j*TAU/6,rr=7+4*Math.sin(i*3+j*7);const X=xx+Math.cos(b)*rr*1.5,Y=yy+Math.sin(b)*rr;if(!j)c.moveTo(X,Y);else c.lineTo(X,Y);}c.closePath();
      c.fillStyle=i%3?'#71301f':'#4d2922';c.fill();
      c.strokeStyle='rgba(255,164,55,'+(.25+.15*Math.sin(t*1.7+i))+')';c.lineWidth=1.3;c.stroke();
    }
    c.restore();
    terrainShape(c,o,1.05);c.strokeStyle='#514038';c.lineWidth=4;c.stroke();
  }else{
    const l=x-14,top=y-14,w=28;
    c.fillStyle='rgba(0,0,0,.35)';c.fillRect(l+5,top+5,w+5,35);
    c.fillStyle='#211e20';c.fillRect(l,top-15,w,43);
    for(let row=0;row<4;row++){
      const yy=top-10+row*9,split=row%2?10:18;
      for(const [xx,ww] of [[l,split],[l+split,w-split]]){
        c.fillStyle=['#5c5650','#696159','#514c48'][(row+o.n)%3];
        c.fillRect(xx+1,yy+1,ww-2,7);
        c.fillStyle='#83776a';c.fillRect(xx+2,yy+1,ww-4,1);
      }
    }
    c.fillStyle='#80766a';c.fillRect(l+1,top-17,w-2,10);
    c.fillStyle='#a09583';c.fillRect(l+2,top-17,w-4,2);
    c.strokeStyle='#393332';c.lineWidth=1.5;c.beginPath();c.moveTo(l+13,top-17);c.lineTo(l+16,top-12);c.lineTo(l+13,top-7);c.stroke();
  }c.restore();
  }else{
    c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.ellipse(x+5,y+7,r*1.2,r*.8,0,0,TAU);c.fill();
    terrainShape(c,o);c.fillStyle='#514945';c.fill();c.strokeStyle='#242022';c.lineWidth=3;c.stroke();
    c.beginPath();c.moveTo(x-r*.8,y);c.lineTo(x-r*.45,y-r*.85);c.lineTo(x+r*.45,y-r*.75);c.lineTo(x+r*.7,y-r*.1);c.lineTo(x,y+r*.2);c.closePath();c.fillStyle='#84766a';c.fill();
    c.strokeStyle='#a49681';c.lineWidth=2;c.beginPath();c.moveTo(x-r*.45,y-r*.85);c.lineTo(x+r*.45,y-r*.75);c.stroke();
    c.strokeStyle='#342e2d';c.beginPath();c.moveTo(x,y-r*.8);c.lineTo(x-r*.15,y-r*.25);c.lineTo(x+r*.2,y+r*.2);c.stroke();
  }c.restore();
}
export function drawArenaBackdrop(c,view,player,time,seed=0){
  const {w,h}=view,cx=w/2,cy=h/2;
  c.fillStyle='#1a1718';c.fillRect(0,0,w,h);
  const ambient=c.createLinearGradient(0,0,w,h);
  ambient.addColorStop(0,'rgba(206,181,146,.055)');
  ambient.addColorStop(.52,'rgba(23,15,21,.05)');
  ambient.addColorStop(1,'rgba(166,58,28,.1)');
  c.fillStyle=ambient;c.fillRect(0,0,w,h);
  const tile=92;
  const left=player.x-cx,top=player.y-cy;
  const minTX=Math.floor(left/tile)-1,maxTX=Math.ceil((left+w)/tile)+1;
  const minTY=Math.floor(top/tile)-1,maxTY=Math.ceil((top+h)/tile)+1;
  c.save();c.translate(cx-player.x,cy-player.y);
  for(let ty=minTY;ty<=maxTY;ty++)for(let tx=minTX;tx<=maxTX;tx++){
    const x=tx*tile,y=ty*tile,hv=hash(tx,ty),v=hash(tx+63,ty-91);
    c.fillStyle=['#292725','#302b28','#242427','#302c29','#292528'][Math.floor(hv*5)];
    c.fillRect(x+.8,y+.8,tile-1.6,tile-1.6);
    c.strokeStyle=hv>.5?'rgba(139,121,100,.21)':'rgba(10,9,11,.53)';
    c.lineWidth=1;c.strokeRect(x+.5,y+.5,tile-1,tile-1);
    c.fillStyle='rgba(181,150,119,.07)';
    c.fillRect(x+4,y+3,tile-9,1);
    if(v>.37)crack(c,x+tile*.5,y+tile*.5,v);
    if(hv>.93)rune(c,x+tile*.52,y+tile*.5,v,time);
    if(hv<.13){
      c.fillStyle='#161619';c.beginPath();c.ellipse(x+58,y+58,20,8,-.2,0,TAU);c.fill();
      c.fillStyle='#65594f';c.beginPath();c.moveTo(x+38,y+51);c.lineTo(x+52,y+36);c.lineTo(x+69,y+44);c.lineTo(x+78,y+60);c.lineTo(x+47,y+63);c.closePath();c.fill();
      c.strokeStyle='#8d7b66';c.lineWidth=1;c.stroke();
    }
    if(hv>.81&&v<.32){
      // Subtle lava fissure, far less bright than enemy attack telegraphs.
      c.save();c.shadowBlur=9;c.shadowColor='#9a422d';
      c.strokeStyle='rgba(153,57,35,.6)';c.lineWidth=3;c.beginPath();
      c.moveTo(x+7,y+79);c.lineTo(x+28,y+62);c.lineTo(x+41,y+68);
      c.lineTo(x+63,y+39);c.lineTo(x+87,y+28);c.stroke();
      c.strokeStyle='rgba(231,125,65,.42)';c.lineWidth=.8;c.stroke();c.restore();
    }
  }
  c.restore();
  c.save();c.translate(cx-player.x,cy-player.y);
  for(const o of terrainNear(player.x,player.y,w/2+100,h/2+100,seed))drawTerrain(c,o,time);
  c.restore();
  // Soft local illumination varies as the player travels through the world.
  const warmth=.07+.035*Math.sin(player.x/310)*Math.cos(player.y/270);
  const light=c.createRadialGradient(cx,cy,0,cx,cy,Math.max(180,Math.min(w,h)*.7));
  light.addColorStop(0,'rgba(235,190,130,'+warmth+')');
  light.addColorStop(1,'rgba(235,190,130,0)');
  c.fillStyle=light;c.fillRect(0,0,w,h);
  embers(c,w,h,player.x,player.y,time);
}
export function drawArenaForeground(c,w,h,time){
  // Keep the actor layer clear of screen-wide lighting overlays.
}
