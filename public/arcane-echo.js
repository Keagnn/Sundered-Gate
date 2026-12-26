// Run-unlocked basic-attack mechanic. No ability damage multiplier, additional
// projectile, or unbounded state is introduced.
import {BASE_MOVE_SPEED} from './player-movement.js';
export const SORCERER_BASE=Object.freeze({health:110,damage:45,cooldown:1.25,speed:BASE_MOVE_SPEED});
export const ARCANE_ECHO=Object.freeze({every:4,damageMultiplier:1.5,splashMultiplier:.5,radiusMultiplier:1.45,burstCap:18});
export const ARCANE_ECHO_UPGRADE=Object.freeze({
 id:'arcane_echo',name:'ARCANE ECHO',symbol:'✵',sorcererOnly:true,fixedRarity:'Rare',unlockOnly:true,
 detail:()=> 'Every fourth basic bolt deals 150% direct damage and bursts in a 45% larger radius for 50% of the empowered hit. Once per bolt.',
 eligible:g=>!g.arcaneEchoUnlocked,
 apply:g=>{if(!g.arcaneEchoUnlocked){g.arcaneEchoUnlocked=true;g.arcaneCharge=0;}}
});
export function advanceArcaneEcho(g){
 if(!g.arcaneEchoUnlocked)return false;
 g.arcaneCharge=((g.arcaneCharge||0)+1)%ARCANE_ECHO.every;
 return g.arcaneCharge===0;
}
export function arcaneImpactSpec(b,baseRadius){
 const echo=b.arcaneEcho&&!b.echoSpent;
 const result={echo,radius:echo?Math.min(320,baseRadius*ARCANE_ECHO.radiusMultiplier):baseRadius,damage:b.damage*(echo?ARCANE_ECHO.splashMultiplier:.55)};
 // Empowerment is consumed on the first hit; subsequent pierces remain ordinary bolts.
 if(echo){b.echoSpent=true;b.damage/=ARCANE_ECHO.damageMultiplier;b.r=7;}
 return result;
}
export function addArcaneEchoBurst(g,x,y,r){
 const list=g.arcaneEchoBursts;if(list.length>=ARCANE_ECHO.burstCap)list.shift();
 list.push({x,y,r,t:0});
}
export function drawArcaneEchoBurst(c,b){
 const q=Math.min(1,b.t/.42),fade=1-q,r=b.r*Math.min(1,.12+q*2.5);
 c.save();c.translate(b.x,b.y);
 c.globalAlpha=fade*.20;c.fillStyle='#3175e7';c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill();
 for(let j=0;j<3;j++){
  c.strokeStyle=['#367beb','#87d8ff','#edfaff'][j];c.lineWidth=4-j;
  c.globalAlpha=fade*(.8-j*.12);const rr=Math.max(1,r-j*5);
  for(let i=0;i<8;i++){const a=i*Math.PI/4+q*.5*(j%2?-1:1);c.beginPath();c.arc(0,0,rr,a,a+.49);c.stroke();}
 }
 for(let i=0;i<12;i++){const a=i*2.39996+q*.35,d=r*(.48+.45*Math.sin(i*1.7)**2);
  c.globalAlpha=fade*.9;c.fillStyle=i%3?'#7bc9ff':'#effaff';c.fillRect(Math.round(Math.cos(a)*d),Math.round(Math.sin(a)*d-q*13),i%3?3:5,i%3?2:4);
 }
 c.restore();
}
