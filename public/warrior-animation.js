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
export function drawWarrior(ctx, player, game, image, time) {
  const pose=warriorPose(player,game);
  const move=pose.name==='run';
  const stride=move?Math.sin(player.animationClock):0;
  const bob=move?Math.abs(Math.sin(player.animationClock))*1.1:Math.sin(time*2)*.35;
  const attack=pose.name==='attack',skill=pose.name==='skill';
  const anticipation=attack&&pose.progress<.3?smooth(pose.progress/.3):0;
  const follow=attack?smooth((pose.progress-.28)/.48):0;
  const spin=skill?pose.progress*TAU*1.35:0;
  const bodyLean=attack?-.035*anticipation+.055*follow:move?stride*.018:0;

  const atlasReady=Boolean(image?.complete&&image.naturalWidth===144&&image.naturalHeight===100);
  ctx.save();ctx.translate(player.x,player.y);
  ctx.globalAlpha=(player.invulnerable>0 && Math.sin(time*32)>0) ? .48 : 1;
  // Ground contact stays fixed while the image reacts to footfalls.
  ctx.fillStyle='#05040399';ctx.beginPath();ctx.ellipse(0,11,25,10,0,0,TAU);ctx.fill();
  if(skill){ctx.save();ctx.globalAlpha=.36;ctx.strokeStyle='#ddab69';ctx.lineWidth=2;
    ctx.beginPath();ctx.ellipse(0,8,36+Math.sin(time*18)*3,14,0,0,TAU);ctx.stroke();ctx.restore();}
  ctx.save();
  ctx.translate(0,-16+bob);
  // Directional rendered sprites stay upright; never rotate the portrait like a flat card.
  ctx.rotate(bodyLean);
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
    const kick=move?stride*side*4:0;
    ctx.save();ctx.translate(side*10,23+kick*.38);ctx.rotate(kick*.027);
    ctx.beginPath();ctx.roundRect(-7,-4,14,21,3);ctx.fill();ctx.stroke();
    ctx.fillStyle='#47454a';ctx.fillRect(-7,12,14,8);ctx.restore();
  }
  ctx.restore();
  // Cloak: contrasting crimsons, fabric lag during locomotion and turns.
  const sway=move?stride*2:Math.sin(time*1.7)*.8;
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
    // The rear atlas portrait has a missing head; use an upright rear rig instead.
    if(view.column===2){
      ctx.fillStyle='#29282d';ctx.strokeStyle='#9c866d';ctx.lineWidth=1.4;
      for(const side of [-1,1]){
        ctx.beginPath();ctx.roundRect(side*9-6,14+(move?stride*side*3:0),12,18,3);ctx.fill();ctx.stroke();
      }
      ctx.fillStyle='#35343b';ctx.beginPath();ctx.roundRect(-24,-27,48,40,10);ctx.fill();ctx.stroke();
      const cloak=ctx.createLinearGradient(-18,0,18,0);cloak.addColorStop(0,'#38171e');cloak.addColorStop(.5,'#743039');cloak.addColorStop(1,'#38171e');
      ctx.fillStyle=cloak;ctx.beginPath();ctx.moveTo(-17,-25);ctx.quadraticCurveTo(-24,1,-20+stride*1.5,27);ctx.lineTo(0,30);ctx.lineTo(20+stride*1.5,27);ctx.quadraticCurveTo(24,1,17,-25);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle='#77757a';for(const side of [-1,1]){ctx.beginPath();ctx.ellipse(side*20,-24,9,8,0,0,TAU);ctx.fill();ctx.stroke();}
      ctx.fillStyle='#30292b';ctx.beginPath();ctx.ellipse(0,-38,11,14,0,0,TAU);ctx.fill();ctx.stroke();
      ctx.strokeStyle='#786457';ctx.beginPath();ctx.moveTo(-7,-43);ctx.quadraticCurveTo(0,-49,7,-43);ctx.stroke();
    }else{
      ctx.drawImage(image,view.column*48,0,48,100,-34,-75,68,100);
    }
    ctx.restore();
  }else if(image?.complete&&image.naturalWidth){
    ctx.drawImage(image,-50,-72,100,100);
  }else{
    ctx.fillStyle='#5d5e61';ctx.strokeStyle='#d5b184';ctx.lineWidth=2;
    ctx.beginPath();ctx.ellipse(0,-16,21,24,0,0,TAU);ctx.fill();ctx.stroke();
  }
  ctx.restore();
  if(attack&&pose.progress>.20&&pose.progress<.78){
    ctx.save();ctx.rotate(pose.angle);
    const phase=smooth((pose.progress-.20)/.58);
    const width=game.cleaveAngle||Math.PI*2/3;
    const start=-width*.5+phase*width*.60;
    const end=Math.min(width*.5,start+width*.40);
    const alpha=Math.sin(Math.PI*clamp((pose.progress-.20)/.58,0,1));
    ctx.shadowBlur=14;ctx.shadowColor='#e69d51';
    arc(ctx,game.meleeRange*.85,start,end,
      'rgba(250,194,116,'+alpha+')',7);
    arc(ctx,game.meleeRange*.85,start,end,'rgba(243,227,191,'+alpha+')',1.5);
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
