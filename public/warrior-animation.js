// Sundered Gate: procedural Warrior animation controller (interim visual rig).
// Every pose is derived from simulation time, never from requestAnimationFrame count.
// Final 3D-rendered sprite atlases can replace this renderer without changing combat.
const TAU = Math.PI * 2;
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const smooth = t => { const v=clamp(t,0,1); return v*v*(3-2*v); };
const arc = (ctx,r,start,end,color,width) => {
  ctx.beginPath(); ctx.arc(0,0,r,start,end);ctx.strokeStyle=color;ctx.lineWidth=width;
  ctx.stroke();
};
// Atlas layout: front (0), right-side profile (1), rear (2).
// Mirrors the side view for left-facing, preserving upright character art.
export function warriorView(angle) {
  const sin=Math.sin(angle),cos=Math.cos(angle);
  return {column:sin>.5?0:sin<-.5?2:1,mirror:Math.abs(sin)<=.5 && cos<0};
}
export function warriorPose(player, game) {
  const attack=game.attackState;
  const skill=game.skillState;
  if (game.modeIsOver || player.hp<=0) return {name:'death',progress:1,angle:player.turn};
  if (skill) return {name:'skill',progress:clamp(skill.t/.53,0,1),angle:player.turn};
  if (attack) return {name:'attack',progress:clamp(attack.t/.36,0,1),angle:attack.angle};
  if (player.hurtTimer>0) return {name:'hurt',progress:1-clamp(player.hurtTimer/.28,0,1),angle:player.turn};
  return {name:player.moving?'run':'idle',progress:player.animationClock,angle:player.turn};
}
function drawSword(ctx,angle,lean=0){
  // Dynamic greatsword is drawn separately from armor so it actually swings.
  ctx.save();ctx.rotate(angle);
  ctx.translate(33,-5+lean);
  ctx.shadowColor='#d08a42';ctx.shadowBlur=5;
  const steel=ctx.createLinearGradient(0,-52,12,15);
  steel.addColorStop(0,'#f1e8d7');steel.addColorStop(.28,'#9b9aa2');
  steel.addColorStop(.7,'#4a4651');steel.addColorStop(1,'#dfb987');
  ctx.fillStyle=steel;ctx.strokeStyle='#c9b398';ctx.lineWidth=1.2;
  ctx.beginPath();ctx.moveTo(-5,-10);ctx.lineTo(-8,-47);ctx.lineTo(0,-61);
  ctx.lineTo(8,-47);ctx.lineTo(5,-10);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.strokeStyle='#da864b';ctx.lineWidth=1.5;
  ctx.beginPath();ctx.moveTo(0,-13);ctx.lineTo(0,-52);ctx.stroke();
  ctx.fillStyle='#a68a62';ctx.fillRect(-13,-11,26,5);
  ctx.fillStyle='#332a24';ctx.fillRect(-3,-6,6,19);
  ctx.fillStyle='#d6b47b';ctx.fillRect(-5,12,10,4);
  ctx.restore();
}
export function drawWarrior(ctx, player, game, image, time) {
  const pose=warriorPose(player,game);
  const move=pose.name==='run';
  const stride=move?Math.sin(player.animationClock):0;
  const bob=move?Math.abs(Math.sin(player.animationClock))*2.2:Math.sin(time*2)*.7;
  const attack=pose.name==='attack',skill=pose.name==='skill';
  const anticipation=attack&&pose.progress<.3?smooth(pose.progress/.3):0;
  const follow=attack?smooth((pose.progress-.28)/.48):0;
  const spin=skill?pose.progress*TAU*1.35:0;
  const bodyLean=attack?-.12*anticipation+.20*follow:move?stride*.05:0;
  const facing=pose.angle-Math.PI/2;
  const atlasReady=Boolean(image?.complete&&image.naturalWidth===144&&image.naturalHeight===100);
  ctx.save();ctx.translate(player.x,player.y);
  ctx.globalAlpha=(player.invulnerable>0 && Math.sin(time*32)>0) ? .48 : 1;
  // Ground contact stays fixed while the image reacts to footfalls.
  ctx.fillStyle='#05040399';ctx.beginPath();ctx.ellipse(0,11,25,10,0,0,TAU);ctx.fill();
  if(skill){ctx.save();ctx.globalAlpha=.36;ctx.strokeStyle='#ddab69';ctx.lineWidth=2;
    ctx.beginPath();ctx.ellipse(0,8,36+Math.sin(time*18)*3,14,0,0,TAU);ctx.stroke();ctx.restore();}
  ctx.translate(0,-16+bob);
  // Directional rendered sprites stay upright; never rotate the portrait like a flat card.
  ctx.rotate((atlasReady?0:facing)+bodyLean+spin);
  if(pose.name==='death'){
    ctx.rotate(-1.1);ctx.scale(1,.62);ctx.translate(0,6);
  }
  if(pose.name==='hurt'){
    ctx.translate(0,4*Math.sin((1-pose.progress)*Math.PI));
    ctx.rotate(.12*Math.sin(pose.progress*Math.PI));
  }
  // The three-view rendered atlas contains its own cloak and boots.
  // The fallback illustrated rig keeps its procedural clothing layers.
  if(!atlasReady){
  // Walking legs emerge from armor below its hip plate, with alternating strides.
  ctx.save();ctx.fillStyle='#29282d';ctx.strokeStyle='#aa9476';ctx.lineWidth=2;
  for(const side of [-1,1]){
    const kick=move?stride*side*7:0;
    ctx.save();ctx.translate(side*10,23+kick*.38);ctx.rotate(kick*.027);
    ctx.beginPath();ctx.roundRect(-7,-4,14,21,3);ctx.fill();ctx.stroke();
    ctx.fillStyle='#47454a';ctx.fillRect(-7,12,14,8);ctx.restore();
  }
  ctx.restore();
  // Cloak: contrasting crimsons, fabric lag during locomotion and turns.
  const sway=move?stride*4:Math.sin(time*1.7)*1.5;
  ctx.fillStyle='#5d2229';ctx.strokeStyle='#a45e56';ctx.lineWidth=1.4;
  ctx.beginPath();ctx.moveTo(-18,-10);ctx.quadraticCurveTo(-27,18,-23+sway,37);
  ctx.lineTo(-10+sway*.6,30);ctx.lineTo(1,38);ctx.lineTo(15+sway*.5,29);
  ctx.lineTo(26+sway,35);ctx.quadraticCurveTo(23,7,17,-11);ctx.closePath();ctx.fill();ctx.stroke();
  }
  if(atlasReady){
    // Packed 144x100 image: three transparent 48x100 portraits (front, right profile, rear).
    // Cardinal/diagonal direction is selected without altering combat hitboxes.
    const view=warriorView(pose.angle);
    ctx.save();
    if(view.mirror)ctx.scale(-1,1);
    ctx.drawImage(image,view.column*48,0,48,100,-34,-75,68,100);
    ctx.restore();
  }else if(image?.complete&&image.naturalWidth){
    ctx.drawImage(image,-50,-72,100,100);
  }else{
    ctx.fillStyle='#5d5e61';ctx.strokeStyle='#d5b184';ctx.lineWidth=2;
    ctx.beginPath();ctx.ellipse(0,-16,21,24,0,0,TAU);ctx.fill();ctx.stroke();
  }
  // The sword hand follows distinct anticipation, active slash and recovery arcs.
  let swordAngle=.52;
  if(attack){
    swordAngle=pose.progress<.3? .52-1.08*smooth(pose.progress/.3)
      :-.56+2.7*smooth((pose.progress-.3)/.58);
  }else if(skill){swordAngle=spin*.8-.8;}
  else if(move){swordAngle=.48+stride*.12;}
  drawSword(ctx,swordAngle,move?stride:0);
  ctx.restore();
  if(attack&&pose.progress>.23&&pose.progress<.85){
    ctx.save();ctx.rotate(pose.angle);
    const phase=smooth((pose.progress-.23)/.62);
    const width=game.cleaveAngle||Math.PI*2/3;
    const start=-width*.55+phase*width*.76;
    ctx.shadowBlur=14;ctx.shadowColor='#e69d51';
    arc(ctx,game.meleeRange*.85,start,start+width*.3,
      'rgba(250,194,116,'+(1-Math.abs(phase-.5)*1.15)+')',7);
    arc(ctx,game.meleeRange*.85,start,start+width*.3,'#f3e3bf',1.5);
    ctx.restore();
  }
  if(skill){
    ctx.save();ctx.rotate(spin);
    ctx.shadowColor='#e59a4d';ctx.shadowBlur=18;
    const opacity=.2+.65*(1-Math.abs(pose.progress-.55)*1.2);
    arc(ctx,110,-1.45,1.45,'rgba(251,184,96,'+clamp(opacity,0,1)+')',8);
    arc(ctx,122,1.7,4.35,'rgba(245,210,153,'+clamp(opacity*.7,0,1)+')',3);
    ctx.restore();
  }
  ctx.restore();
}
