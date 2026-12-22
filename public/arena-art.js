// Broken Threshold environment — deterministic world-space set dressing.
// Rendering only; never alters combat hit boxes or movement.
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
export function drawArenaBackdrop(c,view,player,time){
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
  // Overlay atmospheric god-rays; keep subtle to protect enemies/attacks.
  c.save();c.globalCompositeOperation='screen';
  const light=c.createLinearGradient(w*.1,0,w*.76,h);
  light.addColorStop(0,'rgba(210,185,147,.1)');
  light.addColorStop(1,'rgba(210,185,147,0)');
  c.fillStyle=light;c.beginPath();c.moveTo(w*.09,0);c.lineTo(w*.28,0);
  c.lineTo(w*.79,h);c.lineTo(w*.57,h);c.closePath();c.fill();c.restore();
  embers(c,w,h,player.x,player.y,time);
}
export function drawArenaForeground(c,w,h,time){
  // No world-space actor occlusion; a light atmosphere pass only.
  const fog=c.createLinearGradient(0,h*.5,0,h);
  fog.addColorStop(0,'rgba(26,22,23,0)');
  fog.addColorStop(1,'rgba(37,21,19,.1)');
  c.fillStyle=fog;c.fillRect(0,h*.5,w,h*.5);
}
