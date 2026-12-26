import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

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
 const selectScript=classes.match(/<script>([\s\S]*?)<\/script>/)?.[1];
 assert.ok(selectScript,'Class selector has interactive code');
 assert.doesNotThrow(()=>new Function(selectScript));
 assert.match(classes,/href="\/maps\.html\?class=warrior"/);
 assert.match(map,/src="\/realm-atlas-pixel\.webp"/);
 assert.match(map,/\/play\.html\?map=broken-threshold/);
 for(const name of ['The Broken Threshold','The Ashen Wastes','The Gilded Bastion','The Hollow Cathedral'])assert.ok(map.includes(name));
 assert.equal((map.match(/class="realm-marker /g)||[]).length,4);
 assert.equal((map.match(/<button[^>]+class="realm-marker locked [^"]+"[^>]*\bdisabled\b/g)||[]).length,2);
 assert.match(map,/<a class="realm-marker current r-threshold" href="\/play\.html\?map=broken-threshold"/);
 const script=map.match(/<script>([\s\S]*?)<\/script>/)?.[1];
 assert.ok(script,'Map contains a controller');
 const links={threshold:{},ashen:{}};
 runInNewContext(script,{location:{search:'?class=ranger&weapon=ranger_void_bow&dev=1'},URLSearchParams,document:{querySelector:selector=>selector.includes('threshold')?links.threshold:links.ashen}});
 assert.equal(links.threshold.href,'/play.html?map=broken-threshold&class=ranger&weapon=ranger_void_bow&dev=1');
 assert.equal(links.ashen.href,'/play.html?map=ashen-wastes&class=ranger&weapon=ranger_void_bow&dev=1');
 assert.match(map,/<a class="realm-marker current r-ashen" href="\/play\.html\?map=ashen-wastes"/);
 assert.match(map,/threshold_cleared/);
 assert.match(map,/CONQUERED · REPLAY/);
 assert.doesNotMatch(map,/COMING SOON/);
});
test('Arena remains playable with the original HUD and game module',async()=>{
 const html=await read('play.html'),game=await read('game.js');
 for(const id of ['gameCanvas','gameShell','startBtn','pauseBtn','restartBtn','upgradeOverlay','healthBar','xpBar','scoreForm'])
  assert.ok(html.includes('id="'+id+'"'),id);
 assert.match(html,/type="module" src="\.\/game\.js(?:\?[^"]*)?"/);
 assert.match(html,/antiquity\.css/);
 assert.doesNotMatch(html,/id="warriorSkill"/);
 assert.match(game,/function resolveCleave\(/);
 assert.doesNotMatch(game,/function warriorWhirlwind\(/);
});
test('Pixel atlas shows the Broken Threshold in the volcanic southeast without card overlays',async()=>{
 const map=await read('maps.html'),css=await read('realm-selection.css');
 const asset=await readFile(new URL('../public/realm-atlas-pixel.webp',import.meta.url));
 assert.equal(asset.toString('ascii',0,4),'RIFF');
 assert.equal(asset.toString('ascii',8,12),'WEBP');
 assert.ok(asset.length<500_000,'The complete pixel map must stay lightweight for mobile');
 assert.match(css,/\.r-threshold\{left:74%;top:72%\}/);
 assert.match(css,/\.r-hollow\{left:25%;top:28%\}/);
 assert.match(css,/\.r-ashen\{left:25%;top:72%\}/);
 assert.match(css,/\.realm-marker\{[^}]*background:none;box-shadow:none/);
 assert.match(css,/\.atlas-canvas\{[^}]*aspect-ratio:16\/9/);
 assert.match(css,/@media\(max-width:700px\)/);
 assert.doesNotMatch(map,/min-width:860px|CLICK TO ENTER|realm-atlas\.svg/);
 assert.match(map,/class="realm-lock"|realm-lock/);
 assert.match(map,/aria-label="Enter The Broken Threshold, playable volcanic realm"/);
});

test('Chapter I lore connects the title, Exiles and death screen without replacing run instructions',async()=>{
 const home=await read('index.html'),classes=await read('classes.html'),map=await read('maps.html'),play=await read('play.html'),game=await read('game.js');
 assert.match(home,/Heaven rejects you\. Hell desires you\. <em>Death cannot keep you\.<\/em>/);
 assert.match(classes,/Once sworn to the Ascendancy/);
 assert.match(classes,/A guide to survivors of the Ashen Wastes/);
 assert.match(classes,/studied fragments of the shattered Eternal Gate/);
 assert.match(map,/The Eternal Gate shattered\. Choose an open gate\./);
 assert.match(map,/The Broken Threshold and Ashen Wastes are open/);
 assert.match(play,/id="endLore"/);
 assert.match(game,/The Warden falls\. The Gate still whispers\./);
 assert.match(game,/The Archon falls\. The Gate still whispers\./);
 assert.match(game,/WAIT FOR THE SHELL TO OPEN/);
 assert.match(game,/Start your run to enable combat audio/);
 assert.match(play,/Choose one fragment of power for this run/);
});

test('Ashen Wastes public entry saves progression and blocks the boosted developer preset',async()=>{
 const source=await read('game.js'),map=await read('maps.html');
 assert.match(source,/const ashenRealm=[^;]+get\('map'\)==='ashen-wastes';/);
 assert.match(source,/if\(ashenRealm&&developerMode&&new URLSearchParams\(location.search\).get\('build'\)==='archon'\)/);
 assert.match(source,/const ready=developerMode\|\|await initProgress\(\)/);
 assert.match(source,/if\(!developerMode\)beginProgressRun\(classId\)/);
 assert.match(source,/if\(!developerMode&&!ashenRealm\)markThresholdCleared\(\)/);
 assert.match(source,/mapId:ashenRealm\?'ashen-wastes':'broken-threshold'/);
 assert.match(map,/<a class="realm-marker current r-ashen"/);
});
