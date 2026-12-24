// Audio assets are original generated recordings; no synthesis in the game loop.
const base='./audio/warden/';
const setting='sg-menu-music-off';
const cues={transform:[1,.75],step:[2,.40],launch:[3,.56],impact:[4,.60],sweep:[2,.70],thrust:[2,.74],shell:[2,.65]};
let active=false,paused=false,allowed=true,music=null,attempting=false,failed=false;
const pools=new Map();let musicLevel=1,effectLevel=1;
export function setGuardianLevels(m,e){musicLevel=m;effectLevel=e;if(music)music.volume=.30*m;for(const [name,pool] of pools)for(const voice of pool)voice.volume=cues[name][1]*e;}
try{allowed=localStorage.getItem(setting)!=='true';}catch{}
function updateButton(){
 const button=document.getElementById('guardianMusicBtn');if(!button)return;
 button.hidden=!active;button.disabled=failed;button.textContent=failed?'MUSIC UNAVAILABLE':!allowed?'MUSIC OFF':music?.paused?'ENABLE MUSIC':'MUSIC ON';
 button.setAttribute('aria-pressed',String(!!music&&!music.paused&&allowed));
}
function ensure(){
 if(music)return;
 music=new Audio(base+'battle.mp3');music.loop=true;music.volume=.30*musicLevel;music.preload='auto';
 music.addEventListener('error',()=>{failed=true;updateButton();});
 for(const [name,[voices,volume]] of Object.entries(cues)){
  const pool=Array.from({length:voices},()=>{const a=new Audio(base+name+'.mp3');a.preload='auto';a.volume=volume*effectLevel;return a;});
  pools.set(name,pool);
 }
}
export function retryGuardianMusic(){
 if(!active||paused||!allowed||failed||document.hidden||attempting||!music?.paused)return;
 attempting=true;Promise.resolve(music.play()).catch(()=>{}).finally(()=>{attempting=false;updateButton();});
}
export function startGuardianAudio(){
 if(active)return;ensure();active=true;paused=false;updateButton();retryGuardianMusic();
}
export function pauseGuardianAudio(){
 if(!active)return;paused=true;music?.pause();
 for(const pool of pools.values())for(const cue of pool)cue.pause();
 updateButton();
}
export function resumeGuardianAudio(){if(!active)return;paused=false;retryGuardianMusic();}
export function stopGuardianAudio(){
 if(!active)return;pauseGuardianAudio();active=false;music.currentTime=0;updateButton();
}
export function playGuardianCue(name){
 if(!active||paused||document.hidden)return;
 const pool=pools.get(name);if(!pool)return;
 const voice=pool.find(a=>a.paused||a.ended);if(!voice)return;
 try{voice.currentTime=0;Promise.resolve(voice.play()).catch(()=>{});}catch{}
}
export function toggleGuardianMusic(){
 allowed=!allowed||!!music?.paused&&!paused;if(!allowed)music?.pause();
 try{localStorage.setItem(setting,String(!allowed));}catch{}
 retryGuardianMusic();updateButton();
}
