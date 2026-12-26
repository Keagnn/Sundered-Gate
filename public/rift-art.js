// Shared existing Hellfire Rift artwork for combat and the skill shop.
export function drawRiftWaves(ctx,g,quality=2){
  for(const w of g.riftWaves){
    const reach=w.length*Math.min(1,w.t/.48),fade=Math.min(1,(4.5-w.t)/.5);
    ctx.save();ctx.translate(w.x,w.y);ctx.rotate(w.angle);ctx.globalAlpha=fade;
    const step=12;
    for(let x=0;x<reach;x+=step){
      const i=Math.floor(x/step),j=Math.sin(i*2.31)*w.width*.23,half=w.width*(.72+.28*Math.sin(i*1.7)**2);
      const dx=Math.min(step,reach-x);
      ctx.fillStyle='#e64a181f';ctx.fillRect(x,j-half-12,dx,half*2+24);
      ctx.fillStyle='#75271988';ctx.fillRect(x,j-half,dx,half*2);
      ctx.fillStyle='#29171c';ctx.fillRect(x,j-half*.72,dx,half*1.44);
      ctx.fillStyle='#e94a20';ctx.fillRect(x,j-half*.48,dx,half*.96);
      ctx.fillStyle='#ff9d32';ctx.fillRect(x,j-half*.22,dx,half*.44);
      ctx.fillStyle='#fff0a0';ctx.fillRect(x,j-2,dx,4);
      ctx.fillStyle='#ffb648';ctx.fillRect(x+2,j+(i%2?1:-1)*half*.8,3,3);
    }
    ctx.globalAlpha=fade*.7*(w.t<.65?1:0);ctx.shadowColor='#ff6b18';ctx.shadowBlur=quality===2?8:0;
    ctx.fillStyle='#ffcf69';ctx.fillRect(Math.max(0,reach-8),-w.width*.35,8,w.width*.7);
    ctx.restore();
  }
}
