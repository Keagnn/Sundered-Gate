import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = path => readFile(new URL('../public/' + path, import.meta.url),'utf8');

test('Main menu preserves all interactive screens and links', async()=>{
 const html=await read('index.html');
 for(const id of ['homeScreen','scoresScreen','characterScreen','leaderboardList','musicToggle','characterForm'])
   assert.match(html,new RegExp('id="'+id+'"'));
 assert.match(html,/href="\/classes\.html"/);
 assert.match(html,/antiquity\.css/);
 assert.match(html,/home\.js/);
});
test('Class selection and realm atlas maintain browser play path',async()=>{
 const classes=await read('classes.html'),map=await read('maps.html');
 assert.match(classes,/id="confirmClass"/);
 assert.match(classes,/class="selection"/);
 assert.equal((classes.match(/class="roster-tile/g)||[]).length,9);
 assert.match(classes,/id="previewFigure"/);
 assert.match(classes,/id="classLore"/);
 assert.match(classes,/id="attackName"/);
 assert.match(classes,/sg-selected-class/);
 const selectScript=classes.match(/<script>([\\s\\S]*?)<\\/script>/)?.[1];
 assert.ok(selectScript,'Class selector has interactive code');
 assert.doesNotThrow(()=>new Function(selectScript));
 assert.match(classes,/href="\/maps\.html\?class=warrior"/);
 assert.match(map,/realm-atlas\.svg/);
 assert.match(map,/\/play\.html\?map=broken-threshold/);
 for(const name of ['The Broken Threshold','The Ashen Wastes','The Gilded Bastion','The Hollow Cathedral'])assert.ok(map.includes(name));
 assert.equal((map.match(/class="realm-marker /g)||[]).length,4);
 assert.equal((map.match(/class="realm-marker locked /g)||[]).length,3);
 assert.match(map,/<a class="realm-marker current r-threshold" href="\/play\.html\?map=broken-threshold"/);
 assert.match(map,/REALM SEALED — NOT YET AVAILABLE/);
 assert.match(map,/window\.location\.assign\('\/play\.html\?map=broken-threshold'\)/);
 assert.equal((map.match(/<button[^>]+class="realm-marker locked /g)||[]).length,3);
 const script=map.match(/<script>([\s\S]*?)<\/script>/)?.[1];
 assert.ok(script,'Map contains a controller');
 assert.doesNotThrow(()=>new Function(script));
});
test('Arena remains playable with the original HUD and game module',async()=>{
 const html=await read('play.html'),game=await read('game.js');
 for(const id of ['gameCanvas','gameShell','startBtn','pauseBtn','restartBtn','upgradeOverlay','healthBar','xpBar','scoreForm'])
  assert.ok(html.includes('id="'+id+'"'),id);
 assert.match(html,/type="module" src="\.\/game\.js"/);
 assert.match(html,/antiquity\.css/);
 assert.doesNotMatch(html,/id="warriorSkill"/);
 assert.match(game,/function resolveCleave\(/);
 assert.doesNotMatch(game,/function warriorWhirlwind\(/);
});
test('Local static web server can serve original illustrated map',async()=>{
 const atlas=await read('realm-atlas.svg');
 const css=await read('tome.css');
 assert.match(atlas,/<svg[\s\S]*?viewBox="0 0 1400 820"/);
 assert.match(atlas,/<\/svg>\s*$/);
 assert.match(atlas,/id="mountain"/);
 assert.match(atlas,/id="pine"/);
 assert.match(css,/\.tome-action/);
});
