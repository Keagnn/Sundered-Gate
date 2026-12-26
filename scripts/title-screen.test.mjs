import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL('../public/' + path, import.meta.url), 'utf8');

test('Title screen ships its own optimized chamber artwork and responsive UI', async()=>{
  const html=await read('index.html'),css=await read('title-screen.css');
  const asset=await readFile(new URL('../public/threshold-chamber.webp',import.meta.url));
  assert.equal(asset.toString('ascii',0,4),'RIFF');
  assert.equal(asset.toString('ascii',8,12),'WEBP');
  assert.ok(asset.length<450_000,'Keep title artwork lightweight for mobile');
  assert.match(html,/rel="preload" as="image" href="\/threshold-chamber\.webp"/);
  assert.match(html,/href="\/title-screen\.css"/);
  assert.match(css,/url\('\/threshold-chamber\.webp'\)/);
  assert.match(html,/aria-label="Sundered Gate"/);
  assert.doesNotMatch(html,/realm-menu-pixel\.svg/);
  assert.match(css,/prefers-reduced-motion/);
  assert.match(css,/max-aspect-ratio/);
});

test('All existing title-screen actions and audio controls are preserved', async()=>{
  const html=await read('index.html');
  for(const id of ['homeScreen','scoresScreen','characterScreen','leaderboardList','musicToggle','characterForm','menuSoundtrack','warriorPreview'])
    assert.match(html,new RegExp('id="'+id+'"'));
  assert.match(html,/href="\/classes\.html"/);
  assert.match(html,/data-open="scores"/);
  assert.match(html,/<a[^>]*href="\/account\.html"[^>]*>\s*<span id="accountMenuLabel">/);
  assert.match(html,/creativecommons\.org\/licenses\/by\/4\.0\//);
  assert.match(html,/src="\/home\.js(?:\?[^"]*)?"/);
});
