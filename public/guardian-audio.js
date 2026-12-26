// Audio assets are original generated recordings; no synthesis in the game loop.
const base='./audio/warden/';
const musicSources={warden:base+'battle.mp3',archon:'./audio/archon/battle.mp3'};
const setting='sg-menu-music-off';
const cues={transform:[1,.75],step:[2,.40],launch:[3,.56],impact:[4,.60],sweep:[2,.70],thrust:[2,.74],shell:[2,.65]};
let active=false,paused=false,allowed=true,music=null,musicRealm=null,attempting=null,failed=false;
const pools=new Map();let musicLevel=1,effectLevel=1;
export function setGuardianLevels(m,e){musicLevel=m;effectLevel=e;if(music)music.volume=.30*m;for(const [name,pool] of pools)for(const voice of pool)voice.volume=cues[name][1]*e;}
try{allowed=localStorage.getItem(setting)!=='true';}catch{}
function updateButton(){
 const button=document.getElementById('guardianMusicBtn');if(!button)return;
 button.hidden=!active;button.disabled=failed;button.textContent=failed?'MUSIC UNAVAILABLE':!allowed?'MUSIC OFF':music?.paused?'ENABLE MUSIC':'MUSIC ON';
 button.setAttribute('aria-pressed',String(!!music&&!music.paused&&allowed));
}
function ensure(realm){
 if(music&&musicRealm===realm)return;
 if(music){music.pause();music.currentTime=0;attempting=null;}
 musicRealm=realm;failed=false;
 const track=new Audio(musicSources[realm]);music=track;track.loop=true;track.volume=.30*musicLevel;track.preload='auto';
 track.addEventListener('error',()=>{if(music===track){failed=true;updateButton();}});
 track.addEventListener('canplay',()=>{if(music===track)retryGuardianMusic();});
 track.addEventListener('playing',()=>{if(music!==track||!canPlay())track.pause();updateButton();});
 track.addEventListener('pause',updateButton);
 if(realm==='warden'&&!pools.size)for(const [name,[voices,volume]] of Object.entries(cues)){
  const pool=Array.from({length:voices},()=>{const a=new Audio(base+name+'.mp3');a.preload='auto';a.volume=volume*effectLevel;return a;});pools.set(name,pool);
 }
}
function canPlay(){return active&&!paused&&allowed&&!failed&&!document.hidden;}
export function retryGuardianMusic(fromGesture=false){
 if(!canPlay()||!music?.paused||(!fromGesture&&attempting))return;
 // A trusted gesture can unlock playback even while an earlier autoplay
 // promise is still pending. Ignore older settlements, not the gesture.
 const token={},track=music;attempting=token;
 const finish=()=>{if(attempting===token)attempting=null;updateButton();};
 try{Promise.resolve(track.play()).then(()=>{if(music!==track||!canPlay())track.pause();}).catch(()=>{}).finally(finish);}
 catch{finish();}
}
export function startGuardianAudio(realm='warden'){
 realm=realm==='archon'?'archon':'warden';if(active&&musicRealm===realm)return;ensure(realm);active=true;paused=false;updateButton();retryGuardianMusic();
}
export function pauseGuardianAudio(){
 if(!active)return;paused=true;attempting=null;music?.pause();
 for(const pool of pools.values())for(const cue of pool)cue.pause();
 updateButton();
}
export function resumeGuardianAudio(){if(!active)return;paused=false;retryGuardianMusic(true);}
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
 retryGuardianMusic(true);updateButton();
}
