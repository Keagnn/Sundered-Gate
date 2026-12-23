import test from 'node:test';
import assert from 'node:assert/strict';
import {drawSorcerer} from '../public/sorcerer-animation.js';

// Capture the final composited pixel colors, including any later occlusion.
function pixels(dir,phase,pose='run'){
 const pixels=new Map();
 const ctx={save(){},restore(){},translate(){},scale(){},rotate(){},beginPath(){},ellipse(){},fill(){},
  fillRect(x,y,w,h){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)pixels.set(i+','+j,{x:i,y:j,color:this.fillStyle});}};
 const p={x:0,y:0,hp:150,turn:dir*Math.PI/4,moving:pose==='run',gaitPhase:phase,animationClock:phase*8,hurtTimer:0};
 const g=pose==='skill'?{skillState:{t:phase,duration:1,angle:p.turn}}:pose==='attack'?{attackState:{t:phase,hitAt:0,duration:1,angle:p.turn}}:{};
 drawSorcerer(ctx,p,g);
 return [...pixels.values()];
}

test('Staff crystal and shaft stay visible in all eight directions throughout each walk cycle',()=>{
 for(let dir=0;dir<8;dir++)for(let frame=0;frame<24;frame++){
  const p=pixels(dir,(frame+.25)/24);
  assert.ok(p.filter(q=>q.color==='#effaff'&&(q.x<12||q.x>36)).length>=4,'crystal hidden: '+dir+'/'+frame);
  assert.ok(p.filter(q=>q.color==='#c9a36a'&&(q.x<12||q.x>36)&&q.y>15).length>=18,'shaft hidden: '+dir+'/'+frame);
 }
});

test('Front-facing robe covers the legs with a short, animated boot stride',()=>{
 const frames=Array.from({length:24},(_,i)=>pixels(2,(i+.25)/24));
 for(const p of frames){
  assert.ok(p.filter(q=>q.color==='#465a75'&&q.y>=30&&q.y<37).length===0,'exposed leg above hem');
  assert.ok(p.filter(q=>q.x>=13&&q.x<=35).every(q=>q.y<=41),'foot extends too far');
 }
 assert.ok(new Set(frames.map(p=>JSON.stringify(p.filter(q=>q.y>=37&&q.x>=13&&q.x<=35)))).size>4,'boots must animate');
});

test('Staff crystal is visible during idle and spellcasting in all directions',()=>{
 for(let dir=0;dir<8;dir++)for(const pose of ['idle','attack','skill'])for(let i=0;i<8;i++){
  const p=pixels(dir,(i+.25)/8,pose);
  assert.ok(p.some(q=>q.color==='#effaff'&&(q.x<12||q.x>36)),pose+' crystal hidden: '+dir+'/'+i);
 }
});
