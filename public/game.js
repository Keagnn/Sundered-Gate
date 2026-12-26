import {baseMoveSpeed} from './player-movement.js';
import {TITAN_TIMING,titanProgress,drawTitanTrail,drawTitanBlade,drawTitanCharge} from './titan-art.js?v=titan1';
import {ARROW_RAIN_VFX,arrowRainImpactTime,drawArrowRainGround,drawArrowRainFlight,drawArrowRainLaunch} from './arrow-rain-art.js';
import {KNOCKBACK_VFX,drawKnockbackGround,drawKnockbackWave} from './knockback-art.js';
import {ORB_SPEC,createArcaneOrbs,recordOrbUpgrade,orbUpgradeText,tickArcaneOrbs} from './arcane-orbs.js';
import {drawArcaneOrbField} from './orb-art.js';
import {GRASP,createGrasp,advanceGrasp,graspRooted} from './grasp-of-the-dead.js';
import {drawGraspGround,drawGraspVines,drawGraspBindBack,drawGraspBind} from './grasp-art.js?v=ghastlyVines1';
import {createShrapnel,advanceShrapnel,drawShrapnelTrap} from './shrapnel-trap.js';
import {AEGIS_VFX,drawAegis,drawAegisGround} from './aegis-art.js';
import {FIREBALL_VFX,drawFireball,drawFireballBurst,drawFireballLaunch,drawFireballGather,drawFireballBurn,addFireballBurst} from './fireball-art.js';
import {SORCERER_BASE,ARCANE_ECHO,ARCANE_ECHO_UPGRADE,advanceArcaneEcho,arcaneImpactSpec,addArcaneEchoBurst,drawArcaneEchoBurst} from './arcane-echo.js?v=movement195';
import {createArchon,prepareArchonPlaytest,beginArchonFlight,beginArchonSweep,beginArchonPhaseTwo,advanceArchon,archonStatus,drawArchon,drawArchonTelegraphs,drawArchonFloor} from './archon-arena.js?v=seraphicSweep1';
import {BELLKEEPER,EXPANSION_KINDS,bellShouldSpawn,expansionCast,expansionRelease,advanceExpansionHazards,expansionZoneMultiplier,drawExpansionHazards} from './ashen-expansion.js';
import {ironWardenFamiliar,archonFamiliar} from './familiar-catalog.js?v=realmFamiliars1';
import {createFamiliar,advanceFamiliar,familiarCollectsDrop} from './familiar-motion.js?v=realmFamiliars1';
import {drawFamiliarSprite} from './familiar-art.js?v=lootOnly1';
import {createDeathMusic} from './death-music.js?v=1';
import {installArenaGestureGuards,installArenaJoystick,installResponsiveBuildDock} from './arena-input.js?v=mobileBuild2';
import {startGuardianAudio,pauseGuardianAudio,resumeGuardianAudio,stopGuardianAudio,retryGuardianMusic,playGuardianCue,toggleGuardianMusic,setGuardianLevels} from './guardian-audio.js?v=archonMusic1';
import {beginGuardianPhaseTwo,jumpToGuardianPhaseTwo,drainGuardianCues,prepareGuardianPlaytest,enterGuardianArena,constrainGuardianPlayer,advanceGuardian,guardianStatus,drawGuardianFloor,drawGuardian,drawGuardianTelegraphs,GUARDIAN_HALF_SIZE} from './guardian-arena.js?v=archonFlight1';
import {mastery,earnMastery} from './mastery.js?v=relicDuration1';
import {characterProgress,CHARACTER_LEVEL_CAP,warriorBlockPercent,recoveryBonus,soulLegionBonus,legionCardChance} from './mastery-ledger.js?v=classCap20b';
import {makeSpellBuffers,makeMaulBuffers,rewardTone as sharedRewardTone,spellGain,createStormAudio} from './ability-audio.js?v=titan1';
import {abilities,availableAbilityIds,classAttackId,classSignatureSkill} from './ability-catalog.js?v=titan1';
import {claimFamiliar,equippedFamiliarId,readProgress,addGold,initProgress,beginProgressRun,recordRunKills,necromancerUnlocked,markThresholdCleared,finishProgressRun,flushAllProgress,getAccount,attachSaveStatus,equippedCosmetic} from './progression.js';
// SUNDERED GATE — Warrior animated combat vertical slice.
import { drawWarrior } from './warrior-animation.js?v=titan1';
import { drawRanger } from './ranger-animation.js?v=titan1';
import {createGraveMist,advanceGraveMist,graveMistSpeed,drawGraveMist} from './grave-mist.js';
import {createNecromancerAudio} from './necromancer-audio.js?v=graveMist1';
import {drawNecromancer,drawSkeleton,drawGhostBolt} from './necromancer-animation.js?v=titan1';
import {makeRaiseDead,advanceSkeletons,skeletonAggro,skeletonContact,skeletonSplash,skeletonIntercept,MAX_SKELETONS} from './necromancer-combat.js?v=ashenAggro2';
import {drawSorcerer} from './sorcerer-animation.js?v=titan1';
const wardenTest=new URLSearchParams(location.search).get('test')==='warden';
const familiarTest=new URLSearchParams(location.search).get('test')==='familiar';
const wardenTestPhase=wardenTest&&new URLSearchParams(location.search).get('phase')==='2'?2:1;
const wardenTestAttack=wardenTest&&new URLSearchParams(location.search).get('attack')==='overload'?'overload':'';
const ashenRealm=!wardenTest&&!familiarTest&&new URLSearchParams(location.search).get('map')==='ashen-wastes';
const developerMode=wardenTest||familiarTest||new URLSearchParams(location.search).get('dev')==='1';
let devGod=!wardenTest&&!ashenRealm;
const requestedClass=new URLSearchParams(location.search).get('class');
// Sorcerer remains sealed until its full release.
const classId=['ranger','sorcerer','necromancer'].includes(requestedClass)?requestedClass:'warrior';
const ranger=classId==='ranger',sorcerer=classId==='sorcerer',necromancer=classId==='necromancer',ranged=ranger||sorcerer||necromancer;
import { drawArenaBackdrop, drawArenaForeground, terrainNear as thresholdTerrainNear } from './arena-art.js?v=20261223smoothground';
import {ashenTerrainNear,drawAshenBackdrop,drawAshenHazards,drawAshenWeather,advanceAshen,ashStormPhase} from './ashen-wastes.js?v=detailPass1';
const terrainNear=ashenRealm?ashenTerrainNear:thresholdTerrainNear;
import { drawEnemy } from './enemy-art.js?v=20261223frost';
import {ASHEN_ENEMY_SPECS,isAshenEnemy,chooseAshenEnemy,ashenAttackSpec,drawAshenEnemy,drawAshenTelegraph,drawAshenTrails,drawSaintHazards} from './ashen-enemies.js?v=ashenExpansion2';
import {SAINT_KIND,DISCIPLE_KIND,SAINT_RING,DISCIPLE_BLAST,saintShouldSpawn,saintAttackSpec,saintCast,discipleSlots,healSaintAllies,addSaintRing,addDiscipleBlast,advanceSaintHazards,saintRingGap} from './hollow-saint.js?v=ring2';
import {drawVoidArrow,drawBlackHole} from './void-art.js?v=singularity2';
// Gameplay rules, name, weapon graphics, and enemies can be swapped as the theme evolves.
const $ = id => document.getElementById(id);
const canvas = $('gameCanvas');
const ctx = canvas.getContext('2d', { alpha: false });
const shell = $('gameShell');
installArenaGestureGuards(shell);
installResponsiveBuildDock({build:$('runBuild'),desktopDock:$('runBuildDesktopDock'),mobileDock:$('runBuildMobileDock'),media:window.matchMedia('(pointer:coarse), (max-width:650px)')});
const layers = ['startOverlay', 'upgradeOverlay', 'pauseOverlay', 'endOverlay'];
const keys = new Set();
const mouseMove={active:false,x:0,y:0};
const joystick=installArenaJoystick({shell,canvas,base:$('joystick'),knob:$('joystickKnob'),topHud:shell.querySelector('.hud'),bottomHud:shell.querySelector('.bottom-hud'),isPlaying:()=>mode==='playing'&&!leavingRun,onStart:()=>{mouseMove.active=false;}});
let viewWidth = 800, viewHeight = 550, lastFrame = performance.now();
let renderQuality=2,frameAverage=16.7,qualityCheckAt=0,nextRenderAt=0,canvasDirty=true,backingScale=1;
const markCanvasDirty=()=>{canvasDirty=true;};
if(typeof ResizeObserver==='function')new ResizeObserver(markCanvasDirty).observe(canvas);
window.addEventListener('resize',()=>{markCanvasDirty();joystick.reset();});
let game = null, mode = 'ready', runToken = null;
let leaderboardAvailable = false;
// Decode once, then reuse the buffer for responsive automatic melee attacks.
let combatAudio=null, swordBuffer=null, swordLoading=null,stormAudio=null,necromancerAudio=null;
let bowBuffer=null,bowLoading=null;
const deathMusic=createDeathMusic({getContext:()=>combatAudio,getVolume:()=>{try{if(localStorage.getItem('sg-menu-music-off')==='true')return 0;}catch{}return audioLevels.master*audioLevels.music;},isVisible:()=>!document.hidden});
let levelUpBuffer=null, levelUpLoading=null;
// Tiny, original death effects synthesized once into reusable mono buffers.
let deathBuffers=null,lastDeathSound=-Infinity,lastMajorDeath=-Infinity,deathVoices=0,deathPitch=0;
function prepareDeathAudio(ctx){
  if(deathBuffers)return;
  const rate=22050,make=(duration,frequency,brightness,noiseMix)=>{
    const frames=Math.ceil(rate*duration),buffer=ctx.createBuffer(1,frames,rate),data=buffer.getChannelData(0);
    let seed=173,filtered=0,previous=0,phase=0;
    for(let i=0;i<frames;i++){
      const t=i/rate,u=t/duration;
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const white=seed/2147483648-1;
      filtered+=brightness*(white-filtered);
      const grit=filtered*.75+(white-previous)*.125*brightness;previous=white;
      phase+=2*Math.PI*frequency*(1-.55*u)/rate;
      const tone=Math.sin(phase)*.78+Math.sin(phase*2.03)*.15;
      const envelope=Math.min(1,t/.012)*Math.pow(1-u,2.4);
      data[i]=(tone*(1-noiseMix)+grit*noiseMix)*envelope*.8;
    }
    return buffer;
  };
  deathBuffers={
    flesh:make(.16,124,.18,.72),
    armor:make(.12,228,.52,.84),
    celestial:make(.20,380,.24,.48),
    major:make(.30,83,.20,.58)
  };
}
function playEnemyDeath(enemy){
  const ctx=combatAudio;if(!ctx||ctx.state!=='running'||!deathBuffers||deathVoices>=2)return;
  const now=ctx.currentTime,major=enemy.boss||enemy.elite;
  if(major?now-lastMajorDeath<.4:now-lastDeathSound<.14)return;
  const p=game.player,dx=enemy.x-p.x,dy=enemy.y-p.y,distance2=dx*dx+dy*dy;
  const reach=Math.max(280,Math.hypot(viewWidth,viewHeight)*.65);
  if(distance2>reach*reach)return;
  const attenuation=1-.7*Math.sqrt(distance2)/reach;
  const kind=major?'major':enemy.kind==='celestial'?'celestial':['armored','shield','brute','charger','cinder_goliath'].includes(enemy.kind)?'armor':'flesh';
  try{
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    source.buffer=deathBuffers[kind];
    source.playbackRate.value=1+((deathPitch++%5)-2)*.055;
    gain.gain.value=(major?.065:.035)*attenuation;
    source.connect(gain);gain.connect(effectOutput(ctx));
    source.onended=()=>{deathVoices=Math.max(0,deathVoices-1);source.disconnect();gain.disconnect();};
    source.start();deathVoices++;
    if(major)lastMajorDeath=now;
    lastDeathSound=now;
  }catch{}
}
// Short original vocal-like injury grunts, synthesized once per audio context.
let hurtBuffers=null,lastHurtSound=-Infinity,hurtVariant=0;
function prepareHurtAudio(ctx){
 if(hurtBuffers)return;
 hurtBuffers={};
 for(const type of ['warrior','ranger','sorcerer']){
   hurtBuffers[type]=[];
   for(let v=0;v<3;v++){
     const heavy=type==='warrior',duration=heavy?.24:.19,rate=ctx.sampleRate,n=Math.ceil(rate*duration);
     const buffer=ctx.createBuffer(1,n,rate),out=buffer.getChannelData(0);
     let phase=0,low=0,mid=0,prev=0,hp=0;
     for(let i=0;i<n;i++){
       const t=i/rate,q=t/duration,f=(heavy?148:215)+(v-1)*12;
       const pitch=f*(.92+.28*Math.exp(-Math.pow((q-.24)/.22,2))-.18*q);
       phase+=2*Math.PI*pitch/rate;
       const voiced=Math.min(1,Math.max(0,(q-.09)/.13))*Math.pow(1-q,2.1);
       const air=Math.min(1,q/.045)*Math.pow(1-q,2.7);
       const noise=Math.random()*2-1;
       low+=.055*(noise-low);mid+=.24*(noise-mid);
       let voice=0;
       for(let h=2;h<=18;h++){
         const hz=h*pitch,f1=(heavy?680:820)-180*q,f2=(heavy?1320:1650)+250*q;
         const formant=Math.exp(-Math.pow((hz-f1)/240,2))+.65*Math.exp(-Math.pow((hz-f2)/330,2));
         voice+=Math.sin(phase*h+.18*h)*formant/Math.pow(h,.7);
       }
       const raw=voice*voiced*.85+(mid-low)*air*.95;
       hp=.96*(hp+raw-prev);prev=raw;
       out[i]=Math.max(-1,Math.min(1,hp));
     }
   hurtBuffers[type].push(buffer);
   }
 }
}
function playPlayerHurt(){
 const ctx=combatAudio;if(!ctx||ctx.state!=='running'||!hurtBuffers)return;
 const now=ctx.currentTime;if(now-lastHurtSound<.38)return;
 try{
   const variants=hurtBuffers[ranger?'ranger':sorcerer?'sorcerer':'warrior'];
   const source=ctx.createBufferSource(),gain=ctx.createGain();
   source.buffer=variants[hurtVariant++%variants.length];gain.gain.value=.16;
   source.connect(gain);gain.connect(effectOutput(ctx));
   source.onended=()=>{source.disconnect();gain.disconnect();};
   source.start();lastHurtSound=now;
 }catch{}
}
// Original short crystalline crack followed by a shimmering ice tail.
let freezeBuffer=null,lastFreezeSound=-Infinity;
function prepareFreezeAudio(ctx){
  if(freezeBuffer)return;
  const rate=22050,duration=.48;
  freezeBuffer=ctx.createBuffer(1,Math.ceil(rate*duration),rate);
  const data=freezeBuffer.getChannelData(0);
  let seed=7829,previous=0,low=0;
  for(let i=0;i<data.length;i++){
    const t=i/rate;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const n=seed/2147483648-1;low+=.14*(n-low);
    const crack=(n-previous)*.32*Math.exp(-t*44)+(n-low)*.20*Math.exp(-t*10);
    previous=n;
    const chime=(Math.sin(2*Math.PI*(1380*t-400*t*t))*.20+Math.sin(2*Math.PI*2117*t)*.13+Math.sin(2*Math.PI*3187*t)*.09)*Math.exp(-t*8);
    const snap=Math.sin(2*Math.PI*860*t)*.18*Math.exp(-t*23);
    data[i]=(crack+chime+snap)*Math.min(1,t/.003,(duration-t)/.025);
  }
}
function playFreezeHit(){
  const ctx=combatAudio;if(!ctx||ctx.state!=='running'||!freezeBuffer||ctx.currentTime-lastFreezeSound<.25)return;
  try{
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    source.buffer=freezeBuffer;gain.gain.value=.26;
    source.connect(gain);gain.connect(effectOutput(ctx));
    source.onended=()=>{source.disconnect();gain.disconnect();};
    source.start();lastFreezeSound=ctx.currentTime;
  }catch{}
}
function prepareSwordAudio(){
  try {
    const AudioEngine=window.AudioContext||window.webkitAudioContext;
    if(!AudioEngine)return;
    if(!combatAudio)combatAudio=new AudioEngine();
    if(combatAudio.state!=='running')combatAudio.resume().then(()=>deathMusic.sync()).catch(()=>{});
    void deathMusic.preload();
    prepareDeathAudio(combatAudio);
    prepareHurtAudio(combatAudio);
    prepareFreezeAudio(combatAudio);
    prepareMaulAudio(combatAudio);
    prepareSpellAudio(combatAudio);
    if((necromancer||readProgress().unlocked.includes('grave_mist'))&&!necromancerAudio)necromancerAudio=createNecromancerAudio(combatAudio,()=>effectOutput(combatAudio));
    if(!stormAudio)stormAudio=createStormAudio(combatAudio,()=>effectOutput(combatAudio));
    void stormAudio.preload();
    if(!levelUpLoading&&!levelUpBuffer){
      levelUpLoading=fetch('/floraphonic-arcade-ui-1-229498.mp3')
        .then(response=>{if(!response.ok)throw new Error('Level-up audio unavailable');return response.arrayBuffer();})
        .then(bytes=>combatAudio.decodeAudioData(bytes))
        .then(buffer=>{levelUpBuffer=buffer;})
        .catch(()=>{}).finally(()=>{levelUpLoading=null;});
    }
    if(!bowLoading&&!bowBuffer){
      bowLoading=fetch('/ElevenLabs_bow_string_release%2C_arrow_whoosh_away.mp3')
        .then(response=>{if(!response.ok)throw new Error('Bow audio unavailable');return response.arrayBuffer();})
        .then(bytes=>combatAudio.decodeAudioData(bytes))
        .then(buffer=>{bowBuffer=buffer;})
        .catch(()=>{}).finally(()=>{bowLoading=null;});
    }
    if(!swordLoading&&!swordBuffer){
      swordLoading=fetch('/musicholder-sword-sound-260274.mp3')
        .then(response=>{if(!response.ok)throw new Error('Sword audio unavailable');return response.arrayBuffer();})
        .then(bytes=>combatAudio.decodeAudioData(bytes))
        .then(buffer=>{swordBuffer=buffer;})
        .catch(()=>{}).finally(()=>{swordLoading=null;});
    }
  }catch{}
}
// Original, lightweight reward sounds. Share the gesture-unlocked combat context.
let lastXpSound=-Infinity;
function rewardTone(frequency,start,duration,volume){return sharedRewardTone(combatAudio,effectOutput(combatAudio),frequency,start,duration,volume);}
function playXpPickup(){
  if(!combatAudio||combatAudio.state!=='running')return;
  const now=combatAudio.currentTime;
  if(now-lastXpSound<.13)return;
  lastXpSound=now;
  try{
    // Original, airy two-note pickup sparkle with a very quiet glass overtone.
    const pitch=1318.51*Math.pow(2,[0,2,5,7][Math.floor(Math.random()*4)]/12);
    rewardTone(pitch,now,.095,.018);
    rewardTone(pitch*1.5,now+.028,.115,.012);
    rewardTone(pitch*2.02,now,.045,.003);
  }catch{}
}
function playLevelUp(){
  if(!levelUpBuffer||!combatAudio||combatAudio.state!=='running')return;
  try{
    const source=combatAudio.createBufferSource(),gain=combatAudio.createGain();
    source.buffer=levelUpBuffer;
    gain.gain.value=.55;
    source.connect(gain);gain.connect(effectOutput(combatAudio));
    source.onended=()=>{source.disconnect();gain.disconnect();};
    source.start();
  }catch{}
}
function playBowAttack(){
  if(!bowBuffer||!combatAudio||combatAudio.state!=='running')return;
  try{
    const source=combatAudio.createBufferSource(),gain=combatAudio.createGain();
    source.buffer=bowBuffer;gain.gain.value=.12;
    source.connect(gain);gain.connect(effectOutput(combatAudio));
    source.onended=()=>{source.disconnect();gain.disconnect();};
    source.start();
  }catch{}
}
let spellBuffers=null,spellVoices=0;
// At maximum firing speed, each Sunshot cue has its own non-overlapping audio window.
const sunshotCueSpacing={sunshot_release:.27,sunshot_impact:.32},sunshotCueNext={sunshot_release:-Infinity,sunshot_impact:-Infinity};
function prepareSpellAudio(ctx){if(!spellBuffers)spellBuffers=makeSpellBuffers(ctx);}
function playSpellSound(kind){
 const ctx=combatAudio;if(!ctx||ctx.state!=='running'||!spellBuffers?.[kind]||spellVoices>=5)return;
 const spacing=sunshotCueSpacing[kind];if(spacing&&ctx.currentTime<sunshotCueNext[kind])return;
 try{const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=spellBuffers[kind][Math.floor(Math.random()*3)];gain.gain.value=spellGain(kind);source.connect(gain);gain.connect(effectOutput(ctx));source.onended=()=>{spellVoices=Math.max(0,spellVoices-1);source.disconnect();gain.disconnect();};source.start();spellVoices++;if(spacing)sunshotCueNext[kind]=ctx.currentTime+spacing;}catch{}
}
let maulBuffers=null;
function prepareMaulAudio(ctx){if(!maulBuffers)maulBuffers=makeMaulBuffers(ctx);}
function playMaulImpact(){
 const ctx=combatAudio;if(!ctx||ctx.state!=='running'||!maulBuffers)return;
 try{const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=maulBuffers[Math.floor(Math.random()*maulBuffers.length)];gain.gain.value=.42;source.connect(gain);gain.connect(effectOutput(ctx));source.onended=()=>{source.disconnect();gain.disconnect();};source.start();}catch{}
}
function playSwordAttack(){
  if(!swordBuffer||!combatAudio||combatAudio.state!=='running')return;
  try{
    const source=combatAudio.createBufferSource(),gain=combatAudio.createGain();
    source.buffer=swordBuffer;
    source.playbackRate.value=.96+Math.random()*.08;
    gain.gain.value=.45;
    source.connect(gain);gain.connect(effectOutput(combatAudio));
    source.onended=()=>{source.disconnect();gain.disconnect();};
    source.start();
  }catch{}
}
const warriorImage = new Image();
// Compact 3-view transparent WebP atlas; falls back to the vector if loading fails.
warriorImage.src = '/warrior-views.webp';
warriorImage.onerror = () => { warriorImage.onerror=null; warriorImage.src='/warrior-prototype.svg'; };

const rarities=[
  {name:'Common',weight:50,mult:1},
  {name:'Uncommon',weight:28,mult:1.4},
  {name:'Rare',weight:15,mult:2},
  {name:'Epic',weight:6,mult:3},
  {name:'Legendary',weight:1,mult:4.5}
];
const CLEAVE_ANGLE_CAP=Math.PI*2;
const CLEAVE_CAP_EPSILON=.001;
function nextCleaveAngle(g,m){
  const next=Math.min(CLEAVE_ANGLE_CAP,g.cleaveAngle+Math.PI/45*m);
  return CLEAVE_ANGLE_CAP-next<=CLEAVE_CAP_EPSILON?CLEAVE_ANGLE_CAP:next;
}
const RUN_LIMITS=Object.freeze({titanReach:1000,titanArc:360,titanDamage:1e9,whirlwindDamage:1e9,abilityDamage:1e9,shield:1e9,basicAttackDamage:1e9,health:1e9,speed:650,pickup:1200,meleeRange:500,projectileRange:1500,arrowCount:12,pierce:16,attack:.025,spinRate:2});
// Passive cards and their actual stat mutations share the same capped calculation.
// Precision is only for display; the underlying combat value retains full precision.
function upgradeNumber(n){return Number(n.toFixed(2));}
function upgradeGain(n){return n>0&&n<.005?'<0.01':String(upgradeNumber(n));}
function scalarPassive(path,{label,cap,step,mode='add',unit='',kind='flat',after,extra}){
  const keys=path.split('.'),key=keys.pop();
  const target=g=>keys.reduce((o,k)=>o?.[k],g);
  const next=(g,m)=>{
    const old=target(g)?.[key];if(!Number.isFinite(old))return old;
    const amount=step*m;
    if(mode==='cooldown')return Math.max(cap,old/(1+amount));
    if(mode==='multiply')return Math.min(cap,old*(1+amount));
    return Math.min(cap,old+(mode==='rounded'?Math.round(amount):amount));
  };
  return {
    passiveValue:g=>target(g)?.[key],passiveKind:kind,passiveUnit:unit,passiveStep:step,
    buildStat:({damage:'Damage',radius:'Radius',duration:'Duration',interval:kind==='cooldown'?'Cooldown':'Frequency',speed:'Rotation speed',length:'Length',width:'Width',force:'Push distance',capacity:'Capacity'})[key]||label,
    passiveGain:(m,g)=>{const old=target(g)[key],value=next(g,m);return kind==='percent'?100*(value/old-1):kind==='frequency'?100*(old/value-1):value-old;},
    passiveNominalGain:m=>mode==='rounded'?Math.round(step*m):step*m,
    eligible:g=>{const old=target(g)?.[key];return Number.isFinite(old)&&(mode==='cooldown'?old>cap:old<cap);},
    detail:(m,g)=>{
      const old=target(g)[key],value=next(g,m),delta=value-old;
      let text=kind==='percent'?label+' +'+upgradeGain(100*(value/old-1))+'%':
        kind==='frequency'?label+' +'+upgradeGain(100*(old/value-1))+'%':
        kind==='cooldown'?label+' −'+upgradeGain(-delta)+'s':
        label+' +'+upgradeGain(delta)+unit;
      if(value===cap)text+=' · MAX';
      return text+'.'+(extra?' '+extra(g):'');
    },
    apply:(g,m)=>{const t=target(g);if(!t)return;const old=t[key],value=next(g,m);if(mode==='cooldown'?value<old:value>old){t[key]=value;if(after)after(g,value-old);}}
  };
}
function fixedCount(path,label,cap,extra='',after){
  const keys=path.split('.'),key=keys.pop(),target=g=>keys.reduce((o,k)=>o?.[k],g);
  return {fixedRarity:'Common',passiveValue:g=>target(g)?.[key],passiveKind:'count',passiveUnit:'',buildStat:key==='count'?'Count':label,eligible:g=>Number.isFinite(target(g)?.[key])&&target(g)[key]<cap,
    detail:(m,g)=>{const old=target(g)[key];return label+': '+old+' → '+Math.min(cap,old+1)+(old+1>=cap?' · MAX':'')+'.'+(typeof extra==='function'?' '+extra(g):extra?' '+extra:'');},
    apply:g=>{const t=target(g);if(t&&t[key]<cap){t[key]++;if(after)after(g);}}};
}
function abilityDamage(g,base){return base*(g.abilityDamageMultiplier??1)*(1+.02*Math.max(0,(g.level??1)-1));}
function enemyDamageFactor(e){return e.kind==='shield'?.55:e.kind==='armored'?.75:1;}
const aegisMinimum=()=>1.5;
const aegisInterval=a=>Math.max(a.interval,aegisMinimum(a));
const aegisDurationCap=a=>Math.min(12,aegisInterval(a));
const beamCooldownCap=b=>Math.max(1.5,b.duration);
const beamDurationCap=b=>Math.min(8,Math.floor((b.interval+1e-8)*4)/4);
function averageSpinInterval(rate){const lo=.8/rate,hi=1.2/rate;if(lo>=.6)return (lo+hi)/2;if(hi<=.6)return .6;return ((.6-lo)*.6+(hi-.6)*(.6+hi)/2)/(hi-lo);}

// Ability damage is independent of basic attack cards and permanent attack mastery.
const upgrades=[
 {id:'grave_mist',ability:true,symbol:'☠',name:'GRAVE MIST',detail:()=> 'Every 8s, a green aura follows you for 3.5s. Slows normal enemies by 30% and deals 8 base damage every 0.5s.',eligible:g=>!g.graveMist,apply:g=>{g.graveMist=createGraveMist();}},
 {id:'grave_mist_damage',abilityId:'grave_mist',symbol:'☠',name:'WITHERING SOULS',...scalarPassive('graveMist.damage',{label:'Grave Mist damage',cap:RUN_LIMITS.abilityDamage,step:.08,mode:'multiply',kind:'percent',unit:''})},
 {id:'grave_mist_radius',abilityId:'grave_mist',symbol:'◎',name:'SPREADING MIST',...scalarPassive('graveMist.radius',{label:'Grave Mist radius',cap:380,step:7,mode:'rounded',kind:'flat',unit:' px'})},
 {id:'grave_mist_duration',abilityId:'grave_mist',symbol:'⌛',name:'LINGERING CURSE',...scalarPassive('graveMist.duration',{label:'Grave Mist duration',cap:5,step:.25,mode:'add',kind:'flat',unit:'s'})},
 {id:'grave_mist_rate',abilityId:'grave_mist',symbol:'⟳',name:'RESTLESS MIST',...scalarPassive('graveMist.interval',{label:'Grave Mist cooldown',cap:5,step:.06,mode:'cooldown',kind:'cooldown',unit:''})},
 {id:'grasp_of_the_dead',ability:true,symbol:'⛓',name:'GRASP OF THE DEAD',detail:()=> 'Every 8s, spectral vines erupt beneath a nearby cluster for 85 base damage in a 90 px radius and root enemies for 1.5s. Bosses take damage only.',eligible:g=>!g.grasp,apply:g=>{g.grasp=createGrasp();}},
 {id:'grasp_damage',abilityId:'grasp_of_the_dead',symbol:'☠',name:'GRAVE STRENGTH',...scalarPassive('grasp.damage',{label:'Grasp damage',cap:RUN_LIMITS.abilityDamage,step:.08,mode:'multiply',kind:'percent'})},
 {id:'grasp_radius',abilityId:'grasp_of_the_dead',symbol:'◎',name:'MASS BURIAL',...scalarPassive('grasp.radius',{label:'Grasp radius',cap:GRASP.maxRadius,step:7,mode:'rounded',kind:'flat',unit:' px'})},
 {id:'grasp_duration',abilityId:'grasp_of_the_dead',symbol:'⌛',name:'UNDYING GRIP',...scalarPassive('grasp.duration',{label:'Root duration',cap:GRASP.maxDuration,step:.15,mode:'add',kind:'flat',unit:'s'})},
 {id:'grasp_rate',abilityId:'grasp_of_the_dead',symbol:'⟳',name:'RESTLESS DEAD',...scalarPassive('grasp.interval',{label:'Grasp cooldown',cap:GRASP.minInterval,step:.06,mode:'cooldown',kind:'cooldown'})},
 {id:'raise_dead',ability:true,symbol:'☠',name:'RAISE DEAD',detail:()=> 'Every 7s, summon one skeleton if below your active summon limit. Starts with one slot. Skeletons begin with 65 HP and 18 damage; gain +3% base HP and +2% base damage per run level.',eligible:g=>necromancer&&!g.raiseDead,apply:g=>{g.raiseDead=makeRaiseDead();}},
 {id:'raise_dead_count',abilityId:'raise_dead',symbol:'☠',name:'RESTLESS LEGION',...fixedCount('raiseDead.count','Maximum active skeletons',MAX_SKELETONS)},
 {id:'raise_dead_rate',abilityId:'raise_dead',symbol:'⟳',name:'RAPID REANIMATION',...scalarPassive('raiseDead.interval',{label:'Raise Dead cooldown',cap:2.5,step:.06,mode:'cooldown',kind:'cooldown',unit:''})},
 {id:'ghost_power',necromancerOnly:true,symbol:'✦',name:'SOUL FORCE',...scalarPassive('basicAttackDamage',{label:'Ghost bolt damage',cap:RUN_LIMITS.basicAttackDamage,step:.08,mode:'multiply',kind:'percent',unit:''})},
 {id:'ghost_range',necromancerOnly:true,symbol:'⇢',name:'SPIRIT REACH',...scalarPassive('meleeRange',{label:'Ghost bolt range',cap:RUN_LIMITS.projectileRange,step:12,mode:'rounded',kind:'flat',unit:' px'})},
 {id:'shrapnel_trap',ability:true,symbol:'✥',name:'SHRAPNEL TRAP',detail:()=> 'Every 8s, throw a trap at a nearby enemy. After a short fuse, steel fragments deal 80 base damage within 105 px.',eligible:g=>!g.shrapnel,apply:g=>{g.shrapnel=createShrapnel();}},
 {id:'shrapnel_damage',abilityId:'shrapnel_trap',symbol:'✥',name:'HARDENED STEEL',...scalarPassive('shrapnel.damage',{label:'Shrapnel damage',cap:RUN_LIMITS.abilityDamage,step:0.08,mode:'multiply',kind:'percent',unit:''})},
 {id:'shrapnel_radius',abilityId:'shrapnel_trap',symbol:'◎',name:'WIDE DISPERSAL',...scalarPassive('shrapnel.radius',{label:'Blast radius',cap:360,step:6,mode:'add',kind:'flat',unit:' px'})},
 {id:'shrapnel_rate',abilityId:'shrapnel_trap',symbol:'⟳',name:'QUICK ARMING',...scalarPassive('shrapnel.interval',{label:'Trap frequency',cap:2,step:0.06,mode:'cooldown',kind:'frequency',unit:''})},
  {id:'firebolt',ability:true,symbol:'✹',name:'FIREBALL',detail:()=> 'Every 6s, launch a fireball that explodes for up to 85 base damage in a 95 px radius and burns survivors for 30% extra damage over 3s.',eligible:g=>!g.firebolt,apply:g=>{g.firebolt={interval:6,timer:0,radius:95,damage:85};}},
  {id:'firebolt_damage',abilityId:'firebolt',symbol:'✹',name:'INTENSE FLAME',...scalarPassive('firebolt.damage',{label:'Fireball damage',cap:RUN_LIMITS.abilityDamage,step:0.08,mode:'multiply',kind:'percent',unit:''})},
  {id:'firebolt_radius',abilityId:'firebolt',symbol:'◎',name:'FIRESTORM',...scalarPassive('firebolt.radius',{label:'Fireball radius',cap:600,step:6,mode:'add',kind:'flat',unit:' px'})},
  {id:'firebolt_rate',abilityId:'firebolt',symbol:'⌛',name:'QUICK IGNITION',...scalarPassive('firebolt.interval',{label:'Fireball frequency',cap:0.75,step:0.06,mode:'cooldown',kind:'frequency',unit:''})},
  {id:'stormcaller',ability:true,symbol:'ϟ',name:'STORMCALLER',detail:()=> 'Every 8s, summon a seeking tornado for 5s. 25 base damage per hit; pushes enemies. Rare upgrades add up to 6 tornadoes.',eligible:g=>!g.stormcaller,apply:g=>{g.stormcaller={count:1,damage:25,interval:8,timer:0,storms:[]};}},
  {id:'stormcaller_count',abilityId:'stormcaller',symbol:'ϟ',name:'GATHERING STORM',...fixedCount('stormcaller.count','Tornadoes',6),fixedRarity:'Rare',offerChance:.40},
  {id:'stormcaller_damage',abilityId:'stormcaller',symbol:'ϟ',name:'TEMPEST FORCE',...scalarPassive('stormcaller.damage',{label:'Tornado damage',cap:RUN_LIMITS.abilityDamage,step:0.08,mode:'multiply',kind:'percent',unit:''})},
  {id:'stormcaller_rate',abilityId:'stormcaller',symbol:'ϟ',name:'STORM FREQUENCY',...scalarPassive('stormcaller.interval',{label:'Tornado frequency',cap:5,step:0.06,mode:'cooldown',kind:'frequency',unit:''})},
  {id:'arcane_orbs',ability:true,symbol:'◉',name:'ARCANE ORBS',detail:()=> 'Two orbs deal 32 base damage on contact. Evolve at 3 and 6 Orb upgrades.',eligible:g=>!g.arcaneOrbs,apply:g=>{g.arcaneOrbs=createArcaneOrbs();}},
  {id:'arcane_orbs_damage',abilityId:'arcane_orbs',symbol:'◉',name:'ORB POTENCY',...scalarPassive('arcaneOrbs.damage',{label:'Orb damage',cap:RUN_LIMITS.abilityDamage,step:0.08,mode:'multiply',kind:'percent',unit:'',after:recordOrbUpgrade,extra:g=>orbUpgradeText(g)})},
  {id:'arcane_orbs_count',abilityId:'arcane_orbs',symbol:'✺',name:'ADDITIONAL ORB',...fixedCount('arcaneOrbs.count','Orbiting orbs',ORB_SPEC.maxCount,g=>orbUpgradeText(g),recordOrbUpgrade)},
  {id:'arcane_orbs_expansion',abilityId:'arcane_orbs',symbol:'◉',name:'ARCANE EXPANSION',...scalarPassive('arcaneOrbs.hitRadius',{label:'Orb size',cap:ORB_SPEC.maxHitRadius,step:2,mode:'rounded',kind:'flat',unit:' px',after:recordOrbUpgrade,extra:g=>orbUpgradeText(g)})},
  {id:'arcane_orbs_speed',abilityId:'arcane_orbs',symbol:'⟳',name:'ARCANE REVOLUTION',...scalarPassive('arcaneOrbs.speed',{label:'Orb rotation speed',cap:7.2,step:0.1,mode:'multiply',kind:'percent',unit:'',after:recordOrbUpgrade,extra:g=>orbUpgradeText(g)})},
  {id:'arcane_beam',ability:true,symbol:'⚡',name:'ARCANE BEAM',detail:()=> 'Every 8s, channel a beam at the highest-health enemy for 1.5s, dealing 30 base damage every 0.25s.',eligible:g=>sorcerer&&!g.arcaneBeam,apply:g=>{g.arcaneBeam={interval:8,timer:0,duration:1.5,range:420,damage:30,target:null,remaining:0,pulse:0};}},
  {id:'arcane_beam_damage',abilityId:'arcane_beam',symbol:'✹',name:'FOCUSED ARCANA',...scalarPassive('arcaneBeam.damage',{label:'Beam damage',cap:RUN_LIMITS.abilityDamage,step:0.08,mode:'multiply',kind:'percent',unit:''})},
  {id:'arcane_beam_duration',abilityId:'arcane_beam',symbol:'⌛',name:'SUSTAINED CHANNEL',passiveValue:g=>g.arcaneBeam?.duration,passiveKind:'flat',buildStat:'Duration',detail:(m,g)=>{const b=g.arcaneBeam,cap=beamDurationCap(b),next=Math.min(cap,b.duration+.25*(m<1.4?1:m<2?2:m<3?3:m<4.5?4:5));return 'Beam duration +'+upgradeGain(next-b.duration)+'s'+(next===cap?(Math.abs(next-b.interval)<1e-8?' · FULL UPTIME':' · MAX'):'')+'.';},eligible:g=>!!g.arcaneBeam&&g.arcaneBeam.duration<beamDurationCap(g.arcaneBeam),apply:(g,m)=>{const b=g.arcaneBeam;if(b.duration<beamDurationCap(b))b.duration=Math.min(beamDurationCap(b),b.duration+.25*(m<1.4?1:m<2?2:m<3?3:m<4.5?4:5));}},
  {id:'arcane_beam_rate',abilityId:'arcane_beam',symbol:'⟳',name:'RAPID CHANNEL',passiveValue:g=>g.arcaneBeam?.interval,passiveKind:'cooldown',buildStat:'Cooldown',detail:(m,g)=>{const b=g.arcaneBeam,cap=beamCooldownCap(b),next=Math.max(cap,b.interval/(1+.06*m));return 'Beam cooldown −'+upgradeGain(b.interval-next)+'s'+(next===cap?' · MAX':'')+'.';},eligible:g=>!!g.arcaneBeam&&g.arcaneBeam.interval>beamCooldownCap(g.arcaneBeam),apply:(g,m)=>{const b=g.arcaneBeam;if(b.interval>beamCooldownCap(b))b.interval=Math.max(beamCooldownCap(b),b.interval/(1+.06*m));}},
  ARCANE_ECHO_UPGRADE,
  {id:'arcane_power',sorcererOnly:true,symbol:'✵',name:'ARCANE POWER',...scalarPassive('basicAttackDamage',{label:'Basic bolt damage',cap:RUN_LIMITS.basicAttackDamage,step:0.08,mode:'multiply',kind:'percent',unit:''})},
  {id:'arcane_range',sorcererOnly:true,symbol:'⇢',name:'FAR REACH',...scalarPassive('meleeRange',{label:'Bolt range',cap:RUN_LIMITS.projectileRange,step:12,mode:'rounded',kind:'flat',unit:' px'})},
  {id:'arcane_pierce',sorcererOnly:true,symbol:'✧',name:'PIERCING ARCANA',...fixedCount('arrowPierce','Enemies hit per bolt',RUN_LIMITS.pierce)},
  {id:'arcane_blast',sorcererOnly:true,symbol:'◎',name:'EXPANDING NOVA',...scalarPassive('blastRadius',{label:'Impact radius',cap:320,step:5,mode:'rounded',kind:'flat',unit:' px'})},
  {id:'arrowrain',ability:true,symbol:'⇣',name:'ARROW RAIN',detail:()=> 'Every 8s, rain 4 volleys over a nearby enemy cluster, each for 24.7 base damage.',eligible:g=>!g.arrowrain,apply:g=>{g.arrowrain={interval:8,timer:2,radius:105,damage:24.7};}},
  {id:'arrowrain_rate',abilityId:'arrowrain',symbol:'⇣',name:'RELENTLESS RAIN',...scalarPassive('arrowrain.interval',{label:'Arrow Rain frequency',cap:2,step:0.05,mode:'cooldown',kind:'frequency',unit:''})},
  {id:'arrowrain_radius',abilityId:'arrowrain',symbol:'◎',name:'WIDENING VOLLEY',...scalarPassive('arrowrain.radius',{label:'Arrow Rain radius',cap:500,step:5,mode:'rounded',kind:'flat',unit:' px'})},
  {id:'arrowrain_power',abilityId:'arrowrain',symbol:'✸',name:'PIERCING DOWNPOUR',...scalarPassive('arrowrain.damage',{label:'Arrow Rain damage',cap:RUN_LIMITS.abilityDamage,step:0.06,mode:'multiply',kind:'percent',unit:''})},
  {id:'void_arrow',ability:true,symbol:'◉',name:'VOID ARROW',detail:()=> 'Every 10s, fire an arrow for 38 base impact damage and create a black hole for 2.4s.',eligible:g=>!g.voidArrow,apply:g=>{g.voidArrow={interval:10,timer:0,radius:125,duration:2.4,damage:17.1,impactDamage:38,range:340};}},
  {id:'void_radius',abilityId:'void_arrow',symbol:'◎',name:'EVENT HORIZON',...scalarPassive('voidArrow.radius',{label:'Pull radius',cap:600,step:12,mode:'rounded',kind:'flat',unit:' px'})},
  {id:'void_power',abilityId:'void_arrow',symbol:'✸',name:'VOID AMPLIFICATION',...scalarPassive('voidArrow.damage',{label:'Void impact and pulse damage',cap:RUN_LIMITS.abilityDamage,step:.06,mode:'multiply',kind:'percent',after:(g,delta)=>{const a=g.voidArrow;a.impactDamage*=a.damage/(a.damage-delta);}})},
  {id:'void_rate',abilityId:'void_arrow',symbol:'⟳',name:'RAPID COLLAPSE',...scalarPassive('voidArrow.interval',{label:'Void Arrow cooldown',cap:2.5,step:.06,mode:'cooldown',kind:'cooldown'})},
  {id:'sunshot',name:'SUNSHOT',symbol:'✷',rangerOnly:true,fixedRarity:'Rare',unlockOnly:true,
    detail:()=> 'Every fourth basic attack fires a glowing arrow that deals 200% basic damage. Only the center arrow of a Split Shot volley is empowered.',
    eligible:g=>!g.sunshotUnlocked,apply:g=>{if(!g.sunshotUnlocked){g.sunshotUnlocked=true;g.sunshotCharge=0;}}},
  {id:'arrow_damage',rangerOnly:true,symbol:'➶',name:'KEEN ARROWS',...scalarPassive('basicAttackDamage',{label:'Basic arrow damage',cap:RUN_LIMITS.basicAttackDamage,step:0.08,mode:'multiply',kind:'percent',unit:''})},
  {id:'arrow_range',rangerOnly:true,symbol:'⇢',name:'FARSHOT',...scalarPassive('meleeRange',{label:'Arrow range',cap:RUN_LIMITS.projectileRange,step:12,mode:'rounded',kind:'flat',unit:' px'})},
  {id:'arrow_pierce',rangerOnly:true,symbol:'✧',name:'PIERCING SHOT',...fixedCount('arrowPierce','Enemies hit per arrow',RUN_LIMITS.pierce)},
  {id:'arrow_volley',rangerOnly:true,symbol:'➶',name:'SPLIT SHOT',...fixedCount('arrowCount','Arrows per volley',RUN_LIMITS.arrowCount),fixedRarity:'Uncommon'},
  // Keep the original account unlock ID so existing owners retain the replacement.
  {id:'rift',symbol:'⚔',name:"TITAN'S WRATH",ability:true,detail:()=> 'Every 9s, manifest a colossal spectral greatsword and sweep a 200° arc for 300 base damage. Rare upgrades unlock up to 3 alternating strikes.',eligible:g=>!g.rift,apply:g=>{g.rift={count:1,interval:9,timer:0,reach:280,arc:200,damage:300};}},
  {id:'rift_count',abilityId:'rift',symbol:'⚔',name:'TITAN COMBO',...fixedCount('rift.count','Sweeps per cast',3),fixedRarity:'Rare',offerChance:.40},
  {id:'rift_length',abilityId:'rift',symbol:'⇢',name:'COLOSSAL EDGE',...scalarPassive('rift.reach',{label:'Sword reach',cap:RUN_LIMITS.titanReach,step:15,mode:'rounded',kind:'flat',unit:' px'})},
  {id:'rift_width',abilityId:'rift',symbol:'◔',name:'SWEEPING WRATH',...scalarPassive('rift.arc',{label:'Sweep angle',cap:RUN_LIMITS.titanArc,step:8,mode:'rounded',kind:'flat',unit:'°'})},
  {id:'rift_rate',abilityId:'rift',symbol:'⟳',name:'RELENTLESS TITAN',...scalarPassive('rift.interval',{label:'Wrath cooldown',cap:3,step:0.05,mode:'cooldown',kind:'cooldown',unit:''})},
  {id:'rift_power',abilityId:'rift',symbol:'✸',name:'TITAN STRENGTH',...scalarPassive('rift.damage',{label:'Sword damage',cap:RUN_LIMITS.titanDamage,step:0.06,mode:'multiply',kind:'percent',unit:''})},
  {id:'knockback',ability:true,symbol:'✹',name:'KNOCKBACK',detail:()=> 'Every 5s, release a shockwave, dealing 70 base damage and pushing nearby enemies away.',eligible:g=>!g.knockback,apply:g=>{g.knockback={interval:5,timer:0,radius:115,force:85,damage:70,burst:null};}},
  {id:'knockback_damage',abilityId:'knockback',symbol:'✸',name:'CRUSHING IMPACT',...scalarPassive('knockback.damage',{label:'Knockback damage',cap:RUN_LIMITS.abilityDamage,step:0.08,mode:'multiply',kind:'percent',unit:''})},
  {id:'knockback_radius',abilityId:'knockback',symbol:'◎',name:'WIDENING IMPACT',...scalarPassive('knockback.radius',{label:'Knockback radius',cap:500,step:6,mode:'rounded',kind:'flat',unit:' px'})},
  {id:'knockback_force',abilityId:'knockback',symbol:'⇢',name:'UNSTOPPABLE FORCE',...scalarPassive('knockback.force',{label:'Push distance',cap:400,step:8,mode:'rounded',kind:'flat',unit:' px'})},
  {id:'knockback_rate',abilityId:'knockback',symbol:'⟳',name:'RELENTLESS IMPACT',...scalarPassive('knockback.interval',{label:'Knockback cooldown',cap:1.25,step:0.06,mode:'cooldown',kind:'cooldown',unit:''})},
  {id:'aegis',symbol:'◈',name:'ARCANE AEGIS',ability:true,detail:()=> 'Every 7s, gain a shield for 2s that blocks up to 35 damage.',eligible:g=>!g.aegis,apply:g=>{g.aegis={interval:7,duration:2,capacity:35,remaining:0,hp:0,timer:0,flash:0};}},
  {id:'aegis_rate',abilityId:'aegis',symbol:'⟳',name:'RAPID WARD',passiveValue:g=>g.aegis?aegisInterval(g.aegis):undefined,passiveKind:'cooldown',buildStat:'Cooldown',detail:(m,g)=>{const a=g.aegis,old=aegisInterval(a),next=Math.max(aegisMinimum(a),a.interval/(1+.05*m));return 'Shield cooldown −'+upgradeGain(old-next)+'s'+(next===aegisMinimum(a)?' · MAX':'')+'.';},eligible:g=>!!g.aegis&&g.aegis.interval>aegisMinimum(g.aegis),apply:(g,m)=>{const a=g.aegis;if(a.interval>aegisMinimum(a))a.interval=Math.max(aegisMinimum(a),a.interval/(1+.05*m));}},
  {id:'aegis_capacity',abilityId:'aegis',symbol:'◈',name:'FORTIFIED WARD',...scalarPassive('aegis.capacity',{label:'Shield capacity',cap:RUN_LIMITS.shield,step:4,mode:'rounded',kind:'flat',unit:' HP'})},
  {id:'aegis_duration',abilityId:'aegis',symbol:'✧',name:'ENDURING WARD',passiveValue:g=>g.aegis?.duration,passiveKind:'flat',buildStat:'Duration',detail:(m,g)=>{const a=g.aegis,cap=aegisDurationCap(a),next=Math.min(cap,a.duration+.08*m);return 'Shield duration +'+upgradeGain(next-a.duration)+'s'+(next===cap?' · FULL UPTIME':'')+'.';},eligible:g=>!!g.aegis&&g.aegis.duration<aegisDurationCap(g.aegis),apply:(g,m)=>{const a=g.aegis;if(a.duration<aegisDurationCap(a))a.duration=Math.min(aegisDurationCap(a),a.duration+.08*m);}},
  {id:'whirlwind',symbol:'⟳',name:'WHIRLWIND',ability:true,detail:()=> 'While moving, spin every ~4.5s for 82.5 base damage in a 360° arc.',eligible:g=>!ranged&&!g.whirlwind,apply:g=>{g.whirlwind={rate:1/4.5,radius:115,damage:82.5,cooldown:4.5};}},
  {id:'whirlwind_rate',abilityId:'whirlwind',symbol:'⟳',name:'RELENTLESS SPIN',passiveValue:g=>g.whirlwind?averageSpinInterval(g.whirlwind.rate):undefined,passiveKind:'frequency',buildStat:'Frequency',detail:(m,g)=>{const old=g.whirlwind.rate,next=Math.min(RUN_LIMITS.spinRate,old*(1+.06*m));return 'Avg. spin frequency +'+upgradeGain(100*(averageSpinInterval(old)/averageSpinInterval(next)-1))+'%'+(next===RUN_LIMITS.spinRate?' · MAX':'')+'.';},eligible:g=>!!g.whirlwind&&g.whirlwind.rate<RUN_LIMITS.spinRate,apply:(g,m)=>g.whirlwind.rate=Math.min(RUN_LIMITS.spinRate,g.whirlwind.rate*(1+.06*m))},
  {id:'whirlwind_radius',abilityId:'whirlwind',symbol:'◎',name:'EXPANDING STORM',...scalarPassive('whirlwind.radius',{label:'Whirlwind radius',cap:500,step:5,mode:'rounded',kind:'flat',unit:' px'})},
  {id:'whirlwind_power',abilityId:'whirlwind',symbol:'✸',name:'RAVAGING STORM',...scalarPassive('whirlwind.damage',{label:'Whirlwind damage',cap:RUN_LIMITS.whirlwindDamage,step:0.06,mode:'multiply',kind:'percent',unit:''})},
  {id:'haste',symbol:'⚡',name:'QUICK STRIKES',...scalarPassive('attackCooldown',{label:'Basic attack speed',cap:RUN_LIMITS.attack,step:0.05,mode:'cooldown',kind:'frequency',unit:''})},
  {id:'damage',warriorOnly:true,symbol:'✸',name:'SHARPENED STEEL',...scalarPassive('basicAttackDamage',{label:'Basic sword damage',cap:RUN_LIMITS.basicAttackDamage,step:0.08,mode:'multiply',kind:'percent',unit:''})},
  {id:'multi',warriorOnly:true,symbol:'✧',name:'WIDE CLEAVE',passiveValue:g=>g.cleaveAngle*180/Math.PI,passiveKind:'flat',passiveUnit:'°',passiveGain:(m,g)=>(nextCleaveAngle(g,m)-g.cleaveAngle)*180/Math.PI,passiveNominalGain:m=>4*m,detail:(m,g)=>`Attack arc +${Number(((nextCleaveAngle(g,m)-g.cleaveAngle)*180/Math.PI).toFixed(1))}°.`,apply:(g,m)=>{if(g.cleaveAngle<CLEAVE_ANGLE_CAP)g.cleaveAngle=nextCleaveAngle(g,m);},eligible:g=>g.cleaveAngle<CLEAVE_ANGLE_CAP-CLEAVE_CAP_EPSILON},
  {id:'speed',symbol:'➤',name:'SWIFT STEP',...scalarPassive('player.speed',{label:'Movement speed',cap:RUN_LIMITS.speed,step:0.025,mode:'multiply',kind:'percent',unit:''})},
  {id:'range',symbol:'◎',name:'GRAVITY WELL',...scalarPassive('pickupRange',{label:'Pickup range',cap:RUN_LIMITS.pickup,step:10,mode:'rounded',kind:'flat',unit:' px'})},
  {id:'armor',symbol:'❖',name:'VITAL CORE',...scalarPassive('player.maxHp',{label:'Max health',cap:RUN_LIMITS.health,step:7,mode:'rounded',kind:'flat',unit:' HP',after:(g,delta)=>{g.player.hp=Math.min(g.player.maxHp,g.player.hp+delta);},extra:()=> 'Also restores the amount gained.'})},
  {id:'pierce',warriorOnly:true,symbol:'⇢',name:'EXTENDED BLADE',...scalarPassive('meleeRange',{label:'Slash reach',cap:RUN_LIMITS.meleeRange,step:6,mode:'rounded',kind:'flat',unit:' px'})}
];
function rollRarity(weights){
  let roll=Math.random()*100;
  for(let i=0;i<rarities.length;i++){const rarity=rarities[i];roll-=weights?weights[i]:rarity.weight;if(roll<0)return rarity;}
  return rarities[0];
}
const RUN_ABILITY_LIMIT=4,RUN_PASSIVE_LIMIT=3;
// Percentage card rarity reflects the actual gain; capped cards never overstate their tier.
const passiveRarityWeights=[40,32,18,8,2];
const passivePercentBands=[[.5,.9],[1,2],[3,5],[6,8],[10,12]];
function rollPassiveRarity(u,g){
  if(u.fixedRarity)return {name:u.fixedRarity,mult:1};
  const rolled=rollRarity(passiveRarityWeights);
  let mult=rolled.mult,tier=rarities.indexOf(rolled);
  if(u.passiveKind==='percent'||u.passiveKind==='frequency'){
    const [min,max]=passivePercentBands[tier];
    mult=(Math.round((min+Math.random()*(max-min))*10)/10)/(100*u.passiveStep);
    const gain=upgradeNumber(u.passiveGain(mult,g));
    tier=gain>=10?4:gain>=6?3:gain>=3?2:gain>=1?1:0;
  }else if(u.passiveGain&&u.passiveNominalGain){
    const gain=upgradeNumber(u.passiveGain(mult,g));
    while(tier>0&&gain<upgradeNumber(u.passiveNominalGain(rarities[tier].mult)))tier--;
  }
  return {name:rarities[tier].name,mult};
}
const isRunPassive=u=>!u.ability&&!u.abilityId;
function canSelectRunPassive(g,u){return !isRunPassive(u)||g.runPassiveIds.has(u.id)||g.runPassiveIds.size<RUN_PASSIVE_LIMIT;}
function eligibleUpgrades(g){
  return upgrades.filter(u=>{
    if(u.ability){
      if(g.runAbilities.size>=RUN_ABILITY_LIMIT||!g.unlockedAbilities.includes(u.id)||g.runAbilities.has(u.id))return false;
    }else if(u.abilityId){
      if(!g.runAbilities.has(u.abilityId)||!g.unlockedAbilities.includes(u.abilityId))return false;
    }else if((u.necromancerOnly&&!necromancer)||(u.sorcererOnly&&!sorcerer)||(u.rangerOnly&&!ranger)||(u.warriorOnly&&ranged))return false;
    return canSelectRunPassive(g,u)&&(!u.eligible||u.eligible(g));
  });
}
function rollUpgrades(g){
  const available=eligibleUpgrades(g),pool=available.filter(u=>!u.offerChance||Math.random()<u.offerChance),choices=[];
  // Rare quantity cards enter the normal offer pool less often; never waste a level if only these remain.
  if(!pool.length)pool.push(...available);
  // Signature class skills get a guaranteed offer at level 5 only and a 25% bonus offer at other levels, while eligible.
  const signatureId=classSignatureSkill(classId);
  if(necromancer){const more=pool.find(u=>u.id==='raise_dead_count');if(more){pool.splice(pool.indexOf(more),1);if(g.level===2||Math.random()<legionCardChance(g.passives.legionFortune))choices.push({upgrade:more,rarity:{name:'Rare',mult:1}});}}
  const signatureSkill=pool.find(u=>u.ability&&u.id===signatureId);
  if(signatureSkill&&(g.level===5||Math.random()<.25)){
    pool.splice(pool.indexOf(signatureSkill),1);
    choices.push({upgrade:signatureSkill,rarity:{name:'Skill',mult:1}});
  }
  while(pool.length&&choices.length<3){
    const upgrade=pool.splice(Math.floor(Math.random()*pool.length),1)[0];
    choices.push({upgrade,rarity:upgrade.ability?{name:'Skill',mult:1}:isRunPassive(upgrade)?rollPassiveRarity(upgrade,g):upgrade.fixedRarity?{name:upgrade.fixedRarity,mult:1}:rollRarity()});
  }
  return choices;
}

// Capture permanent bonuses once from the actual starting build, before any
// run upgrades or temporary buffs. Chance stats show the effective total.
function permanentPassiveRows(g,base){
  const ranks=g.passives,rows=[];
  const add=(name,pct,total=false)=>{if(Number.isFinite(pct)&&pct>1e-8)rows.push([name,(total?'':'+')+upgradeGain(pct)+'%']);};
  const relative=(value,normal)=>100*(value/normal-1);
  add('Basic damage',relative(g.basicAttackDamage,base.damage));
  add('Attack speed',relative(base.cooldown,g.attackCooldown));
  add('Attack range',relative(g.meleeRange,base.range));
  add('Max health',relative(g.player.maxHp,base.health));
  add('Pickup range',relative(g.pickupRange,base.pickup));
  add('XP gain',ranks.xp||0);
  add('Level-up healing',100*recoveryBonus(ranks.heal)/50);
  add('Item buff duration',2*(ranks.relicDuration||0));
  if(!ranged){
    add('Damage reduction',100*(1-1/(1+.02*(ranks.armor||0))),true);
    if(ranks.projectileBlock)add('Block chance (total)',100*g.projectileBlockChance,true);
  }
  if(sorcerer)add('Ability damage',relative(g.abilityDamageMultiplier,1));
  if(necromancer){
    if(ranks.soulLegion)add('Damage / skeleton',100*soulLegionBonus(ranks.soulLegion));
    if(ranks.legionFortune)add('Summon chance (total)',100*legionCardChance(ranks.legionFortune),true);
  }
  return rows;
}

function resetGame() {
  setRunBuildOpen(window.matchMedia('(min-width: 651px) and (hover: hover) and (pointer: fine)').matches);
  const ledger=mastery(),ranks=ledger.ranks;
  const base={...(ranger?{health:110,damage:38,cooldown:1.05,range:340}:sorcerer?{...SORCERER_BASE,range:320}:necromancer?{health:105,damage:24,cooldown:1.2,range:320}:{health:150,damage:63,cooldown:.65,range:100}),pickup:90};
  game = {
    familiar:(familiarTest||equippedFamiliarId()||developerMode&&['ashwing','warden'].includes(new URLSearchParams(location.search).get('familiar')))?createFamiliar(equippedFamiliarId()||ironWardenFamiliar.id):null,runAbilities:new Set(),runPassiveIds:new Set(),runPassiveBase:new Map(),runSkillBase:new Map(),runBuildDirty:true,unlockedAbilities:[],gold:readProgress().gold,runGold:0,runMasteryXp:0,characterStartLevel:characterProgress(ledger,classId).level,
    terrainSeed:Math.floor(Math.random()*100000), ashenStormAt:null,ashDeaths:[],ashTrails:[],saintHazards:[],expansionHazards:[],lavaExposure:0, magmaBursts:[], time:0, kills:0, bossKills:0, level:1, xp:0, xpRequired:10,
    player:{weaponId:classAttackId(classId),outfit:equippedCosmetic(classId),x:0,y:0,r:15,speed:baseMoveSpeed(classId),hp:base.health,maxHp:base.health,invulnerable:0,turn:Math.PI/2,moving:false,animationClock:0,gaitPhase:0,hurtTimer:0,frostSlow:0},
    enemies:[], bullets:[], projectilePool:[], projectilePeak:0, projectileBlocked:0, projectileFired:0, hostileShots:[], drops:[], chests:[], pendingChestUpgrades:0, nextEliteAt:20, particles:[], floaters:[],
    nextEncounter:300+random(15,45),encounter:null,meteors:[],encounterNotice:null,
    attackCooldown:base.cooldown, performanceAttackFloor:RUN_LIMITS.attack, nextBasicAttackSound:0, nextBasicAttackShake:0, basicAttackDamage:base.damage, abilityDamageMultiplier:1, pickupRange:base.pickup,
    meleeRange:base.range,cleaveAngle:Math.PI*2/3,
    rainZones:[],firebolt:null,fireBursts:[],fireLaunch:null,arcaneEchoUnlocked:false,arcaneCharge:0,arcaneEchoBursts:[],sunshotUnlocked:false,sunshotCharge:0,arcaneBeam:null,arcaneOrbs:null,stormcaller:null,knockback:null,shrapnel:null,graveMist:null,grasp:null,attackState:null,rapidAttackPose:null,skillState:null,whirlwind:null,aegis:null,rift:null,riftCast:null,titanSweeps:[],voidArrow:null,voidHoles:[],modeIsOver:false,
    fireTimer:.27, spawnTimer:.8, wave:1,bossSpawned:0,completed:false,portal:null,guardianArena:null, pendingUpgrade:false, upgradeChoices:[],
    lastUiRefresh:0, screenShake:0
  };
  game.passives=ranks;game.masteryPending=0;game.masteryRemainder=0;if(!ranged){game.meleeRange=Math.min(RUN_LIMITS.meleeRange,game.meleeRange+ranks.reach);game.basicAttackDamage*=1+.03*ranks.damage;game.attackCooldown/=1+.02*ranks.haste;}game.player.maxHp+=ranks.health;game.player.hp=game.player.maxHp;game.pickupRange=Math.min(RUN_LIMITS.pickup,game.pickupRange*(1+.02*ranks.pickup));
  if(ranger){game.player.maxHp=base.health+ranks.health;game.player.hp=game.player.maxHp;game.basicAttackDamage=base.damage*(1+.03*(ranks.arrowPower||0));game.attackCooldown=base.cooldown/(1+.02*(ranks.drawSpeed||0));game.meleeRange=Math.min(RUN_LIMITS.projectileRange,base.range+2*(ranks.arrowReach||0));game.arrowPierce=1;game.arrowCount=1;game.passives.armor=0;}
  if(sorcerer){game.player.maxHp=SORCERER_BASE.health+ranks.health;game.player.hp=game.player.maxHp;game.basicAttackDamage=SORCERER_BASE.damage*(1+.03*(ranks.arcaneAffinity||0));game.attackCooldown=SORCERER_BASE.cooldown/(1+.02*(ranks.spellweaver||0));game.meleeRange=Math.min(RUN_LIMITS.projectileRange,base.range+2*(ranks.arcaneReach||0));game.abilityDamageMultiplier=1+.01*(ranks.spellAmplification||0);game.arrowCount=1;game.arrowPierce=1;game.blastRadius=48;game.passives.armor=0;}
  if(necromancer){game.player.maxHp=base.health+ranks.health;game.player.hp=game.player.maxHp;game.basicAttackDamage=base.damage*(1+.03*(ranks.soulPower||0));game.attackCooldown=base.cooldown/(1+.02*(ranks.soulHaste||0));game.meleeRange=Math.min(RUN_LIMITS.projectileRange,base.range+2*(ranks.soulReach||0));game.arrowCount=1;game.arrowPierce=RUN_LIMITS.pierce;game.passives.armor=0;}
  if(necromancer){game.raiseDead=makeRaiseDead();game.runAbilities.add('raise_dead');}
  game.projectileBlockChance=ranged?0:warriorBlockPercent(ranks.projectileBlock)/100;
  game.unlockedAbilities=availableAbilityIds(readProgress().unlocked,classId);
  game.attackCooldown=Math.max(RUN_LIMITS.attack,game.attackCooldown);
  game.permanentPassiveRows=permanentPassiveRows(game,base);
  runToken = null;
  updateHud();
}

function isVisible(id, visible) { $(id).classList.toggle('hidden', !visible); }
function showOnlyOverlay(id) { if(id)joystick.reset();const build=$('runBuild');if(build)build.hidden=!!id;layers.forEach(name => isVisible(name, id === name)); }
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

let startingRun=false,leavingRun=false;

 // Quiet original atmospheric soundscape, with slow non-synchronous modulation.
 let realmAudio=null,realmBus=null,realmVoices=[],realmWanted=false;
 function prepareRealmAudio(){
  try{
   if(!realmAudio){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;realmAudio=new C();realmBus=realmAudio.createGain();realmBus.gain.value=0;realmBus.connect(realmAudio.destination);
    if(ashenRealm){
     // One decoded, seamless ambience loop. Load only in the Ashen Wastes.
     const context=realmAudio,bus=realmBus;
     fetch('/audio/ashen-wastes-ambience.mp3?v=1').then(response=>{if(!response.ok)throw Error('Ashen ambience unavailable');return response.arrayBuffer();}).then(bytes=>context.decodeAudioData(bytes)).then(buffer=>{
      if(realmAudio!==context||context.state==='closed')return;
      const source=context.createBufferSource();source.buffer=buffer;source.loop=true;source.connect(bus);source.start();realmVoices.push(source);
     }).catch(()=>{});
    }else{
    const voice=(hz,type,volume,rate)=>{const o=realmAudio.createOscillator(),g=realmAudio.createGain(),l=realmAudio.createOscillator(),d=realmAudio.createGain(),f=realmAudio.createBiquadFilter();o.type=type;o.frequency.value=hz;f.type='lowpass';f.frequency.value=240;g.gain.value=volume;l.frequency.value=rate;d.gain.value=volume*.38;l.connect(d);d.connect(g.gain);o.connect(f);f.connect(g);g.connect(realmBus);o.start();l.start();realmVoices.push(o,l);};
    voice(55,'sine',.16,.037);voice(82.41,'triangle',.065,.023);voice(110.18,'sine',.045,.017);voice(130.81,'triangle',.025,.029);
    const n=realmAudio.createBuffer(1,realmAudio.sampleRate*8,realmAudio.sampleRate),data=n.getChannelData(0);let v=0;for(let i=0;i<data.length;i++){v=(v+.035*(Math.random()*2-1))/.035/29.5714285714;data[i]=v*3;}for(let i=0;i<256;i++){data[i]*=i/256;data[data.length-1-i]*=i/256;}
    const wind=realmAudio.createBufferSource(),filter=realmAudio.createBiquadFilter(),gain=realmAudio.createGain();wind.buffer=n;wind.loop=true;filter.type='bandpass';filter.frequency.value=310;filter.Q.value=.55;gain.gain.value=.13;wind.connect(filter);filter.connect(gain);gain.connect(realmBus);wind.start();realmVoices.push(wind);
    }
   }if(realmAudio.state==='suspended')realmAudio.resume().catch(()=>{});
  }catch{}
 }
 function setRealmAmbience(on){realmWanted=on;if(!realmBus)return;let allowed=true;try{allowed=localStorage.getItem('sg-menu-music-off')!=='true';}catch{}const t=realmAudio.currentTime;realmBus.gain.cancelScheduledValues(t);realmBus.gain.setTargetAtTime(on&&allowed?(ashenRealm?.42:.16)*audioLevels.master*audioLevels.music:0,t,on?1.8:.25);}
 window.addEventListener('pagehide',()=>{setRealmAmbience(false);realmAudio?.close().catch(()=>{});});

async function startRun() {
  if(startingRun||leavingRun)return;
  if(mode==='over'&&game&&!settleRunMastery(game)){renderEndCharacterProgress(game);return;}
  startingRun=true;deathMusic.stop();
  if(!wardenTest)prepareRealmAudio();
  // Resume synchronously in the Start/Restart gesture, before account awaits.
  prepareSwordAudio();
  const ready=developerMode||await initProgress();
  if(leavingRun){startingRun=false;return;}
  if(!ready){
    mode='ready';showOnlyOverlay('startOverlay');
    $('startOverlay').querySelector('h2').textContent='RESTORE YOUR ACCOUNT';
    $('startOverlay').querySelector('p').textContent='Your cloud save is unavailable. Sign in again before starting a run.';
    $('startBtn').textContent='OPEN ACCOUNT';startingRun=false;return;
  }
  if(necromancer&&!developerMode&&!necromancerUnlocked()){location.replace('/classes.html');return;}
  if(!developerMode)beginProgressRun(classId);
  prepareSwordAudio();
  stormAudio?.stop();stopGuardianAudio();resetGame();setRealmAmbience(!wardenTest);
  if(wardenTest){prepareGuardianPlaytest(game,classId,upgrades,wardenTestPhase,wardenTestAttack);game.permanentPassiveRows=[];game.runBuildDirty=true;startGuardianAudio();lastMiniMap=-Infinity;updateHud();}
  if(familiarTest){prepareFamiliarPlaytest(game);lastMiniMap=-Infinity;updateHud();}
  if(ashenRealm&&developerMode&&new URLSearchParams(location.search).get('build')==='archon'){prepareArchonPlaytest(game,classId,upgrades);game.permanentPassiveRows=[];lastMiniMap=-Infinity;updateHud();}
  const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  game.spawnIntro=reducedMotion?null:{t:0};
  mode=reducedMotion?'playing':'entering';showOnlyOverlay(null);lastFrame=performance.now();nextRenderAt=0;
  $('pauseBtn').textContent='Ⅱ';
  $('pauseBtn').disabled = !reducedMotion;
  $('formMessage').textContent='';
  mouseMove.active=false; keys.clear(); joystick.reset();
  if (window.matchMedia('(max-width: 650px)').matches) shell.scrollIntoView({behavior:'smooth',block:'center'});
  if(developerMode){startingRun=false;return;}
  try {const response=await requestJson('/api/run/start',{method:'POST',body:JSON.stringify({classId,mapId:ashenRealm?'ashen-wastes':'broken-threshold'})});runToken=response.token;}
  catch {runToken=null;}
  finally{startingRun=false;}
}
function pauseRun() {
  if (mode!=='playing') return;
  settleRunMastery(game);
  if(!developerMode)void flushAllProgress();pauseGuardianAudio();stormAudio?.stop();setRealmAmbience(false);mode='paused';showOnlyOverlay('pauseOverlay');$('pauseBtn').textContent='▶';
  mouseMove.active=false; keys.clear(); joystick.reset();
}
function resumeRun() {
  if (mode!=='paused'||leavingRun) return;
  prepareSwordAudio();
  mode='playing';resumeGuardianAudio();setRealmAmbience(!game.guardianArena); showOnlyOverlay(null);$('pauseBtn').textContent='Ⅱ';lastFrame=performance.now();
}
function renderEndCharacterProgress(g){
  const panel=$('endCharacterProgress');if(!panel)return;
  panel.hidden=developerMode;
  if(developerMode)return;
  const progress=characterProgress(mastery(),classId);
  const label=classId[0].toUpperCase()+classId.slice(1);
  const gained=Math.max(0,progress.level-g.characterStartLevel);
  $('endCharacterXp').textContent='+'+g.runMasteryXp.toLocaleString();
  $('endCharacterLevel').textContent=label+' · Level '+(gained?g.characterStartLevel+' → ':'')+progress.level;
  const levelUp=$('endCharacterLevelUp');
  levelUp.hidden=!gained;
  levelUp.textContent=gained===1?'LEVEL UP!':gained>1?'LEVEL UP! +'+gained+' LEVELS':'';
  const bar=$('endCharacterXpBar');
  bar.max=progress.xpForNextLevel;bar.value=progress.xpIntoLevel;
  $('endCharacterXpNext').textContent=progress.maxed?'MAX LEVEL REACHED ('+CHARACTER_LEVEL_CAP+')':
    progress.xpIntoLevel.toLocaleString()+' / '+progress.xpForNextLevel.toLocaleString()+' XP · '+(progress.xpForNextLevel-progress.xpIntoLevel).toLocaleString()+' to Level '+(progress.level+1);
  const pending=$('endCharacterXpPending');
  pending.hidden=!g.masteryPending;
  pending.textContent=g.masteryPending?'Some XP could not be saved. Retry using Save & Return Home.':'';
}
function endRun() {
  if (mode!=='playing') return;
  settleRunMastery(game);
  stormAudio?.stop();stopGuardianAudio();setRealmAmbience(false);mode='over';game.modeIsOver=true;game.attackState=null;
  showOnlyOverlay('endOverlay');$('pauseBtn').disabled=true;
  if(!game.completed)deathMusic.start();
  $('endOverlay').querySelector('h2').textContent=game.completed?(ashenRealm?'THE ASHEN WASTES ARE CONQUERED.':'THE THRESHOLD IS CONQUERED.'):'AN EXILE FALLS.';
  const endLore=$('endLore');if(endLore)endLore.textContent=game.completed?(ashenRealm?'The Archon falls. The Gate still whispers.':'The Warden falls. The Gate still whispers.'):'Death cannot keep you. The Gate calls you back.';
  const realmUnlock=$('endRealmUnlock');if(realmUnlock){realmUnlock.hidden=true;realmUnlock.textContent='';}
  $('endScore').textContent=scoreNow().toLocaleString();
  $('endTime').textContent=timeLabel(game.time);
  $('endKills').textContent=game.kills.toLocaleString();
  if($('endGold'))$('endGold').textContent='+'+game.runGold.toLocaleString();
  renderEndCharacterProgress(game);
  if(!developerMode)finishProgressRun({score:scoreNow(),seconds:Math.floor(game.time),kills:game.kills});
  $('submitScoreBtn').disabled=false;
  $('scoreForm').classList.remove('hidden');
  $('formMessage').className='form-message';
  $('formMessage').textContent=developerMode?'Developer sandbox — no progress or scores saved.':runToken ? 'Save your run to the leaderboard.' : 'Practice run — leaderboard connection unavailable. This score cannot be submitted.';
  if (!runToken) $('submitScoreBtn').disabled=true;
  try { $('playerName').value=getAccount()?.username||localStorage.getItem('sg-player-name')||''; } catch {}
  $('playerName').readOnly=Boolean(getAccount());
}
async function saveScore(event) {
  event.preventDefault();
  if (developerMode || !game || mode!=='over' || !runToken) return;
  const name=$('playerName').value.trim();
  if (!/^[A-Za-z0-9 _-]{2,18}$/.test(name)) {
    $('formMessage').className='form-message error';$('formMessage').textContent='Use 2–18 letters, numbers, spaces, _ or -.';return;
  }
  const btn=$('submitScoreBtn');btn.disabled=true;btn.textContent='SAVING…';
  const params={token:runToken,name,kills:game.kills,bossKills:game.bossKills,durationSeconds:Math.floor(game.time),level:game.level};
  try {
    const result=await requestJson('/api/run/finish',{method:'POST',body:JSON.stringify(params)});
    runToken=null;
    if(!getAccount())try{localStorage.setItem('sg-player-name',name);}catch{}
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
  if(!canvasDirty){ctx.setTransform(backingScale,0,0,backingScale,0,0);return;}
  canvasDirty=false;
  const bounds=canvas.getBoundingClientRect();
  const w=Math.max(1,Math.round(bounds.width)),h=Math.max(1,Math.round(bounds.height));
  const cap=[.8,1,1.25][renderQuality];
  const dpr=Math.min(cap,window.devicePixelRatio||1,Math.sqrt(1500000/(w*h)));
  backingScale=dpr;
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  }
  viewWidth=w;viewHeight=h;
  ctx.setTransform(dpr,0,0,dpr,0,0);
}

const wavePools=[
 ['infernal'],['infernal','runner'],['infernal','runner','celestial'],['infernal','celestial','armored'],
 ['infernal','runner'],['infernal','runner','celestial','armored'],['infernal','runner','exploder','celestial'],
 ['infernal','celestial','shield','armored'],['runner','exploder','shield','celestial'],
 ['armored','celestial','shield'],['infernal','summoner','celestial','runner'],
 ['brute','armored','runner','exploder'],['brute','summoner','shield','celestial','exploder'],
 ['infernal','runner','celestial','armored','exploder','shield','summoner','brute'],['brute','celestial','runner','shield']
];
const enemySpecs={
 ...ASHEN_ENEMY_SPECS,
 frost:[110,50,17],charger:[150,82,22],bombardier:[90,54,19],infernal:[43,76,14],runner:[30,145,11],celestial:[43,76,14],armored:[125,48,19],
 exploder:[55,105,15],shield:[100,62,17],summoner:[95,48,17],brute:[180,58,23]
};
const bossSpecs=[
 {name:'THE ASHEN EXECUTIONER',hp:1800,speed:48,radius:112,damage:24,interval:5.2},
 {name:'THE GILDED INQUISITOR',hp:3500,speed:55,radius:95,damage:28,interval:4.4},
 {name:'THE GATEBREAKER',hp:6500,speed:65,radius:145,damage:35,interval:3.8}
];
// Wave scaling is continuous and unbounded, with stronger late-run growth.
// Preserve early waves; compound the existing scaling starting at wave 16.
function enemyHealthScale(w){const n=Math.max(0,w-1);return (1+.16*n+.013*n*n)*Math.pow(1.12,Math.max(0,w-15));}
function enemyDamageScale(w){const n=Math.max(0,w-1);return (1+.065*n+.0032*n*n)*Math.pow(1.07,Math.max(0,w-15));}
function scaledEnemyDamage(g,base){return Math.round(base*enemyDamageScale(g.wave));}
// Choose the least pressured approach lane around the player.
function spawnLane(g,distance,ignore=null){
 const p=g.player,step=Math.PI/8,pressure=new Array(16).fill(0);
 for(const e of g.enemies){
   if(e===ignore||e.hp<=0)continue;
   const dx=e.x-p.x,dy=e.y-p.y,d=Math.hypot(dx,dy);
   const i=Math.floor((Math.atan2(dy,dx)+Math.PI*2+step/2)%(Math.PI*2)/step);
   const weight=d<distance*1.5?1:Math.max(.2,distance/d);
   pressure[i]+=weight;pressure[(i+15)%16]+=weight*.6;pressure[(i+1)%16]+=weight*.6;
 }
 const moving=Math.hypot(p.moveVX||0,p.moveVY||0)>15,heading=Math.atan2(p.moveVY||0,p.moveVX||0);
 let best=Infinity,angle=0;
 for(let i=0;i<16;i++){
   const cost=pressure[i]+.35*(pressure[(i+15)%16]+pressure[(i+1)%16])-(moving?1.5*Math.cos(i*step-heading):0)+Math.random()*.8;
   if(cost<best){best=cost;angle=i*step+random(-.12,.12);}
 }
 return angle;
}
// Retire distant ordinary enemies before expensive AI and collision updates.
// Reuse their existing objects and health; no loot or kill credit is awarded.
function recycleDistantEnemies(g,dt){
 g.recycleTimer=(g.recycleTimer||0)-dt;
 if(g.recycleTimer>0)return;
 g.recycleTimer=.25;
 const p=g.player,range=Math.hypot(viewWidth,viewHeight)*.5+120;
 const retire=range+Math.max(240,Math.hypot(p.moveVX||0,p.moveVY||0)*.7);
 let moved=0;
 for(const e of g.enemies){
   if(moved>=6+Math.floor(g.wave/4))break;
   if(e.hp<=0||graspRooted(g,e)||e.boss||e.miniBoss||e.kind===DISCIPLE_KIND||e.elite||e.chargePhase==='windup'||e.chargePhase==='dash'||e.ashAttack||e.ashReviveProgress!==undefined||e.windup>0||e.explodeTimer>0)continue;
   if(Math.abs(e.x-p.x)<=viewWidth/2+160&&Math.abs(e.y-p.y)<=viewHeight/2+160)continue;
   if(d2(e.x,e.y,p.x,p.y)<retire*retire)continue;
   const angle=spawnLane(g,range,e);
   e.x=p.x+Math.cos(angle)*range;e.y=p.y+Math.sin(angle)*range;
   e.moveVX=0;e.moveVY=0;e.steerVX=0;e.steerVY=0;e.steerAngle=undefined;e.thinkTimer=0;e.contact=0;e.flash=0;
   moved++;g.recycledEnemies=(g.recycledEnemies||0)+1;
 }
}
function spawnEnemy(boss=false,forcedKind=null,origin=null){
 if(ashenRealm&&(boss||game.guardianArena))return;
 const g=game,p=g.player;let angle=random(0,Math.PI*2);
 const distance=Math.hypot(viewWidth,viewHeight)*.5+random(35,Math.max(65,180-g.wave*3));
 if(!boss&&!origin)angle=spawnLane(g,distance);
 const pool=wavePools[Math.min(15,g.wave)-1],kind=boss?'boss':ashenRealm?(isAshenEnemy(forcedKind)?forcedKind:chooseAshenEnemy(g.wave)):(!isAshenEnemy(forcedKind)&&forcedKind)||(g.wave>=11&&Math.random()<.09?'frost':g.wave>=7&&Math.random()<.09?'charger':g.wave>=3&&Math.random()<Math.min(.20,.10+(g.wave-3)*.01)?'bombardier':pool[Math.floor(Math.random()*pool.length)]);
 const miniBoss=kind==='forsaken_seraph'||kind===SAINT_KIND||kind===BELLKEEPER;
 if(miniBoss&&g.enemies.some(e=>e.miniBoss&&e.hp>0))return null;
 if(kind===DISCIPLE_KIND&&!discipleSlots(g))return null;
 const elite=kind!=='hollow_priest'&&!miniBoss&&!boss&&!origin&&g.time>=g.nextEliteAt&&!g.enemies.some(e=>e.elite&&e.hp>0)&&Math.random()<.018;
 if(elite)g.nextEliteAt=g.time+90;
 const spec=boss?null:enemySpecs[kind],b=boss?bossSpecs[g.bossSpawned-1]:null;
 const hp=Math.round((boss?b.hp:spec[0]*(elite?2.2:1))*enemyHealthScale(g.wave));
 g.enemies.push({x:origin?origin.x+Math.cos(angle)*45:p.x+Math.cos(angle)*distance,y:origin?origin.y+Math.sin(angle)*45:p.y+Math.sin(angle)*distance,
 r:boss?36:spec[2]*(miniBoss?2.1:elite?1.3:1),speed:boss?b.speed:spec[1]+Math.min(110,g.time*.05),kind,boss,elite,miniBoss,bossIndex:boss?g.bossSpawned:0,bossName:kind===BELLKEEPER?'THE BELLKEEPER':kind===SAINT_KIND?'THE HOLLOW SAINT':miniBoss?'THE FORSAKEN SERAPH':b?.name,
 rangedCooldown:random(2,3.8),windup:0,slamCooldown:boss?3:0,slamWindup:0,summonTimer:6,explodeTimer:0,
 hp,maxHp:hp,healthWave:g.wave,spin:random(0,Math.PI*2),flash:0,contact:0});
 return g.enemies.at(-1);
 
}
// The Ashen melee attack lands on its visible contact beat, not on body overlap.
function playSeraphCue(type){
 const ctx=combatAudio;if(!ctx||ctx.state!=='running')return;
 const t=ctx.currentTime,duration=type==='charge'?1.05:type==='beam'?.48:.28;
 const out=ctx.createGain();out.gain.setValueAtTime(.001,t);out.gain.exponentialRampToValueAtTime(type==='charge'?.045:.12,t+.035);out.gain.exponentialRampToValueAtTime(.001,t+duration);out.connect(effectOutput(ctx));
 for(const ratio of [1,1.51,2.02]){
  const o=ctx.createOscillator(),v=ctx.createGain();o.type=type==='slash'?'triangle':'sine';const start=type==='charge'?180:type==='beam'?510:780;
  o.frequency.setValueAtTime(start*ratio,t);o.frequency.exponentialRampToValueAtTime((type==='charge'?720:type==='beam'?105:120)*ratio,t+duration);v.gain.value=.22;o.connect(v);v.connect(out);o.start(t);o.stop(t+duration);
 }
 if(type!=='charge'){const b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*duration),ctx.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*Math.pow(1-i/a.length,2);const n=ctx.createBufferSource(),f=ctx.createBiquadFilter();n.buffer=b;f.type='bandpass';f.frequency.value=type==='slash'?1800:650;f.Q.value=.7;n.connect(f);f.connect(out);n.start(t);}
}
// Short original, cached sound effects; never stack bursts of disciple detonations.
const saintCueBuffers=new WeakMap();
function playSaintCue(g,type,x,y){
 const ctx=combatAudio,p=g.player;
 if(!ctx||ctx.state!=='running'||d2(p.x,p.y,x,y)>650**2)return;
 const cooldowns=g.saintCueAt||(g.saintCueAt={});
 if((cooldowns[type]||0)>g.time)return;cooldowns[type]=g.time+.2;
 let buffers=saintCueBuffers.get(ctx);if(!buffers){buffers=new Map();saintCueBuffers.set(ctx,buffers);}
 let buffer=buffers.get(type);
 if(!buffer){
  const [duration,lo,hi,noise]=({cast:[.65,170,430,.08],ring:[.65,580,110,.38],summon:[.55,220,760,.08],heal:[.75,440,550,.04],blast:[.4,155,55,.62],death:[.9,350,48,.25],enrage:[.75,90,360,.22],censer:[.4,190,75,.55],shards:[.32,950,260,.22],sweep:[.52,145,55,.48],toll:[1.1,170,158,.08],silence:[.7,370,95,.15],bellcast:[.55,100,230,.1],ascend:[.85,130,780,.09],lightfall:[.37,880,220,.24],land:[.65,180,55,.38],sweepcharge:[.64,240,680,.12],sweepdash:[.58,740,85,.48]})[type];
  const rate=22050;buffer=ctx.createBuffer(1,Math.ceil(rate*duration),rate);const data=buffer.getChannelData(0);let phase=0,seed=27,filtered=0;
  for(let i=0;i<data.length;i++){const t=i/rate,u=t/duration;phase+=Math.PI*2*(lo+(hi-lo)*u)/rate;seed=(Math.imul(seed,1664525)+1013904223)>>>0;filtered+=.24*(seed/2147483648-1-filtered);const tone=Math.sin(phase)*.6+Math.sin(phase*1.49)*.23+Math.sin(phase*2.03)*.12;data[i]=((1-noise)*tone+noise*filtered)*Math.min(1,t/.025)*(1-u)**1.7;}
  buffers.set(type,buffer);
 }
 const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffer;gain.gain.value=.11*(1-.65*Math.sqrt(d2(p.x,p.y,x,y))/650);source.connect(gain);gain.connect(effectOutput(ctx));source.onended=()=>{source.disconnect();gain.disconnect();};source.start();
}
function advanceHollowSaint(g,e,dt,dist,angle){
 const spec=saintAttackSpec(e);
 if(e.hp<e.maxHp*.5&&!e.saintEnraged){e.saintEnraged=true;playSaintCue(g,'enrage',e.x,e.y);newParticle(e.x,e.y,'#fff1b6',12,4);e.ashNextAttack=Math.min(e.ashNextAttack||g.time,g.time+.35);}
 if(!e.ashAttack){
  if((e.ashNextAttack||0)>g.time||dist>spec.reach+g.player.r)return false;
  const type=saintCast(g,e);
  // Never overlap expanding rings; postpone only a ring cast, not healing or summons.
  if(type==='ring'&&g.saintHazards.some(h=>h.kind==='ring')){e.saintCastIndex--;e.ashNextAttack=g.time+.12;return false;}
  const windup=type==='ring'?Math.max(spec.windup,e.hp<e.maxHp*.5?SAINT_RING.enragedWindup:SAINT_RING.windup):spec.windup;
  e.ashAttack={t:0,hit:false,angle,type,windup,gapAngle:type==='ring'?saintRingGap(angle,e.saintCastIndex):null};e.ashNextAttack=g.time+spec.interval;
  playSaintCue(g,'cast',e.x,e.y);
 }
 const a=e.ashAttack;a.t+=dt;e.facing=a.angle;e.moveVX=e.moveVY=e.steerVX=e.steerVY=0;e.moving=false;
 if(!a.hit&&a.t>=a.windup){
  a.hit=true;
  if(a.type==='ring'){
   if(addSaintRing(g,e,scaledEnemyDamage(g,SAINT_RING.damage),a.gapAngle))playSaintCue(g,'ring',e.x,e.y);
  }else if(a.type==='summon'){
   const count=Math.min(3,discipleSlots(g));
   for(let i=0;i<count;i++){const theta=a.angle+i*Math.PI*2/count;const x=e.x+Math.cos(theta)*94,y=e.y+Math.sin(theta)*94;const n=spawnEnemy(false,DISCIPLE_KIND,{x,y});if(n){n.x=x;n.y=y;n.ashNextAttack=g.time+.7;newParticle(x,y,'#ffdf86',7,3);}}
   if(count)playSaintCue(g,'summon',e.x,e.y);
  }else{
   const allies=healSaintAllies(e,g.enemies);
   for(const n of allies){newParticle(n.x,n.y,'#f4d78d',4,3);if(g.floaters.length>=[20,40,65][renderQuality])g.floaters.shift();g.floaters.push({kind:'healed',x:n.x,y:n.y-n.r-36,amount:'HEALED',life:.95,maxLife:.95});}
   if(allies.length)playSaintCue(g,'heal',e.x,e.y);
  }
 }
 if(a.t>=a.windup+spec.recovery)e.ashAttack=null;
 e.flash=Math.max(0,e.flash-dt);return true;
}
function advanceAshenMelee(g,e,target,dt,dist,angle){
 const spec=ashenAttackSpec(e),p=g.player;
 if(EXPANSION_KINDS.includes(e.kind)){
  const hit=damage=>{if(p.invulnerable<=0){damagePlayer(g,scaledEnemyDamage(g,damage));p.invulnerable=.75;p.hurtTimer=.28;g.screenShake=Math.max(g.screenShake,5);newParticle(p.x,p.y,'#e6c28a',6,3);}};
  if(e.kind===BELLKEEPER&&e.hp<e.maxHp*.5&&!e.bellEnraged){e.bellEnraged=true;playSaintCue(g,'enrage',e.x,e.y);newParticle(e.x,e.y,'#ffda80',12,4);}
  if(!e.ashAttack){
   if((e.ashNextAttack||0)>g.time||dist>spec.reach+target.r)return false;
   e.ashAttack=expansionCast(e,target,spec);e.ashNextAttack=g.time+spec.interval*(e.bellEnraged?.77:1);
   if(e.kind===BELLKEEPER)playSaintCue(g,'bellcast',e.x,e.y);
  }
  const a=e.ashAttack;a.t+=dt;e.facing=a.angle;e.moveVX=e.moveVY=e.steerVX=e.steerVY=0;e.moving=false;
  if(!a.hit&&a.t>=a.windup){a.hit=true;expansionRelease(g,e,a,spec,hit,(cue,x,y)=>playSaintCue(g,cue,x,y));}
  if(a.t>=a.windup+spec.recovery)e.ashAttack=null;
  e.flash=Math.max(0,e.flash-dt);return true;
 }
 if(e.kind===SAINT_KIND)return advanceHollowSaint(g,e,dt,Math.hypot(p.x-e.x,p.y-e.y),Math.atan2(p.y-e.y,p.x-e.x));
 if(e.kind==='hollow_priest'){
  const eligible=n=>n!==e&&n.kind!=='hollow_priest'&&!n.boss&&!n.miniBoss&&n.hp>0&&n.hp<n.maxHp&&d2(e.x,e.y,n.x,n.y)<=180**2;
  if(!e.ashAttack){
   if((e.ashNextAttack||0)>g.time||!g.enemies.some(eligible))return false;
   e.ashAttack={t:0,hit:false,angle};e.ashNextAttack=g.time+6;
  }
  const a=e.ashAttack;a.t+=dt;e.moveVX=e.moveVY=e.steerVX=e.steerVY=0;e.moving=false;
  if(!a.hit&&a.t>=spec.windup){
   a.hit=true;
   const allies=g.enemies.filter(eligible).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp).slice(0,6);
   for(const n of allies){n.hp=Math.min(n.maxHp,n.hp+Math.max(1,Math.round(n.maxHp*.05)));newParticle(n.x,n.y,'#e8cf86',3,2);if(g.floaters.length>=[20,40,65][renderQuality])g.floaters.shift();g.floaters.push({kind:'healed',x:n.x,y:n.y-n.r-36,amount:'HEALED',life:.95,maxLife:.95});}
   if(allies.length&&d2(e.x,e.y,p.x,p.y)<450**2&&(g.priestSoundAt||0)<=g.time){
    g.priestSoundAt=g.time+.4;
    const ctx=combatAudio;if(ctx?.state==='running'){const t=ctx.currentTime,out=ctx.createGain();out.gain.setValueAtTime(.001,t);out.gain.exponentialRampToValueAtTime(.035,t+.08);out.gain.exponentialRampToValueAtTime(.001,t+.65);out.connect(effectOutput(ctx));for(const hz of [392,523.25,659.25]){const o=ctx.createOscillator();o.frequency.value=hz;o.connect(out);o.start(t);o.stop(t+.65);} }
   }
  }
  if(a.t>=spec.windup+spec.recovery)e.ashAttack=null;
  e.flash=Math.max(0,e.flash-dt);return true;
 }
 if(e.ashReviveUntil>g.time){e.ashReviveProgress=clamp(1-(e.ashReviveUntil-g.time)/.65,0,1);e.steerVX=e.steerVY=e.moveVX=e.moveVY=0;e.moving=false;e.flash=Math.max(0,e.flash-dt);return true;}
 if(e.ashReviveProgress!==undefined)delete e.ashReviveProgress;
 if(!e.ashAttack){
   if((e.ashNextAttack||0)>g.time||dist>spec.reach+target.r||(e.kind==='ember_spitter'&&g.hostileShots.length>=110))return false;
   e.ashAttack={t:0,hit:false,angle,x:target.x,y:target.y,travel:0,trailAt:0,type:e.kind==='forsaken_seraph'?(dist<=125?'sweep':'beam'):null};e.ashNextAttack=g.time+spec.interval*(e.miniBoss&&e.hp<e.maxHp*.5?.65:1);if(e.ashAttack.type==='beam')playSeraphCue('charge');
 }
 const a=e.ashAttack,oldT=a.t;a.t+=dt;e.facing=a.angle;e.moveVX=e.moveVY=e.steerVX=e.steerVY=0;e.moving=false;
 const damage=scaledEnemyDamage(g,spec.damage);
 if(e.kind==='cinder_hound'){
   const dashTime=.43,travelTime=Math.max(0,Math.min(a.t-spec.windup,dashTime)-Math.max(0,oldT-spec.windup));
   if(travelTime>0){
    const dx=Math.cos(a.angle),dy=Math.sin(a.angle),step=440*travelTime,x=e.x,y=e.y;
    const along=clamp((p.x-x)*dx+(p.y-y)*dy,0,step);
    if(!a.hit&&d2(x+dx*along,y+dy*along,p.x,p.y)<(e.r+p.r)**2){a.hit=true;if(p.invulnerable<=0){damagePlayer(g,damage);p.invulnerable=.75;p.hurtTimer=.28;g.screenShake=Math.max(g.screenShake,5);}}
    e.x+=dx*step;e.y+=dy*step;e.moveVX=dx*440;e.moveVY=dy*440;e.moving=true;
    while(a.trailAt<=a.travel+step){const d=a.trailAt-a.travel;if(g.ashTrails.length<48)g.ashTrails.push({x:x+dx*d,y:y+dy*d,until:g.time+1.6,damage:scaledEnemyDamage(g,7)});a.trailAt+=36;}
    a.travel+=step;if(g.raiseDead)skeletonContact(g,e,damage);
   }
 }else if(!a.hit&&a.t>=spec.windup){
   a.hit=true;
   if(e.kind==='forsaken_seraph'){
     playSeraphCue(a.type==='sweep'?'slash':'beam');
     const dx=p.x-e.x,dy=p.y-e.y,along=dx*Math.cos(a.angle)+dy*Math.sin(a.angle),across=Math.abs(-dx*Math.sin(a.angle)+dy*Math.cos(a.angle));
     const hit=a.type==='sweep'?Math.hypot(dx,dy)<=145+p.r&&Math.abs(Math.atan2(Math.sin(Math.atan2(dy,dx)-a.angle),Math.cos(Math.atan2(dy,dx)-a.angle)))<=1.25:along>=-p.r&&along<=520+p.r&&across<=18+p.r;
     if(hit&&p.invulnerable<=0){damagePlayer(g,scaledEnemyDamage(g,a.type==='sweep'?32:28));p.invulnerable=.75;p.hurtTimer=.28;g.screenShake=Math.max(g.screenShake,6);newParticle(p.x,p.y,'#ffe5a0',8,4);}
   }else if(e.kind==='ember_spitter'){
     if(g.hostileShots.length<110)g.hostileShots.push({x:e.x,y:e.y,vx:Math.cos(a.angle)*165,vy:Math.sin(a.angle)*165,r:8,life:2.5,kind:'ember_spit',damage:spec.damage,angle:a.angle,blockable:!e.elite});
   }else{
     const seraph=e.kind==='fallen_seraph'||e.miniBoss,x=seraph?a.x:e.x,y=seraph?a.y:e.y,r=seraph?spec.radius:spec.reach;
     if(seraph||e.kind==='cinder_goliath'){skeletonSplash(g,x,y,r,damage);newParticle(x,y,seraph?'#f1d18b':'#b98455',10,4);}
     else skeletonContact(g,e,damage);
     if(p.invulnerable<=0&&d2(x,y,p.x,p.y)<(r+p.r)**2){
       damagePlayer(g,damage);p.invulnerable=.75;p.hurtTimer=.28;g.screenShake=Math.max(g.screenShake,seraph||e.kind==='cinder_goliath'?7:3);newParticle(p.x,p.y,'#d67c45',6,3);
     }
   }
 }
 if(a.t>=spec.windup+spec.recovery)e.ashAttack=null;
 e.flash=Math.max(0,e.flash-dt);e.spin+=dt;return true;
}
function advanceAshenStatus(g){
 const p=g.player;
 if(p.emberBurn&&g.time>=p.emberBurn.next){const b=p.emberBurn;b.next+=.5;damagePlayer(g,b.damage);if(--b.ticks<=0)p.emberBurn=null;}
 if(!g.ashTrails.length)return;
 let live=0;for(const t of g.ashTrails){if(t.until<=g.time)continue;g.ashTrails[live++]=t;if(p.invulnerable<=0&&d2(p.x,p.y,t.x,t.y)<(p.r+12)**2){damagePlayer(g,t.damage);p.invulnerable=.75;p.hurtTimer=.22;}}g.ashTrails.length=live;
}
const FROST_WINDUP=.85,FROST_SLOW_DURATION=2,FROST_SPEED_MULT=.65;
function advanceFrostCaster(g,e,dt,dist){
  const p=g.player;
  if(e.windup>0){
    e.windup=Math.max(0,e.windup-dt);e.facing=e.frostAim;
    if(e.windup===0&&g.hostileShots.length<110){
      const a=e.frostAim;
      g.hostileShots.push({x:e.x,y:e.y,vx:Math.cos(a)*190,vy:Math.sin(a)*190,r:9,life:2.5,kind:'frost',damage:e.elite?19:13,angle:a,blockable:!e.elite&&!e.boss});
    }
  }else if(dist<400&&g.hostileShots.length<110){
    e.rangedCooldown-=dt;
    if(e.rangedCooldown<=0){
      e.frostAim=Math.atan2(p.y-e.y,p.x-e.x);e.facing=e.frostAim;
      e.windup=FROST_WINDUP;e.rangedCooldown=random(4,5.5);
    }
  }
}
function playerMoveMultiplier(g){
  const p=g.player,ice=g.encounter?.ice;
  return Math.min(expansionZoneMultiplier(g,'ash'),p.frostSlow>0?FROST_SPEED_MULT:1,ice&&d2(p.x,p.y,ice.x,ice.y)<ice.r*ice.r?.55:1);
}
function hitHostileShot(g,shot){
  const p=g.player;
  if(p.invulnerable>0)return;
  // Source metadata, not projectile art/kind, defines eligibility. Bosses
  // share some projectile sprites with normal mobs but must never be blocked.
  if(shot.blockable===true&&g.projectileBlockChance>0&&Math.random()<g.projectileBlockChance){
    if(g.floaters)damageNumber(p,'BLOCKED');
    newParticle(p.x,p.y,'#d3e9f3',6,3);
    return;
  }
  const previousHp=p.hp;
  damagePlayer(g,scaledEnemyDamage(g,shot.damage??9));
  p.invulnerable=.7;p.hurtTimer=.28;
  if(shot.kind==='ember_spit'&&p.hp<previousHp){const damage=scaledEnemyDamage(g,2);if(p.emberBurn){p.emberBurn.ticks=3;p.emberBurn.damage=Math.max(p.emberBurn.damage,damage);}else p.emberBurn={ticks:3,next:g.time+.5,damage};}
  if(shot.kind==='frost'){
    if(p.hp<previousHp)p.frostSlow=FROST_SLOW_DURATION;
    playFreezeHit();
  }
  g.screenShake=Math.max(g.screenShake,shot.kind==='bombardier'?9:4);
  newParticle(p.x,p.y,shot.kind==='frost'?'#a5edff':shot.kind==='bombardier'?'#ef795c':'#f0dba8',shot.kind==='bombardier'?16:8,4);
}
function newParticle(x,y,color,n=5,size=3) {
  const cap=[120,240,400][renderQuality];n=Math.max(1,Math.round(n*[.4,.7,1][renderQuality]));
  for(let i=0;i<n&&game.particles.length<cap;i++)game.particles.push({x,y,vx:random(-150,150),vy:random(-150,150),life:random(.2,.65),maxLife:.65,size:random(1.2,size),color});
}
// Normal attack clips resolve on their impact frame; rapid attacks bypass the clip.
const ARROW_SPEED=necromancer?380:sorcerer?340:460;
function rangerAim(p,e,speed=ARROW_SPEED,range=game.meleeRange){
  const x=e.x-p.x,y=e.y-p.y,vx=e.moveVX||0,vy=e.moveVY||0;
  const a=vx*vx+vy*vy-speed**2,b=2*(x*vx+y*vy),c=x*x+y*y;
  const disc=b*b-4*a*c;
  let t=0;
  if(disc>=0&&Math.abs(a)>1e-6){const root=Math.sqrt(disc);const times=[(-b-root)/(2*a),(-b+root)/(2*a)].filter(n=>n>0);if(times.length)t=Math.min(...times);}
  else if(Math.abs(a)<=1e-6&&b<0)t=-c/b;
  t=Math.min(t,range/speed);
  return Math.atan2(y+vy*t,x+vx*t);
}
function effectiveAttackCooldown(g){
 const frenzy=(g.frenzyUntil||0)>g.time?1.75:1;
 // The normal upgrade cap is bypassed temporarily, but genuine FPS throttling remains absolute.
 const safety=g.performanceAttackFloor>RUN_LIMITS.attack?g.performanceAttackFloor:0;
 return Math.max(RUN_LIMITS.attack/frenzy,g.attackCooldown/frenzy,safety)*expansionZoneMultiplier(g,'silence');
}
// Relic timers are transient; never reset permanent run stats here.
const temporaryItemBuffTimers=['frenzyUntil','hourglassUntil'];
const activeItemBuffAudio=new Set();
function trackItemBuffAudio(output,duration){
 activeItemBuffAudio.add(output);
 setTimeout(()=>{if(activeItemBuffAudio.delete(output))output.disconnect();},duration*1000+100);
}
function clearTemporaryItemBuffs(g){
 const frenzyActive=(g.frenzyUntil||0)>g.time;
 for(const timer of temporaryItemBuffTimers)g[timer]=0;
 if(frenzyActive&&Number.isFinite(g.fireTimer))g.fireTimer=Math.max(g.fireTimer,effectiveAttackCooldown(g));
 for(const output of activeItemBuffAudio)output.disconnect();
 activeItemBuffAudio.clear();
}
function enterMegaBossArena(g){
 if(!enterGuardianArena(g))return false;
 if(ashenRealm){const boss=createArchon(g.guardianArena.boss.entryHealthScale);g.guardianArena.boss=boss;g.enemies=[boss];}
 clearTemporaryItemBuffs(g);
 g.saintHazards=[];g.expansionHazards=[];g.riftCast=null;g.titanSweeps=[];if(g.grasp)g.grasp.cast=null;g.arcaneEchoBursts=[];g.fireLaunch=null;if(g.firebolt){g.firebolt.warmAngle=null;g.firebolt.warmChecked=false;}g.ashTrails=[];g.ashDeaths=[];g.player.emberBurn=null;
 return true;
}
function basicAttackSound(g,play,minInterval=.12){if(g.time<g.nextBasicAttackSound)return;g.nextBasicAttackSound=g.time+minInterval;play();}
// Melee acquisition uses the same edge-inclusive range as the actual
// cleave. The nearest eligible center wins regardless of travel direction.
function meleeTargetInRange(g,e){
  if(!e||e.hp<=0||e.airborne)return false;
  const reach=g.meleeRange+e.r;
  return d2(g.player.x,g.player.y,e.x,e.y)<=reach*reach;
}
function nearestBasicTarget(g){
  const p=g.player;let closest=null,shortest=ranged?g.meleeRange*g.meleeRange:Infinity;
  for(const e of g.enemies){
    const d=d2(p.x,p.y,e.x,e.y);
    if(e.hp>0&&!e.airborne&&d<shortest&&(ranged||meleeTargetInRange(g,e))){shortest=d;closest=e;}
  }
  return closest;
}
function shoot(){
  const g=game,p=g.player;
  if(g.attackState||g.skillState||g.riftCast)return;
  const closest=nearestBasicTarget(g);
  if(!closest)return;
  const aim=ranged?rangerAim(p,closest):Math.atan2(closest.y-p.y,closest.x-p.x);
  // Only idle characters turn to face a target; movement owns p.turn.
  if(!p.moving)p.turn=aim;
  const baseDuration=ranger?Math.min(.44,Math.max(.12,g.attackCooldown*.85)):sorcerer?Math.min(.48,Math.max(.14,g.attackCooldown*.8)):necromancer?.62:.36;const duration=(g.frenzyUntil||0)>g.time?baseDuration/1.75:baseDuration;
  const hitAt=ranger?duration*(.28/.44):sorcerer?duration*.48:necromancer?.38:.105;
  if(ranged&&g.bullets.length+g.arrowCount>basicProjectileCapacity(g))return false;
  if(!ranged)basicAttackSound(g,playSwordAttack);
  if(effectiveAttackCooldown(g)<duration+.04){
    if(!necromancer){
      // Purely cosmetic animation for rapid hits; never gates the next attack.
      const old=g.rapidAttackPose,clip=Math.min(.24,duration);
      if(!old||g.time-old.startedAt>=old.duration)g.rapidAttackPose={startedAt:g.time,duration:clip,angle:aim};
      else old.angle=aim;
    }
    resolveBasicAttack(g,aim);return true;
  }
  g.attackState={t:0,hitAt,duration,resolved:false,angle:aim,target:closest};
  return true;
}
function resolveCleave(angle){
  const g=game,p=g.player,half=g.cleaveAngle/2;
  for(const e of g.enemies){
    if(e.hp<=0||e.airborne)continue;
    const distance=Math.hypot(e.x-p.x,e.y-p.y);
    if(distance>g.meleeRange+e.r)continue;
    const bearing=Math.atan2(e.y-p.y,e.x-p.x);
    const relative=Math.atan2(Math.sin(bearing-angle),Math.cos(bearing-angle));
    if(Math.abs(relative)>half+Math.asin(Math.min(1,e.r/Math.max(distance,1))))continue;
    const damage=g.basicAttackDamage*enemyDamageFactor(e);e.hp-=damage;e.flash=.12;
    damageNumber(e,damage);
    e.x+=Math.cos(angle)*16;e.y+=Math.sin(angle)*16;
    newParticle(e.x,e.y,'#f2b56d',5,4);
    if(e.hp<=0)killEnemy(e);
  }
  if(g.time>=g.nextBasicAttackShake){g.screenShake=Math.max(g.screenShake,effectiveAttackCooldown(g)<.12?1:2.5);g.nextBasicAttackShake=g.time+.12;}
}
function advanceStormcaller(g,dt){
  const a=g.stormcaller;if(!a)return;
  a.timer-=dt;
  if(a.timer<=0){
    // At the five-second cooldown floor, retire the previous group before summoning the next.
    a.storms=a.storms.filter(t=>t.age+dt<5);
    if(!a.storms.length){
      a.timer=Math.max(5,a.interval);
      const count=Math.max(1,Math.min(6,Math.floor(a.count||1))),start=Math.random()*Math.PI*2;
      for(let i=0;i<count;i++){const angle=start+i*Math.PI*2/count;a.storms.push({x:g.player.x+Math.cos(angle)*45,y:g.player.y+Math.sin(angle)*45,angle,age:0,tick:0,seek:0,target:null,flash:0,wind:0,lightning:.4+Math.random()});}
    }
  }
  // Only the lead tornado drives audio; upgrades never multiply sound frequency or gain.
  const audioStorm=a.storms[0],claimed=new Set();
  for(const t of a.storms){
    t.age+=dt;if(t.age>=5)continue;
    t.seek-=dt;t.flash=Math.max(0,t.flash-dt);t.lightning-=dt;
    const isAudioStorm=t===audioStorm;
    const audible=isAudioStorm?Math.max(0,1-Math.hypot(t.x-g.player.x,t.y-g.player.y)/850):0;
    if(isAudioStorm){t.wind-=dt;if(t.wind<=0){t.wind=1.9;stormAudio?.play('wind',audible);}}
    if(t.lightning<=0){t.flash=.12;t.lightning=.5+Math.random()*1.2;if(isAudioStorm)stormAudio?.play('lightning',audible);}
    if(t.seek<=0||!t.target||t.target.hp<=0||t.target.airborne){t.seek=.25;let best=650*650;t.target=null;for(const e of g.enemies){if(e.hp<=0||e.airborne)continue;const d=d2(t.x,t.y,e.x,e.y)*(claimed.has(e)?4:1);if(d<best){best=d;t.target=e;}}}
    if(t.target){claimed.add(t.target);const dx=t.target.x-t.x,dy=t.target.y-t.y;if(Math.hypot(dx,dy)>12){const goal=Math.atan2(dy,dx);t.angle+=Math.atan2(Math.sin(goal-t.angle),Math.cos(goal-t.angle))*Math.min(1,dt*5);t.x+=Math.cos(t.angle)*105*dt;t.y+=Math.sin(t.angle)*105*dt;}}
    else{t.x+=Math.cos(t.angle)*65*dt;t.y+=Math.sin(t.angle)*65*dt;}
    t.tick-=dt;if(t.tick>0)continue;t.tick+=.5;
    for(const e of g.enemies){if(e.hp<=0||e.airborne||d2(t.x,t.y,e.x,e.y)>(48+e.r)**2)continue;
      const hit=abilityDamage(g,a.damage)*enemyDamageFactor(e);
      e.hp-=hit;e.flash=.12;damageNumber(e,hit);
      if(e.hp<=0){killEnemy(e);continue;}
      const angle=Math.atan2(e.y-t.y,e.x-t.x),push=e.boss||e.guardian?2:9;e.x+=Math.cos(angle)*push;e.y+=Math.sin(angle)*push;
    }
  }
  a.storms=a.storms.filter(t=>t.age<5);
}
function drawStormcaller(ctx,g,bounds,quality=2){
  if(!g.stormcaller)return;
  const rings=quality===2?10:quality===1?8:6,sparks=quality===2?12:quality===1?8:5;
  for(const t of g.stormcaller.storms){
    if(bounds&&(t.x<bounds.minX-50||t.x>bounds.maxX+50||t.y<bounds.minY-30||t.y>bounds.maxY+90))continue;
    ctx.save();ctx.translate(t.x,t.y);ctx.globalAlpha=Math.min(1,t.age*5,(5-t.age)*4);
    ctx.fillStyle='#53677b55';ctx.beginPath();ctx.ellipse(0,0,48,19,0,0,Math.PI*2);ctx.fill();
    for(let i=0;i<rings;i++){const f=i/(rings-1),r=9+f*38,y=-f*76;ctx.strokeStyle=i%2?'#9db5c8':'#53677b';ctx.lineWidth=5;ctx.beginPath();ctx.ellipse(0,y,r,5+f*5,0,t.age*9+i*.7,t.age*9+i*.7+4.6);ctx.stroke();}
    for(let i=0;i<sparks;i++){const f=(i*.37+t.age*.7)%1,angle=t.age*8+i*2.4;ctx.fillStyle='#c0d3df';ctx.fillRect(Math.cos(angle)*(10+f*36),-f*76+Math.sin(angle)*7,3,3);}
    if(t.flash>0){ctx.strokeStyle='#a9e7ff';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-18,-68);ctx.lineTo(7,-49);ctx.lineTo(-8,-38);ctx.lineTo(14,-23);ctx.lineTo(0,-5);ctx.stroke();ctx.strokeStyle='#ffffff';ctx.lineWidth=1.5;ctx.stroke();}
    ctx.restore();
  }
}
function advanceArcaneOrbs(g,dt){
  tickArcaneOrbs(g,dt,(e,base)=>{
    const hit=abilityDamage(g,base)*enemyDamageFactor(e);
    e.hp-=hit;e.flash=.12;damageNumber(e,hit);if(e.hp<=0)killEnemy(e);
  },playSpellSound);
}
function drawArcaneOrbs(ctx,g){drawArcaneOrbField(ctx,g);}
function advanceKnockback(g,dt){
  const k=g.knockback;if(!k)return;
  if(k.burst){k.burst.t+=dt;if(k.burst.t>=KNOCKBACK_VFX.duration)k.burst=null;}
  k.timer=Math.max(0,k.timer-dt);if(k.timer>0)return;
  const p=g.player,damage=abilityDamage(g,k.damage);let hit=false;const impacts=[];
  for(const e of g.enemies){
    if(e.hp<=0||e.airborne)continue;
    const dx=e.x-p.x,dy=e.y-p.y,reach=k.radius+e.r,d2v=dx*dx+dy*dy;
    if(d2v>reach*reach)continue;
    hit=true;const amount=damage*(e.kind==='shield'?.55:e.kind==='armored'?.75:1);
    e.hp-=amount;e.flash=.16;damageNumber(e,amount);
    const distance=Math.sqrt(d2v),angle=distance>.001?Math.atan2(dy,dx):p.turn;
    const push=k.force*(e.boss?.25:e.chargePhase==='dash'?.5:1);
    if(impacts.length<KNOCKBACK_VFX.maxImpacts)impacts.push({x:e.x,y:e.y,r:e.r,angle,push:e.hp<=0?0:push});
    if(e.hp<=0){killEnemy(e);continue;}
    e.x+=Math.cos(angle)*push;e.y+=Math.sin(angle)*push;
  }
  if(!hit){k.timer=.15;return;}
  k.timer=k.interval;k.burst={x:p.x,y:p.y,t:0,r:k.radius,impacts};
  newParticle(p.x,p.y,'#b89a76',8,4);g.screenShake=Math.max(g.screenShake,5);playSpellSound('knockback_wave');
}
function drawKnockback(ctx,g){drawKnockbackWave(ctx,g.knockback?.burst,renderQuality);}
function advanceShrapnelSkill(g,dt){
 advanceShrapnel(g,dt,(e,base)=>{
  const damage=abilityDamage(g,base)*enemyDamageFactor(e);e.hp-=damage;e.flash=.14;damageNumber(e,damage);newParticle(e.x,e.y,'#d9b681',3,3);if(e.hp<=0)killEnemy(e);
 },kind=>{playSpellSound(kind);if(kind==='trap_blast')g.screenShake=Math.max(g.screenShake,5);});
}
function drawShrapnelSkill(ctx,g){
 for(const z of g.shrapnel?.casts||[]){
  if(Math.abs(z.x-g.player.x)>viewWidth/2+z.r+350||Math.abs(z.y-g.player.y)>viewHeight/2+z.r+350)continue;
  drawShrapnelTrap(ctx,z,renderQuality);
 }
}
function advanceWhirlwind(dt){
  const g=game,p=g.player,w=g.whirlwind;
  if(!w)return;
  w.cooldown=Math.max(0,w.cooldown-dt);
  if(g.skillState){
    const skill=g.skillState;skill.t+=dt;
    if(!skill.resolved&&skill.t>=.24){
      skill.resolved=true;
      for(const e of g.enemies){
        if(e.hp<=0||e.airborne||Math.hypot(e.x-p.x,e.y-p.y)>w.radius+e.r)continue;
        const damage=abilityDamage(g,w.damage)*enemyDamageFactor(e);
        e.hp-=damage;e.flash=.12;damageNumber(e,damage);
        newParticle(e.x,e.y,'#e9c18a',5,4);
        if(e.hp<=0)killEnemy(e);
      }
      g.screenShake=Math.max(g.screenShake,4);
    }
    if(skill.t>=.53)g.skillState=null;
    return;
  }
  if(!p.moving||g.riftCast||w.cooldown>0)return;
  if(!g.enemies.some(e=>e.hp>0&&Math.hypot(e.x-p.x,e.y-p.y)<=w.radius+e.r))return;
    g.skillState={t:0,angle:p.turn,resolved:false};
  w.cooldown=Math.max(.6,(.8+Math.random()*.4)/w.rate);
  playSwordAttack();
}
function advanceArrowRain(g,dt){
 if(!g.arrowrain)return;
 const a=g.arrowrain,p=g.player;a.timer-=dt;
 if(a.timer<=0){
   let best=null,score=-1;
   const nearby=g.enemies.filter(e=>e.hp>0&&d2(e.x,e.y,p.x,p.y)<=340**2);
   for(const e of nearby){let n=0;for(const other of nearby)if(d2(e.x,e.y,other.x,other.y)<=a.radius**2)n++;if(n>score){best=e;score=n;}}
   if(best){g.rainZones.push({x:best.x,y:best.y,ox:p.x,oy:p.y,r:a.radius,t:0,pulse:0,soundPulse:0,seed:(g.time||0)%6.283,damage:a.damage});a.timer=a.interval;playSpellSound('arrow_rain_launch');}
   else a.timer=.25;
 }
 let fallingCue=false;
 for(const z of g.rainZones){
   z.t+=dt;
   z.soundPulse??=0;
   while(z.soundPulse<ARROW_RAIN_VFX.volleys&&z.t>=arrowRainImpactTime(z.soundPulse)-ARROW_RAIN_VFX.soundLead){z.soundPulse++;fallingCue=true;}
   while(z.pulse<ARROW_RAIN_VFX.volleys&&z.t>=arrowRainImpactTime(z.pulse)){
     z.pulse++;
     for(const e of g.enemies){if(e.hp<=0||e.airborne||d2(z.x,z.y,e.x,e.y)>(z.r+e.r)**2)continue;
       const damage=abilityDamage(g,z.damage)*enemyDamageFactor(e);e.hp-=damage;e.flash=.12;damageNumber(e,damage);newParticle(e.x,e.y,'#e8c98e',3,3);if(e.hp<=0)killEnemy(e);
     }
   }
 }
 if(fallingCue)playSpellSound('arrow_rain_fall');
 g.rainZones=g.rainZones.filter(z=>z.t<ARROW_RAIN_VFX.duration);
}
function rainVisible(z,g){
 return Math.abs(z.x-g.player.x)<=viewWidth/2+z.r+190&&Math.abs(z.y-g.player.y)<=viewHeight/2+z.r+190;
}
function drawArrowRain(ctx,g){
 for(const z of g.rainZones||[]){
  if(rainVisible(z,g))drawArrowRainFlight(ctx,z,renderQuality);
  drawArrowRainLaunch(ctx,z,renderQuality);
 }
}
function openVoid(g,bullet,x,y){
 if(!bullet.voidShot||bullet.voidOpened)return;
 bullet.voidOpened=true;const a=g.voidArrow;
 g.voidHoles.push({x,y,r:a.radius,t:0,duration:a.duration,nextPulse:.4,damage:a.damage});
 newParticle(x,y,'#a98aff',12,4);playSpellSound('void_open');
}
function advanceVoid(g,dt){
 if(!g.voidArrow)return;
 const a=g.voidArrow;
 a.timer=Math.max(0,a.timer-dt);
 if(a.timer<=0&&g.bullets.length<512){
   const p=g.player;let target=null,range=a.range||340,best=range**2;
   for(const e of g.enemies){if(e.hp<=0||e.airborne)continue;const d=d2(p.x,p.y,e.x,e.y);if(d<best){best=d;target=e;}}
   if(target){
     const angle=rangerAim(p,target,ARROW_SPEED,range),dx=Math.cos(angle),dy=Math.sin(angle),b=acquireProjectile(g);
     Object.assign(b,{fireShot:false,fireRadius:0,voidShot:true,x:p.x+dx*18,y:p.y+dy*18,vx:dx*ARROW_SPEED,vy:dy*ARROW_SPEED,angle,r:4,life:range/ARROW_SPEED,damage:abilityDamage(g,a.impactDamage),remaining:1});
     g.bullets.push(b);g.projectileFired++;g.projectilePeak=Math.max(g.projectilePeak,g.bullets.length);a.timer=a.interval;playSpellSound('void_launch');
   }
 }
 for(const hole of g.voidHoles){
   hole.t+=dt;const reach=hole.r*hole.r;
   if(!hole.collapseCue&&hole.t>=hole.duration-.27){hole.collapseCue=true;playSpellSound('void_collapse');}
   const pulse=hole.t>=hole.nextPulse&&hole.nextPulse<=hole.duration+.0001;
   if(pulse)hole.nextPulse+=.4;
   for(const e of g.enemies){
     if(e.hp<=0||e.airborne)continue;
     const dx=hole.x-e.x,dy=hole.y-e.y,squared=dx*dx+dy*dy;
     if(squared>reach)continue;
     if(squared>4&&!e.guardian&&e.chargePhase!=='dash'){
       const distance=Math.sqrt(squared),strength=e.boss?.25:1;
       const travel=Math.min(distance-2,(300+280*(1-distance/hole.r))*dt*strength);
       const mx=dx/distance*travel,my=dy/distance*travel;e.x+=mx;e.y+=my;
       if(dt>0){e.moveVX=(e.moveVX||0)+mx/dt;e.moveVY=(e.moveVY||0)+my/dt;}
     }
     if(pulse){const damage=abilityDamage(g,hole.damage)*enemyDamageFactor(e);e.hp-=damage;e.flash=.1;damageNumber(e,damage);if(e.hp<=0)killEnemy(e);}
   }
 }
 g.voidHoles=g.voidHoles.filter(h=>h.t<h.duration);
}
// Capacity follows the maximum number of arrows that can remain in flight.
function projectileCapacity(g){
  return Math.min(512,Math.max(256,Math.ceil((g.meleeRange/ARROW_SPEED/effectiveAttackCooldown(g)+2)*g.arrowCount*2)));
}
// Reserve a projectile slot for automatic weapon/class abilities, even at maximum basic attack speed.
function basicProjectileCapacity(g){return projectileCapacity(g)-(g.voidArrow?1:0)-(g.firebolt?1:0);}
function acquireProjectile(g){
  const b=g.projectilePool.pop()||{hit:new Set()};
  b.hit.clear();b.voidOpened=false;b.arcaneEcho=false;b.echoSpent=false;b.sunshot=false;return b;
}
function recycleProjectile(g,b){
  b.hit.clear();if(g.projectilePool.length<512)g.projectilePool.push(b);
}
function resolveBasicAttack(g,angle){
 let damage=g.basicAttackDamage;if(necromancer&&g.passives.soulLegion){let alive=0;for(const m of g.raiseDead?.minions||[])if(m.hp>0)alive++;damage*=1+soulLegionBonus(g.passives.soulLegion,alive);}
 if(!ranged){resolveCleave(angle);return;}
 const cap=basicProjectileCapacity(g),count=Math.min(g.arrowCount,Math.max(0,cap-g.bullets.length));
 g.projectileBlocked+=g.arrowCount-count;
 if(!count)return;
 const echo=sorcerer&&advanceArcaneEcho(g);
 // Count released volleys, not individual split arrows or blocked attacks.
 const sunshot=ranger&&g.sunshotUnlocked&&((g.sunshotCharge=((g.sunshotCharge||0)+1)%4)===0);
 if(ranger){
  if(sunshot){playSpellSound('sunshot_release');g.nextBasicAttackSound=Math.max(g.nextBasicAttackSound||0,(g.time||0)+.12);}
  else basicAttackSound(g,playBowAttack);
 }
 else if(necromancer)basicAttackSound(g,()=>necromancerAudio?.play('bolt'));
 else if(sorcerer)basicAttackSound(g,()=>playSpellSound(echo?'echo_cast':'arcane_blast'),.20);
 for(let i=0;i<count;i++){
  const a=angle+(ranger?(i===0?0:Math.ceil(i/2)*.13*(i%2?-1:1)):(i-(g.arrowCount-1)/2)*.13);
  const empowered=echo&&i===0,sunlit=!!sunshot&&i===0,b=acquireProjectile(g);
  Object.assign(b,{fireShot:false,fireRadius:0,x:g.player.x+Math.cos(a)*18,y:g.player.y+Math.sin(a)*18,vx:Math.cos(a)*ARROW_SPEED,vy:Math.sin(a)*ARROW_SPEED,angle:a,voidShot:false,arcaneEcho:empowered,sunshot:sunlit,r:empowered?10:(sorcerer||necromancer)?7:4,life:g.meleeRange/ARROW_SPEED,damage:damage*(empowered?ARCANE_ECHO.damageMultiplier:sunlit?2:1),remaining:g.arrowPierce});
  g.bullets.push(b);g.projectileFired++;g.projectilePeak=Math.max(g.projectilePeak,g.bullets.length);
 }
}
function advanceFireball(g,dt){
  const f=g.firebolt;if(!f)return;
  f.timer=Math.max(0,f.timer-dt);
  if(f.timer>FIREBALL_VFX.gatherDuration||g.bullets.length>=512){f.warmAngle=null;f.warmChecked=false;return;}
  if(f.timer>0&&f.warmChecked)return;
  const p=g.player;let target=null,best=320**2;
  for(const e of g.enemies){if(e.hp<=0||e.airborne)continue;const d=d2(p.x,p.y,e.x,e.y);if(d<best){best=d;target=e;}}
  // Cosmetic only: the last fraction of the normal cooldown shows ignition.
  // Reacquire at the existing launch time; no cast delay or attack lockout.
  if(f.timer>0){f.warmChecked=true;f.warmAngle=target?rangerAim(p,target,340,320):null;return;}
  f.warmAngle=null;f.warmChecked=false;
  if(!target)return;
  const angle=rangerAim(p,target,340,320),dx=Math.cos(angle),dy=Math.sin(angle),b=acquireProjectile(g);
  Object.assign(b,{fireShot:true,fireRadius:f.radius,voidShot:false,x:p.x+dx*18,y:p.y+dy*18,vx:dx*340,vy:dy*340,angle,r:7,life:320/340,damage:abilityDamage(g,f.damage),remaining:1});
  g.bullets.push(b);g.projectileFired++;g.projectilePeak=Math.max(g.projectilePeak,g.bullets.length);f.timer=f.interval;g.fireLaunch={x:b.x,y:b.y,angle,t:0};playSpellSound('fire');
}
// Six half-second ticks, based on the actual fireball hit. Reapplications refresh, never stack.
function igniteEnemy(g,e,damage){
  if(e.hp<=0||(e.guardian&&e.shellClosed))return;
  if(!e.fireBurnTicks){e.fireBurnAt=g.time+.5;e.fireBurnDamage=damage*.05;}
  else e.fireBurnDamage=Math.max(e.fireBurnDamage,damage*.05);
  e.fireBurnTicks=6;
}
function advanceFireBurn(g,e){
  if(!e.fireBurnTicks||g.time<e.fireBurnAt)return;
  e.fireBurnAt+=.5;e.fireBurnTicks--;
  if(e.guardian&&e.shellClosed)return;
  const damage=e.fireBurnDamage;
  e.hp-=damage;e.flash=.08;damageNumber(e,damage);
  if(e.hp<=0){e.fireBurnTicks=0;killEnemy(e);}
}
function beamTarget(g,b){
  let best=null;const p=g.player,reach=b.range*b.range;
  for(const e of g.enemies){if(e.hp>0&&!e.airborne&&(!best||e.hp>best.hp)&&d2(p.x,p.y,e.x,e.y)<=reach)best=e;}
  return best;
}
function advanceArcaneBeam(g,dt){
  const b=g.arcaneBeam;if(!b)return;
  b.timer=Math.max(0,b.timer-dt);
  if(b.remaining<=0){
    b.target=null;if(b.timer>0)return;
    b.target=beamTarget(g,b);if(!b.target){b.timer=.15;return;}
    b.remaining=b.duration;b.totalDuration=b.duration;b.pulse=.25;b.timer=b.interval;playSpellSound('arcane');
  }
  const p=g.player;
  if(!b.target||b.target.hp<=0||b.target.airborne||d2(p.x,p.y,b.target.x,b.target.y)>b.range*b.range)b.target=beamTarget(g,b);
  if(!b.target){b.remaining=0;return;}
  const step=Math.min(dt,b.remaining);b.pulse-=step;b.remaining=Math.max(0,b.remaining-step);
  if(b.pulse<=1e-7){
    b.pulse+=.25;const e=b.target,damage=abilityDamage(g,b.damage)*enemyDamageFactor(e);
    e.hp-=damage;e.flash=.12;damageNumber(e,damage);newParticle(e.x,e.y,'#91dfff',4,3);if(e.hp<=0)killEnemy(e);
  }
  if(b.remaining<=1e-7){b.remaining=0;b.target=null;}
}
function drawArcaneBeam(ctx,g){
  const b=g.arcaneBeam;if(!b||b.remaining<=0||!b.target||b.target.hp<=0)return;
  const p=g.player,x=p.x+24,y=p.y-48,ex=b.target.x,ey=b.target.y-8;
  const fade=Math.min(1,b.remaining*8,(b.totalDuration-b.remaining)*12),width=7+Math.sin(g.time*35)*2;
  ctx.save();ctx.lineCap='round';ctx.globalAlpha=fade*.24;ctx.strokeStyle='#418fff';ctx.lineWidth=width+12;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(ex,ey);ctx.stroke();
  ctx.globalAlpha=fade*.8;ctx.strokeStyle='#75beff';ctx.lineWidth=width;ctx.stroke();
  ctx.globalAlpha=fade;ctx.strokeStyle='#e1faff';ctx.lineWidth=3;ctx.stroke();
  ctx.fillStyle='#b8eaff';ctx.fillRect(ex-5,ey-5,10,10);ctx.fillStyle='#f5ffff';ctx.fillRect(ex-2,ey-2,4,4);
  if(renderQuality>0){ctx.fillStyle='#d3edff';for(let i=0;i<6;i++){const q=(g.time*2.7+i/6)%1;ctx.fillRect(x+(ex-x)*q-1,y+(ey-y)*q-1,3,3);}}
  ctx.restore();
}
function advanceWarriorCombat(dt){
  const g=game;
  if(!g.attackState)return;
  const c=g.attackState;c.t+=dt;
  if(!c.resolved){
    const p=g.player;
    if(ranged){
      if(!c.target||c.target.hp<=0||c.target.airborne||Math.hypot(c.target.x-p.x,c.target.y-p.y)>g.meleeRange)c.target=nearestBasicTarget(g);
      if(!c.target){g.attackState=null;return;}
      c.angle=rangerAim(p,c.target);
    }else{
      // Track the enemy during windup, then acquire the nearest eligible
      // target again at impact: kiting and knockback can change positions.
      if(c.t>=c.hitAt||!meleeTargetInRange(g,c.target))c.target=nearestBasicTarget(g);
      if(c.target){c.angle=Math.atan2(c.target.y-p.y,c.target.x-p.x);if(!p.moving)p.turn=c.angle;}
    }
    if(c.t>=c.hitAt){c.resolved=true;if(ranged||c.target)resolveBasicAttack(g,c.angle);}
  }
  if(c.t>=c.duration)g.attackState=null;
}
function addBoundedDrop(drop){const drops=game.drops;if(drops.length<600){drops.push(drop);return;}let nearest=null,best=Infinity;for(const d of drops){if(d.type!==drop.type||d.collected)continue;const distance=d2(d.x,d.y,drop.x,drop.y);if(distance<best){best=distance;nearest=d;}}if(nearest)nearest.value+=drop.value;else{const i=drops.findIndex(d=>d.collected);if(i>=0)drops[i]=drop;else{const old=drops[0];if(old){const other=drops.find((d,i)=>i>0&&d.type===old.type);if(other){other.value+=old.value;drops[0]=drop;}}}}}
function dropLoot(enemy) {
  const xp=enemy.boss?15:enemy.elite?4:Math.random()<.25?2:1;
  addBoundedDrop({x:enemy.x,y:enemy.y,r:enemy.boss?10:7,type:'xp',value:xp,originX:enemy.x,originY:enemy.y-enemy.r-8,bob:random(0,6)});
  if(enemy.boss||enemy.elite||Math.random()<.025)addBoundedDrop({x:enemy.x+12,y:enemy.y,r:7,type:'gold',value:enemy.boss?10*enemy.bossIndex:enemy.elite?2:1,bob:random(0,6)});
}
function damageNumber(e,amount,critical=false){
  if(e.airborne)return;
  const g=game;
  if(e.guardian&&e.shellClosed){
    if((e.nextBlockNotice||0)>g.time)return;
    e.nextBlockNotice=g.time+.45;amount='BLOCKED';critical=false;
  }
  if(g.floaters.length>=[20,40,65][renderQuality])g.floaters.shift();
  g.floaters.push({x:e.x+random(-8,8),y:e.y-e.r-8,amount:typeof amount==='string'?amount:Math.round(amount),life:.7,maxLife:.7,critical});
}
function killEnemy(enemy) {
  if(enemy.dead||enemy.guardian&&enemy.hp>0)return;
  if(enemy.kind==='ash_revenant'&&!enemy.elite&&!enemy.ashRevived&&Math.random()<.2){enemy.ashRevived=true;enemy.hp=Math.max(1,Math.round(enemy.maxHp*.4));enemy.ashAttack=null;enemy.ashReviveUntil=game.time+.65;enemy.ashReviveProgress=0;enemy.ashNextAttack=enemy.ashReviveUntil+.3;newParticle(enemy.x,enemy.y,'#b49c82',9,4);return;}
  if(enemy.guardian&&(enemy.archon?beginArchonPhaseTwo(enemy):beginGuardianPhaseTwo(enemy))){newParticle(enemy.x,enemy.y,'#ff7640',40,7);game.screenShake=15;return;}
  enemy.dead=true;enemy.hp=0;if(isAshenEnemy(enemy.kind)){if(game.ashDeaths.length>=24)game.ashDeaths.shift();game.ashDeaths.push({kind:enemy.kind,x:enemy.x,y:enemy.y,r:enemy.r,facing:enemy.facing,until:game.time+.42});}game.kills++;game.masteryPending+=enemy.kind===DISCIPLE_KIND?0:enemy.boss?100:enemy.elite?5:1;
  if(enemy.guardian){game.bossKills++;game.guardianArena.defeated=true;game.megaChest={x:enemy.x,y:enemy.y,r:26,gold:150};newParticle(enemy.x,enemy.y,'#f7bc75',32,6);game.screenShake=12;playEnemyDeath(enemy);return;}
  if(enemy.kind===DISCIPLE_KIND){/* Summons give no farmable XP, gold, or mastery. */addDiscipleBlast(game,enemy,scaledEnemyDamage(game,DISCIPLE_BLAST.damage));newParticle(enemy.x,enemy.y,'#ffd46a',7,3);return;}
  if(enemy.kind===BELLKEEPER)game.bellkeeperDefeated=true;
  if(enemy.miniBoss)game.bossKills++;
  if(enemy.kind===SAINT_KIND)playSaintCue(game,'death',enemy.x,enemy.y);else playEnemyDeath(enemy);
  if(enemy.boss){game.bossKills++;if(enemy.bossIndex===3&&!game.portal){const p=game.player;game.portal={x:enemy.x,y:enemy.y,openedAt:game.time};if(Math.hypot(enemy.x-p.x,enemy.y-p.y)<100){game.portal.x=p.x+Math.cos(p.turn)*130;game.portal.y=p.y+Math.sin(p.turn)*130;}}}
  if(enemy.elite){game.chests.push({x:enemy.x,y:enemy.y,r:12,type:'chest',bob:0});newParticle(enemy.x,enemy.y,'#ffd34f',18,5);}
  if(enemy.boss||enemy.miniBoss){
    // Exactly one consumable per miniboss; weights sum to 100.
    const table=[['magnet',45],['bloodstone',30],['hourglass',15],['frenzy',10]];let roll=Math.random()*100,type=table[table.length-1][0];
    for(const [id,weight] of table){roll-=weight;if(roll<0){type=id;break;}}
    game.drops.push({type,x:enemy.x+22,y:enemy.y,r:12,bob:0});
  }
  dropLoot(enemy);newParticle(enemy.x,enemy.y,enemy.boss?'#c44c30':isAshenEnemy(enemy.kind)?'#9b7760':'#bc9c74',enemy.boss?25:9,enemy.boss?6:4);
  game.screenShake=Math.max(game.screenShake,enemy.boss?10:2);
}
function advanceAegis(g,dt){
  const a=g.aegis;if(!a)return;
  a.flash=Math.max(0,a.flash-dt);
  a.visualAge=(a.visualAge??0)+dt;a.visualBreak=Math.max(0,(a.visualBreak??0)-dt);a.hitSoundCooldown=Math.max(0,(a.hitSoundCooldown??0)-dt);
  a.remaining=Math.max(0,a.remaining-dt);
  if(a.remaining===0)a.hp=0;
  a.timer-=dt;
  if(a.timer<=0){
    a.timer=aegisInterval(a);
    a.remaining=a.duration;a.hp=a.capacity;a.visualAge=0;a.visualBreak=0;a.hitSoundCooldown=0;playSpellSound('aegis_cast');
  }
}
function damagePlayer(g,amount){
  if(developerMode&&devGod)return;
  const a=g.aegis;
  if(a&&a.remaining>0&&a.hp>0){
    const blocked=Math.min(a.hp,amount);
    a.hp-=blocked;amount-=blocked;a.flash=.18;
    newParticle(g.player.x,g.player.y,'#8bdcff',7,3);
    if(a.hp<=0){a.remaining=Math.min(a.remaining,.25);a.visualBreak=AEGIS_VFX.shatter;playSpellSound('aegis_break');}
    else if(blocked>0&&!(a.hitSoundCooldown>0)){a.hitSoundCooldown=.24;playSpellSound('aegis_hit');}
  }
  const previousHp=g.player.hp;
  g.player.hp=Math.max(0,g.player.hp-amount/(1+.02*g.passives.armor));
  if(g.player.hp<previousHp){g.damageVignette=1;playPlayerHurt();}
  return amount;
}
// Internal rift ID is retained for the account-backed replacement, Titan's Wrath.
function riftTarget(g,r){
 const p=g.player;let best=null,bestDistance=Infinity;
 for(const e of g.enemies){
  if(e.hp<=0||e.airborne)continue;
  const distance=d2(p.x,p.y,e.x,e.y);
  if(distance>(r.reach+e.r)**2)continue;
  if(!best||e.hp>best.hp||(e.hp===best.hp&&distance<bestDistance)){best=e;bestDistance=distance;}
 }
 return best;
}
function titanSweepHit(s,e,from,to){
 const dx=e.x-s.x,dy=e.y-s.y,rr=s.reach+e.r,dd=dx*dx+dy*dy;
 if(dd>rr*rr)return false;
 if(dd<=e.r*e.r)return true;
 const tau=Math.PI*2,total=s.arc*Math.PI/180,start=s.angle-s.dir*total/2;
 const relative=(Math.atan2(dy,dx)-start)*s.dir;
 const delta=((relative%tau)+tau)%tau,pad=Math.asin(Math.min(1,e.r/Math.sqrt(dd)));
 const lo=from*total-pad,hi=to*total+pad;
 return (delta>=lo&&delta<=hi)||(delta-tau>=lo&&delta-tau<=hi)||(delta+tau>=lo&&delta+tau<=hi);
}
function advanceRift(g,dt){
 const p=g.player,r=g.rift;if(!r)return;
 const timing=TITAN_TIMING;
 r.timer=Math.max(0,r.timer-dt);
 g.titanSweeps??=[];
 if(!g.riftCast&&r.timer<=0&&!g.skillState&&!g.attackState){
  const target=riftTarget(g,r);
  if(target){
   const count=Math.max(1,Math.min(3,Math.floor(r.count||1)));
   g.riftCast={t:0,angle:Math.atan2(target.y-p.y,target.x-p.x),count,nextStrike:0,duration:timing.windup+(count-1)*timing.spacing+timing.swing+timing.recovery,poseProgress:0};
   playSpellSound('titan_charge');
  }
 }
 const cast=g.riftCast;
 if(cast){
  const before=cast.t;cast.t+=dt;
  if(cast.t<timing.windup)cast.poseProgress=.45*cast.t/timing.windup;
  else{
   const index=Math.min(cast.count-1,Math.floor((cast.t-timing.windup)/timing.spacing));
   const phase=Math.min(1,(cast.t-timing.windup-index*timing.spacing)/timing.swing);
   cast.poseProgress=index%2?1-.55*phase:.45+.55*phase;
  }
  while(cast.nextStrike<cast.count&&cast.t+1e-9>=timing.windup+cast.nextStrike*timing.spacing){
   const index=cast.nextStrike++,release=timing.windup+index*timing.spacing;
   if(index===0)r.timer=Math.max(3,r.interval);
   // Each strike snapshots current upgrades and location, preserving a fixed alternating arc.
   g.titanSweeps.push({x:p.x,y:p.y,angle:cast.angle,dir:index%2?-1:1,reach:r.reach,arc:r.arc,damage:r.damage,age:Math.min(0,before-release),hit:new Set(),impactParticles:0,impactCue:false});
   playSpellSound('titan_sweep');g.screenShake=Math.max(g.screenShake,9);
   newParticle(p.x,p.y,'#e75b4b',12,5);
  }
  if(cast.t>=cast.duration)g.riftCast=null;
 }
 let live=0;
 for(const s of g.titanSweeps){
  const previous=s.age;s.age+=dt;
  if(previous<timing.swing&&s.age>=0){
   const from=titanProgress(previous),to=titanProgress(s.age);
   for(const e of g.enemies){
    if(e.hp<=0||e.airborne||s.hit.has(e)||!titanSweepHit(s,e,from,to))continue;
    s.hit.add(e);
    if(e.shellClosed){damageNumber(e,0);continue;}
    const damage=abilityDamage(g,s.damage)*enemyDamageFactor(e);e.hp-=damage;e.flash=.18;damageNumber(e,damage);
    if(!s.impactCue){s.impactCue=true;playSpellSound('titan_impact');g.screenShake=Math.max(g.screenShake,15);}
    if(s.impactParticles<12){s.impactParticles++;newParticle(e.x,e.y,'#ffc38a',7,5);}
    if(e.hp<=0)killEnemy(e);
   }
  }
  if(s.age<timing.trail)g.titanSweeps[live++]=s;
 }
 g.titanSweeps.length=live;
}
function drawRifts(ctx,g,bounds){drawTitanTrail(ctx,g,renderQuality,bounds);}
function announceEncounter(g,title,subtitle){
  g.encounterNotice={title,subtitle,until:g.time+4};
}
function advanceEncounters(g,dt){
  const p=g.player;
  if(!g.encounter&&g.wave>=6&&g.time>=g.nextEncounter&&!g.enemies.some(e=>e.boss&&e.hp>0)){
    const meteor=g.wave>=9&&Math.random()<.25;
    if(meteor){
      g.encounter={kind:'meteor',remaining:12,timer:0};
      announceEncounter(g,'HELLFIRE RAIN','Watch the ground.');
    }else if(g.enemies.length<=157){
      const count=Math.min(18,12+Math.floor((g.wave-6)/3),175-g.enemies.length);
      const radius=Math.max(300,Math.min(560,Math.min(viewWidth,viewHeight)*.82)),offset=random(0,Math.PI*2);
      for(let i=0;i<count;i++){
        const angle=offset+i/count*Math.PI*2;
        spawnEnemy(false,'infernal',{x:p.x,y:p.y});
        const e=g.enemies[g.enemies.length-1];
        e.x=p.x+Math.cos(angle)*radius;e.y=p.y+Math.sin(angle)*radius;
        e.r=19;e.speed=Math.min(150,95+g.wave*2);e.hp=Math.round(e.hp*1.5);e.maxHp=e.hp;
      }
      g.encounter={kind:'ring',remaining:10,ice:{x:p.x,y:p.y,r:195}};
      announceEncounter(g,'THE ENCIRCLEMENT','Escape the frozen ground and break through the ranks.');
    }else{g.nextEncounter=g.time+8;}
  }
  const event=g.encounter;
  if(event){
    event.remaining-=dt;
    if(event.kind==='meteor'&&event.remaining>0){
      event.timer-=dt;
      if(event.timer<=0){
        event.timer=random(.85,1.2);
        for(let i=0;i<4&&g.meteors.length<12;i++){
          const delay=random(1.35,1.7),r=random(42,60);
          const vx=p.moveVX||0,vy=p.moveVY||0,speed=Math.hypot(vx,vy);
          const heading=speed>5?Math.atan2(vy,vx):random(0,Math.PI*2);
          let x=p.x,y=p.y;
          if(i<2){
            // Predict impact position from actual movement, not attack facing.
            const lead=delay*(i===0?1:.78);
            x+=vx*lead;y+=vy*lead;
            if(i===1){const side=Math.random()<.5?-1:1,offset=random(45,85)*side;x-=Math.sin(heading)*offset;y+=Math.cos(heading)*offset;}
          }else{
            const angle=random(0,Math.PI*2),distance=random(65,Math.max(100,Math.min(280,Math.min(viewWidth,viewHeight)*.43)));
            x+=Math.cos(angle)*distance;y+=Math.sin(angle)*distance;
          }
          // Freeze the target at telegraph creation so a dodge always remains possible.
          g.meteors.push({x,y,r,t:0,delay,hit:false});
        }
      }
    }
    if(event.remaining<=0){g.encounter=null;g.nextEncounter=g.time+random(65,110);}
  }
  for(const m of g.meteors){
    m.t+=dt;
    if(!m.hit&&m.t>=m.delay){
      m.hit=true;newParticle(m.x,m.y,'#ff8739',18,6);newParticle(m.x,m.y,'#f9d18a',8,4);
      if(Math.hypot(p.x-m.x,p.y-m.y)<m.r+p.r&&p.invulnerable<=0){
        damagePlayer(g,Math.max(65,p.maxHp*.38));p.invulnerable=.75;p.hurtTimer=.28;g.screenShake=Math.max(g.screenShake,12);
      }else if(Math.hypot(p.x-m.x,p.y-m.y)<220)g.screenShake=Math.max(g.screenShake,4);
    }
  }
  g.meteors=g.meteors.filter(m=>m.t<m.delay+.45);
}
function drawMeteorGround(ctx,g){
  for(const m of g.meteors){
    if(Math.abs(m.x-g.player.x)>viewWidth/2+m.r||Math.abs(m.y-g.player.y)>viewHeight/2+m.r)continue;
    ctx.save();ctx.translate(m.x,m.y);
    const progress=Math.min(1,m.t/m.delay);
    ctx.beginPath();ctx.arc(0,0,m.r,0,Math.PI*2);
    if(!m.hit){
      ctx.fillStyle='rgba(8,4,9,'+(.28+.35*progress)+')';ctx.fill();
      ctx.strokeStyle='rgba(235,122,67,'+(.25+.45*progress)+')';ctx.lineWidth=2;ctx.setLineDash([5,5]);ctx.stroke();
    }else{
      ctx.globalAlpha=Math.max(0,1-(m.t-m.delay)/.45);
      ctx.fillStyle='#d9502838';ctx.fill();ctx.strokeStyle='#ffb45e';ctx.lineWidth=3;ctx.stroke();
    }
    ctx.restore();
  }
}
function drawFallingMeteors(ctx,g){
  for(const m of g.meteors){
    if(m.hit||m.t<m.delay-.65)continue;
    const q=Math.max(0,(m.delay-m.t)/.65),x=m.x-90*q,y=m.y-260*q;
    if(Math.abs(x-g.player.x)>viewWidth/2+100||Math.abs(y-g.player.y)>viewHeight/2+100)continue;
    ctx.save();ctx.translate(x,y);
    for(let i=5;i>=1;i--){ctx.fillStyle=i%2?'#b94327':'#ed7932';ctx.globalAlpha=.85-i*.09;ctx.fillRect(-7-i*6,-10-i*13,14+i*2,18);}
    ctx.globalAlpha=1;ctx.fillStyle='#8d3023';ctx.fillRect(-13,-13,26,26);ctx.fillStyle='#ed7130';ctx.fillRect(-9,-13,18,26);ctx.fillStyle='#ffc56b';ctx.fillRect(-8,-8,16,16);ctx.fillStyle='#fff0b0';ctx.fillRect(-4,-5,8,10);ctx.restore();
  }
}
// Deterministic pit cycles avoid accumulating timers for the infinite arena.
function magmaCycle(o,time){
  const period=7+o.k*30, offset=(o.x*.013+o.y*.017)%period;
  return ((time+offset)%period+period)%period;
}
function advanceMagma(g,dt){
  const p=g.player;
  for(const o of terrainNear(p.x,p.y,viewWidth/2+180,viewHeight/2+180,g.terrainSeed)){
    if(!o.lava||Math.abs(o.x-p.x)>viewWidth/2+180||Math.abs(o.y-p.y)>viewHeight/2+180)continue;
    const phase=magmaCycle(o,g.time);
    if(phase>=.9&&phase-dt<.9&&g.magmaBursts.length<=42){
      const angle=random(0,Math.PI*2);
      for(let i=0;i<5;i++){
        const a=angle+i*Math.PI*2/5,dist=o.r+random(35,95);
        g.magmaBursts.push({sx:o.x,sy:o.y,x:o.x+Math.cos(a)*dist,y:o.y+Math.sin(a)*dist,r:random(20,29),t:0,hit:false});
      }
      newParticle(o.x,o.y,'#ff9b37',8,5);
    }
  }
  for(const m of g.magmaBursts){
    m.t+=dt;
    if(!m.hit&&m.t>=.8){
      m.hit=true;newParticle(m.x,m.y,'#ff8a35',4,4);
      if(p.invulnerable<=0&&d2(p.x,p.y,m.x,m.y)<(m.r+p.r)**2){
        damagePlayer(g,18);p.invulnerable=.75;p.hurtTimer=.25;g.screenShake=Math.max(g.screenShake,5);
      }
    }
  }
  let live=0;for(const m of g.magmaBursts)if(m.t<1.25)g.magmaBursts[live++]=m;g.magmaBursts.length=live;
}
let magmaSprites=null;
function magmaArt(){
  if(!magmaSprites)magmaSprites={
    warning:effectSprite('magma:warning',104,c=>{c.strokeStyle='#ffb34d';c.lineWidth=3;c.beginPath();c.arc(0,0,48,0,Math.PI*2);c.stroke();}),
    target:effectSprite('magma:target',56,c=>{c.fillStyle='rgba(160,55,15,.28)';c.strokeStyle='#eaa052';c.lineWidth=2;c.beginPath();c.arc(0,0,24,0,Math.PI*2);c.fill();c.stroke();}),
    impact:effectSprite('magma:impact',56,c=>{c.fillStyle='#c94c22';c.beginPath();c.arc(0,0,24,0,Math.PI*2);c.fill();c.fillStyle='#ffc15b';c.fillRect(-7,-5,14,10);})
  };
  return magmaSprites;
}
function magmaCircle(ctx,sprite,x,y,r,base,fill,stroke,width){
  if(sprite){const size=sprite.width*r/base;ctx.drawImage(sprite,x-size/2,y-size/2,size,size);return;}
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);
  if(fill){ctx.fillStyle=fill;ctx.fill();}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
}
function drawMagma(ctx,g){
  const p=g.player,left=p.x-viewWidth/2-8,right=p.x+viewWidth/2+8,top=p.y-viewHeight/2-8,bottom=p.y+viewHeight/2+8;
  const visible=(x,y,r)=>x+r>=left&&x-r<=right&&y+r>=top&&y-r<=bottom;
  const {warning,target,impact}=magmaArt();
  for(const o of terrainNear(p.x,p.y,viewWidth/2+100,viewHeight/2+100,g.terrainSeed)){
    if(!o.lava||!visible(o.x,o.y,o.r+12))continue;
    const phase=magmaCycle(o,g.time);if(phase>=.9)continue;
    ctx.globalAlpha=.35+.6*phase/.9;
    magmaCircle(ctx,warning,o.x,o.y,o.r+4+phase*7,48,null,'#ffb34d',3);
  }
  ctx.globalAlpha=1;
  for(const m of g.magmaBursts){
    const landing=visible(m.x,m.y,m.r+2);
    if(!m.hit){
      if(landing)magmaCircle(ctx,target,m.x,m.y,m.r,24,'rgba(160,55,15,.28)','#eaa052',2);
      const q=Math.min(1,m.t/.8),x=m.x+(m.sx-m.x)*(1-q),y=m.y+(m.sy-m.y)*(1-q)-Math.sin(q*Math.PI)*65;
      if(visible(x,y,7)){ctx.fillStyle='#c84a21';ctx.fillRect(x-6,y-6,12,12);ctx.fillStyle='#ffb13b';ctx.fillRect(x-4,y-4,8,8);ctx.fillStyle='#fff0a2';ctx.fillRect(x-2,y-3,4,4);}
    }else if(landing){
      ctx.globalAlpha=Math.max(0,1-(m.t-.8)/.45);
      magmaCircle(ctx,impact,m.x,m.y,m.r,24,'#c94c22',null,0);
      if(!impact){ctx.fillStyle='#ffc15b';ctx.fillRect(m.x-7,m.y-5,14,10);}
      ctx.globalAlpha=1;
    }
  }
}
// Award 80% of base permanent mastery XP; keep prior XP and carry fractional credit between batches.
function awardRunMastery(g,amount){
  if(developerMode)return true;
  const total=amount*80+g.masteryRemainder;
  const xp=Math.floor(total/100);
  if(xp>0&&!earnMastery(xp,classId))return false;
  g.masteryRemainder=total%100;g.runMasteryXp+=xp;
  return true;
}
function settleRunMastery(g){
  if(g&&!developerMode&&g.kills!==(g.savedKills||0)){recordRunKills(g.kills-(g.savedKills||0),g.kills);g.savedKills=g.kills;}
  if(!g?.masteryPending)return true;
  if(!awardRunMastery(g,g.masteryPending))return false;
  g.masteryPending=0;
  return true;
}
function tickGame(dt) {
  const g=game,p=g.player;
  g.time+=dt;
  g.damageVignette=Math.max(0,(g.damageVignette||0)-dt);
  p.speed=Number.isFinite(p.speed)?Math.min(650,p.speed):baseMoveSpeed(classId);
  if(!Number.isFinite(p.x)||!Number.isFinite(p.y)){p.x=Number.isFinite(p.lastValidX)?p.lastValidX:0;p.y=Number.isFinite(p.lastValidY)?p.lastValidY:0;}g.pickupRange=Math.min(RUN_LIMITS.pickup,g.pickupRange);g.attackCooldown=Math.max(RUN_LIMITS.attack,g.attackCooldown);
  advanceAegis(g,dt);
  if(p.invulnerable>0)p.invulnerable-=dt;
  p.hurtTimer=Math.max(0,p.hurtTimer-dt);
  g.screenShake=Math.max(0,g.screenShake-dt*22);
  p.frostSlow=Math.max(0,(p.frostSlow||0)-dt);
  if(ashenRealm)advanceAshenStatus(g);
  const moveSpeed=p.speed*playerMoveMultiplier(g);
  let dx=0,dy=0;
  if(keys.has('KeyW')||keys.has('ArrowUp'))dy--;
  if(keys.has('KeyS')||keys.has('ArrowDown'))dy++;
  if(keys.has('KeyA')||keys.has('ArrowLeft'))dx--;
  if(keys.has('KeyD')||keys.has('ArrowRight'))dx++;
  dx+=joystick.x;dy+=joystick.y;
  if(mouseMove.active&&dx===0&&dy===0){
    const rect=canvas.getBoundingClientRect();
    const mx=(mouseMove.x-rect.left)*viewWidth/Math.max(1,rect.width)-viewWidth/2;
    const my=(mouseMove.y-rect.top)*viewHeight/Math.max(1,rect.height)-viewHeight/2;
    const distance=Math.hypot(mx,my);
    if(distance>8){const amount=Math.min(1,(distance-8)/Math.max(1,moveSpeed*dt));dx=mx/distance*amount;dy=my/distance*amount;}
  }
  if(!Number.isFinite(dx)||!Number.isFinite(dy)){dx=0;dy=0;}
  const oldX=p.x,oldY=p.y;p.lastValidX=oldX;p.lastValidY=oldY;const mag=Math.hypot(dx,dy);p.moving=mag>.01;p.animationClock+=dt*2;if(p.moving){p.x+=dx/Math.max(1,mag)*moveSpeed*dt;p.y+=dy/Math.max(1,mag)*moveSpeed*dt;p.turn=Math.atan2(dy,dx);}
  // Open realms have no solid cover. Boss chamber boundaries and ground hazards remain.
  const terrain=g.guardianArena||ashenRealm?[]:terrainNear(p.x,p.y,100,100,g.terrainSeed);
  if(g.guardianArena)constrainGuardianPlayer(p,g.guardianArena.boss);
  if(!Number.isFinite(p.x)||!Number.isFinite(p.y)){p.x=oldX;p.y=oldY;}
  
  p.moveVX=dt>0?(p.x-oldX)/dt:0;p.moveVY=dt>0?(p.y-oldY)/dt:0;
  const travelled=Math.hypot(p.x-oldX,p.y-oldY);p.moving=travelled>.001;p.gaitPhase=(p.gaitPhase+travelled/96)%1;if(necromancer)p.necroMotion=(p.necroMotion||0)+((p.moving?1:0)-(p.necroMotion||0))*(1-Math.exp(-dt*12));
  const inLava=terrain.some(o=>o.lava&&Math.hypot(p.x-o.x,p.y-o.y)<o.r*.88);
  g.lavaExposure=inLava?g.lavaExposure+dt:0;
  if(g.lavaExposure>=.65){
    g.lavaExposure=0;
    damagePlayer(g,3);p.hurtTimer=.18;
    newParticle(p.x,p.y,'#ff8a35',5,3);
  }
  if(!g.guardianArena){
  if(ashenRealm&&g.saintHazards.length)advanceSaintHazards(g,dt*((g.hourglassUntil||0)>g.time?.30:1),(damage,h)=>{if(p.invulnerable<=0){damagePlayer(g,damage);p.invulnerable=.75;p.hurtTimer=.28;g.screenShake=Math.max(g.screenShake,6);newParticle(p.x,p.y,'#fff0b5',6,3);}},h=>{skeletonSplash(g,h.x,h.y,DISCIPLE_BLAST.radius,h.damage);playSaintCue(g,'blast',h.x,h.y);if(d2(p.x,p.y,h.x,h.y)<650**2)newParticle(h.x,h.y,'#ffcc61',12,4);});
  if(ashenRealm){advanceExpansionHazards(g,dt*((g.hourglassUntil||0)>g.time?.30:1),damage=>{if(p.invulnerable<=0){damagePlayer(g,scaledEnemyDamage(g,damage));p.invulnerable=.75;p.hurtTimer=.28;g.screenShake=6;}},(cue,x,y)=>playSaintCue(g,cue,x,y));advanceAshen(g,damage=>damagePlayer(g,damage));}else advanceMagma(g,dt);
  const nextWave=Math.floor(g.time/60)+1;if(nextWave>g.wave)g.masteryPending+=25*(nextWave-g.wave);g.wave=nextWave;
  for(const e of g.enemies){if(e.hp<=0||e.healthWave===g.wave)continue;const ratio=e.hp/e.maxHp;e.maxHp=Math.round(e.maxHp*enemyHealthScale(g.wave)/enemyHealthScale(e.healthWave||g.wave));e.hp=e.maxHp*ratio;e.healthWave=g.wave;}
  g.spawnTimer-=dt;
  // Start with breathing room, then steadily increase both spawn frequency and population.
  const earlyBoost=Math.max(0,5-g.wave);
  // Endless population and throughput growth; taper growth after the initial ramp.
  const spawnCap=g.wave<=27?12+(g.wave-1)*11+earlyBoost:Math.round(298+18*Math.sqrt(g.wave-27));
  const spawnInterval=Math.max(.18,(2.8-.1125*earlyBoost)*Math.pow(.82,g.wave-1));
  const spawnBatch=g.wave<=50?1+Math.floor((g.wave-1)/10):5+Math.floor(Math.sqrt((g.wave-50)/5));
  if(g.spawnTimer<=0){for(let i=0;i<spawnBatch&&g.enemies.length<spawnCap;i++)spawnEnemy();g.spawnTimer=spawnInterval*random(.85,1.15);}
  g.spawnCap=spawnCap;g.spawnRate=spawnBatch/spawnInterval;
  recycleDistantEnemies(g,dt);
  if(ashenRealm&&g.time>=360&&!g.forsakenSpawned&&!g.enemies.some(e=>e.miniBoss&&e.hp>0)){g.forsakenSpawned=true;spawnEnemy(false,'forsaken_seraph');}
  if(ashenRealm&&saintShouldSpawn(g)){g.hollowSaintSpawned=true;spawnEnemy(false,SAINT_KIND);}
  if(ashenRealm&&bellShouldSpawn(g)){g.bellkeeperSpawned=true;spawnEnemy(false,BELLKEEPER);}
  if(ashenRealm&&g.wave>=16&&g.bellkeeperDefeated&&!g.portal){g.portal={x:p.x+Math.cos(p.turn)*150,y:p.y+Math.sin(p.turn)*150,openedAt:g.time};}
  if(!ashenRealm&&g.bossSpawned<3&&g.time>=[360,540,840][g.bossSpawned]&&!g.enemies.some(e=>e.boss&&e.hp>0)){g.bossSpawned++;spawnEnemy(true);}
  if(!ashenRealm)advanceEncounters(g,dt);
  }else{
    // Waves and other mobs stop inside the chamber. The guardian's attacks
    // use fixed values instead of the escalating endless-wave multiplier.
    (g.guardianArena.boss.archon?advanceArchon:advanceGuardian)(g.guardianArena.boss,p,dt*((g.hourglassUntil||0)>g.time?.65:1),damage=>{
      if(p.invulnerable>0)return;
      damagePlayer(g,damage);p.invulnerable=.75;p.hurtTimer=.28;g.screenShake=9;
      newParticle(p.x,p.y,'#ff7952',12,4);
    });
    constrainGuardianPlayer(p,g.guardianArena.boss);
    if(g.raiseDead&&g.guardianArena.boss.hp>0&&!g.guardianArena.boss.airborne)skeletonContact(g,g.guardianArena.boss,24);
    for(const cue of drainGuardianCues(g.guardianArena.boss)){if(g.guardianArena.boss.archon)playSaintCue(g,cue,['lightfall','sweepcharge','sweepdash'].includes(cue)?p.x:g.guardianArena.boss.x,['lightfall','sweepcharge','sweepdash'].includes(cue)?p.y:g.guardianArena.boss.y);else playGuardianCue(cue);}
  }
  advanceGraveMist(g,dt,(e,base)=>{const damage=abilityDamage(g,base)*enemyDamageFactor(e);e.hp-=damage;e.flash=.08;damageNumber(e,damage);if(e.hp<=0)killEnemy(e);},()=>necromancerAudio?.play('aura'));
  advanceGrasp(g,dt,(e,base)=>{const damage=abilityDamage(g,base)*enemyDamageFactor(e);e.hp-=damage;e.flash=.12;damageNumber(e,damage);if(e.hp<=0)killEnemy(e);},kind=>playSpellSound(kind));
  // Snapshot nearby agents in a spatial grid: soft separation, not solid collision.
  const cellSize=112,crowd=new Map();
  const crowdIndex=new Map();
  for(let i=0;i<g.enemies.length;i++){
    const e=g.enemies[i];if(e.hp<=0)continue;
    if(e.fireBurnTicks)advanceFireBurn(g,e);if(e.hp<=0)continue;
    const cx=Math.floor(e.x/cellSize),cy=Math.floor(e.y/cellSize),key=cx+','+cy;
    if(!crowd.has(key))crowd.set(key,[]);
    crowd.get(key).push({e,x:e.x,y:e.y,r:e.r,i});crowdIndex.set(e,i);
  }
  const enemyFrameDt=dt;
  for(const e of g.enemies){
    if(e.hp<=0||e.guardian)continue;
    const dt=enemyFrameDt*((g.hourglassUntil||0)>g.time?.30:1);
    const prevX=e.x,prevY=e.y,rooted=graspRooted(g,e);
    const decoy=skeletonAggro(g,e),target=decoy||p;
    const angle=Math.atan2(target.y-e.y,target.x-e.x),dist=Math.hypot(target.x-e.x,target.y-e.y),ashen=isAshenEnemy(e.kind);
    if(ashen&&!(rooted&&e.kind==='cinder_hound')&&advanceAshenMelee(g,e,target,dt,dist,angle))continue;
    if(e.kind==='charger'&&!rooted){
      e.chargeCooldown=Math.max(0,(e.chargeCooldown??2)-dt);
      if(!e.chargePhase&&e.chargeCooldown===0&&dist>=85&&dist<=420){
        e.chargePhase='windup';e.chargeProgress=0;e.chargeAngle=angle;e.chargeLength=Math.min(520,dist+100);
        e.chargeDuration=Math.max(.8,1.65-(g.wave-7)*.045);
      }
      if(e.chargePhase){
        e.facing=e.chargeAngle;e.moving=false;e.moveVX=e.moveVY=0;
        if(e.chargePhase==='windup'){
          e.chargeProgress=Math.min(1,e.chargeProgress+dt/e.chargeDuration);
          if(e.chargeProgress>=1){e.chargePhase='dash';e.chargeRemaining=e.chargeLength;e.chargeSpeed=260;e.chargeHit=false;}
        }else if(e.chargePhase==='dash'){
          e.chargeSpeed=Math.min(760,e.chargeSpeed+1400*dt);
          const step=Math.min(e.chargeRemaining,e.chargeSpeed*dt),ux=Math.cos(e.chargeAngle),uy=Math.sin(e.chargeAngle);
          const along=Math.max(0,Math.min(step,(p.x-e.x)*ux+(p.y-e.y)*uy));
          if(!e.chargeHit&&Math.hypot(p.x-e.x-ux*along,p.y-e.y-uy*along)<p.r+e.r){
            e.chargeHit=true;if(p.invulnerable<=0){damagePlayer(g,scaledEnemyDamage(g,e.elite?65:45));p.invulnerable=.75;p.hurtTimer=.28;g.screenShake=12;}
          }
          e.x+=ux*step;e.y+=uy*step;if(g.raiseDead)skeletonContact(g,e,scaledEnemyDamage(g,e.elite?65:45));e.chargeRemaining-=step;e.moveVX=ux*step/Math.max(dt,.001);e.moveVY=uy*step/Math.max(dt,.001);e.moving=true;
          if(e.chargeRemaining<=0){e.chargePhase='recover';e.chargeRecovery=.7;}
        }else{e.chargeRecovery-=dt;if(e.chargeRecovery<=0){e.chargePhase=null;e.chargeCooldown=random(3.5,5);}}
        e.animClock=(e.animClock||0)+dt*(e.moving?18:3);e.flash=Math.max(0,e.flash-dt);continue;
      }
    }
    // Demons rush, angels hold distance and fire readable projectiles.
    const ashRanged=e.kind==='shattered_oracle'||e.kind==='hollow_priest'||e.kind==='ember_spitter'||e.kind==='fallen_seraph'||e.miniBoss;
    const preferred=e.kind===BELLKEEPER?115:e.kind==='shattered_oracle'?245:e.kind===SAINT_KIND?200:e.kind==='hollow_priest'?170:ashRanged?(e.kind==='ember_spitter'?215:285):e.kind==='frost'?280:e.kind==='bombardier'?270:e.kind==='celestial'||e.kind==='summoner'?235:e.boss?56:decoy?Math.max(2,decoy.r+e.r*.75-13):p.r+e.r*.7;
    const forward=e.kind==='frost'&&e.windup>0?0:dist>preferred+12?1:(ashRanged&&e.kind!==BELLKEEPER||e.kind==='celestial'||e.kind==='frost')&&dist<155?-.4:0;
    if(rooted){e.steerVX=e.steerVY=e.moveVX=e.moveVY=0;e.moving=false;e.animClock=(e.animClock||0)+dt*3;}else{
    let ax=0,ay=0;
    const cx=Math.floor(e.x/cellSize),cy=Math.floor(e.y/cellSize);
    for(let iy=cy-1;iy<=cy+1;iy++)for(let ix=cx-1;ix<=cx+1;ix++){
      for(const other of crowd.get(ix+','+iy)||[]){
        if(other.e===e||other.e.hp<=0)continue;
        const ox=e.x-other.x,oy=e.y-other.y,squared=ox*ox+oy*oy,space=(e.r+other.r)*1.75+12;
        if(squared>=space*space)continue;
        const d=Math.sqrt(squared);
        const weight=(1-d/space)*(other.e.boss?1.6:1);
        if(d>.001){ax+=ox/d*weight;ay+=oy/d*weight;}
        else{const a=((crowdIndex.get(e)??g.enemies.length)<other.i?0:Math.PI)+angle+Math.PI/2;ax+=Math.cos(a)*weight;ay+=Math.sin(a)*weight;}
      }
    }
    const pressure=Math.hypot(ax,ay),strength=e.boss?.18:1.35;
    if(pressure>1){ax/=pressure;ay/=pressure;}
    // Staggered perception and inertial steering avoid frame-perfect tracking.
    if(e.tactic===undefined){e.tactic=Math.random();e.flankSide=Math.random()<.5?-1:1;e.flankOffset=130+Math.random()*180;}
    if(e.reaction===undefined){e.reaction=random(.18,.42);e.turnRate=random(3.2,5.5);e.speedBias=random(.94,1.06);e.wanderPhase=random(0,Math.PI*2);e.thinkTimer=0;}
    const rangedEnemy=ashRanged||e.kind==='celestial'||e.kind==='summoner'||e.kind==='bombardier'||e.kind==='frost';
    e.thinkTimer-=dt;
    if(e.thinkTimer<=0||!Number.isFinite(e.goalAngle)){
      e.thinkTimer=e.reaction*random(.8,1.2);
      let targetAngle=angle;
      if(!decoy&&!e.boss&&dist>preferred+20&&e.tactic>=.28){
        const motion=Math.hypot(p.moveVX||0,p.moveVY||0);
        const blend=Math.min(1,(dist-preferred-20)/100);
        const hx=motion>15?p.moveVX/motion:Math.cos(angle),hy=motion>15?p.moveVY/motion:Math.sin(angle);
        const lead=motion>15?Math.min(1.5,dist/Math.max(1,e.speed)*.65):0;
        const offset=e.flankOffset*blend*(e.tactic<.78?1:.35);
        targetAngle=Math.atan2(p.y+hx*e.flankSide*offset+(p.moveVY||0)*lead*blend-e.y,p.x-hy*e.flankSide*offset+(p.moveVX||0)*lead*blend-e.x);
        if(rangedEnemy&&dist<preferred+40)targetAngle=angle;
      }
      e.goalAngle=targetAngle;
    }
    if(!Number.isFinite(e.steerAngle))e.steerAngle=angle;
    const sway=e.boss?0:Math.sin(g.time*2.1+e.wanderPhase)*.12*Math.min(1,dist/100);
    const delta=Math.atan2(Math.sin(e.goalAngle+sway-e.steerAngle),Math.cos(e.goalAngle+sway-e.steerAngle));
    e.steerAngle+=clamp(delta,-e.turnRate*dt,e.turnRate*dt);
    const separation=e.boss?strength:strength*1.3;
    let vx=Math.cos(e.steerAngle)*forward+ax*separation,vy=Math.sin(e.steerAngle)*forward+ay*separation;
    const speedScale=Math.max(1,Math.hypot(vx,vy));
    const speed=e.speed*(e.boss?1:e.speedBias)*graveMistSpeed(g,e);
    vx=vx/speedScale*speed;vy=vy/speedScale*speed;
    const ease=1-Math.exp(-dt*(e.boss?12:8));
    e.steerVX=(e.steerVX||0)+(vx-(e.steerVX||0))*ease;
    e.steerVY=(e.steerVY||0)+(vy-(e.steerVY||0))*ease;
    e.x+=e.steerVX*dt;e.y+=e.steerVY*dt;
    e.facing=Math.hypot(e.steerVX,e.steerVY)>5?Math.atan2(e.steerVY,e.steerVX):e.steerAngle;
    e.moveVX=dt>0?(e.x-prevX)/dt:0;e.moveVY=dt>0?(e.y-prevY)/dt:0;
    e.moving=Math.hypot(e.moveVX,e.moveVY)>3;
    e.animClock=(e.animClock||0)+dt*(e.moving?(e.boss?6:10):3);
    if(ashen)e.ashStride=((e.ashStride||0)+Math.hypot(e.x-prevX,e.y-prevY)*16/(e.kind==='ashling'?34:48))%16;
    }
    if(e.kind==='frost')advanceFrostCaster(g,e,dt,dist);
    if(e.kind==='bombardier'){
      if(e.windup>0){e.windup-=dt;if(e.windup<=0&&g.hostileShots.length<110){const a=Math.atan2(p.y-e.y,p.x-e.x);g.hostileShots.push({x:e.x,y:e.y,vx:Math.cos(a)*95,vy:Math.sin(a)*95,r:18,life:5,kind:'bombardier',damage:e.elite?45:30,blockable:!e.elite&&!e.boss});}}
      else if(dist<440&&g.hostileShots.length<110){e.rangedCooldown-=dt;if(e.rangedCooldown<=0){e.windup=1.1;e.rangedCooldown=random(4.5,6);}}
    }
    if(e.kind==='celestial'&&!e.boss&&dist<460&&g.hostileShots.length<110){
      if(e.windup>0){
        e.windup-=dt;
        if(e.windup<=0){
          const shotAngle=Math.atan2(p.y-e.y,p.x-e.x);
          g.hostileShots.push({x:e.x,y:e.y,vx:Math.cos(shotAngle)*235,vy:Math.sin(shotAngle)*235,r:6,life:2.3,kind:'celestial',blockable:!e.elite&&!e.boss});
        }
      }else{
        e.rangedCooldown-=dt;
        if(e.rangedCooldown<=0){e.windup=.6;e.rangedCooldown=random(2.6,3.6);}
      }
    }
    if(e.kind==='summoner'&&dist<480){e.summonTimer-=dt;if(e.summonTimer<=0){e.summonTimer=8;if(g.enemies.length<(g.wave>=6?153:173))spawnEnemy(false,'infernal',e);}}
    if(e.kind==='exploder'&&dist<65&&e.explodeTimer===0)e.explodeTimer=.65;
    if(e.explodeTimer>0){e.explodeTimer-=dt;if(e.explodeTimer<=0){skeletonSplash(g,e.x,e.y,85,scaledEnemyDamage(g,22));if(dist<85&&p.invulnerable<=0){damagePlayer(g,scaledEnemyDamage(g,22));p.invulnerable=.75;}killEnemy(e);continue;}}
    if(e.boss){
      const b=bossSpecs[e.bossIndex-1];
      if(e.slamWindup>0){
        e.slamWindup-=dt;
        if(e.slamWindup<=0)skeletonSplash(g,e.x,e.y,b.radius,scaledEnemyDamage(g,b.damage));
        if(e.slamWindup<=0 && dist<b.radius){
          if(p.invulnerable<=0){damagePlayer(g,scaledEnemyDamage(g,b.damage));p.invulnerable=.75;p.hurtTimer=.28;g.screenShake=9;}
          newParticle(e.x,e.y,'#ed7c49',20,6);
        }
      }else{
        e.slamCooldown-=dt;
        if(e.slamCooldown<=0){e.slamWindup=1.15;e.slamCooldown=b.interval;if(e.bossIndex>=2){for(let i=0;i<(e.bossIndex===3?8:5);i++){const a=angle+(i-(e.bossIndex===3?3.5:2))*.32;g.hostileShots.push({x:e.x,y:e.y,vx:Math.cos(a)*210,vy:Math.sin(a)*210,r:7,life:2.6,kind:'celestial',blockable:false});}}}
      }
    }
    e.flash=Math.max(0,e.flash-dt);
    e.spin+=dt*(e.boss?-.65:1);
    if(!ashen&&g.raiseDead&&(!['celestial','frost','bombardier','summoner'].includes(e.kind))){skeletonContact(g,e,scaledEnemyDamage(g,e.boss?bossSpecs[e.bossIndex-1].damage:e.kind==='brute'?18:e.elite?16:10));}
    if(!ashen&&Math.hypot(p.x-e.x,p.y-e.y)<p.r+e.r*.75&&p.invulnerable<=0){
      const damage=e.boss?bossSpecs[e.bossIndex-1].damage:e.kind==='brute'?22:e.elite?16:12;
      damagePlayer(g,scaledEnemyDamage(g,damage));p.invulnerable=.75;p.hurtTimer=.28;
      g.screenShake=8;newParticle(p.x,p.y,'#cc6545',12,4);
    }
  }
  // Resolve residual overlaps after steering, with bounded soft pushes.
  // Rebuild the grid each pass so dense crowds cannot collapse into one point.
  const agents=g.enemies.filter(e=>e.hp>0);
  const locked=e=>graspRooted(g,e)||e.boss||!!e.chargePhase||!!e.ashAttack||e.ashReviveProgress!==undefined;
  for(let pass=0;pass<2;pass++){
    const grid=new Map(),size=112;
    for(let i=0;i<agents.length;i++){
      const e=agents[i],cx=Math.floor(e.x/size),cy=Math.floor(e.y/size),key=cx+','+cy;
      if(!grid.has(key))grid.set(key,[]);
      grid.get(key).push(i);
    }
    for(let i=0;i<agents.length;i++){
      const a=agents[i],cx=Math.floor(a.x/size),cy=Math.floor(a.y/size);
      for(let y=cy-1;y<=cy+1;y++)for(let x=cx-1;x<=cx+1;x++)for(const j of grid.get(x+','+y)||[]){
        if(j<=i)continue;
        const b=agents[j],wa=locked(a)?0:1,wb=locked(b)?0:1;
        if(!wa&&!wb)continue;
        const dx=a.x-b.x,dy=a.y-b.y,squared=dx*dx+dy*dy,target=(a.r+b.r)*1.12;
        if(squared>=target*target)continue;
        const d=Math.sqrt(squared);
        const angle=(i*2.399963+j*.618033)% (Math.PI*2);
        const ux=d>.001?dx/d:Math.cos(angle),uy=d>.001?dy/d:Math.sin(angle);
        const push=Math.min((target-d)*.55,150*dt)/(wa+wb);
        a.x+=ux*push*wa;a.y+=uy*push*wa;b.x-=ux*push*wb;b.y-=uy*push*wb;
        if(dt>0){a.moveVX=(a.moveVX||0)+ux*push*wa/dt;a.moveVY=(a.moveVY||0)+uy*push*wa/dt;b.moveVX=(b.moveVX||0)-ux*push*wb/dt;b.moveVY=(b.moveVY||0)-uy*push*wb/dt;}
      }
    }
  }

  advanceSkeletons(g,dt,(e,base)=>{necromancerAudio?.play('strike');const damage=base*enemyDamageFactor(e);e.hp-=damage;e.flash=.1;damageNumber(e,damage);if(e.hp<=0)killEnemy(e);},m=>{newParticle(m.x,m.y,'#64e99a',8,3);necromancerAudio?.play('summon');},m=>{newParticle(m.x,m.y,'#b4caa4',6,3);necromancerAudio?.play('collapse');});
  advanceShrapnelSkill(g,dt);
  advanceKnockback(g,dt);
  advanceStormcaller(g,dt);
  advanceArcaneOrbs(g,dt);
  advanceWhirlwind(dt);
  advanceRift(g,dt);
  advanceVoid(g,dt);
  advanceFireball(g,dt);
  advanceArrowRain(g,dt);
  advanceArcaneBeam(g,dt);
  advanceWarriorCombat(dt);
  g.fireTimer-=dt;
  // At most two shots per update; never accumulate a burst after a stall.
  for(let attacks=0;attacks<2&&g.fireTimer<=0;attacks++){
    if(!shoot()){g.fireTimer=0;break;}
    g.fireTimer+=effectiveAttackCooldown(g);
  }
  g.fireTimer=Math.max(0,g.fireTimer);
  let fireLive=0;for(const f of g.fireBursts){f.t+=dt;if(f.t<FIREBALL_VFX.duration)g.fireBursts[fireLive++]=f;}g.fireBursts.length=fireLive;
  if(g.fireLaunch){g.fireLaunch.t+=dt;if(g.fireLaunch.t>=FIREBALL_VFX.launchDuration)g.fireLaunch=null;}
  if(g.arcaneEchoBursts){let echoLive=0;for(const f of g.arcaneEchoBursts){f.t+=dt;if(f.t<.42)g.arcaneEchoBursts[echoLive++]=f;}g.arcaneEchoBursts.length=echoLive;}
  const bulletGrid=new Map(),bulletCell=96;let largestEnemy=0;
  if(g.bullets.length)for(let i=0;i<g.enemies.length;i++){const e=g.enemies[i];if(e.hp<=0||e.airborne)continue;largestEnemy=Math.max(largestEnemy,e.r);const key=Math.floor(e.x/bulletCell)+','+Math.floor(e.y/bulletCell);if(!bulletGrid.has(key))bulletGrid.set(key,[]);bulletGrid.get(key).push({e,i});}
  for(const bullet of g.bullets){
    const ox=bullet.x,oy=bullet.y,step=Math.min(dt,Math.max(0,bullet.life));bullet.x+=bullet.vx*step;bullet.y+=bullet.vy*step;bullet.life-=dt;
    const sx=bullet.x-ox,sy=bullet.y-oy,len=sx*sx+sy*sy;
    const hits=[];
    const margin=bullet.r+largestEnemy,minBX=Math.min(ox,bullet.x),maxBX=Math.max(ox,bullet.x),minBY=Math.min(oy,bullet.y),maxBY=Math.max(oy,bullet.y);
    for(let cy=Math.floor((minBY-margin)/bulletCell);cy<=Math.floor((maxBY+margin)/bulletCell);cy++)for(let cx=Math.floor((minBX-margin)/bulletCell);cx<=Math.floor((maxBX+margin)/bulletCell);cx++)for(const {e,i} of bulletGrid.get(cx+','+cy)||[]){if(e.hp<=0||e.airborne||bullet.hit.has(e))continue;const radius=bullet.r+e.r;if(e.x<minBX-radius||e.x>maxBX+radius||e.y<minBY-radius||e.y>maxBY+radius)continue;const t=len?Math.max(0,Math.min(1,((e.x-ox)*sx+(e.y-oy)*sy)/len)):0;if(d2(ox+t*sx,oy+t*sy,e.x,e.y)<=radius*radius)hits.push({e,t,i});}
    hits.sort((a,b)=>a.t-b.t||a.i-b.i);
    for(const {e,t} of hits){
      if(e.hp<=0)continue;
      if(bullet.fireShot){playSpellSound('fire_impact');addFireballBurst(g,e.x,e.y,bullet.fireRadius);newParticle(e.x,e.y,'#ff8735',18,5);for(const other of g.enemies){if(other.hp<=0||other.airborne||d2(other.x,other.y,e.x,e.y)>bullet.fireRadius**2)continue;const distance=Math.hypot(other.x-e.x,other.y-e.y);const falloff=1-.65*Math.min(1,distance/bullet.fireRadius);const damage=bullet.damage*falloff*(other.kind==='shield'?.55:other.kind==='armored'?.75:1);other.hp-=damage;other.flash=.12;damageNumber(other,damage);if(other.hp<=0)killEnemy(other);else igniteEnemy(g,other,damage);}bullet.life=0;break;}
      if(bullet.voidShot)openVoid(g,bullet,ox+t*sx,oy+t*sy);
      bullet.hit.add(e);bullet.remaining--;
      const damage=bullet.damage*enemyDamageFactor(e);e.hp-=damage;e.flash=.10;damageNumber(e,damage);
      if(bullet.sunshot){newParticle(e.x,e.y,'#ffe997',7,4);if(bullet.hit.size===1)playSpellSound('sunshot_impact');}
      else newParticle(bullet.x,bullet.y,necromancer?'#80eca8':sorcerer?'#9ad9ff':'#f7dca7',3,3);
      if(necromancer&&!bullet.voidShot)necromancerAudio?.play('impact');
      if(e.hp<=0)killEnemy(e);
      if(sorcerer&&!bullet.voidShot){
       const spec=arcaneImpactSpec(bullet,g.blastRadius),r=spec.radius,r2=r*r;
       newParticle(e.x,e.y,spec.echo?'#b9eaff':'#86caff',spec.echo?26:10,spec.echo?6:4);
       if(spec.echo){addArcaneEchoBurst(g,e.x,e.y,r);playSpellSound('echo_impact');}
       // Reuse the collision grid. Even at maximum firing speed, visit only nearby cells.
       for(let cy=Math.floor((e.y-r)/bulletCell);cy<=Math.floor((e.y+r)/bulletCell);cy++)for(let cx=Math.floor((e.x-r)/bulletCell);cx<=Math.floor((e.x+r)/bulletCell);cx++)for(const {e:other} of bulletGrid.get(cx+','+cy)||[]){
        if(other===e||other.hp<=0||other.airborne||d2(other.x,other.y,e.x,e.y)>r2)continue;
        const splash=spec.damage*enemyDamageFactor(other);other.hp-=splash;other.flash=.1;damageNumber(other,splash);if(other.hp<=0)killEnemy(other);
       }
      }
      if(bullet.remaining<=0){bullet.life=0;break;}
    }
    if(bullet.life<=0&&bullet.voidShot)openVoid(g,bullet,bullet.x,bullet.y);
  }
  let liveBullets=0;for(const b of g.bullets){if(b.life>0)g.bullets[liveBullets++]=b;else recycleProjectile(g,b);}g.bullets.length=liveBullets;
  for(const shot of g.hostileShots){
    shot.x+=shot.vx*dt;shot.y+=shot.vy*dt;shot.life-=dt;
    if(shot.life>0 && d2(shot.x,shot.y,p.x,p.y)<(p.r+shot.r)**2){
      shot.life=0;
      hitHostileShot(g,shot);
    }else if(shot.life>0&&g.raiseDead&&skeletonIntercept(g,shot,scaledEnemyDamage(g,shot.damage??9)))shot.life=0;
  }
  g.hostileShots=g.hostileShots.filter(shot=>shot.life>0);
  advanceFamiliar(g,dt);
  if(g.familiar?.archon&&!g.guardianArena?.defeated&&(g.familiar.nextStrike||0)<=g.time){
    const f=g.familiar;f.nextStrike=g.time+.22;
    let target=null,best=95**2;
    for(const e of g.enemies){if(e.hp<=0||e.shellClosed)continue;const d=d2(f.x,f.y,e.x,e.y);if(d<best){target=e;best=d;}}
    if(target){f.nextStrike=g.time+1.8;f.strikeUntil=g.time+.32;f.facing=Math.atan2(target.y-f.y,target.x-f.x);const damage=Math.max(10,Math.round(g.level*2.5));target.hp-=damage;target.flash=.1;damageNumber(target,damage);if(target.hp<=0)killEnemy(target);}
  }
  g.enemies=g.enemies.filter(e=>e.hp>0);
  if(g.ashDeaths.length){let live=0;for(const d of g.ashDeaths)if(d.until>g.time)g.ashDeaths[live++]=d;g.ashDeaths.length=live;}
  let goldPickedUp=0,magnetXp=0,magnetActive=false;
  for(const drop of g.drops){if(drop.type==='magnet'&&!drop.collected&&Math.hypot(drop.x-p.x,drop.y-p.y)<p.r+drop.r+5){drop.collected=true;magnetActive=true;}}
  if(magnetActive){playMagnetCue();newParticle(p.x,p.y,'#ffe5a0',18,5);for(const d of g.drops)if(!d.collected&&(d.type==='xp'||d.type==='gold'))d.magnetized=true;}
  for(const drop of g.drops){
    if(drop.collected)continue;
    drop.bob+=dt*5;
    const dist=Math.hypot(drop.x-p.x,drop.y-p.y);
    if(drop.type==='magnet')continue;
    if(drop.type==='bloodstone'){if(dist<p.r+drop.r+5&&p.hp<p.maxHp){const healed=Math.min(p.maxHp-p.hp,p.maxHp*.2);p.hp+=healed;drop.collected=true;newParticle(p.x,p.y,'#91e8a0',12,4);if(g.floaters.length>=[20,40,65][renderQuality])g.floaters.shift();g.floaters.push({kind:'healed',x:p.x,y:p.y-p.r-30,amount:'+'+Math.round(healed)+' HP',life:1,maxLife:1});playBloodstoneCue();}continue;}
    if(drop.type==='hourglass'){if(dist<p.r+drop.r+5){drop.collected=true;g.hourglassUntil=g.time+10*(1+.02*(g.passives.relicDuration||0));playHourglassCue();newParticle(p.x,p.y,'#91dfff',12,4);}continue;}
    if(drop.type==='frenzy'){if(dist<p.r+drop.r+5){drop.collected=true;g.frenzyUntil=g.time+12*(1+.02*(g.passives.relicDuration||0));g.fireTimer=Math.min(g.fireTimer,effectiveAttackCooldown(g));playFrenzyCue();newParticle(p.x,p.y,'#ff7766',12,4);}continue;}
    if(drop.magnetized&&dist>1){const step=Math.min(dist,Math.max(520,dist*2.5)*dt);drop.x+=(p.x-drop.x)/dist*step;drop.y+=(p.y-drop.y)/dist*step;}
    else if(dist<g.pickupRange&&dist>1){drop.x+=(p.x-drop.x)/dist*Math.min(dist,280*dt);drop.y+=(p.y-drop.y)/dist*Math.min(dist,280*dt);}
    if((drop.magnetized?Math.hypot(drop.x-p.x,drop.y-p.y):dist)<p.r+drop.r+5||(!drop.magnetized&&familiarCollectsDrop(g.familiar,drop))){
      if(drop.type==='xp'){const gained=drop.value*(1+.01*g.passives.xp);g.xp+=gained;if(drop.magnetized){magnetXp+=gained;drop.collected=true;continue;}if(g.floaters.length>=[20,40,65][renderQuality])g.floaters.shift();g.floaters.push({kind:'xp',x:drop.originX??drop.x,y:drop.originY??drop.y-12,amount:'+'+(Math.round(gained*10)/10)+' XP',life:.85,maxLife:.85});playXpPickup();}
      else if(drop.type==='gold'){goldPickedUp+=drop.value;}
      drop.collected=true;if(!drop.magnetized)newParticle(drop.x,drop.y,drop.type==='xp'?'#e0bc79':'#ffd34f',4,3);
    }
  }
  if(magnetXp){g.magnetXpPending=(g.magnetXpPending||0)+magnetXp;if((g.magnetNoticeAt||0)<=g.time){g.magnetNoticeAt=g.time+.35;if(g.floaters.length>=[20,40,65][renderQuality])g.floaters.shift();g.floaters.push({kind:'xp',x:p.x,y:p.y-p.r-30,amount:'MAGNET +'+Math.round(g.magnetXpPending*10)/10+' XP',life:.85,maxLife:.85});g.magnetXpPending=0;}}
  if(goldPickedUp&&developerMode){g.gold+=goldPickedUp;g.runGold+=goldPickedUp;playXpPickup();}
  else if(goldPickedUp){const before=readProgress().gold;g.gold=addGold(goldPickedUp).gold;g.runGold+=Math.max(0,g.gold-before);playXpPickup();}
  g.drops=g.drops.filter(d=>!d.collected);
  // Chests stay where elites fell and grant a separate upgrade on contact.
  for(const chest of g.chests){
    chest.bob+=dt*4;
    if(Math.hypot(chest.x-p.x,chest.y-p.y)<p.r+chest.r+5){chest.collected=true;g.pendingChestUpgrades++;newParticle(chest.x,chest.y,'#ffd34f',15,5);}
  }
  g.chests=g.chests.filter(c=>!c.collected);
  let alive=0;for(const particle of g.particles){particle.x+=particle.vx*dt;particle.y+=particle.vy*dt;particle.life-=dt;particle.vx*=.97;particle.vy*=.97;if(particle.life>0)g.particles[alive++]=particle;}g.particles.length=alive;
  if(g.levelNotice)g.levelNotice.life=Math.max(0,g.levelNotice.life-dt);
  for(const f of g.floaters){f.y-=dt*27;f.life-=dt;}
  g.floaters=g.floaters.filter(f=>f.life>0);
  settleRunMastery(g);
  if(p.hp<=0){updateHud();endRun();return;}
  if(g.guardianArena?.defeated){
    const chest=g.megaChest;if(chest&&!chest.opened){if(!chest.opening&&Math.hypot(p.x-chest.x,p.y-chest.y)<p.r+chest.r+8){chest.opening=true;void openMegaChest(g,chest);}return;}
    g.completed=true;g.masteryPending+=250;settleRunMastery(g);
    if(!developerMode&&!ashenRealm)markThresholdCleared();
    updateHud();endRun();return;
  }
  if(g.portal&&Math.hypot(p.x-g.portal.x,p.y-g.portal.y)<32){
    enterMegaBossArena(g);setRealmAmbience(false);startGuardianAudio(ashenRealm?'archon':'warden');
    g.encounterNotice={title:ashenRealm?'THE LAST ARCHON':'THE IRON WARDEN',subtitle:ashenRealm?'DIVINE JUDGMENT':'WAIT FOR THE SHELL TO OPEN',until:g.time+5};
    g.spawnIntro=window.matchMedia('(prefers-reduced-motion: reduce)').matches?null:{t:0};
    if(g.spawnIntro){mode='entering';$('pauseBtn').disabled=true;}
    mouseMove.active=false;keys.clear();joystick.reset();
    lastMiniMap=-Infinity;updateHud();return;
  }
  if(g.xp>=g.xpRequired){g.xp-=g.xpRequired;g.level++;g.levelNotice={life:1.5};g.xpRequired=Math.ceil(8+g.level*5.5);const restored=Math.min(50+recoveryBonus(g.passives.heal),p.maxHp-p.hp);p.hp+=restored;newParticle(p.x,p.y,'#b7d4a2',8,3);const healingLabel=$('upgradeHealing');if(healingLabel)healingLabel.textContent=restored>0?`+${upgradeNumber(restored)} HP restored`:'Health already full';updateHud();playLevelUp();triggerUpgrade();}
  else if(g.pendingChestUpgrades>0){g.pendingChestUpgrades--;playLevelUp();triggerUpgrade('chest');}
  g.lastUiRefresh+=dt;
  if(g.lastUiRefresh>.09){g.lastUiRefresh=0;updateHud();}
}
let maxNoticeTimer;
function showMaxNotice(name){
 let el=document.getElementById('maxUpgradeNotice');
 if(!el){el=document.createElement('div');el.id='maxUpgradeNotice';el.setAttribute('role','status');el.style.cssText='position:fixed;right:12px;top:calc(env(safe-area-inset-top, 0px) + 76px);z-index:40;max-width:65vw;padding:7px 10px;background:#21151eee;border:1px solid #80523f;color:#edc28b;font:bold 11px/1.4 monospace;text-align:right;pointer-events:none;box-shadow:2px 2px #17151e';document.body.append(el);}
 el.textContent='✦ '+name+' · MAXED';el.hidden=false;clearTimeout(maxNoticeTimer);maxNoticeTimer=setTimeout(()=>{el.hidden=true;},3500);
}
function triggerUpgrade(source='level'){
  stormAudio?.stop();mode='upgrade';$('upgradeLevel').textContent=source==='chest'?'ELITE CHEST':`LEVEL ${game.level} REACHED`;
  if(source==='chest')$('upgradeHealing').textContent='Bonus power-up · no level required';
  const passiveStatus=$('upgradePassiveStatus');if(passiveStatus){const names=upgrades.filter(u=>game.runPassiveIds.has(u.id)).map(u=>u.name);passiveStatus.textContent='PASSIVES '+names.length+' / '+RUN_PASSIVE_LIMIT+(names.length?' · '+names.join(' · '):' · Choose up to three unique passives')+(names.length===RUN_PASSIVE_LIMIT?' · LOCKED IN':'')+' · Skills do not count';}
  const options=rollUpgrades(game);
  if(!options.length){mode='playing';showOnlyOverlay(null);lastFrame=performance.now();return;}
  const target=$('upgradeOptions');target.replaceChildren();
  for(const {upgrade,rarity} of options){
    const button=document.createElement('button');button.className=upgrade.ability?'upgrade-card skill-unlock':'upgrade-card rarity-'+rarity.name.toLowerCase();button.type='button';
    const tier=document.createElement('span');tier.className=upgrade.ability?'upgrade-skill-label':'upgrade-rarity';tier.textContent=upgrade.ability?'✦ NEW SKILL':rarity.name;
    const symbol=document.createElement('span');symbol.className='upgrade-symbol';symbol.textContent=upgrade.ability?(abilities.find(a=>a.id===upgrade.id)?.icon||upgrade.symbol):upgrade.symbol;
    const title=document.createElement('strong');title.textContent=upgrade.name;
    const detail=document.createElement('small');detail.textContent=upgrade.detail(rarity.mult,game);
    button.append(tier,symbol,title,detail);
    if(!upgrade.ability&&(isRunPassive(upgrade)?['Rare','Epic','Legendary'].includes(rarity.name):rarity.mult>=2)){for(let i=0;i<6;i++){const spark=document.createElement('i');spark.className='rarity-spark';spark.setAttribute('aria-hidden','true');spark.style.setProperty('--sx', (8+i*16)+'%');spark.style.setProperty('--delay',(-i*.37)+'s');button.append(spark);}}
    button.addEventListener('click',()=>{if(leavingRun||mode!=='upgrade')return;if(upgrade.ability&&(game.runAbilities.size>=RUN_ABILITY_LIMIT||game.runAbilities.has(upgrade.id)))return;if(!canSelectRunPassive(game,upgrade)||(upgrade.eligible&&!upgrade.eligible(game)))return;if(isRunPassive(upgrade)&&!game.runPassiveIds.has(upgrade.id))game.runPassiveBase.set(upgrade.id,upgrade.passiveValue?.(game));if(upgrade.abilityId&&!game.runSkillBase.has(upgrade.id))game.runSkillBase.set(upgrade.id,upgrade.passiveValue?.(game));upgrade.apply(game,rarity.mult);game.runBuildDirty=true;if(upgrade.ability)game.runAbilities.add(upgrade.id);else if(isRunPassive(upgrade))game.runPassiveIds.add(upgrade.id);if(!upgrade.ability&&!upgrade.unlockOnly&&upgrade.eligible&&!upgrade.eligible(game)){if(upgrade.id!=='haste')showMaxNotice(upgrade.name);}mode='playing';showOnlyOverlay(null);updateHud();lastFrame=performance.now();});
    target.append(button);
  }
  showOnlyOverlay('upgradeOverlay');
}
function setRunBuildOpen(open){
  const panel=$('runBuildPanel'),button=$('runBuildToggle');if(!panel||!button)return;
  panel.hidden=!open;button.setAttribute('aria-expanded',String(open));
}
const runBuildToggle=$('runBuildToggle');
runBuildToggle?.addEventListener('click',()=>setRunBuildOpen(runBuildToggle.getAttribute('aria-expanded')!=='true'));
$('runBuild')?.addEventListener('pointerdown',e=>e.stopPropagation());
$('runBuild')?.addEventListener('touchstart',e=>e.stopPropagation(),{passive:true});
function updateRunBuild(g){
  if(!g.runBuildDirty)return;
  g.runBuildDirty=false;
  const skillRows=$('runBuildSkills'),passiveRows=$('runBuildPassives'),permanentRows=$('runBuildPermanent');if(!skillRows||!passiveRows||!permanentRows)return;
  const makeRow=(name,value='')=>{
    const row=document.createElement('li'),label=document.createElement('span');label.textContent=name;row.append(label);
    if(value){const boost=document.createElement('strong');boost.textContent=value;row.append(boost);}return row;
  };
  skillRows.replaceChildren(...Array.from(g.runAbilities,id=>{
    const row=makeRow(upgrades.find(u=>u.ability&&u.id===id)?.name||id);
    const boosts=document.createElement('span');boosts.className='run-build-skill-boosts';
    for(const u of upgrades){
      if(u.abilityId!==id||!g.runSkillBase.has(u.id))continue;
      const base=g.runSkillBase.get(u.id),value=u.passiveValue?.(g);
      if(!Number.isFinite(base)||!Number.isFinite(value)||base<=0)continue;
      const pct=u.passiveKind==='frequency'?(value>0?100*(base/value-1):0):100*(value/base-1);
      const label=u.id==='raise_dead_count'?'Summons':u.buildStat||u.name;
      const boost=document.createElement('strong');
      boost.textContent=label+' '+(pct<0?'−':'+')+upgradeGain(Math.abs(pct))+'%';
      if(u.passiveKind==='count')boost.textContent+=' ('+value+')';
      boosts.append(boost);
    }
    if(boosts.childElementCount)row.append(boosts);
    return row;
  }));
  passiveRows.replaceChildren(...Array.from(g.runPassiveIds,id=>{
    const u=upgrades.find(u=>u.id===id),base=g.runPassiveBase.get(id),value=u?.passiveValue?.(g);
    let boost=u?.unlockOnly?'ACTIVE':'';
    if(Number.isFinite(base)&&Number.isFinite(value)){
      const pct=base>0?(u.passiveKind==='frequency'?100*(base/value-1):100*(value/base-1)):null;
      boost=u.passiveKind==='percent'||u.passiveKind==='frequency'?'+'+upgradeGain(Math.max(0,pct||0))+'%':'+'+upgradeGain(Math.max(0,value-base))+(u.passiveUnit||'')+(pct===null?'':' (+'+upgradeGain(Math.max(0,pct))+'%)');
    }
    return makeRow(u?.name||id,boost);
  }));
  if(!g.runAbilities.size)skillRows.append(makeRow('None yet'));
  if(!g.runPassiveIds.size)passiveRows.append(makeRow('None yet'));
  const permanent=g.permanentPassiveRows||[];
  permanentRows.replaceChildren(...(permanent.length?permanent.map(([name,value])=>makeRow(name,value)):[makeRow('None yet')]));
  $('runBuildSkillCount').textContent=g.runAbilities.size+' / '+RUN_ABILITY_LIMIT;
  $('runBuildPassiveCount').textContent=g.runPassiveIds.size+' / '+RUN_PASSIVE_LIMIT;
}
function updateHud(){
  if(!game)return;
  updateRunBuild(game);
  $('hudScore').textContent=String(scoreNow()).padStart(6,'0');
  $('hudKills').textContent=game.kills;
  if(getAccount())game.gold=readProgress().gold;
  if($('hudGold'))$('hudGold').textContent=game.gold.toLocaleString();
  const ashWeather=ashenRealm?ashStormPhase(game.time,game.ashenStormAt):null;
  $('hudTime').textContent=game.guardianArena?.boss.archon?timeLabel(game.time)+' · ARCHON SANCTUARY':ashenRealm?timeLabel(game.time)+' · W'+game.wave+' ∞'+(ashWeather.warning?' · STORM INCOMING':ashWeather.intensity>0?' · ASH STORM':''):game.guardianArena?timeLabel(game.time)+' · WARDEN CHAMBER':timeLabel(game.time)+' · W'+game.wave+(game.wave>15?' ∞':'/15')+(game.wave>=16?' · EXTREME':'')+(game.portal?' · WARDEN PORTAL OPEN':game.wave>=16?' · DEFEAT FINAL BOSS':'');
  $('healthBar').style.width=`${100*game.player.hp/game.player.maxHp}%`;
  $('hpText').textContent=`${Math.ceil(game.player.hp)} / ${game.player.maxHp}`;
  $('xpBar').style.width=`${clamp(100*game.xp/game.xpRequired,0,100)}%`;
  $('levelText').textContent=`LVL ${game.level}`;
  const minionCount=$('minionCount');if(minionCount){const visible=necromancer&&!!game.raiseDead;minionCount.hidden=!visible;if(visible){let active=0;for(const m of game.raiseDead.minions)if(m.hp>0)active++;const value=active+' / '+game.raiseDead.count,el=$('minionCountValue');if(el.textContent!==value)el.textContent=value;}}
  let hourglass=$('hourglassStatus');const slowRemaining=Math.max(0,(game.hourglassUntil||0)-game.time);if(!hourglass&&slowRemaining){hourglass=document.createElement('span');hourglass.id='hourglassStatus';hourglass.style.cssText='display:block;color:#91dfff;font:bold 11px monospace;text-align:center';$('levelText').insertAdjacentElement('afterend',hourglass);}if(hourglass){hourglass.style.display=slowRemaining?'block':'none';const label='TIME SLOW · '+Math.ceil(slowRemaining)+'s';if(hourglass.textContent!==label)hourglass.textContent=label;}
  let frenzy=$('frenzyStatus');const remaining=Math.max(0,(game.frenzyUntil||0)-game.time);if(!frenzy&&remaining){frenzy=document.createElement('span');frenzy.id='frenzyStatus';frenzy.style.cssText='display:block;color:#ff9b80;font:bold 11px monospace;text-align:center';$('levelText').insertAdjacentElement('afterend',frenzy);}if(frenzy){frenzy.style.display=remaining?'block':'none';const label='FRENZY · +75% SPEED · '+Math.ceil(remaining)+'s';if(frenzy.textContent!==label)frenzy.textContent=label;}
  const attackMaxed=game.attackCooldown<=RUN_LIMITS.attack,attackThrottled=game.performanceAttackFloor>RUN_LIMITS.attack&&game.performanceAttackFloor>game.attackCooldown/((game.frenzyUntil||0)>game.time?1.75:1);
  let attackCap=$('attackCapStatus');
  if(!attackCap&&(attackMaxed||attackThrottled)){attackCap=document.createElement('span');attackCap.id='attackCapStatus';attackCap.setAttribute('role','status');attackCap.style.cssText='display:block;color:#edc28b;font:bold 10px/1.3 monospace;text-align:center;letter-spacing:.3px';$('levelText').insertAdjacentElement('afterend',attackCap);}
  if(attackCap){const visible=attackMaxed||attackThrottled;attackCap.hidden=!visible;attackCap.style.display=visible?'block':'none';const label=attackThrottled?(attackMaxed?'ATTACK SPEED · MAX (FPS LIMITED)':'ATTACK SPEED · FPS LIMITED'):(game.frenzyUntil||0)>game.time?'ATTACK SPEED · OVERDRIVE':'ATTACK SPEED · MAX';if(visible&&attackCap.textContent!==label)attackCap.textContent=label;}
  if(attackMaxed&&!game.attackCapNotified){game.attackCapNotified=true;showMaxNotice('ATTACK SPEED LIMIT REACHED');}

  const boss=game.enemies.find(e=>e.boss||e.miniBoss);
  isVisible('bossTrack',Boolean(boss));
  if(boss){$('bossTrack').querySelector('.boss-label span').textContent=boss.bossName+(boss.saintEnraged||boss.bellEnraged?' · ENRAGED':'');const percent=100*boss.hp/boss.maxHp;$('bossBar').style.width=`${percent}%`;$('bossPercent').textContent=`${Math.ceil(percent)}%`;}
  const status=$('guardianStatus');
  if(status){status.hidden=!boss?.guardian;if(boss?.guardian){const label=(boss.archon?archonStatus(boss):guardianStatus(boss))+(boss.enraged?' · ENRAGED':'');if(status.textContent!==label)status.textContent=label;}}
  $('bossTrack').classList.toggle('guardian-sealed',Boolean(boss?.guardian&&boss.shellClosed));
}

function poly(cx,cy,r,sides,rotation=0){ctx.beginPath();for(let i=0;i<sides;i++){const a=i/sides*Math.PI*2+rotation;if(i===0)ctx.moveTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);else ctx.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);}ctx.closePath();}
let lastMiniMap=-Infinity;
function renderMiniMap(timestamp){
  if(!game||timestamp-lastMiniMap<[250,180,125][renderQuality])return;
  const canvas=$('miniMap');if(!canvas)return;
  const c=canvas.getContext('2d');if(!c)return;
  lastMiniMap=timestamp;
  const p=game.player,size=canvas.width,half=size/2,range=900,scale=half/range;
  const point=o=>[Math.round(half+(o.x-p.x)*scale),Math.round(half+(o.y-p.y)*scale)];
  c.fillStyle='#21151e';c.fillRect(0,0,size,size);
  c.strokeStyle='#39232d';c.lineWidth=1;
  const cell=400*scale;
  for(let x=((half-p.x*scale)%cell+cell)%cell;x<size;x+=cell){c.beginPath();c.moveTo(Math.round(x)+.5,0);c.lineTo(Math.round(x)+.5,size);c.stroke();}
  for(let y=((half-p.y*scale)%cell+cell)%cell;y<size;y+=cell){c.beginPath();c.moveTo(0,Math.round(y)+.5);c.lineTo(size,Math.round(y)+.5);c.stroke();}
  if(game.guardianArena){const S=GUARDIAN_HALF_SIZE, [x,y]=point({x:-S,y:-S});c.fillStyle='#39333a';c.fillRect(x,y,2*S*scale,2*S*scale);c.strokeStyle='#c4a071';c.strokeRect(x,y,2*S*scale,2*S*scale);}
  for(const o of game.guardianArena?[]:terrainNear(p.x,p.y,range,range,game.terrainSeed)){
    const [x,y]=point(o),r=Math.max(3,Math.round(o.r*scale));
    c.fillStyle='#4a302b';c.fillRect(x-r-2,y-r-2,r*2+4,r*2+4);
    c.fillStyle=o.geyser?'#db9850':o.lava?'#a34b32':'#68514b';c.fillRect(x-r,y-r,r*2,r*2);
    if(o.lava){c.fillStyle='#d17b43';c.fillRect(x-r+2,y-1,r*2-4,2);}
  }
  c.strokeStyle='#80523f';c.strokeRect(half-viewWidth*scale/2,half-viewHeight*scale/2,viewWidth*scale,viewHeight*scale);
  for(const d of game.drops){if(d.collected||itemGuideStyles[d.type])continue;const [x,y]=point(d);if(x<0||x>=size||y<0||y>=size)continue;c.fillStyle=d.type==='gold'?'#d6ac4d':'#769a91';c.fillRect(x,y,d.type==='gold'?2:1,d.type==='gold'?2:1);}
  for(const chest of game.chests){const [x,y]=point(chest);if(x<0||x>=size||y<0||y>=size)continue;c.fillStyle='#ffce51';c.fillRect(x-2,y-2,5,5);c.strokeStyle='#a83d31';c.strokeRect(x-2,y-2,5,5);}
  for(const e of game.enemies){if(e.hp<=0||e.airborne)continue;const [x,y]=point(e);if(x<0||x>=size||y<0||y>=size)continue;c.fillStyle=e.boss?'#ffd083':e.elite?'#e59b62':e.kind==='frost'?'#7edfff':'#b94b50';const n=e.boss?6:e.elite?4:2;c.fillRect(x-Math.floor(n/2),y-Math.floor(n/2),n,n);if(e.boss){c.strokeStyle='#ffd083';c.strokeRect(x-5,y-5,10,10);}}
  if(game.portal){let [x,y]=point(game.portal);const factor=Math.min(1,(half-8)/Math.max(1,Math.abs(x-half),Math.abs(y-half)));x=half+(x-half)*factor;y=half+(y-half)*factor;c.fillStyle=ashenRealm?'#ffd05a':'#77cfff';c.fillRect(Math.round(x)-3,Math.round(y)-3,7,7);c.fillStyle=ashenRealm?'#805315':'#174d86';c.fillRect(Math.round(x)-1,Math.round(y)-1,3,3);}
  // Special loot is drawn above enemy dots; distant loot stays on the map edge.
  for(const d of game.drops){
    const style=itemGuideStyles[d.type];if(!style||d.collected)continue;
    let [x,y]=point(d);const factor=Math.min(1,(half-8)/Math.max(1,Math.abs(x-half),Math.abs(y-half)));
    x=Math.round(half+(x-half)*factor);y=Math.round(half+(y-half)*factor);
    c.beginPath();c.moveTo(x,y-5);c.lineTo(x+5,y);c.lineTo(x,y+5);c.lineTo(x-5,y);c.closePath();
    c.fillStyle=style[1];c.strokeStyle='#21151e';c.lineWidth=2;c.stroke();c.fill();
    c.fillStyle='#fff0cf';c.fillRect(x-1,y-1,2,2);
  }
  c.save();c.translate(half,half);c.rotate(p.turn);c.fillStyle='#f2e1b5';c.beginPath();c.moveTo(6,0);c.lineTo(-4,-4);c.lineTo(-2,0);c.lineTo(-4,4);c.closePath();c.fill();c.restore();
  c.fillStyle='#edc28b';c.font='bold 9px monospace';c.textAlign='center';c.fillText('N',half,10);
}
// Small pre-rendered sprites replace per-projectile canvas paths and shadow work.
const effectSprites=new Map();
function effectSprite(key,size,paint){
  if(effectSprites.has(key))return effectSprites.get(key);
  let surface=null;
  try{surface=typeof OffscreenCanvas==='function'?new OffscreenCanvas(size,size):document.createElement('canvas');surface.width=size;surface.height=size;const c=surface.getContext('2d');if(!c)surface=null;else{c.translate(size/2,size/2);paint(c);}}catch{surface=null;}
  effectSprites.set(key,surface);return surface;
}
function playBloodstoneCue(){
 const ctx=combatAudio;if(!ctx||ctx.state!=='running')return;
 const t=ctx.currentTime,out=ctx.createGain();out.gain.value=.075;out.connect(effectOutput(ctx));
 for(const [delay,hz] of [[0,261.63],[.09,329.63],[.18,392],[.27,523.25]]){
  const o=ctx.createOscillator(),v=ctx.createGain(),at=t+delay;o.type='sine';o.frequency.value=hz;v.gain.setValueAtTime(.001,at);v.gain.exponentialRampToValueAtTime(.32,at+.045);v.gain.exponentialRampToValueAtTime(.001,at+.42);o.connect(v);v.connect(out);o.start(at);o.stop(at+.43);
 }
}
function playHourglassCue(){
 const ctx=combatAudio;if(!ctx||ctx.state!=='running')return;
 const t=ctx.currentTime,out=ctx.createGain();out.gain.value=.065;out.connect(effectOutput(ctx));trackItemBuffAudio(out,.94);
 for(const [delay,hz] of [[0,880],[.12,660],[.28,440],[.48,220]]){const at=t+delay,o=ctx.createOscillator(),v=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(hz,at);o.frequency.exponentialRampToValueAtTime(hz*.75,at+.4);v.gain.setValueAtTime(.001,at);v.gain.exponentialRampToValueAtTime(.45,at+.02);v.gain.exponentialRampToValueAtTime(.001,at+.45);o.connect(v);v.connect(out);o.start(at);o.stop(at+.46);}
}
function playFrenzyCue(){
 const ctx=combatAudio;if(!ctx||ctx.state!=='running')return;
 const t=ctx.currentTime,d=.85,out=ctx.createGain(),filter=ctx.createBiquadFilter();
 out.gain.setValueAtTime(.001,t);out.gain.exponentialRampToValueAtTime(.085,t+.68);out.gain.exponentialRampToValueAtTime(.001,t+d);
 filter.type='lowpass';filter.frequency.setValueAtTime(240,t);filter.frequency.exponentialRampToValueAtTime(3400,t+.7);filter.Q.value=.8;filter.connect(out);out.connect(effectOutput(ctx));trackItemBuffAudio(out,d);
 for(const ratio of [1,1.5,2]){const o=ctx.createOscillator(),v=ctx.createGain();o.type=ratio===1?'sawtooth':'triangle';o.frequency.setValueAtTime(65*ratio,t);o.frequency.exponentialRampToValueAtTime(620*ratio,t+.72);v.gain.value=.28;o.connect(v);v.connect(filter);o.start(t);o.stop(t+d);}
 const pulse=ctx.createOscillator(),depth=ctx.createGain();pulse.frequency.setValueAtTime(5,t);pulse.frequency.exponentialRampToValueAtTime(35,t+.72);depth.gain.value=120;pulse.connect(depth);depth.connect(filter.frequency);pulse.start(t);pulse.stop(t+d);
}
function playMagnetCue(){
 const ctx=combatAudio;if(!ctx||ctx.state!=='running')return;
 const t=ctx.currentTime,out=ctx.createGain();out.gain.setValueAtTime(.001,t);out.gain.exponentialRampToValueAtTime(.07,t+.12);out.gain.exponentialRampToValueAtTime(.001,t+.65);out.connect(effectOutput(ctx));
 for(const ratio of [1,1.5,2]){const o=ctx.createOscillator();o.type='sine';o.frequency.setValueAtTime(120*ratio,t);o.frequency.exponentialRampToValueAtTime(660*ratio,t+.32);o.frequency.setValueAtTime(660*ratio,t+.32);o.connect(out);o.start(t);o.stop(t+.65);}
}
function lootSprite(kind){
  return effectSprite('loot:'+kind,36,c=>{
    c.shadowBlur=6;c.shadowColor=kind==='xp'?'#ca9950':'#ffc83c';
    if(kind==='hourglass'){c.shadowColor='#8bdfff';c.shadowBlur=7;c.fillStyle='#6b4c32';c.fillRect(-10,-13,20,4);c.fillRect(-10,9,20,4);c.shadowBlur=0;c.fillStyle='#416b83';c.beginPath();c.moveTo(-8,-9);c.lineTo(8,-9);c.lineTo(2,0);c.lineTo(8,9);c.lineTo(-8,9);c.lineTo(-2,0);c.closePath();c.fill();c.fillStyle='#c5edff';c.fillRect(-7,-8,14,2);c.fillRect(-5,6,10,3);c.fillRect(-1,-3,2,9);c.fillStyle='#e8c17a';c.fillRect(-10,-13,20,2);c.fillRect(-10,11,20,2);}
    else if(kind==='bloodstone'){c.shadowColor='#ff4658';c.shadowBlur=7;c.fillStyle='#6b172d';c.beginPath();c.moveTo(0,-13);c.lineTo(11,-5);c.lineTo(8,8);c.lineTo(0,13);c.lineTo(-9,7);c.lineTo(-11,-5);c.closePath();c.fill();c.shadowBlur=0;c.fillStyle='#d94b60';c.beginPath();c.moveTo(0,-10);c.lineTo(7,-4);c.lineTo(4,7);c.lineTo(-6,3);c.lineTo(-7,-4);c.closePath();c.fill();c.fillStyle='#ffd1d0';c.fillRect(-2,-6,4,12);c.fillRect(-6,-2,12,4);}
    else if(kind==='frenzy'){c.shadowColor='#ff513c';c.shadowBlur=7;c.fillStyle='#56212a';c.fillRect(-10,-12,20,24);c.shadowBlur=0;c.fillStyle='#ad4544';c.fillRect(-8,-10,16,20);c.fillStyle='#ffe0a0';c.beginPath();c.moveTo(2,-10);c.lineTo(-6,2);c.lineTo(0,2);c.lineTo(-3,10);c.lineTo(7,-3);c.lineTo(1,-3);c.closePath();c.fill();}
    else if(kind==='magnet'){c.shadowColor='#ffdc80';c.shadowBlur=7;c.strokeStyle='#17151e';c.lineWidth=9;c.beginPath();c.moveTo(-9,-10);c.lineTo(-9,2);c.arc(0,2,9,Math.PI,0,true);c.lineTo(9,-10);c.stroke();c.shadowBlur=0;c.strokeStyle='#77717e';c.lineWidth=6;c.stroke();c.fillStyle='#e9b94d';c.fillRect(-12,-12,6,8);c.fillRect(6,-12,6,8);c.fillStyle='#fff1b3';c.fillRect(-11,-12,4,2);c.fillRect(7,-12,4,2);}
    else if(kind==='xp'){c.fillStyle='#cba56f';c.beginPath();c.moveTo(0,-9);c.lineTo(6,0);c.lineTo(0,9);c.lineTo(-6,0);c.fill();c.shadowBlur=0;c.fillStyle='#f6deb0';c.fillRect(-1,-4,2,7);}
    else{c.fillStyle='#8d541d';c.fillRect(-6,-7,12,14);c.shadowBlur=0;c.fillStyle='#ffd34f';c.fillRect(-4,-6,8,12);c.fillStyle='#fff1a0';c.fillRect(-3,-4,2,7);c.fillStyle='#b77a24';c.fillRect(2,-3,2,7);}
  });
}
// One cached pixel sprite; the layered glow does not require per-arrow shadows or particles.
function paintSunshot(c){
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  rect(-24,-2,17,4,'#306e42');rect(-21,-6,23,12,'#75bc5738');
  rect(-18,-4,25,8,'#97dd6f55');rect(-23,-1,33,2,'#91db76');
  rect(-16,-2,26,4,'#e6bc52');rect(-12,-1,22,2,'#fff4bd');
  rect(-19,-5,5,3,'#73c968');rect(-19,2,5,3,'#73c968');
  rect(2,-6,7,12,'#dbaa46');rect(9,-4,6,8,'#f8d56a');rect(15,-2,6,4,'#f8d56a');
  rect(4,-3,8,6,'#fff5c3');rect(12,-2,6,4,'#fffde7');
  rect(-12,-9,3,2,'#b4f39a');rect(-7,7,3,2,'#e7ffab');
}
function projectileSprite(kind){
  return effectSprite('projectile:'+kind,48,c=>{
    const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    if(kind==='arrow'){rect(-19,-1,19,2,'#b58b55');rect(-4,-2,6,4,'#f0dfbb');rect(-19,-3,5,6,'#75895b');}
    else if(kind==='sunshot')paintSunshot(c);
    else if(kind==='void_basic'){rect(-21,-3,21,6,'#472369');rect(-19,-1,19,2,'#b36af5');rect(-4,-2,6,4,'#e9baff');rect(-19,-3,5,6,'#8751c8');rect(-2,-1,4,2,'#f5ddff');}
    else if(kind==='arcane'||kind==='arcane_echo'){
      const echo=kind==='arcane_echo',r=echo?10:7;
      rect(-23,-1,18,2,'#285ba0');rect(-18,-3,17,6,'#377ed5');rect(-13,-1,11,2,'#a7e0ff');
      if(echo){rect(-22,-6,13,2,'#4788ee');rect(-19,5,12,2,'#609eff');rect(-14,-9,4,3,'#a2dfff');rect(-16,8,3,2,'#d8f4ff');}
      rect(-r,-r+3,r*2,r*2-6,'#285ba0');rect(-r+3,-r,r*2-6,r*2,'#285ba0');
      rect(-r+2,-r+2,r*2-4,r*2-4,'#78bfff');rect(-r+4,-r+4,r*2-8,r*2-8,'#effaff');rect(1,-2,r-2,4,'#ffffff');
    }
    else if(kind==='ember_spit'){rect(-15,-2,12,4,'#933b24');rect(-8,-7,14,14,'#c44c29');rect(-5,-5,9,10,'#ff9c43');rect(-2,-3,5,6,'#ffe8ae');}
    else if(kind==='frost'){rect(-19,-2,12,4,'#387baf');rect(-12,-5,15,10,'#235676');rect(-8,-7,10,14,'#5dbedb');rect(2,-5,5,10,'#9df1ff');rect(7,-3,4,6,'#d9faff');rect(-7,-3,11,5,'#c6f8ff');rect(-9,4,7,2,'#3c8fbd');}
    else if(kind==='bomb'){rect(-12,-18,24,36,'#51233b');rect(-18,-12,36,24,'#51233b');rect(-11,-15,22,30,'#b43f53');rect(-15,-11,30,22,'#b43f53');rect(-9,-12,18,24,'#f17956');rect(-12,-8,24,16,'#f17956');rect(-6,-8,12,16,'#ffd18a');rect(-3,-4,6,8,'#fff1bb');}
    else{c.shadowBlur=6;c.shadowColor='#f5dba6';c.strokeStyle='#efcc91';c.lineWidth=3.5;c.lineCap='round';c.beginPath();c.moveTo(0,0);c.lineTo(-13,0);c.stroke();c.fillStyle='#fff4cf';c.beginPath();c.arc(0,0,4,0,Math.PI*2);c.fill();}
  });
}
// Draw the navigation marker in screen space so camera shake and world effects cannot obscure it.
function drawPortalGuide(ctx,g,w,h){
  const q=g.portal;if(!q)return;
  const dx=q.x-g.player.x,dy=q.y-g.player.y,dist=Math.hypot(dx,dy);
  if(dist<32)return;
  const urgent=g.wave>=16,offscreen=Math.abs(dx)>w/2-45||Math.abs(dy)>h/2-45;
  if(!urgent&&!offscreen)return;
  const ux=dx/dist,uy=dy/dist;
  const radius=urgent?Math.min(110,w*.28,h*.24,Math.max(48,dist-24)):dist;
  const rx=Math.max(20,w/2-60),ry=Math.max(20,h/2-90),f=Math.min(radius,rx/Math.max(.001,Math.abs(ux)),ry/Math.max(.001,Math.abs(uy)));
  const x=w/2+ux*f,y=h/2+uy*f;
  ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(dy,dx));
  ctx.beginPath();ctx.moveTo(17,0);ctx.lineTo(-10,-12);ctx.lineTo(-5,0);ctx.lineTo(-10,12);ctx.closePath();
  ctx.fillStyle=ashenRealm?'#ffd05a':urgent?'#ffd18a':'#c4a1ff';ctx.strokeStyle='#241537';ctx.lineWidth=4;ctx.stroke();ctx.fill();ctx.restore();
  ctx.save();ctx.font='bold 11px monospace';ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='#21151e';ctx.fillStyle=ashenRealm?'#ffe5a0':urgent?'#ffd18a':'#e1caff';
  const label=ashenRealm?(urgent?'ARCHON PORTAL':'ARCHON'):(urgent?'WARDEN PORTAL':'WARDEN');
  ctx.strokeText(label,x,y+25);ctx.fillText(label,x,y+25);ctx.restore();
}
// The living boss is picked up during the existing enemy draw pass, before culling.
// Use the collision body, not attack telegraphs or the minimap range, for visibility.
function bossGuidePosition(boss,p,w,h){
  if(!boss||boss.dead||boss.hp<=0||boss.airborne)return null;
  const dx=boss.x-p.x,dy=boss.y-p.y;
  const beyondX=Math.max(0,Math.abs(dx)-w/2),beyondY=Math.max(0,Math.abs(dy)-h/2);
  if(beyondX*beyondX+beyondY*beyondY<=boss.r*boss.r)return null;
  // Reserve room for the HUD, minimap, and mobile controls without DOM reads.
  const side=Math.min(44,w*.25);
  const top=Math.min(h*.4,w>1000?248:w>650?172:158);
  const bottom=Math.min(h*.35,w<=650?176:94);
  const fx=dx===0?Infinity:(w/2-side)/Math.abs(dx);
  const fy=dy===0?Infinity:(h/2-(dy<0?top:bottom))/Math.abs(dy);
  const f=Math.min(fx,fy);
  return {x:w/2+dx*f,y:h/2+dy*f,angle:Math.atan2(dy,dx)};
}
const itemGuideStyles={hourglass:['HOURGLASS','#91dfff'],magnet:['MAGNET','#ffd36b'],frenzy:['FRENZY RUNE','#ff927e'],bloodstone:['BLOODSTONE','#a8e6a0']};
function drawItemGuides(ctx,g,p,w,h){
 const markers=[];
 for(const d of g.drops){
  const style=itemGuideStyles[d.type];if(!style||d.collected)continue;
  const m=bossGuidePosition({x:d.x,y:d.y,r:d.r||12,hp:1},p,w,h);if(!m)continue;
  const distance=(d.x-p.x)**2+(d.y-p.y)**2;
  const overlap=markers.findIndex(n=>Math.abs(n.x-m.x)<95&&Math.abs(n.y-m.y)<42);
  if(overlap>=0){const n=markers[overlap];if(distance<n.distance)markers[overlap]={...m,style,distance,count:n.count+1};else n.count++;}else markers.push({...m,style,distance,count:1});
 }
 for(const m of markers){
  const [label,color]=m.style;ctx.save();ctx.translate(m.x,m.y);ctx.rotate(m.angle);
  ctx.beginPath();ctx.moveTo(13,0);ctx.lineTo(-9,-9);ctx.lineTo(-4,0);ctx.lineTo(-9,9);ctx.closePath();ctx.lineJoin='round';ctx.lineWidth=3;ctx.strokeStyle='#21151e';ctx.fillStyle=color;ctx.stroke();ctx.fill();ctx.restore();
  ctx.save();ctx.font='bold 10px monospace';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#21151e';ctx.fillStyle=color;const name=label+(m.count>1?' +'+(m.count-1):'');const x=Math.max(55,Math.min(w-55,m.x));ctx.strokeText(name,x,m.y+22);ctx.fillText(name,x,m.y+22);ctx.restore();
 }
}
function drawBossGuide(ctx,boss,p,w,h){
  const marker=bossGuidePosition(boss,p,w,h);
  if(!marker)return;
  const {x,y,angle}=marker;
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  ctx.beginPath();ctx.moveTo(17,0);ctx.lineTo(-12,-12);ctx.lineTo(-5,0);ctx.lineTo(-12,12);ctx.closePath();
  ctx.lineJoin='round';ctx.lineWidth=4;ctx.strokeStyle='#21151e';ctx.fillStyle='#ff7777';ctx.stroke();ctx.fill();
  ctx.restore();
  ctx.save();ctx.font='bold 11px monospace';ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='#21151e';ctx.fillStyle='#ffc0b0';
  ctx.strokeText('BOSS',x,y+26);ctx.fillText('BOSS',x,y+26);ctx.restore();
}
const SPAWN_FALL=.56,SPAWN_DURATION=.98;
function drawSpawnArrival(ctx,g,time,h){
  const p=g.player,t=g.spawnIntro.t,fall=Math.min(1,t/SPAWN_FALL),impact=Math.max(0,t-SPAWN_FALL);
  const height=(h*.5+85)*(1-fall*fall);
  const drawHero=necromancer?drawNecromancer:sorcerer?drawSorcerer:ranger?drawRanger:drawWarrior;
  ctx.save();ctx.translate(p.x,p.y);
  if(t<SPAWN_FALL){
    ctx.globalAlpha=.24+fall*.38;ctx.fillStyle='#080609';ctx.beginPath();ctx.ellipse(0,9,8+fall*7,3+fall*3,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
  }else{
    const q=Math.min(1,impact/(SPAWN_DURATION-SPAWN_FALL)),r=13+q*46;
    ctx.globalAlpha=(1-q)*.65;ctx.strokeStyle='#cfae85';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,8,r,r*.36,0,0,Math.PI*2);ctx.stroke();
    ctx.fillStyle='#aa8062';
    const count=renderQuality===0?8:14;
    for(let i=0;i<count;i++){const a=i*Math.PI*2/count,travel=r*(.7+(i%3)*.15);ctx.fillRect(Math.round(Math.cos(a)*travel),Math.round(8+Math.sin(a)*travel*.4-Math.sin(q*Math.PI)*(8+i%4*3)),3,3);}
    ctx.globalAlpha=1;
  }
  const squash=t>=SPAWN_FALL?Math.max(0,1-impact/.18)*.2:0;
  ctx.translate(0,-height+8);ctx.scale(1+squash*.65,1-squash);ctx.translate(-p.x,-p.y-8);
  drawHero(ctx,p,g,warriorImage,time);ctx.restore();
}
function drawPlayerBuffAuras(ctx,g){
 const slowRemaining=(g.hourglassUntil||0)-g.time;
 if(slowRemaining>0){const p=g.player,t=g.time;ctx.save();ctx.translate(p.x,p.y+5);ctx.scale(1,.43);ctx.globalAlpha=Math.min(1,slowRemaining/.5)*.75;ctx.strokeStyle='#91dfff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,34,0,Math.PI*2);ctx.stroke();for(let i=0;i<8;i++){const a=i*Math.PI/4-t*.7;ctx.fillStyle='#c6efff';ctx.fillRect(Math.cos(a)*34-2,Math.sin(a)*34-2,4,4);}ctx.restore();}
 const remaining=(g.frenzyUntil||0)-g.time;if(remaining<=0)return;
 const p=g.player,t=g.time,fade=Math.min(1,remaining/.5),pulse=.85+.15*Math.sin(t*9);
 const sprite=effectSprite('buff:frenzy',80,c=>{
  c.scale(1,.43);const glow=c.createRadialGradient(0,0,3,0,0,36);
  glow.addColorStop(0,'rgba(255,90,42,.08)');glow.addColorStop(.55,'rgba(255,70,30,.20)');glow.addColorStop(.76,'rgba(255,125,55,.65)');glow.addColorStop(.86,'rgba(255,190,90,.8)');glow.addColorStop(1,'rgba(255,60,20,0)');
  c.fillStyle=glow;c.fillRect(-36,-36,72,72);
 });
 ctx.save();ctx.translate(p.x,p.y+5);ctx.globalAlpha=fade*pulse;
 if(sprite)ctx.drawImage(sprite,-40,-40);
 for(let i=0;i<6;i++){const a=t*4+i*Math.PI/3,x=Math.cos(a)*26,y=Math.sin(a)*11;ctx.fillStyle=i%2?'#ff7042':'#ffd18a';ctx.fillRect(Math.round(x)-1,Math.round(y)-1,3,2);}
 ctx.restore();
}
function renderGame(timestamp){
  resizeCanvas();ctx.imageSmoothingEnabled=false;
  const w=viewWidth,h=viewHeight;
  const cx=w/2,cy=h/2;
  const player=game?.player||{x:0,y:0};
  const time=timestamp/1000;
  if(game?.guardianArena?.boss.archon)drawArchonFloor(ctx,{w,h},player);else if(game?.guardianArena)drawGuardianFloor(ctx,{w,h},player);else if(ashenRealm)drawAshenBackdrop(ctx,{w,h},player,time,game?.terrainSeed||0,renderQuality);else drawArenaBackdrop(ctx,{w,h},player,time,game?.terrainSeed||0,renderQuality);
  if(!game)return;
  ctx.save();
  const introImpact=game.spawnIntro?game.spawnIntro.t-SPAWN_FALL:-1;
  const shake=game.screenShake+(introImpact>=0?Math.max(0,1-introImpact/.16)*3:0);
  if(shake>0)ctx.translate(random(-shake,shake),random(-shake,shake));
  ctx.translate(cx-player.x,cy-player.y);
  const minX=player.x-w/2-60,maxX=player.x+w/2+60,minY=player.y-h/2-60,maxY=player.y+h/2+60;
  const effectBounds={minX,maxX,minY,maxY};
  const ice=game.encounter?.ice;
  if(ice&&ice.x+ice.r>=minX&&ice.x-ice.r<=maxX&&ice.y+ice.r>=minY&&ice.y-ice.r<=maxY){
    ctx.save();ctx.translate(ice.x,ice.y);
    ctx.globalAlpha=Math.min(1,game.encounter.remaining*2);
    ctx.beginPath();ctx.arc(0,0,ice.r,0,Math.PI*2);ctx.fillStyle='rgba(48,121,170,.48)';ctx.fill();ctx.strokeStyle='#9cdded';ctx.lineWidth=3;ctx.stroke();ctx.clip();
    const iceStep=[24,16,12][renderQuality];
    for(let y=Math.max(-ice.r,Math.floor((minY-ice.y)/iceStep)*iceStep);y<Math.min(ice.r,maxY-ice.y);y+=iceStep)for(let x=Math.max(-ice.r,Math.floor((minX-ice.x)/iceStep)*iceStep);x<Math.min(ice.r,maxX-ice.x);x+=iceStep){
      const k=Math.abs(Math.sin(x*12.9898+y*78.233)*43758.5453)%1;
      if(k<.24){ctx.fillStyle=k<.08?'#b5e7f0':'#609bb9';ctx.globalAlpha=.35;ctx.fillRect(x,y,4,4);}
    }
    ctx.globalAlpha=.75;ctx.strokeStyle='#b8e5f1';ctx.lineWidth=2;
    for(let i=0;i<9;i++){const a=i*Math.PI*2/9;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(a)*ice.r*.38,Math.sin(a)*ice.r*.38);ctx.lineTo(Math.cos(a+.12)*ice.r*.65,Math.sin(a+.12)*ice.r*.65);ctx.lineTo(Math.cos(a-.08)*ice.r,Math.sin(a-.08)*ice.r);ctx.stroke();}
    ctx.restore();
  }
  if(game.guardianArena){
    ctx.save();const S=GUARDIAN_HALF_SIZE;ctx.beginPath();ctx.rect(-S,-S,S*2,S*2);ctx.clip();
    if(game.guardianArena.boss.archon)drawArchonTelegraphs(ctx,game.guardianArena.boss);else drawGuardianTelegraphs(ctx,game.guardianArena.boss,player);ctx.restore();
  }else if(ashenRealm){drawAshenHazards(ctx,game,w,h,renderQuality);drawAshenTrails(ctx,game,w,h);drawSaintHazards(ctx,game,w,h);drawExpansionHazards(ctx,game,w,h);}else{drawMagma(ctx,game);drawMeteorGround(ctx,game);}
  drawGraveMist(ctx,game.player,game.graveMist);
  const graspField=game.grasp?.cast,graspVisible=graspField&&graspField.x+graspField.r+70>=minX&&graspField.x-graspField.r-70<=maxX&&graspField.y+graspField.r+70>=minY&&graspField.y-graspField.r-70<=maxY;
  if(graspVisible)drawGraspGround(ctx,graspField);
  drawRifts(ctx,game,effectBounds);
  for(const hole of game.voidHoles){if(hole.x+hole.r<minX||hole.x-hole.r>maxX||hole.y+hole.r<minY||hole.y-hole.r>maxY)continue;drawBlackHole(ctx,hole.x,hole.y,hole.r,hole.t,hole.duration,renderQuality);}
  for(const e of game.enemies){
    if(game.wave>10||e.hp<=0||e.chargePhase!=='windup')continue;
    const q=e.chargeProgress, length=e.chargeLength;
    ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.chargeAngle);
    ctx.fillStyle='rgba(190,20,35,.19)';ctx.fillRect(0,-e.r,length,e.r*2);
    ctx.fillStyle='rgba(255,45,55,'+(.25+.45*q)+')';ctx.fillRect(0,-e.r,length*q*q,e.r*2);
    ctx.strokeStyle='#f34b4b';ctx.lineWidth=2;ctx.strokeRect(0,-e.r,length,e.r*2);
    ctx.restore();
  }
  for(const drop of game.drops){
    if(drop.x<minX||drop.x>maxX||drop.y<minY||drop.y>maxY)continue;
    const yy=drop.y+Math.sin(drop.bob)*3;
    const sprite=lootSprite(drop.type);if(sprite){ctx.drawImage(sprite,Math.round(drop.x)-18,Math.round(yy)-18);continue;}
    ctx.save();
    if(drop.type==='xp'){
      ctx.fillStyle='#cba56f';ctx.beginPath();ctx.moveTo(drop.x,yy-9);ctx.lineTo(drop.x+6,yy);ctx.lineTo(drop.x,yy+9);ctx.lineTo(drop.x-6,yy);ctx.fill();
      ctx.fillStyle='#f6deb0';ctx.fillRect(drop.x-1,yy-4,2,7);
    }else{ctx.fillStyle='#8d541d';ctx.fillRect(drop.x-6,yy-7,12,14);ctx.fillStyle='#ffd34f';ctx.fillRect(drop.x-4,yy-6,8,12);ctx.fillStyle='#fff1a0';ctx.fillRect(drop.x-3,yy-4,2,7);ctx.fillStyle='#b77a24';ctx.fillRect(drop.x+2,yy-3,2,7);}
    ctx.restore();
  }
  for(const chest of game.chests){
    if(chest.x<minX||chest.x>maxX||chest.y<minY||chest.y>maxY)continue;
    ctx.save();ctx.translate(Math.round(chest.x),Math.round(chest.y));
    ctx.globalAlpha=.45+.3*Math.sin(chest.bob);ctx.fillStyle='#ffd34f';ctx.fillRect(-1,-38,2,28);ctx.globalAlpha=1;
    ctx.fillStyle='#21151e';ctx.fillRect(-15,-11,30,22);ctx.fillStyle='#84382a';ctx.fillRect(-13,-9,26,18);
    ctx.fillStyle='#bb6840';ctx.fillRect(-11,-7,22,6);ctx.fillStyle='#f0b749';ctx.fillRect(-13,-2,26,3);ctx.fillRect(-10,-9,3,18);ctx.fillRect(7,-9,3,18);
    ctx.fillStyle='#ffdf72';ctx.fillRect(-3,-3,6,7);ctx.fillStyle='#59321e';ctx.fillRect(-1,0,2,2);ctx.restore();
  }
  for(const f of game.arcaneEchoBursts||[]){if(f.x>=minX-f.r&&f.x<=maxX+f.r&&f.y>=minY-f.r&&f.y<=maxY+f.r)drawArcaneEchoBurst(ctx,f);}
  for(const bullet of game.bullets){
    if(bullet.x<minX||bullet.x>maxX||bullet.y<minY||bullet.y>maxY)continue;
    if(bullet.fireShot){drawFireball(ctx,bullet,time);continue;}
    if(necromancer&&!bullet.fireShot&&!bullet.voidShot){drawGhostBolt(ctx,bullet);continue;}
    if(bullet.voidShot){drawVoidArrow(ctx,bullet.x,bullet.y,bullet.angle,game.time,renderQuality);continue;}
    const sprite=projectileSprite(sorcerer?(bullet.arcaneEcho&&!bullet.echoSpent?'arcane_echo':'arcane'):bullet.sunshot?'sunshot':'arrow');if(sprite&&ranged){ctx.save();ctx.translate(bullet.x,bullet.y);ctx.rotate(bullet.angle??Math.atan2(bullet.vy,bullet.vx));ctx.drawImage(sprite,-24,-24);ctx.restore();continue;}
    if(sorcerer){ctx.save();ctx.translate(bullet.x,bullet.y);ctx.fillStyle='#285ba0';ctx.fillRect(-8,-8,16,16);ctx.fillStyle='#78bfff';ctx.fillRect(-5,-5,10,10);ctx.fillStyle='#effaff';ctx.fillRect(-2,-3,4,6);ctx.restore();continue;}
    if(ranger){ctx.save();ctx.translate(bullet.x,bullet.y);ctx.rotate(Math.atan2(bullet.vy,bullet.vx));if(bullet.sunshot){paintSunshot(ctx);ctx.restore();continue;}ctx.fillStyle='#b58b55';ctx.fillRect(-19,-1,19,2);ctx.fillStyle='#f0dfbb';ctx.fillRect(-4,-2,6,4);ctx.fillStyle='#75895b';ctx.fillRect(-19,-3,5,6);ctx.restore();continue;}
    ctx.save();ctx.shadowBlur=renderQuality===2?8:0;ctx.shadowColor='#b17e4a';ctx.strokeStyle='#b99b70';ctx.lineWidth=4;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(bullet.x,bullet.y);ctx.lineTo(bullet.x-bullet.vx*.027,bullet.y-bullet.vy*.027);ctx.stroke();
    ctx.fillStyle='#f1dbc0';ctx.beginPath();ctx.arc(bullet.x,bullet.y,3.5,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  drawKnockbackGround(ctx,game.knockback?.burst,renderQuality);
  for(const z of game.rainZones||[])if(rainVisible(z,game))drawArrowRainGround(ctx,z,renderQuality);
  // Danger indicators are readable even over complex ground textures.
  for(const e of game.enemies){
    if(e.x<minX-600||e.x>maxX+600||e.y<minY-600||e.y>maxY+600)continue;
    if(isAshenEnemy(e.kind)&&(e.kind==='fallen_seraph'||e.miniBoss||Math.abs(e.x-player.x)<w/2+230&&Math.abs(e.y-player.y)<h/2+230))drawAshenTelegraph(ctx,e);
    if(e.slamWindup>0){
      ctx.save();ctx.strokeStyle='rgba(241,100,65,'+(.5+.45*Math.sin(time*18))+')';
      ctx.fillStyle='rgba(185,54,34,.12)';ctx.lineWidth=4;
      ctx.beginPath();ctx.arc(e.x,e.y,112,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore();
    }
    if(e.kind==='frost'&&e.windup>0){
      ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.frostAim);
      ctx.fillStyle='#6ccfe029';ctx.fillRect(0,-9,475,18);
      ctx.fillStyle='#a6eaff';ctx.globalAlpha=.45+.45*(1-e.windup/FROST_WINDUP);
      for(let i=0;i<475;i+=20)ctx.fillRect(i,-1,10,2);
      ctx.restore();
    }else if(e.windup>0){
      ctx.save();ctx.strokeStyle='#f4d49b';ctx.lineWidth=2;
      ctx.setLineDash([4,6]);ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(game.player.x,game.player.y);ctx.stroke();
      ctx.setLineDash([]);ctx.restore();
    }
  }
  for(const d of game.ashDeaths){if(d.x<minX-50||d.x>maxX+50||d.y<minY-65||d.y>maxY+65)continue;drawAshenEnemy(ctx,d,time,clamp(1-(d.until-game.time)/.42,0,1));}
  let guideBoss=null;
  for(const e of game.enemies){
    if((e.boss||e.miniBoss)&&e.hp>0&&!e.dead)guideBoss=e;
    const margin=e.guardian?650:e.miniBoss?180:25;
    if(e.x<minX-margin||e.x>maxX+margin||e.y<minY-margin||e.y>maxY+margin)continue;
    if(e.elite){
      ctx.save();ctx.translate(e.x,e.y);const r=e.r*1.65,pulse=.5+.5*Math.sin(time*5+e.spin);
      const glow=ctx.createRadialGradient(0,-8,3,0,-8,r+12);glow.addColorStop(0,'rgba(255,200,55,.35)');glow.addColorStop(.65,'rgba(220,42,24,.32)');glow.addColorStop(1,'rgba(220,42,24,0)');ctx.fillStyle=glow;ctx.fillRect(-r-12,-r-20,(r+12)*2,(r+12)*2);
      ctx.strokeStyle='#c83e32';ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(0,4,r, r*.58,0,0,Math.PI*2);ctx.stroke();
      ctx.strokeStyle='#ffd34f';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,4,r-4,(r-4)*.58,0,0,Math.PI*2);ctx.stroke();
      for(let i=0;i<6;i++){const a=time*2+i*Math.PI/3;ctx.fillStyle=i%2?'#ffcd4b':'#f34e37';ctx.globalAlpha=.6+.4*pulse;ctx.fillRect(Math.round(Math.cos(a)*r),Math.round(Math.sin(a)*r-10),3,3);}ctx.restore();
    }
    if(graspRooted(game,e))drawGraspBindBack(ctx,e,game.time);
    if(e.archon)drawArchon(ctx,e);else if(e.guardian)drawGuardian(ctx,e);else if(isAshenEnemy(e.kind))drawAshenEnemy(ctx,e,time);else drawEnemy(ctx,e,time);
    if(e.fireBurnTicks&&e.hp>0&&!e.airborne)drawFireballBurn(ctx,e,time);
    if(graspRooted(game,e))drawGraspBind(ctx,e,game.time);
  }
  if(graspVisible)drawGraspVines(ctx,graspField,renderQuality);
  for(const shot of game.hostileShots){
    if(shot.x<minX||shot.x>maxX||shot.y<minY||shot.y>maxY)continue;
    if(shot.kind==='oracle_shard'){ctx.save();ctx.translate(shot.x,shot.y);ctx.rotate(shot.angle);ctx.fillStyle='#986633';ctx.beginPath();ctx.moveTo(-13,0);ctx.lineTo(-3,-5);ctx.lineTo(10,0);ctx.lineTo(-3,5);ctx.closePath();ctx.fill();ctx.fillStyle='#ffe9a4';ctx.fillRect(-6,-1,13,2);ctx.restore();continue;}
    const sprite=projectileSprite(shot.kind==='frost'?'frost':shot.kind==='bombardier'?'bomb':shot.kind==='ember_spit'?'ember_spit':'hostile');if(sprite){if(shot.kind==='bombardier')ctx.drawImage(sprite,Math.round(shot.x)-24,Math.round(shot.y)-24);else{ctx.save();ctx.translate(shot.x,shot.y);ctx.rotate(shot.angle??(shot.angle=Math.atan2(shot.vy,shot.vx)));ctx.drawImage(sprite,-24,-24);ctx.restore();}continue;}
    if(shot.kind==='frost'){
      ctx.save();ctx.translate(shot.x,shot.y);ctx.rotate(shot.angle);
      ctx.fillStyle='#5dbedb';ctx.fillRect(-10,-6,15,12);ctx.fillStyle='#c6f8ff';ctx.fillRect(-6,-3,17,6);ctx.restore();continue;
    }
    if(shot.kind==='bombardier'){
      ctx.save();ctx.translate(Math.round(shot.x),Math.round(shot.y));
      ctx.fillStyle='#51233b';ctx.fillRect(-12,-18,24,36);ctx.fillRect(-18,-12,36,24);
      ctx.fillStyle='#b43f53';ctx.fillRect(-11,-15,22,30);ctx.fillRect(-15,-11,30,22);
      ctx.fillStyle='#f17956';ctx.fillRect(-9,-12,18,24);ctx.fillRect(-12,-8,24,16);
      ctx.fillStyle='#ffd18a';ctx.fillRect(-6,-8,12,16);ctx.fillStyle='#fff1bb';ctx.fillRect(-3,-4,6,8);ctx.restore();continue;
    }
    ctx.save();ctx.shadowBlur=0;ctx.shadowColor='#f5dba6';
    ctx.strokeStyle='#efcc91';ctx.lineWidth=3.5;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(shot.x,shot.y);
    ctx.lineTo(shot.x-shot.vx*.055,shot.y-shot.vy*.055);ctx.stroke();
    ctx.fillStyle='#fff4cf';ctx.beginPath();ctx.arc(shot.x,shot.y,shot.r*.62,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  for(const particle of game.particles){
    if(particle.x<minX||particle.x>maxX||particle.y<minY||particle.y>maxY)continue;
    ctx.globalAlpha=Math.max(0,particle.life/particle.maxLife);
    ctx.fillStyle=particle.color;ctx.fillRect(particle.x,particle.y,particle.size,particle.size);
  }ctx.globalAlpha=1;
  if(game.portal&&game.portal.x>=minX&&game.portal.x<=maxX&&game.portal.y>=minY&&game.portal.y<=maxY){
    const q=game.portal;
    ctx.save();ctx.translate(q.x,q.y-20);
    // Layered circular glow and rotating highlights; no live gradients or blur.
    const pulse=.5+.5*Math.sin(time*3.4);
    ctx.fillStyle=(ashenRealm?'#80531550':'#153e7550');ctx.beginPath();ctx.arc(0,0,36+pulse*3,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=(ashenRealm?'#d79a2490':'#226cc990');ctx.beginPath();ctx.arc(0,0,32,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=(ashenRealm?'#392308':'#091c42');ctx.beginPath();ctx.arc(0,0,27,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle=(ashenRealm?'#e4ad38':'#459de9');ctx.lineWidth=5;ctx.stroke();
    ctx.strokeStyle=(ashenRealm?'#ffe8a0':'#b4f0ff');ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,28,0,Math.PI*2);ctx.stroke();
    ctx.lineCap='round';
    for(let i=0;i<3;i++){
      const a=time*(i%2?-1.5:1.8)+i*Math.PI*2/3;
      ctx.globalAlpha=.42+pulse*.4;ctx.strokeStyle=i===1?(ashenRealm?'#fff1b5':'#b7f3ff'):(ashenRealm?'#e9b342':'#4aa9ff');ctx.lineWidth=3;
      ctx.beginPath();ctx.arc(0,0,9+i*8,a,a+Math.PI*1.15);ctx.stroke();
    }
    ctx.globalAlpha=1;ctx.fillStyle=(ashenRealm?'#fff2bd':'#bcefff');ctx.fillRect(-2,-2,4,4);
    const sparks=renderQuality===0?6:12;
    for(let i=0;i<sparks;i++){
      const a=i*Math.PI*2/sparks+time*.65,r=29+4*Math.sin(time*4+i*2.3);
      ctx.globalAlpha=.35+.65*(.5+.5*Math.sin(time*5+i*1.7));
      ctx.fillStyle=i%3?(ashenRealm?'#ffd05a':'#74cfff'):(ashenRealm?'#fff9d9':'#e7faff');ctx.fillRect(Math.round(Math.cos(a)*r)-1,Math.round(Math.sin(a)*r)-1,2,2);
    }
    ctx.globalAlpha=1;ctx.fillStyle=(ashenRealm?'#ffe5a0':'#c7efff');ctx.font='bold 12px monospace';ctx.textAlign='center';ctx.fillText(ashenRealm?'ARCHON PORTAL':'WARDEN PORTAL',0,-42);ctx.restore();
  }
  drawTitanBlade(ctx,game,renderQuality,effectBounds);
  for(const f of game.fireBursts)if(f.x>=minX-f.r&&f.x<=maxX+f.r&&f.y>=minY-f.r&&f.y<=maxY+f.r)drawFireballBurst(ctx,f);
  if(game.fireLaunch)drawFireballLaunch(ctx,game.fireLaunch);
  if(Number.isFinite(game.firebolt?.warmAngle)&&game.firebolt.timer>0)drawFireballGather(ctx,game.player,game.firebolt.warmAngle,1-game.firebolt.timer/FIREBALL_VFX.gatherDuration);
  drawMegaChest(ctx,game);if(game.raiseDead)for(const m of game.raiseDead.minions)if(m.hp>0&&m.x>=minX&&m.x<=maxX&&m.y>=minY&&m.y<=maxY)drawSkeleton(ctx,m);if(game.familiar&&game.familiar.arena===(game.guardianArena||null))(game.familiar.archon?drawMiniArchon:drawFamiliarSprite)(ctx,game.familiar);
  drawShrapnelSkill(ctx,game);
  drawPlayerBuffAuras(ctx,game);
  drawAegisGround(ctx,game);
  drawTitanCharge(ctx,game,renderQuality);
  if(game.spawnIntro)drawSpawnArrival(ctx,game,time,h);else (necromancer?drawNecromancer:sorcerer?drawSorcerer:ranger?drawRanger:drawWarrior)(ctx,game.player,game,warriorImage,time);
  drawArcaneBeam(ctx,game);
  drawStormcaller(ctx,game,effectBounds,renderQuality);
  drawArcaneOrbs(ctx,game);
  drawKnockback(ctx,game);
  drawAegis(ctx,game);
  if(player.frostSlow>0){
    const fade=Math.min(1,player.frostSlow/.3),x=Math.round(player.x),y=Math.round(player.y);
    ctx.save();ctx.globalAlpha=fade;
    ctx.fillStyle='#4089b7';ctx.fillRect(x-14,y+3,28,4);ctx.fillRect(x-10,y-2,5,10);ctx.fillRect(x+5,y-5,5,13);
    ctx.fillStyle='#cbf8ff';ctx.fillRect(x-9,y-3,3,9);ctx.fillRect(x+6,y-6,3,10);
    ctx.font='bold 11px monospace';ctx.textAlign='center';ctx.strokeStyle='#152c41';ctx.lineWidth=3;ctx.strokeText('CHILLED',x,y+24);ctx.fillStyle='#b5edff';ctx.fillText('CHILLED',x,y+24);ctx.restore();
  }
  if(player.emberBurn){const x=Math.round(player.x),y=Math.round(player.y);ctx.fillStyle='#f38a49';ctx.fillRect(x-8,y-3,4,6);ctx.fillRect(x+6,y-7,3,5);ctx.font='bold 11px monospace';ctx.textAlign='center';ctx.strokeStyle='#291b18';ctx.lineWidth=3;ctx.strokeText('BURNING',x,y+24);ctx.fillStyle='#ffc17d';ctx.fillText('BURNING',x,y+24);}
  drawFallingMeteors(ctx,game);
  drawArrowRain(ctx,game);
  for(const f of game.floaters){
    if(f.x<minX||f.x>maxX||f.y<minY||f.y>maxY)continue;
    ctx.save();ctx.globalAlpha=Math.min(1,f.life/.24);
    if(f.kind==='healed'){ctx.font='bold 11px monospace';ctx.textAlign='center';ctx.strokeStyle='#201b25';ctx.lineWidth=2;ctx.strokeText(f.amount,f.x,f.y);ctx.fillStyle='#a8e6a0';ctx.fillText(f.amount,f.x,f.y);ctx.restore();continue;}
    if(f.kind==='xp'){ctx.globalAlpha*=.72;ctx.font='12px monospace';ctx.textAlign='center';ctx.strokeStyle='#201b25';ctx.lineWidth=2;ctx.strokeText(f.amount,f.x,f.y);ctx.fillStyle='#b7d9bb';ctx.fillText(f.amount,f.x,f.y);ctx.restore();continue;}
    ctx.textAlign='center';ctx.font=(f.amount==='BLOCKED'?'bold 12px':f.critical?'bold 21px':'bold 15px')+' system-ui, sans-serif';
    ctx.strokeStyle='#1b1010';ctx.lineWidth=3.5;ctx.strokeText(f.amount,f.x,f.y);
    ctx.fillStyle=f.critical?'#ffe0a0':'#f3cb94';ctx.fillText(f.amount,f.x,f.y);ctx.restore();
  }
  if(game.levelNotice?.life>0){const life=game.levelNotice.life,age=1.5-life,p=game.player,y=p.y-42-age*20;ctx.save();ctx.globalAlpha=Math.min(1,life/.4);ctx.textAlign='center';ctx.font='bold 15px monospace';ctx.strokeStyle='#39251b';ctx.lineWidth=3;ctx.strokeText('LEVEL UP!',p.x,y);ctx.fillStyle='#ffe39a';ctx.fillText('LEVEL UP!',p.x,y);ctx.restore();}
  ctx.restore();
  if(!game.guardianArena){if(ashenRealm)drawAshenWeather(ctx,w,h,player,time,game.time,game.ashenStormAt,renderQuality);else drawArenaForeground(ctx,w,h,time);}
  const notice=game.encounterNotice;if(notice&&game.time<notice.until){ctx.save();ctx.globalAlpha=Math.min(1,(notice.until-game.time)*2);ctx.textAlign='center';ctx.font='bold 14px monospace';ctx.fillStyle='#21151edb';ctx.fillRect(w/2-110,48,220,43);ctx.strokeStyle='#80523f';ctx.strokeRect(w/2-110,48,220,43);ctx.fillStyle='#edc28b';ctx.fillText(notice.title,w/2,65);ctx.font='11px monospace';ctx.fillText(notice.subtitle,w/2,81);ctx.restore();}
  if(renderQuality>0){const vignette=ctx.createRadialGradient(cx,cy,Math.min(w,h)*.14,cx,cy,Math.max(w,h)*.82);
  vignette.addColorStop(0,'#00000000');vignette.addColorStop(1,'#03020155');ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h);}
  if(game.damageVignette>0){
    const alpha=.22*Math.min(1,game.damageVignette/.85);
    const edge=ctx.createRadialGradient(w/2,h/2,Math.min(w,h)*.27,w/2,h/2,Math.hypot(w,h)*.5);
    edge.addColorStop(0,'rgba(160,12,24,0)');
    edge.addColorStop(.55,'rgba(160,12,24,0)');
    edge.addColorStop(1,'rgba(190,18,30,'+alpha+')');
    ctx.fillStyle=edge;ctx.fillRect(0,0,w,h);
  }
  drawPortalGuide(ctx,game,w,h);
  drawItemGuides(ctx,game,player,w,h);
  drawBossGuide(ctx,guideBoss,player,w,h);
}

const perfEnabled=(developerMode&&!wardenTest&&!familiarTest)||new URLSearchParams(location.search).get('perf')==='1';
let perfPanel=null,perfNext=0,perfFrames=0,perfTotal=0,perfWorst=0,perfRender=0,perfUpdate=0,perfMini=0;
function loop(now){
  requestAnimationFrame(loop);
  if(document.hidden){lastFrame=now;nextRenderAt=0;return;}
  if(now+1<nextRenderAt)return;
  const playing=mode==='playing'&&!leavingRun,entering=mode==='entering'&&!leavingRun,interval=playing||entering?1000/60:1000/15;
  nextRenderAt=nextRenderAt?Math.max(nextRenderAt+interval,now-2):now+interval;
  const elapsed=(now-lastFrame)/1000;lastFrame=now;
  const dt=Number.isFinite(elapsed)?clamp(elapsed,0,.04):0;
  if(entering&&game.spawnIntro){
    game.spawnIntro.t+=dt;
    if(game.spawnIntro.t>=SPAWN_DURATION){game.spawnIntro=null;mode='playing';$('pauseBtn').disabled=false;}
  }
  if(playing){
    if(elapsed>0&&elapsed<.25)frameAverage=frameAverage*.94+elapsed*1000*.06;
    if(now>qualityCheckAt){
      qualityCheckAt=now+2000;
      if(frameAverage>22&&renderQuality>0){renderQuality--;canvasDirty=true;frameAverage=16.7;}
      else if(renderQuality===0&&frameAverage>25&&game.attackCooldown<.12){
        game.performanceAttackFloor=Math.min(.12,Math.max(game.performanceAttackFloor,game.attackCooldown)*1.25);
      }else if(frameAverage<19){
        game.performanceAttackFloor=Math.max(RUN_LIMITS.attack,game.performanceAttackFloor/1.15);
      }
    }
    const updateStart=perfEnabled?performance.now():0;
    tickGame(dt);
    if(perfEnabled)perfUpdate+=performance.now()-updateStart;
  }
  const renderStart=perfEnabled?performance.now():0;
  renderGame(now);
  const miniStart=perfEnabled?performance.now():0;
  renderMiniMap(now);
  if(perfEnabled&&playing){
    perfRender+=miniStart-renderStart;perfMini+=performance.now()-miniStart;
    if(elapsed>0&&elapsed<.25){perfFrames++;perfTotal+=elapsed*1000;perfWorst=Math.max(perfWorst,elapsed*1000);}
    if(now>=perfNext&&perfFrames){
      if(!perfPanel){perfPanel=document.createElement('pre');perfPanel.style.cssText='position:fixed;bottom:8px;left:8px;z-index:9999;pointer-events:none;background:#101010df;color:#b8f4a0;padding:8px;font:11px monospace;margin:0';document.body.appendChild(perfPanel);}
      perfPanel.textContent='FPS '+(1000*perfFrames/perfTotal).toFixed(1)+' | worst '+perfWorst.toFixed(1)+' ms\\nRender '+(perfRender/perfFrames).toFixed(1)+' ms | update '+(perfUpdate/perfFrames).toFixed(1)+' ms\\nMinimap '+(perfMini/perfFrames).toFixed(1)+' ms | quality '+renderQuality+' | recycled '+(game?.recycledEnemies||0)+(game?'\nEnemies '+game.enemies.length+'/'+(game.spawnCap||0)+' | spawn/s '+(game.spawnRate||0).toFixed(1)+' | visible '+game.enemies.filter(e=>e.hp>0&&Math.abs(e.x-game.player.x)<viewWidth/2&&Math.abs(e.y-game.player.y)<viewHeight/2).length:'')+(ranged&&game?'\\nArrows '+game.bullets.length+'/'+projectileCapacity(game)+' | peak '+game.projectilePeak+' | blocked '+game.projectileBlocked+'\\nFired '+game.projectileFired+' | pooled '+game.projectilePool.length:'');
      perfNext=now+1000;perfFrames=perfTotal=perfWorst=perfRender=perfUpdate=perfMini=0;
    }
  }
}

// Desktop cursor-follow movement remains independent of the touch stick.
canvas.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&mode==='playing'){mouseMove.active=true;mouseMove.x=e.clientX;mouseMove.y=e.clientY;}});
canvas.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')mouseMove.active=false;});
canvas.addEventListener('pointermove',e=>{
 if(e.pointerType==='mouse'){mouseMove.active=mode==='playing';mouseMove.x=e.clientX;mouseMove.y=e.clientY;}
});
window.addEventListener('keydown',e=>{
  if(document.activeElement?.tagName==='INPUT')return;
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();
  if((e.code==='KeyP'||e.code==='Escape')&&!e.repeat){if(mode==='playing')pauseRun();else if(mode==='paused')resumeRun();return;}
  if(e.code==='Enter'&&mode==='ready'){startRun();return;}
  keys.add(e.code);
});
window.addEventListener('keyup',e=>keys.delete(e.code));
// Navigation does not carry audio activation into the new document.
function unlockCombatAudio(){if(combatAudio?.state!=='running'||!swordBuffer||!bowBuffer||!levelUpBuffer)prepareSwordAudio();if(ashenRealm&&realmWanted&&realmAudio?.state==='suspended')prepareRealmAudio();}
// Touch activation is granted on pointerup, not pointerdown, on some browsers.
for(const event of ['pointerdown','pointerup','click','keydown','touchend'])window.addEventListener(event,unlockCombatAudio,{capture:true,passive:true});
window.addEventListener('focus',unlockCombatAudio);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)unlockCombatAudio();});
// The boss playtest auto-enters without a user gesture. Touch browsers can
// grant media playback permission on pointerup/touchend/click instead of down.
function unlockGuardianMusic(event){
  if(event.target?.closest?.('#guardianMusicBtn'))return;
  retryGuardianMusic(true);
}
for(const event of ['pointerdown','pointerup','touchend','click','keydown'])window.addEventListener(event,unlockGuardianMusic,{capture:true,passive:true});
window.addEventListener('focus',()=>retryGuardianMusic());
document.addEventListener('visibilitychange',()=>{if(!document.hidden)retryGuardianMusic();});
$('guardianMusicBtn').addEventListener('click',toggleGuardianMusic);
window.addEventListener('pagehide',()=>{stopGuardianAudio();stormAudio?.stop();deathMusic.stop();});
document.addEventListener('visibilitychange',()=>deathMusic.sync());
window.addEventListener('blur',()=>{mouseMove.active=false;keys.clear();if(mode==='playing')pauseRun();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='playing')pauseRun();});
$('startBtn').addEventListener('click',()=>{if($('startBtn').textContent==='OPEN ACCOUNT')location.href='/account.html';else startRun();});
// All explicit run exits share the same checkpoint boundary. An abandoned
// run retains permanent XP and gold without counting as a completed run.
for(const link of document.querySelectorAll('[data-save-exit]')){
  const label=link.textContent;
  link.addEventListener('click',async event=>{
    if(event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    event.preventDefault();if(leavingRun)return;leavingRun=true;
    if(mode==='playing')pauseRun();
    const buttons=[$('resumeBtn'),$('restartBtn'),$('startBtn'),$('pauseBtn')];
    const disabled=buttons.map(button=>button.disabled);
    for(const button of buttons)button.disabled=true;
    link.textContent='SAVING PROGRESS…';link.setAttribute('aria-busy','true');
    let navigating=false;
    try{
      // Award any earned but not yet queued kill/wave XP before awaiting cloud sync.
      const earned=developerMode||settleRunMastery(game);
      const saved=earned&&(developerMode||!getAccount()||await flushAllProgress());
      if(saved){location.assign(link.href);navigating=true;return;}
      link.textContent='SAVE PENDING · RETRY EXIT';
    }catch{link.textContent='SAVE PENDING · RETRY EXIT';}
    finally{
      if(!navigating){
        leavingRun=false;buttons.forEach((button,i)=>button.disabled=disabled[i]);
        link.removeAttribute('aria-busy');
      }
    }
    setTimeout(()=>{if(!leavingRun)link.textContent=label;},5000);
  });
}
window.addEventListener('pageshow',event=>{if(event.persisted&&leavingRun)location.reload();});
$('restartBtn').addEventListener('click',startRun);
$('resumeBtn').addEventListener('click',resumeRun);
$('pauseBtn').addEventListener('click',()=>mode==='playing'?pauseRun():mode==='paused'?resumeRun():null);
$('refreshBoardBtn').addEventListener('click',loadLeaderboard);
$('scoreForm').addEventListener('submit',saveScore);

if(developerMode){
 for(const id of ['pauseSaveLabel','endSaveLabel'])$(id).textContent=(ashenRealm?'ASHEN WASTES':familiarTest?'FAMILIAR':'WARDEN')+' PLAYTEST · NO PROGRESS SAVED';
}else{attachSaveStatus('pauseSaveLabel');attachSaveStatus('endSaveLabel');}
// A disposable, reproducible familiar demo. Use the real enemy and pickup
// systems, but leave the player's attacks off so the pet's work is obvious.
function seedFamiliarTestLoot(g){
 const p=g.player;
 for(const [dx,dy,type,value] of [[-112,-38,'xp',3],[105,45,'gold',3],[-145,86,'gold',2],[137,-86,'xp',3],[20,138,'xp',2],[-40,-149,'gold',2]]){
  if(g.drops.length>=600)break;
  g.drops.push({x:p.x+dx,y:p.y+dy,type,value,r:7,bob:0});
 }
}
function seedFamiliarTestEnemies(g){
 const p=g.player;
 for(const [dx,dy] of [[94,48],[-120,38],[32,-145]]){
  if(g.enemies.length>=24)break;
  spawnEnemy(false,'infernal',p);
  const e=g.enemies.at(-1);e.x=p.x+dx;e.y=p.y+dy;e.hp=e.maxHp=55;
 }
}
function prepareFamiliarPlaytest(g){
 g.familiar=createFamiliar();g.gold=0;g.runGold=0;g.xp=0;g.xpRequired=100;
 g.pickupRange=30;g.passives.xp=0;g.fireTimer=Infinity;
 g.permanentPassiveRows=(g.permanentPassiveRows||[]).filter(([name])=>name!=='Pickup range'&&name!=='XP gain');g.runBuildDirty=true;
 g.spawnTimer=Infinity;g.nextEliteAt=Infinity;g.nextEncounter=Infinity;
 seedFamiliarTestLoot(g);seedFamiliarTestEnemies(g);
}
function enableTitanTest(g){
 if(!developerMode)return;
 if(!g.rift)upgrades.find(u=>u.id==='rift').apply(g);
 if(!g.runSkillBase.has('rift_count'))g.runSkillBase.set('rift_count',1);
 g.rift.count=3;g.rift.timer=0;g.riftCast=null;g.titanSweeps=[];
 g.runAbilities.add('rift');g.runBuildDirty=true;
}
function installDeveloperPanel(){
  const panel=document.createElement('details');panel.style.cssText='position:fixed;right:12px;bottom:12px;z-index:10000;background:#21151ef5;color:#edc28b;border:1px solid #80523f;padding:10px;max-width: min(280px,85vw);font:12px monospace;max-height:65vh;overflow:auto';
  const summary=document.createElement('summary');summary.textContent=ashenRealm?'ASHEN WASTES · NO SAVES':familiarTest?'FAMILIAR TEST · NO SAVES':wardenTest?'WARDEN PLAYTEST · NO SAVES':'DEV SANDBOX · NO SAVES';panel.append(summary);
  const god=document.createElement('input');god.type='checkbox';god.checked=devGod;god.onchange=()=>{devGod=god.checked;if(game&&devGod)game.player.hp=game.player.maxHp;};
  const label=document.createElement('label');label.append(god,' Invincible');panel.append(label);
  if(ashenRealm){
    const help=document.createElement('p');help.textContent='Map prototype. Dodge glowing geysers; ash storms reduce edge visibility. Exclusive enemies enter progressively; mini-bosses appear at 6, 9 and 14 minutes. No rewards are saved.';panel.append(help);
    for(const [label,fn] of [['Spawn Hourglass',()=>{if(game&&mode==='playing'){const p=game.player;game.drops.push({type:'hourglass',x:p.x+65,y:p.y,r:12,bob:0});}}],['Spawn Bloodstone',()=>{if(game&&mode==='playing'){const p=game.player;game.drops.push({type:'bloodstone',x:p.x+65,y:p.y,r:12,bob:0});}}],['Spawn Frenzy Rune',()=>{if(game&&mode==='playing'){const p=game.player;game.drops.push({type:'frenzy',x:p.x+65,y:p.y,r:12,bob:0});}}],['Spawn Magnet',()=>{if(game&&mode==='playing'){const p=game.player;game.drops.push({type:'magnet',x:p.x+65,y:p.y,r:12,bob:0});}}],['Add gold & XP',()=>{if(game&&mode==='playing')seedFamiliarTestLoot(game);}],['Test Grasp of the Dead',()=>{if(game&&mode==='playing'){game.grasp=createGrasp();game.runAbilities.add('grasp_of_the_dead');game.runBuildDirty=true;}}],["Test Titan's Wrath (3 sweeps)",()=>{if(game&&mode==='playing')enableTitanTest(game);}],['Trigger ash storm',()=>{if(game)game.ashenStormAt=game.time;}],['Spawn Hollow Saint',()=>{if(game&&mode==='playing')spawnEnemy(false,SAINT_KIND,{x:game.player.x+170,y:game.player.y});}],['Preview Mini Archon',()=>{if(game&&mode==='playing'){game.familiar=createFamiliar();game.familiar.archon=true;}}],['Archon: level 28 test build',()=>{const url=new URL(location.href);url.searchParams.set('build','archon');location.href=url.href;}],['Spawn Archon Portal',()=>{if(game&&mode==='playing'&&!game.guardianArena){const p=game.player;game.portal={x:p.x+130,y:p.y,openedAt:game.time};}}],['Archon: seraphic sweep',()=>{const b=game?.guardianArena?.boss;if(b?.archon)beginArchonSweep(b,game.player);}],['Archon: celestial downpour',()=>{const b=game?.guardianArena?.boss;if(b?.archon)beginArchonFlight(b);}],['Archon: phase II',()=>{const b=game?.guardianArena?.boss;if(b?.archon&&b.form===1){b.hp=0;beginArchonPhaseTwo(b);}}],['Bellkeeper: enrage',()=>{const e=game?.enemies.find(e=>e.kind===BELLKEEPER&&e.hp>0);if(e)e.hp=Math.min(e.hp,e.maxHp*.49);}],['Hollow Saint: enrage',()=>{const e=game?.enemies.find(e=>e.kind===SAINT_KIND&&e.hp>0);if(e)e.hp=Math.min(e.hp,e.maxHp*.49);}],['Clear enemies & hazards',()=>{if(game&&mode==='playing'&&!game.guardianArena){game.enemies=[];game.saintHazards=[];game.expansionHazards=[];game.hostileShots=[];game.ashTrails=[];game.ashDeaths=[];}}],['Spawn Ashling',()=>{if(game&&mode==='playing')spawnEnemy(false,'ashling',{x:game.player.x+170,y:game.player.y});}],['Spawn Cinder Goliath',()=>{if(game&&mode==='playing')spawnEnemy(false,'cinder_goliath',{x:game.player.x+170,y:game.player.y});}],...['ember_spitter','cinder_hound','fallen_seraph','ash_revenant','forsaken_seraph','hollow_priest','ashbound_penitent','shattered_oracle','bellkeeper'].map(kind=>['Spawn '+kind.replaceAll('_',' '),()=>{if(game&&mode==='playing')spawnEnemy(false,kind,{x:game.player.x+170,y:game.player.y});}]),['Heal to full',()=>{if(game)game.player.hp=game.player.maxHp;}],['Restart preview',()=>{panel.open=false;void startRun();}]]){
      const b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText='display:block;width:100%;margin:5px 0;padding:8px;background:#39232d;color:#edc28b;border:1px solid #80523f';b.onclick=fn;panel.append(b);
    }
    panel.addEventListener('keydown',e=>e.stopPropagation());document.body.append(panel);return;
  }
  if(familiarTest){
    const help=document.createElement('p');help.textContent='Move normally, or stand still to watch the mini Warden gather gold and XP without attacking enemies. Your attacks start disabled.';help.style.cssText='font:12px/1.4 monospace;margin:8px 0';panel.append(help);
    for(const [label,fn] of [['Add gold & XP',()=>{if(game&&mode==='playing')seedFamiliarTestLoot(game);}],['Spawn enemies',()=>{if(game&&mode==='playing')seedFamiliarTestEnemies(game);}],['Toggle player attacks',()=>{if(game&&mode==='playing'){game.fireTimer=Number.isFinite(game.fireTimer)?Infinity:0;}}],['Restart familiar test',()=>{panel.open=false;void startRun();}]]){
      const button=document.createElement('button');button.type='button';button.textContent=label;button.style.cssText='display:block;width:100%;margin:5px 0;padding:8px;background:#39232d;color:#edc28b;border:1px solid #80523f';button.onclick=fn;panel.append(button);
    }
    panel.addEventListener('keydown',e=>e.stopPropagation());document.body.append(panel);return;
  }
  if(wardenTest){
    const help=document.createElement('p');help.textContent='Dodge the red warnings. Break the shell, then defeat the Demon Engine.';help.style.cssText='font:12px/1.4 monospace;margin:8px 0';panel.append(help);
    for(const [text,fn] of [['Heal to full',()=>{if(game){game.player.hp=game.player.maxHp;updateHud();}}],['Skip to phase II',()=>{if(game?.guardianArena&&jumpToGuardianPhaseTwo(game.guardianArena.boss)){game.player.hp=game.player.maxHp;updateHud();}}],['Restart boss test',()=>{panel.open=false;void startRun();}]]){
      const button=document.createElement('button');button.type='button';button.textContent=text;button.style.cssText='display:block;width:100%;margin:5px 0;padding:8px;background:#39232d;color:#edc28b;border:1px solid #80523f';button.onclick=fn;panel.append(button);
    }
    const classes=document.createElement('div');classes.style.cssText='display:flex;gap:8px;flex-wrap:wrap;margin-top:9px';
    for(const id of ['warrior','ranger','sorcerer','necromancer']){const a=document.createElement('a');a.href='/play.html?test=warden&class='+id+(wardenTestPhase===2?'&phase=2':'')+(wardenTestAttack?'&attack='+wardenTestAttack:'');a.textContent=id[0].toUpperCase()+id.slice(1);a.style.color=id===classId?'#fff0bc':'#edc28b';if(id===classId)a.setAttribute('aria-current','page');classes.append(a);}
    const combo=document.createElement('a');combo.href='/play.html?test=warden&class='+classId+'&phase=2&attack=overload';combo.textContent='Test overload combo';combo.style.cssText='display:block;color:#edc28b;margin-top:10px';panel.append(combo);panel.append(classes);panel.addEventListener('keydown',e=>e.stopPropagation());document.body.append(panel);return;
  }
  const wave=document.createElement('input');wave.type='number';wave.min='1';wave.max='100';wave.value='15';wave.style.cssText='width:65px;margin:6px;color:#111;background:#fff';panel.append(document.createElement('br'),'Wave ',wave);
  const action=(name,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=name;b.style.cssText='display:block;width:100%;margin:5px 0;padding:5px;background:#39232d;color:#edc28b;border:1px solid #80523f';b.onclick=()=>{if(!game||mode!=='playing')return;mouseMove.active=false;keys.clear();fn(game);updateHud();};panel.append(b);};
  action('Jump to wave',g=>{const n=Math.max(1,Math.min(100,Math.floor(Number(wave.value)||1)));wave.value=n;g.wave=n;g.time=(n-1)*60;g.player.frostSlow=0;g.enemies=[];g.bullets=[];g.hostileShots=[];g.drops=[];g.chests=[];g.encounter=null;g.meteors=[];g.magmaBursts=[];g.portal=null;g.guardianArena=null;stopGuardianAudio();g.bossSpawned=[360,540,840].filter(t=>t<g.time).length;g.nextEncounter=g.time+30;g.nextEliteAt=g.time+20;g.spawnTimer=0;});
  action('Max ranger attack stats',g=>{if(ranger){g.attackCooldown=RUN_LIMITS.attack;g.arrowCount=RUN_LIMITS.arrowCount;g.meleeRange=RUN_LIMITS.projectileRange;g.arrowPierce=RUN_LIMITS.pierce;g.fireTimer=0;}});
  action('Heal to full',g=>{g.player.hp=g.player.maxHp;});
  action('Spawn Hourglass',g=>{const p=g.player;g.drops.push({type:'hourglass',x:p.x+65,y:p.y,r:12,bob:0});});
  action('Spawn Bloodstone',g=>{const p=g.player;g.drops.push({type:'bloodstone',x:p.x+65,y:p.y,r:12,bob:0});});
  action('Spawn Frenzy Rune',g=>{const p=g.player;g.drops.push({type:'frenzy',x:p.x+65,y:p.y,r:12,bob:0});});
  action('Spawn Magnet',g=>{const p=g.player;g.drops.push({type:'magnet',x:p.x+65,y:p.y,r:12,bob:0});});
  action('Level up',g=>{g.xp=Math.max(g.xp,g.xpRequired);});
  action('Clear enemies',g=>{g.enemies=[];g.hostileShots=[];});
  action('Spawn Frost Wraith',g=>{if(g.wave>=11)spawnEnemy(false,'frost',g.player);});
  action('Enter Warden chamber',g=>{enterMegaBossArena(g);setRealmAmbience(false);startGuardianAudio(ashenRealm?'archon':'warden');updateHud();});
  action('Spawn next boss',g=>{if(g.enemies.some(e=>e.boss&&e.hp>0))return;g.bossSpawned=Math.min(3,g.bossSpawned+1);spawnEnemy(true);});
  action('Trigger encounter',g=>{if(g.wave>=6&&!g.encounter){g.nextEncounter=g.time;advanceEncounters(g,0);}});
  action('Test magma eruption',g=>{const p=g.player;for(let i=0;i<5;i++){const a=i*Math.PI*2/5;g.magmaBursts.push({sx:p.x+80,sy:p.y,x:p.x+80+Math.cos(a)*65,y:p.y+Math.sin(a)*65,r:25,t:0,hit:false});}});
  action('Test Grasp of the Dead',g=>{g.grasp=createGrasp();g.runAbilities.add('grasp_of_the_dead');g.runBuildDirty=true;});
  action("Test Titan's Wrath (3 sweeps)",enableTitanTest);
  action('Unlock ability cards',g=>{g.unlockedAbilities=availableAbilityIds(abilities.map(a=>a.id),classId);});
  panel.addEventListener('keydown',e=>e.stopPropagation());document.body.append(panel);
}
const audioDefaults={master:1,music:1,effects:1},audioLevels={...audioDefaults},effectBuses=new Map();
try{const saved=JSON.parse(localStorage.getItem('sg-audio-levels')||'{}');for(const k of Object.keys(audioLevels))if(Number.isFinite(saved[k]))audioLevels[k]=Math.max(0,Math.min(1,saved[k]));}catch{}
function effectOutput(ctx){if(!effectBuses.has(ctx)){const bus=ctx.createGain();bus.gain.value=audioLevels.master*audioLevels.effects;bus.connect(ctx.destination);effectBuses.set(ctx,bus);}return effectBuses.get(ctx);}
function applyAudioLevels(){for(const [ctx,bus] of effectBuses)bus.gain.setTargetAtTime(audioLevels.master*audioLevels.effects,ctx.currentTime,.03);setGuardianLevels(audioLevels.master*audioLevels.music,audioLevels.master*audioLevels.effects);setRealmAmbience(realmWanted);deathMusic.sync();try{localStorage.setItem('sg-audio-levels',JSON.stringify(audioLevels));}catch{}}
for(const k of Object.keys(audioLevels)){const el=document.getElementById('audio-'+k),out=document.getElementById('audio-'+k+'-value');const sync=()=>{el.value=Math.round(audioLevels[k]*100);out.textContent=el.value+'%';};sync();el.addEventListener('input',()=>{audioLevels[k]=Number(el.value)/100;sync();applyAudioLevels();});}
document.getElementById('audio-reset').addEventListener('click',()=>{for(const k of Object.keys(audioLevels)){audioLevels[k]=audioDefaults[k];document.getElementById('audio-'+k).value=100;document.getElementById('audio-'+k+'-value').textContent='100%';}applyAudioLevels();});applyAudioLevels();

async function openMegaChest(g,chest){
 try{const spec=g.guardianArena?.boss.archon?archonFamiliar:ironWardenFamiliar;if(!developerMode&&runToken&&getAccount()&&!readProgress().unlocked.includes(spec.id)){const found=await claimFamiliar(runToken,'guardian',1);chest.found=found;}if(game!==g)return;if(g.guardianArena?.boss.archon&&developerMode&&Math.random()<.03){g.familiar=createFamiliar();g.familiar.archon=true;chest.found=true;}const before=g.gold;if(developerMode)g.gold+=chest.gold;else g.gold=addGold(chest.gold).gold;const awarded=Math.max(0,g.gold-before);g.runGold+=awarded;chest.opened=true;playLevelUp();if(game===g){const n=document.createElement('div');n.textContent='MEGA BOSS CHEST · +'+awarded+' GOLD'+(chest.found?' · FAMILIAR DISCOVERED: '+(g.guardianArena?.boss.archon?'MINI ARCHON':ironWardenFamiliar.name.toUpperCase()):'');n.style.cssText='position:fixed;top:22%;left:50%;transform:translateX(-50%);z-index:9999;background:#21151e;color:#ffd34f;border:2px solid #b88938;padding:16px;font:bold 16px monospace;pointer-events:none';document.body.append(n);setTimeout(()=>n.remove(),4500);}}catch(e){chest.opening=false;console.warn('Chest claim failed',e.message);}
}
function drawMiniArchon(c,f){
 c.save();c.translate(f.x,f.y);c.scale(.25,.25);
 drawArchon(c,{x:0,y:0,form:1,clock:f.clock,facing:f.facing,tell:f.strikeUntil>game.time?{type:'blade',age:.32-(f.strikeUntil-game.time),duration:.32}:null});
 c.restore();
}
function drawMegaChest(c,g){
 const t=g.megaChest;if(!t||t.opened)return;
 const time=g.time||0,pulse=.8+.2*Math.sin(time*2.8);
 c.save();c.translate(Math.round(t.x),Math.round(t.y));
 const aura=c.createRadialGradient(0,0,5,0,0,77);
 aura.addColorStop(0,'rgba(255,218,125,'+(.48*pulse)+')');aura.addColorStop(.45,'rgba(255,163,46,'+(.22*pulse)+')');aura.addColorStop(1,'rgba(255,130,20,0)');
 c.fillStyle=aura;c.fillRect(-78,-78,156,156);
 c.fillStyle='#0007';c.beginPath();c.ellipse(0,22,39,10,0,0,Math.PI*2);c.fill();
 const beam=c.createLinearGradient(0,-130,0,12);beam.addColorStop(0,'#ffd16b00');beam.addColorStop(1,'#ffd16b55');c.fillStyle=beam;c.fillRect(-7,-130,14,142);
 const poly=(color,points)=>{c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();};
 // Isometric ironbound reliquary: rounded stepped lid, visible right side and recessed front.
 poly('#160f15',[[-36,-12],[-29,-25],[-19,-32],[23,-32],[39,-19],[39,13],[25,24],[-36,24]]);
 poly('#39232a',[[24,-10],[37,-19],[37,12],[24,21]]);
 poly('#986039',[[-34,-10],[24,-10],[24,21],[-34,21]]);
 poly('#603326',[[-30,-6],[20,-6],[20,16],[-30,16]]);
 for(let y=-3;y<16;y+=6){c.fillStyle='#75432e';c.fillRect(-29,y,48,2);}
 poly('#b2783c',[[-34,-12],[-28,-24],[-18,-29],[22,-29],[35,-19],[24,-10]]);
 poly('#d39a4d',[[-28,-24],[-18,-29],[22,-29],[29,-24]]);
 poly('#70402c',[[-31,-17],[27,-17],[24,-11],[-34,-11]]);
 poly('#ac7132',[[24,-10],[35,-19],[35,-13],[24,-4]]);
 for(const x of [-29,13]){
  poly('#e7b95c',[[x,-12],[x+7,-12],[x+7,20],[x,20]]);
  poly('#f6d88b',[[x,-12],[x+2,-12],[x+2,20],[x,20]]);
  poly('#a86b32',[[x+5,-12],[x+7,-12],[x+7,20],[x+5,20]]);
  poly('#e8b95e',[[x,-12],[x+4,-24],[x+12,-29],[x+19,-29],[x+11,-24],[x+7,-12]]);
  c.fillStyle='#704222';c.fillRect(x+3,15,2,2);
 }
 c.fillStyle='#f4cc78';c.fillRect(-34,-10,58,3);c.fillRect(-34,18,58,3);
 c.fillStyle='#b07a3a';c.fillRect(-34,21,58,3);
 poly('#291d22',[[-12,-10],[2,-10],[6,-5],[6,8],[-5,14],[-16,8],[-16,-5]]);
 poly('#e5b455',[[-11,-8],[1,-8],[4,-4],[4,7],[-5,11],[-14,7],[-14,-4]]);
 poly('#fff0a3',[[-5,-6],[0,0],[-5,6],[-10,0]]);
 c.fillStyle='#553022';c.fillRect(-6,1,2,6);
 for(let j=0;j<12;j++){const a=j*2.399+time*.24,rad=34+((j*17)%29),y=Math.sin(a)*rad*.64-12-((time*12+j*9)%24),x=Math.cos(a)*rad;const alpha=.35+.55*Math.pow(Math.sin(time*2+j),2);c.globalAlpha=alpha;c.fillStyle=j%3===0?'#fff4bc':'#f6b84e';c.fillRect(Math.round(x),Math.round(y),2,2);if(j%4===0){c.fillRect(Math.round(x)-2,Math.round(y)+1,6,1);c.fillRect(Math.round(x)+1,Math.round(y)-2,1,6);}}
 c.globalAlpha=1;c.font='bold 12px monospace';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#21151e';c.fillStyle='#ffe4a0';
 for(const [label,y] of [[t.opening?'OPENING…':'MEGA BOSS CHEST',-43],['+'+t.gold+' GOLD',40],['APPROACH TO OPEN',55]]){c.strokeText(label,0,y);c.fillText(label,0,y);}
 c.restore();
}

// Start only after all runtime dependencies (including the audio mixer) exist.
if(ashenRealm){
  document.title='Sundered Gate — The Ashen Wastes'+(developerMode?' (Preview)':'');
  for(const [selector,label] of [['.brand-subtitle',developerMode?'THE ASHEN WASTES · DEVELOPMENT PREVIEW':'THE ASHEN WASTES'],['.intro-left h1','The Ashen Wastes'],['.intro-left p','A kingdom reduced to ash by celestial fire. Dodge the scalding geysers and survive the rolling ash storms.'],['.intro-left .eyebrow',developerMode?'CHAPTER II · DEVELOPMENT PREVIEW':'CHAPTER II · THE RUINED KINGDOM'],['.panel-heading .tag','CHAPTER II · THE RUINED KINGDOM'],['.panel-heading h2','The Ashen Wastes']]){const el=document.querySelector(selector);if(el)el.textContent=label;}
}
if(developerMode)installDeveloperPanel();
resizeCanvas();
// Begin fetching/decoding immediately, even while autoplay is blocked.
prepareSwordAudio();
if(!developerMode&&combatAudio&&combatAudio.state!=='running'){
  mode='ready';showOnlyOverlay('startOverlay');
  $('startOverlay').querySelector('h2').textContent='READY TO DESCEND';
  $('startOverlay').querySelector('p').textContent='Neither realm will claim you. Start your run to enable combat audio.';
  $('startBtn').textContent='START RUN';
}else startRun();
if(!developerMode)loadLeaderboard();
requestAnimationFrame(loop);
if(!developerMode)setInterval(()=>{if(!document.hidden)loadLeaderboard();},45000);
