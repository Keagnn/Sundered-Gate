// SUNDERED GATE 0.2 — standalone HTML Canvas roguelite; no frameworks or art dependencies.
// Gameplay rules, name, weapon graphics, and enemies can be swapped as the theme evolves.
const $ = id => document.getElementById(id);
const canvas = $('gameCanvas');
const ctx = canvas.getContext('2d', { alpha: false });
const shell = $('gameShell');
const layers = ['startOverlay', 'upgradeOverlay', 'pauseOverlay', 'endOverlay'];
const keys = new Set();
const joystick = { x: 0, y: 0, pointerId: null };
const drag = { x: 0, y: 0, pointerId: null, startX: 0, startY: 0 };
let viewWidth = 800, viewHeight = 550, lastFrame = performance.now();
let game = null, mode = 'ready', runToken = null;
let leaderboardAvailable = false;

const upgrades = [
  { id:'haste', symbol:'⚡', name:'RAPID CAST', detail:'Attack 18% faster.', apply:g=>g.attackCooldown *= .82 },
  { id:'damage', symbol:'✸', name:'OVERCHARGE', detail:'Projectiles deal +35% damage.', apply:g=>g.damage *= 1.35 },
  { id:'multi', symbol:'✧', name:'DOUBLE SHOT', detail:'Fire one extra projectile.', apply:g=>g.projectilesPerShot = Math.min(5, g.projectilesPerShot + 1) },
  { id:'speed', symbol:'➤', name:'SWIFT STEP', detail:'Move 18% faster.', apply:g=>g.player.speed *= 1.18 },
  { id:'range', symbol:'◎', name:'GRAVITY WELL', detail:'Collect energy from farther away.', apply:g=>g.pickupRange += 38 },
  { id:'armor', symbol:'❖', name:'VITAL CORE', detail:'+25 max health and heal 35.', apply:g=>{g.player.maxHp+=25;g.player.hp=Math.min(g.player.maxHp,g.player.hp+35);} },
  { id:'pierce', symbol:'⇢', name:'PHASE ROUNDS', detail:'Projectiles pierce an extra enemy.', apply:g=>g.pierce=Math.min(4,g.pierce+1) },
  { id:'heal', symbol:'✚', name:'SECOND WIND', detail:'Restore 50 health.', apply:g=>g.player.hp=Math.min(g.player.maxHp,g.player.hp+50) }
];

function resetGame() {
  game = {
    time:0, kills:0, bossKills:0, level:1, xp:0, xpRequired:10,
    player:{x:0,y:0,r:15,speed:235,hp:100,maxHp:100,invulnerable:0,turn:0},
    enemies:[], bullets:[], drops:[], particles:[],
    attackCooldown:.45, damage:35, projectilesPerShot:1, pierce:0, pickupRange:90,
    fireTimer:.27, spawnTimer:.8, nextBossAt:75, pendingUpgrade:false, upgradeChoices:[],
    lastUiRefresh:0, screenShake:0
  };
  runToken = null;
  updateHud();
}

function isVisible(id, visible) { $(id).classList.toggle('hidden', !visible); }
function showOnlyOverlay(id) { layers.forEach(name => isVisible(name, id === name)); }
function timeLabel(seconds) { const t=Math.max(0,Math.floor(seconds));return `${String(Math.floor(t/60)).padStart(2,'0')}:${String(t%60).padStart(2,'0')}`; }
function scoreNow(g=game) { return g.kills*100 + g.bossKills*500 + Math.floor(g.time)*3; }
function clamp(x,min,max) { return Math.max(min,Math.min(max,x)); }
function random(min,max){return min+Math.random()*(max-min);}
function d2(ax,ay,bx,by){const x=ax-bx,y=ay-by;return x*x+y*y;}
function lerp(a,b,t){return a+(b-a)*t;}

async function requestJson(url, options) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(url, { ...options, signal:controller.signal, headers: { 'Content-Type':'application/json', ...(options?.headers||{}) } });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Request failed');
    return data;
  } finally { clearTimeout(timeout); }
}

function setConnection(connected, label) {
  $('connectionDot').className = `connection-dot ${connected ? 'online' : 'offline'}`;
  $('connectionLabel').textContent = label;
}

async function loadLeaderboard() {
  $('refreshBoardBtn').disabled = true;
  try {
    const data = await requestJson('/api/leaderboard');
    leaderboardAvailable = true;
    const local = data.scope === 'local';
    $('boardScope').textContent = local ? 'LOCAL DEV' : 'GLOBAL';
    document.querySelector('.leaderboard-intro').textContent = local
      ? 'Local development scores. Deploy with Supabase for rankings shared worldwide.'
      : 'Live scores, shared by every player of the deployed game.';
    setConnection(true, local ? 'Local leaderboard online' : 'Global leaderboard online');
    renderLeaderboard(data.scores || []);
  } catch (e) {
    leaderboardAvailable = false;
    $('boardScope').textContent = 'OFFLINE';
    $('leaderboardList').replaceChildren();
    const empty=document.createElement('div');
    empty.className='board-empty';
    empty.textContent = 'Leaderboard is unavailable. Gameplay still works in practice mode.';
    $('leaderboardList').append(empty);
    setConnection(false, 'Leaderboard unavailable');
  } finally { $('refreshBoardBtn').disabled = false; }
}

function renderLeaderboard(scores) {
  const list = $('leaderboardList');
  list.replaceChildren();
  if (!scores.length) {
    const el=document.createElement('div');el.className='board-empty';
    el.textContent='No scores yet. Be the first survivor on the board.';
    list.append(el);return;
  }
  scores.forEach((score,index)=>{
    const entry=document.createElement('div');entry.className='board-entry';
    const rank=document.createElement('span');rank.className='rank';rank.textContent=String(index+1).padStart(2,'0');
    const detail=document.createElement('div');detail.className='player-detail';
    const name=document.createElement('strong');name.textContent=score.player_name;
    const sub=document.createElement('small');sub.textContent=`LVL ${score.level} · ${timeLabel(score.duration_seconds)} survived`;
    detail.append(name,sub);
    const points=document.createElement('span');points.className='player-score';points.textContent=Number(score.score).toLocaleString();
    entry.append(rank,detail,points);list.append(entry);
  });
}

async function startRun() {
  resetGame(); mode='playing'; showOnlyOverlay(null);
  $('pauseBtn').disabled = false;
  $('formMessage').textContent='';
  keys.clear(); joystick.x=0;joystick.y=0;drag.x=0;drag.y=0;
  if (window.matchMedia('(max-width: 650px)').matches) shell.scrollIntoView({behavior:'smooth',block:'center'});
  try {const response=await requestJson('/api/run/start',{method:'POST',body:'{}'});runToken=response.token;}
  catch {runToken=null;}
}
function pauseRun() {
  if (mode!=='playing') return;
  mode='paused';showOnlyOverlay('pauseOverlay');$('pauseBtn').textContent='▶';
  keys.clear(); joystick.x=joystick.y=0; drag.x=drag.y=0; updateJoystickKnob();
}
function resumeRun() {
  if (mode!=='paused') return;
  mode='playing'; showOnlyOverlay(null);$('pauseBtn').textContent='Ⅱ';lastFrame=performance.now();
}
function endRun() {
  if (mode!=='playing') return;
  mode='over';showOnlyOverlay('endOverlay');$('pauseBtn').disabled=true;
  $('endScore').textContent=scoreNow().toLocaleString();
  $('endTime').textContent=timeLabel(game.time);
  $('endKills').textContent=game.kills.toLocaleString();
  $('submitScoreBtn').disabled=false;
  $('scoreForm').classList.remove('hidden');
  $('formMessage').className='form-message';
  $('formMessage').textContent=runToken ? 'Save your run to the leaderboard.' : 'Practice run — leaderboard connection unavailable. This score cannot be submitted.';
  if (!runToken) $('submitScoreBtn').disabled=true;
  try { $('playerName').value=localStorage.getItem('sg-player-name')||''; } catch {}
}
async function saveScore(event) {
  event.preventDefault();
  if (!game || mode!=='over' || !runToken) return;
  const name=$('playerName').value.trim();
  if (!/^[A-Za-z0-9 _-]{2,18}$/.test(name)) {
    $('formMessage').className='form-message error';$('formMessage').textContent='Use 2–18 letters, numbers, spaces, _ or -.';return;
  }
  const btn=$('submitScoreBtn');btn.disabled=true;btn.textContent='SAVING…';
  const params={token:runToken,name,kills:game.kills,bossKills:game.bossKills,durationSeconds:Math.floor(game.time),level:game.level};
  try {
    const result=await requestJson('/api/run/finish',{method:'POST',body:JSON.stringify(params)});
    runToken=null;
    try{localStorage.setItem('sg-player-name',name);}catch{}
    $('formMessage').className='form-message success';
    $('formMessage').textContent=`Score ${result.score.toLocaleString()} saved! You’re on the board.`;
    btn.textContent='SAVED ✓';
    await loadLeaderboard();
  } catch(e) {
    btn.disabled=false;btn.textContent='SAVE SCORE ↗';
    $('formMessage').className='form-message error';$('formMessage').textContent=e.message || 'Could not submit score.';
  }
}

function resizeCanvas() {
  const bounds=canvas.getBoundingClientRect();
  const w=Math.max(1,Math.round(bounds.width)),h=Math.max(1,Math.round(bounds.height));
  const dpr=Math.min(2,window.devicePixelRatio||1);
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  }
  viewWidth=w;viewHeight=h;
  ctx.setTransform(dpr,0,0,dpr,0,0);
}

function spawnEnemy(boss=false) {
  const p=game.player;
  const angle=random(0,Math.PI*2);
  const distance=Math.hypot(viewWidth,viewHeight)*.55+random(50,180);
  const elite=!boss && Math.random()<.055+Math.min(.1,game.time/1300);
  const hp=boss ? 680+game.time*4.1 : elite ? 115+game.time*.55 : 43+game.time*.20;
  game.enemies.push({x:p.x+Math.cos(angle)*distance,y:p.y+Math.sin(angle)*distance,
    r:boss?36:elite?21:random(11,16),speed:boss?44:elite?65:random(65,88)+Math.min(80,game.time*.12),
    hp,maxHp:hp,boss,elite,spin:random(0,Math.PI*2),flash:0,contact:0 });
}
function newParticle(x,y,color,n=5,size=3) {
  for(let i=0;i<n;i++)game.particles.push({x,y,vx:random(-150,150),vy:random(-150,150),life:random(.2,.65),maxLife:.65,size:random(1.2,size),color});
}
function shoot() {
  const p=game.player;
  let closest=null, shortest=480*480;
  for(const e of game.enemies){const distance=d2(p.x,p.y,e.x,e.y);if(distance<shortest){shortest=distance;closest=e;}}
  if(!closest)return;
  const angle=Math.atan2(closest.y-p.y,closest.x-p.x);
  const count=game.projectilesPerShot;
  for(let i=0;i<count;i++){
    const a=angle+(i-(count-1)/2)*.16;
    game.bullets.push({x:p.x+Math.cos(a)*20,y:p.y+Math.sin(a)*20,vx:Math.cos(a)*650,vy:Math.sin(a)*650,r:5,life:.9,damage:game.damage,remaining:game.pierce+1,hit:new Set()});
  }
  game.player.turn=angle;
  newParticle(p.x+Math.cos(angle)*23,p.y+Math.sin(angle)*23,'#b6a0ff',2,3);
}
function dropLoot(enemy) {
  const xp=enemy.boss?15:enemy.elite?4:Math.random()<.25?2:1;
  game.drops.push({x:enemy.x,y:enemy.y,r:enemy.boss?10:7,type:'xp',value:xp,bob:random(0,6)});
  if((enemy.elite||enemy.boss)&&Math.random()<.7)game.drops.push({x:enemy.x+19,y:enemy.y-16,r:9,type:'heal',value:enemy.boss?35:14,bob:random(0,6)});
}
function killEnemy(enemy) {
  enemy.hp=0;game.kills++;
  if(enemy.boss)game.bossKills++;
  dropLoot(enemy);newParticle(enemy.x,enemy.y,enemy.boss?'#ff5a8e':'#79ebf0',enemy.boss?25:9,enemy.boss?6:4);
  game.screenShake=Math.max(game.screenShake,enemy.boss?10:2);
}
function tickGame(dt) {
  const g=game,p=g.player;
  g.time+=dt;
  if(p.invulnerable>0)p.invulnerable-=dt;
  g.screenShake=Math.max(0,g.screenShake-dt*22);
  let dx=0,dy=0;
  if(keys.has('KeyW')||keys.has('ArrowUp'))dy--;
  if(keys.has('KeyS')||keys.has('ArrowDown'))dy++;
  if(keys.has('KeyA')||keys.has('ArrowLeft'))dx--;
  if(keys.has('KeyD')||keys.has('ArrowRight'))dx++;
  dx+=joystick.x+drag.x;dy+=joystick.y+drag.y;
  const mag=Math.hypot(dx,dy);if(mag>.01){p.x+=dx/Math.max(1,mag)*p.speed*dt;p.y+=dy/Math.max(1,mag)*p.speed*dt;}
  g.spawnTimer-=dt;
  if(g.spawnTimer<=0&&g.enemies.length<175){spawnEnemy();g.spawnTimer=Math.max(.17,.73-g.time*.00135)*random(.73,1.2);}
  if(g.time>=g.nextBossAt){spawnEnemy(true);g.nextBossAt+=75;}
  for(const e of g.enemies){
    const angle=Math.atan2(p.y-e.y,p.x-e.x),dist=Math.hypot(p.x-e.x,p.y-e.y);
    if(dist>p.r+e.r*.7){e.x+=Math.cos(angle)*e.speed*dt;e.y+=Math.sin(angle)*e.speed*dt;}
    e.flash=Math.max(0,e.flash-dt);
    e.spin+=dt*(e.boss?-.65:1);
    if(dist<p.r+e.r*.75&&p.invulnerable<=0){
      const damage=e.boss?24:e.elite?16:12;
      p.hp=Math.max(0,p.hp-damage);p.invulnerable=.75;
      g.screenShake=8;newParticle(p.x,p.y,'#ff748b',12,4);
    }
  }
  g.fireTimer-=dt;
  if(g.fireTimer<=0){shoot();g.fireTimer=Math.max(.065,g.attackCooldown);}
  for(const bullet of g.bullets){
    bullet.x+=bullet.vx*dt;bullet.y+=bullet.vy*dt;bullet.life-=dt;
    for(const e of g.enemies){
      if(e.hp<=0||bullet.hit.has(e)||d2(bullet.x,bullet.y,e.x,e.y)>(bullet.r+e.r)**2)continue;
      bullet.hit.add(e);bullet.remaining--;
      e.hp-=bullet.damage;e.flash=.10;
      newParticle(bullet.x,bullet.y,'#d1c6ff',3,3);
      if(e.hp<=0)killEnemy(e);
      if(bullet.remaining<=0){bullet.life=0;break;}
    }
  }
  g.bullets=g.bullets.filter(b=>b.life>0);
  g.enemies=g.enemies.filter(e=>e.hp>0);
  for(const drop of g.drops){
    drop.bob+=dt*5;
    const dist=Math.hypot(drop.x-p.x,drop.y-p.y);
    if(dist<g.pickupRange&&dist>1){drop.x+=(p.x-drop.x)/dist*Math.min(dist,280*dt);drop.y+=(p.y-drop.y)/dist*Math.min(dist,280*dt);}
    if(dist<p.r+drop.r+5){
      if(drop.type==='xp')g.xp+=drop.value;
      else p.hp=Math.min(p.maxHp,p.hp+drop.value);
      drop.collected=true;newParticle(drop.x,drop.y,drop.type==='xp'?'#b99dff':'#7df3ac',4,3);
    }
  }
  g.drops=g.drops.filter(d=>!d.collected);
  for(const particle of g.particles){particle.x+=particle.vx*dt;particle.y+=particle.vy*dt;particle.life-=dt;particle.vx*=.97;particle.vy*=.97;}
  g.particles=g.particles.filter(p=>p.life>0).slice(-500);
  if(p.hp<=0){updateHud();endRun();return;}
  if(g.xp>=g.xpRequired){g.xp-=g.xpRequired;g.level++;g.xpRequired=Math.ceil(8+g.level*5.5);triggerUpgrade();}
  g.lastUiRefresh+=dt;
  if(g.lastUiRefresh>.09){g.lastUiRefresh=0;updateHud();}
}
function triggerUpgrade(){
  mode='upgrade';$('upgradeLevel').textContent=game.level;
  const options=[...upgrades].sort(()=>Math.random()-.5).slice(0,3);
  const target=$('upgradeOptions');target.replaceChildren();
  for(const upgrade of options){
    const button=document.createElement('button');button.className='upgrade-card';button.type='button';
    const symbol=document.createElement('span');symbol.className='upgrade-symbol';symbol.textContent=upgrade.symbol;
    const title=document.createElement('strong');title.textContent=upgrade.name;
    const detail=document.createElement('small');detail.textContent=upgrade.detail;
    button.append(symbol,title,detail);
    button.addEventListener('click',()=>{upgrade.apply(game);mode='playing';showOnlyOverlay(null);updateHud();lastFrame=performance.now();});
    target.append(button);
  }
  showOnlyOverlay('upgradeOverlay');
}
function updateHud(){
  if(!game)return;
  $('hudScore').textContent=String(scoreNow()).padStart(6,'0');
  $('hudKills').textContent=game.kills;
  $('hudTime').textContent=timeLabel(game.time);
  $('healthBar').style.width=`${100*game.player.hp/game.player.maxHp}%`;
  $('hpText').textContent=`${Math.ceil(game.player.hp)} / ${game.player.maxHp}`;
  $('xpBar').style.width=`${clamp(100*game.xp/game.xpRequired,0,100)}%`;
  $('levelText').textContent=`LVL ${game.level}`;
  const boss=game.enemies.find(e=>e.boss);
  isVisible('bossTrack',Boolean(boss));
  if(boss){const percent=100*boss.hp/boss.maxHp;$('bossBar').style.width=`${percent}%`;$('bossPercent').textContent=`${Math.ceil(percent)}%`;}
}

function poly(cx,cy,r,sides,rotation=0){ctx.beginPath();for(let i=0;i<sides;i++){const a=i/sides*Math.PI*2+rotation;if(i===0)ctx.moveTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);else ctx.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);}ctx.closePath();}
function renderGame(timestamp){
  resizeCanvas();
  const w=viewWidth,h=viewHeight;
  const cx=w/2,cy=h/2;
  ctx.fillStyle='#0a1224';ctx.fillRect(0,0,w,h);
  const player=game?.player||{x:0,y:0};
  const sx=-player.x%55,sy=-player.y%55;
  ctx.beginPath();ctx.strokeStyle='#6476b01a';ctx.lineWidth=1;
  for(let x=sx-55;x<w+55;x+=55){ctx.moveTo(x,0);ctx.lineTo(x,h);}
  for(let y=sy-55;y<h+55;y+=55){ctx.moveTo(0,y);ctx.lineTo(w,y);}ctx.stroke();
  const largeOffsetX=-player.x%275,largeOffsetY=-player.y%275;
  ctx.beginPath();ctx.strokeStyle='#8a98d015';
  for(let x=largeOffsetX-275;x<w+275;x+=275){ctx.moveTo(x,0);ctx.lineTo(x,h);}
  for(let y=largeOffsetY-275;y<h+275;y+=275){ctx.moveTo(0,y);ctx.lineTo(w,y);}ctx.stroke();
  const time=timestamp/1000;
  for(let i=0;i<38;i++){
    const a=(i*73.13+17-player.x*.025)%w;
    const b=(i*137.73+27-player.y*.025)%h;
    const x=(a+w)%w,y=(b+h)%h;
    ctx.fillStyle=`rgba(149,184,255,${.12+.12*Math.sin(time*.8+i)**2})`;
    ctx.fillRect(x,y,i%5===0?2:1,i%5===0?2:1);
  }
  if(!game)return;
  ctx.save();
  const shake=game.screenShake;
  if(shake>0)ctx.translate(random(-shake,shake),random(-shake,shake));
  ctx.translate(cx-player.x,cy-player.y);
  const minX=player.x-w/2-60,maxX=player.x+w/2+60,minY=player.y-h/2-60,maxY=player.y+h/2+60;
  for(const drop of game.drops){
    if(drop.x<minX||drop.x>maxX||drop.y<minY||drop.y>maxY)continue;
    const yy=drop.y+Math.sin(drop.bob)*3;
    ctx.save();ctx.shadowBlur=16;ctx.shadowColor=drop.type==='xp'?'#956fff':'#5fffa3';
    if(drop.type==='xp'){
      ctx.fillStyle='#ba9dff';ctx.beginPath();ctx.moveTo(drop.x,yy-9);ctx.lineTo(drop.x+6,yy);ctx.lineTo(drop.x,yy+9);ctx.lineTo(drop.x-6,yy);ctx.fill();
      ctx.fillStyle='#e9ddff';ctx.fillRect(drop.x-1,yy-4,2,7);
    }else{ctx.fillStyle='#5df5ad';ctx.beginPath();ctx.arc(drop.x,yy,7,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#123c31';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(drop.x-4,yy);ctx.lineTo(drop.x+4,yy);ctx.moveTo(drop.x,yy-4);ctx.lineTo(drop.x,yy+4);ctx.stroke();}
    ctx.restore();
  }
  for(const bullet of game.bullets){
    if(bullet.x<minX||bullet.x>maxX||bullet.y<minY||bullet.y>maxY)continue;
    ctx.save();ctx.shadowBlur=20;ctx.shadowColor='#b38aff';ctx.strokeStyle='#ae89ff';ctx.lineWidth=4;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(bullet.x,bullet.y);ctx.lineTo(bullet.x-bullet.vx*.027,bullet.y-bullet.vy*.027);ctx.stroke();
    ctx.fillStyle='#f6eaff';ctx.beginPath();ctx.arc(bullet.x,bullet.y,3.5,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  for(const e of game.enemies){
    if(e.x<minX||e.x>maxX||e.y<minY||e.y>maxY)continue;
    ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.spin);
    ctx.shadowBlur=e.boss?23:e.elite?13:7;ctx.shadowColor=e.boss?'#ff3673':e.elite?'#ffa457':'#f35f8a';
    ctx.fillStyle=e.flash>0?'#ffffff':e.boss?'#a72756':e.elite?'#cb7e53':'#872c5b';
    ctx.strokeStyle=e.boss?'#ff83a2':e.elite?'#ffc67a':'#f47ba0';ctx.lineWidth=e.boss?3:2;
    poly(0,0,e.r,e.boss?8:e.elite?6:5,0);ctx.fill();ctx.stroke();
    ctx.fillStyle=e.boss?'#ffb3c7':'#fac1d2';ctx.shadowBlur=0;
    ctx.beginPath();ctx.arc(0,0,e.r*.37,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#63203e';ctx.beginPath();ctx.arc(0,0,e.r*.16,0,Math.PI*2);ctx.fill();ctx.restore();
    if(e.boss||e.elite){ctx.fillStyle='#300f28';ctx.fillRect(e.x-e.r,e.y-e.r-11,e.r*2,4);ctx.fillStyle=e.boss?'#fa4c78':'#ffc069';ctx.fillRect(e.x-e.r,e.y-e.r-11,2*e.r*(e.hp/e.maxHp),4);}
  }
  for(const particle of game.particles){
    ctx.globalAlpha=Math.max(0,particle.life/particle.maxLife);
    ctx.fillStyle=particle.color;ctx.fillRect(particle.x,particle.y,particle.size,particle.size);
  }ctx.globalAlpha=1;
  ctx.save();ctx.translate(player.x,player.y);
  const flicker=player.invulnerable>0&&Math.sin(time*32)>0;
  ctx.globalAlpha=flicker?.45:1;
  ctx.shadowBlur=25;ctx.shadowColor='#8e86ff';
  ctx.strokeStyle='#bdb1ff';ctx.lineWidth=2;
  ctx.fillStyle='#464cc4';poly(0,0,player.r+1,6,Math.PI/6);ctx.fill();ctx.stroke();
  ctx.fillStyle='#b6b8ff';poly(0,0,9,4,Math.PI/4);ctx.fill();
  ctx.fillStyle='#f0ebff';ctx.beginPath();ctx.arc(0,0,3,0,Math.PI*2);ctx.fill();
  ctx.rotate(game.player.turn);ctx.fillStyle='#c5adff';ctx.fillRect(10,-3.5,18,7);ctx.fillStyle='#f5e8ff';ctx.fillRect(25,-2,6,4);
  ctx.restore();ctx.restore();
  const vignette=ctx.createRadialGradient(cx,cy,Math.min(w,h)*.14,cx,cy,Math.max(w,h)*.82);
  vignette.addColorStop(0,'#00000000');vignette.addColorStop(1,'#03051388');ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h);
}

function loop(now){
  const dt=clamp((now-lastFrame)/1000,0,.04);lastFrame=now;
  if(mode==='playing')tickGame(dt);
  renderGame(now);
  requestAnimationFrame(loop);
}

function updateJoystickKnob(){
  $('joystickKnob').style.left=`calc(50% + ${joystick.x*32}px)`;
  $('joystickKnob').style.top=`calc(50% + ${joystick.y*32}px)`;
}
function setJoystickPointer(event){
  const rect=$('joystick').getBoundingClientRect();
  const mx=rect.left+rect.width/2,my=rect.top+rect.height/2;
  const dx=event.clientX-mx,dy=event.clientY-my,dist=Math.hypot(dx,dy);
  const power=clamp(dist/(rect.width*.34),0,1);
  joystick.x=dist?dx/dist*power:0;joystick.y=dist?dy/dist*power:0;
  updateJoystickKnob();
}
$('joystick').addEventListener('pointerdown',e=>{
  if(mode!=='playing'||joystick.pointerId!==null)return;
  e.preventDefault();joystick.pointerId=e.pointerId;$('joystick').setPointerCapture(e.pointerId);setJoystickPointer(e);
});
$('joystick').addEventListener('pointermove',e=>{if(joystick.pointerId===e.pointerId)setJoystickPointer(e);});
function stopJoystick(e){if(joystick.pointerId!==e.pointerId)return;joystick.pointerId=null;joystick.x=joystick.y=0;updateJoystickKnob();}
$('joystick').addEventListener('pointerup',stopJoystick);$('joystick').addEventListener('pointercancel',stopJoystick);

// Dragging anywhere on the arena is an additional touch / mouse movement option.
canvas.addEventListener('pointerdown',e=>{
  if(mode!=='playing'||drag.pointerId!==null)return;
  drag.pointerId=e.pointerId;drag.startX=e.clientX;drag.startY=e.clientY;
  canvas.setPointerCapture(e.pointerId);e.preventDefault();
});
canvas.addEventListener('pointermove',e=>{
  if(drag.pointerId!==e.pointerId)return;
  const dx=e.clientX-drag.startX,dy=e.clientY-drag.startY,dist=Math.hypot(dx,dy);
  const amount=clamp(dist/58,0,1);drag.x=dist?dx/dist*amount:0;drag.y=dist?dy/dist*amount:0;
});
function stopDrag(e){if(drag.pointerId!==e.pointerId)return;drag.pointerId=null;drag.x=drag.y=0;}
canvas.addEventListener('pointerup',stopDrag);canvas.addEventListener('pointercancel',stopDrag);
window.addEventListener('keydown',e=>{
  if(document.activeElement?.tagName==='INPUT')return;
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();
  if((e.code==='KeyP'||e.code==='Escape')&&!e.repeat){if(mode==='playing')pauseRun();else if(mode==='paused')resumeRun();return;}
  if(e.code==='Enter'&&mode==='ready'){startRun();return;}
  keys.add(e.code);
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{keys.clear();if(mode==='playing')pauseRun();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='playing')pauseRun();});
$('startBtn').addEventListener('click',startRun);
$('restartBtn').addEventListener('click',startRun);
$('resumeBtn').addEventListener('click',resumeRun);
$('pauseBtn').addEventListener('click',()=>mode==='playing'?pauseRun():mode==='paused'?resumeRun():null);
$('refreshBoardBtn').addEventListener('click',loadLeaderboard);
$('scoreForm').addEventListener('submit',saveScore);

resetGame();showOnlyOverlay('startOverlay');resizeCanvas();loadLeaderboard();
requestAnimationFrame(loop);
setInterval(()=>{if(!document.hidden)loadLeaderboard();},45000);
