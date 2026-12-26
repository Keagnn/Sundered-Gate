import test from 'node:test';
import assert from 'node:assert/strict';
import {drawRanger} from '../public/ranger-animation.js';

// Read the actual pixel-frame raster without a browser or external assets.
function rasterize(dir,pose='idle',phase=0,outfit='default'){
 const pixels=new Map();
 const ctx={fillStyle:'',save(){},restore(){},translate(){},scale(){},rotate(){},beginPath(){},ellipse(){},fill(){},
  fillRect(x,y,w,h){for(let i=x;i<x+w;i++)for(let j=y;j<y+h;j++)pixels.set(i+','+j,this.fillStyle);}};
 const p={x:0,y:0,hp:100,turn:dir*Math.PI/4,moving:pose==='run',gaitPhase:phase,animationClock:0,outfit};
 drawRanger(ctx,p,pose==='attack'?{attackState:{t:phase,duration:1,angle:p.turn}}:{});
 return pixels;
}
test('Default Ranger has one connected cloth crown, off-head fletching and a directional face in every pose',()=>{
 for(let d=0;d<8;d++)for(const pose of ['idle','run','attack'])for(const phase of [0,.25,.5,.75]){
  const pixels=rasterize(d,pose,phase);
  const crown=[...pixels].filter(([k,c])=>{const [x,y]=k.split(',').map(Number);return x>=16&&x<=31&&y>=1&&y<=10&&c==='#536b45';});
  assert.ok(crown.length>=10,'visible green crown '+d+'/'+pose);
  const top=Math.min(...crown.map(([k])=>Number(k.split(',')[1])))-1;
  // The crown has a continuous outline and no green cap ornament above it.
  for(let y=top;y<top+4;y++){
   const row=[];for(let x=18;x<=30;x++)if(['#15141a','#536b45','#738554','#354733','#435c40'].includes(pixels.get(x+','+y)))row.push(x);
   assert.ok(row.length>=4,'continuous hood outline');
  }
  for(const [k,c] of pixels)if(c==='#c8bd95'){const [x,y]=k.split(',').map(Number);assert.ok(x<16||x>31);assert.ok(y>top,'fletching below hood crown');}
  if(d<=4)assert.ok([...pixels].some(([k,c])=>{const [x,y]=k.split(',').map(Number);return x>=16&&x<=32&&y>=top+5&&y<=top+13&&c==='#29241e';}),'visible eye');
 }
});
test('Crystal Elf keeps the original unhooded silver hair and circlet',()=>{
 for(let d=0;d<8;d++){
  const pixels=rasterize(d,'idle',0,'ranger_crystal_elf');
  assert.ok([...pixels.values()].includes('#d8e2ee'));assert.ok([...pixels.values()].includes('#6cd1e6'));
 }
});
