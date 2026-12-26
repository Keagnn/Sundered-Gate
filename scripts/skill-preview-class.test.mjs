import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {classAttackId,sharedAbilities} from '../public/ability-catalog.js';
import {GRASP} from '../public/grasp-of-the-dead.js';
import {AEGIS_VFX} from '../public/aegis-art.js';
import {ARROW_RAIN_VFX,arrowRainImpactTime} from '../public/arrow-rain-art.js';
import {SHRAPNEL} from '../public/shrapnel-trap.js';
import {previewArcaneOrbs} from '../public/orb-art.js';
const page=readFileSync(new URL('../public/classes.html',import.meta.url),'utf8');
const section=(a,b)=>page.slice(page.indexOf(a),page.indexOf(b,page.indexOf(a)));
const ids=['warrior','ranger','sorcerer','necromancer'];
const skins={warrior:'warrior_demon',ranger:'ranger_crystal_elf',sorcerer:'sorcerer_angel',necromancer:'default'};
const options=Object.fromEntries(ids.map(id=>[id,{name:id[0].toUpperCase()+id.slice(1)}]));
const noop=()=>{};
function setup(){
 const actors=[],enemies=[],projectiles=[],rects=[];let depth=0,label='';
 const ctx=new Proxy({},{get(_,k){
  if(k==='save')return()=>depth++;
  if(k==='restore')return()=>assert.ok(depth-->0);
  if(k==='fillRect')return(...args)=>rects.push(args);
  return noop;
 },set(){return true;}});
 const canvas={width:320,height:220,getContext:()=>ctx,getAttribute:()=>label,setAttribute:(_k,v)=>label=v};
 const panel={hidden:false},shop={hidden:false};
 let selected='warrior';
 const context={previewId:'rift',previewStart:0,document:{hidden:false,getElementById:id=>id==='abilityDemo'?canvas:id==='abilityPreview'?panel:shop},
  selectedClass:()=>selected,appearanceFor:id=>skins[id],weaponFor:classAttackId,options,sharedAbilities,player:{hp:150},advancePreviewAudio:noop,GRASP,AEGIS_VFX,ARROW_RAIN_VFX,arrowRainImpactTime,SHRAPNEL,previewArcaneOrbs,
  drawEnemy:(_c,e)=>enemies.push({...e}),drawGhostBolt:(_c,b)=>projectiles.push({...b})};
 const renderers={warrior:'drawWarrior',ranger:'drawRanger',sorcerer:'drawSorcerer',necromancer:'drawNecromancer'};
 for(const [id,name] of Object.entries(renderers))context[name]=(_c,p,g)=>actors.push({id,p:{...p},g:{...g}});
 for(const name of ['drawKnockbackGround','drawKnockbackWave','drawArcaneOrbField','drawFireballBurn','drawFireballGather','drawFireballLaunch','drawFireball','drawFireballBurst','drawArrowRainGround','drawArrowRainLaunch','drawArrowRainFlight','drawBlackHole','drawVoidArrow','drawFuryGround','drawFurySurge','drawFuryArmor','drawGraspGround','drawGraspBindBack','drawGraspBind','drawGraspVines','drawGraveMist','drawShrapnelTrap','drawAegisGround','drawAegis'])context[name]=noop;
 const paint=runInNewContext(section('function paintAbility(now){','function renderSkins(){')+';paintAbility',context);
 return {context,paint,actors,enemies,projectiles,rects,panel,shop,select:id=>selected=id,depth:()=>depth,label:()=>label};
}
test('Every shared skill uses the selected class, equipped skin and its own weapon throughout the preview',()=>{
 const h=setup();
 // Cover every current shared skill, every class, and idle, cast, impact, recovery, and wrap-around frames.
 for(const ability of sharedAbilities){
  h.context.previewId=ability.id;
  for(const id of ids){
   h.select(id);
   for(const ms of [0,180,350,450,560,790,895,1200,1500,1920,2255,2700,2990,3100]){
    h.actors.length=0;h.paint(ms);
    assert.equal(h.actors.length,1,ability.id+' '+id+' '+ms);
    const a=h.actors[0];assert.equal(a.id,id,ability.id);assert.equal(a.p.weaponId,classAttackId(id));assert.equal(a.p.outfit,skins[id]);
    assert.match(h.label(),new RegExp(options[id].name));assert.equal(h.depth(),0);
   }
  }
 }
});
test('Fury shows Warrior cleave but ranged classes attack with their own weapon and a stationary target',()=>{
 const h=setup();
 for(const id of ids){
  h.select(id);h.actors.length=h.enemies.length=h.projectiles.length=h.rects.length=0;h.paint(810);
  assert.equal(h.actors[0].id,id);
  assert.ok(h.actors[0].g.attackState, id+' attack pose');
  assert.equal(h.enemies.length,id==='warrior'?3:1);
  if(id==='necromancer')assert.equal(h.projectiles.length,1);
  if(id==='ranger')assert.ok(h.rects.some(r=>r[0]===-19&&r[1]===-1&&r[2]===19));
  if(id==='sorcerer')assert.ok(h.rects.some(r=>r[0]===-8&&r[1]===-8&&r[2]===16));
  const enemyX=h.enemies[0].x;h.enemies.length=0;h.paint(1000);
  if(id==='warrior')assert.ok(h.enemies[0].x>enemyX);else assert.equal(h.enemies[0].x,enemyX);
 }
});
test('Switching class with the shared skill preview open restarts the animation rather than closing it',()=>{
 let listener,stopped=0,closed=0;const panel={hidden:false},shop={hidden:false};
 const context={previewId:'rift',previewStart:4,window:{addEventListener:(name,fn)=>{assert.equal(name,'sg-class-change');listener=fn;}},document:{getElementById:id=>id==='abilityPreview'?panel:shop},stopPreviewAudio:()=>stopped++,closeSkillPreview:()=>closed++,performance:{now:()=>123}};
 const code=section('// A class selection changes the preview','for(const b of document.querySelectorAll(\'.character-tabs button\'))');
 runInNewContext(code,context);listener();assert.equal(context.previewId,'rift');assert.equal(context.previewStart,123);assert.equal(stopped,1);assert.equal(closed,0);
 panel.hidden=true;listener();assert.equal(closed,1);
});
