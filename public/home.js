'use strict';
const screens = {
  home: document.getElementById('homeScreen'),
  scores: document.getElementById('scoresScreen'),
  character: document.getElementById('characterScreen')
};
const $ = id => document.getElementById(id);
let current = 'home';
let leaderboardRequest = null;

function showScreen(next) {
  if (!screens[next]) return;
  for (const [name, screen] of Object.entries(screens)) screen.hidden = name !== next;
  current = next;
  if (next === 'scores') refreshScores();
  if (next === 'character') readName();
  const focusTarget = screens[next].querySelector('button, a');
  if (focusTarget && next !== 'home') focusTarget.focus({ preventScroll:true });
}

document.querySelectorAll('[data-open]').forEach(button => {
  button.addEventListener('click', () => showScreen(button.dataset.open));
});
document.querySelectorAll('[data-back]').forEach(button => {
  button.addEventListener('click', () => showScreen('home'));
});
window.addEventListener('keydown', event => {
  if (event.key === 'Escape' && current !== 'home') { event.preventDefault(); showScreen('home'); }
});

function minutes(seconds) {
  const sec = Math.max(0, Math.floor(Number(seconds) || 0));
  return `${String(Math.floor(sec/60)).padStart(2, '0')}:${String(sec%60).padStart(2, '0')}`;
}
function renderScores(scores) {
  const root = $('leaderboardList');
  root.replaceChildren();
  if (!scores.length) {
    const message = document.createElement('p');
    message.className = 'board-message';
    message.textContent = 'The chronicle is empty. Be the first exile to claim a place.';
    root.append(message);
    return;
  }
  scores.slice(0, 20).forEach((score, i) => {
    const row = document.createElement('div'); row.className = 'score-row';
    const rank = document.createElement('span'); rank.className = 'score-rank'; rank.textContent = String(i+1).padStart(2,'0');
    const player = document.createElement('div'); player.className = 'score-person';
    const name = document.createElement('strong'); name.textContent = score.player_name || 'Unnamed Exile';
    const detail = document.createElement('small'); detail.textContent = `LEVEL ${Number(score.level) || 1}  /  ${minutes(score.duration_seconds)} SURVIVED`;
    player.append(name, detail);
    const points = document.createElement('span'); points.className = 'score-points'; points.textContent = Number(score.score || 0).toLocaleString();
    row.append(rank, player, points); root.append(row);
  });
}
async function refreshScores() {
  if (leaderboardRequest) leaderboardRequest.abort();
  const controller = new AbortController(); leaderboardRequest = controller;
  const root = $('leaderboardList');
  root.setAttribute('aria-busy', 'true');
  const refresh = $('refreshBoardBtn'); refresh.disabled = true;
  try {
    const timer = setTimeout(() => controller.abort(), 7000);
    let response;
    try { response = await fetch('/api/leaderboard', {signal:controller.signal,cache:'no-store'}); }
    finally { clearTimeout(timer); }
    if (!response.ok) throw new Error(`Server returned ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data.scores)) throw new Error('Unexpected response');
    $('boardScope').textContent = data.scope === 'local' ? 'LOCAL DEVELOPMENT' : 'GLOBAL';
    $('boardMessage').textContent = data.scope === 'local' ? 'Local test scores only. Global board requires deployment.' : 'Live shared records · All-time ranking';
    renderScores(data.scores);
  } catch (error) {
    if (controller.signal.aborted && leaderboardRequest !== controller) return;
    $('boardScope').textContent = 'UNAVAILABLE';
    $('boardMessage').textContent = 'Shared scores require a connected server.';
    root.replaceChildren();
    const message = document.createElement('p');message.className='board-message';
    message.textContent = 'The chronicle is unreachable. You can still enter the breach and play.';
    root.append(message);
  } finally {
    if (leaderboardRequest === controller) { leaderboardRequest = null; refresh.disabled=false; root.setAttribute('aria-busy','false'); }
  }
}
$('refreshBoardBtn').addEventListener('click', refreshScores);

function readName() {
  try { $('exileName').value = localStorage.getItem('sg-player-name') || ''; }
  catch { $('exileName').value = ''; }
  $('saveStatus').textContent = 'Saved on this device. Use this name when submitting a run.';
}
$('characterForm').addEventListener('submit', e => {
  e.preventDefault();
  const name = $('exileName').value.trim();
  if (!/^[A-Za-z0-9 _-]{2,18}$/.test(name)) { $('saveStatus').textContent = 'Use 2–18 letters, numbers, spaces, _ or -.'; return; }
  try { localStorage.setItem('sg-player-name', name); $('saveStatus').textContent = `Name saved: ${name}. Your legend begins in the breach.`; }
  catch { $('saveStatus').textContent = 'This browser blocked saving. You can still play.'; }
});


// Native, locally hosted menu soundtrack. Browser autoplay policies may require a gesture.
// Respect the player's explicit mute choice on future visits.
const soundtrack = $('menuSoundtrack');
const musicToggle = $('musicToggle');
const musicLabel = $('musicToggleText');
const SOUND_SETTING = 'sg-menu-music-off';
let musicAllowed = true;
let musicFailed = false;
let playerInteracted = false;
try { musicAllowed = localStorage.getItem(SOUND_SETTING) !== 'true'; } catch { /* private browsing */ }
soundtrack.volume = 0.32;

function updateMusicControl() {
  const playing = !soundtrack.paused && !soundtrack.ended;
  musicToggle.setAttribute('aria-pressed', String(playing));
  musicLabel.textContent = musicFailed ? 'MUSIC UNAVAILABLE' : playing ? 'MUSIC ON' : musicAllowed ? 'ENABLE MUSIC' : 'MUSIC OFF';
  musicToggle.setAttribute('aria-label', playing ? 'Pause menu music' : 'Play menu music');
  musicToggle.disabled = musicFailed;
}

async function startMenuMusic() {
  if (!musicAllowed || musicFailed || document.hidden) return;
  try {
    // Calling play() after a click or touch meets mobile autoplay restrictions.
    await soundtrack.play();
  } catch (err) {
    // NotAllowedError is normal before a browser has registered user interaction.
    if (err?.name !== 'NotAllowedError' && err?.name !== 'AbortError') {
      console.warn('Menu music could not start', err);
    }
  } finally { updateMusicControl(); }
}

musicToggle.addEventListener('click', () => {
  playerInteracted = true;
  if (!soundtrack.paused) {
    musicAllowed = false;
    soundtrack.pause();
  } else {
    musicAllowed = true;
    void startMenuMusic();
  }
  try { localStorage.setItem(SOUND_SETTING, String(!musicAllowed)); } catch { /* private browsing */ }
  updateMusicControl();
});

// Resume when a player uses the site for the first time, even if autoplay was blocked.
function unlockSoundtrack(event) {
  if (event.target instanceof Element && event.target.closest('#musicToggle')) return;
  playerInteracted = true;
  if (musicAllowed && soundtrack.paused) void startMenuMusic();
}
document.addEventListener('pointerdown', unlockSoundtrack, {passive:true});
document.addEventListener('keydown', unlockSoundtrack);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) soundtrack.pause();
  else if (playerInteracted && musicAllowed) void startMenuMusic();
  updateMusicControl();
});
soundtrack.addEventListener('play', updateMusicControl);
soundtrack.addEventListener('pause', updateMusicControl);
soundtrack.addEventListener('error', () => { musicFailed = true; updateMusicControl(); });
updateMusicControl();
// Attempt immediate playback when policy permits; otherwise the first gesture starts it.
if (musicAllowed) void startMenuMusic();
