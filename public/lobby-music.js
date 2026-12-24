/* One soundtrack at a time across the title screen and all out-of-run lobby pages. */
(()=>{
 const title=document.getElementById('menuSoundtrack');
 const homeScreen=document.getElementById('homeScreen');
 const toggle=document.getElementById('musicToggle');
 const label=document.getElementById('musicToggleText');
 const credit=document.querySelector('.music-credit');
 const MUTE='sg-menu-music-off',LEVELS='sg-audio-levels',POSITION='sg-lobby-playhead-v1';
 const lobby=new Audio('/audio/lobby-reverie.mp3?v=1');
 lobby.loop=true;lobby.preload='none';
 let active=null,pageActive=true;
 const pending=new Map(),blocked=new Set();
 const read=(storage,key)=>{try{return window[storage].getItem(key);}catch{return null;}};
 let allowed=read('localStorage',MUTE)!=='true';
 const clamp=n=>Math.min(1,Math.max(0,Number.isFinite(n)?n:1));
 function levels(){
  try{const v=JSON.parse(read('localStorage',LEVELS)||'{}')||{};return clamp(v.master)*clamp(v.music);}catch{return 1;}
 }
 const position=Number(read('sessionStorage',POSITION));
 if(Number.isFinite(position)&&position>0){
  // Media elements may defer a seek until their metadata becomes available.
  try{lobby.currentTime=position;}catch{}
  lobby.addEventListener('loadedmetadata',()=>{
   if(lobby.currentTime<.1&&Number.isFinite(lobby.duration)&&lobby.duration>0){
    try{lobby.currentTime=position%lobby.duration;}catch{}
   }
  },{once:true});
 }
 function rememberLobby(){
  if(active!==lobby||lobby.readyState<1||!Number.isFinite(lobby.currentTime))return;
  try{window.sessionStorage.setItem(POSITION,String(lobby.currentTime));}catch{}
 }
 function updateControl(){
  if(credit)credit.hidden=active!==title;
  if(!toggle)return;
  const failed=Boolean(active?.error),playing=Boolean(active&&!active.paused&&!active.ended);
  toggle.setAttribute('aria-pressed',String(playing));
  toggle.setAttribute('aria-label',playing?'Mute music':'Enable music');
  toggle.title=playing?'Mute music':'Enable music';
  if(label)label.textContent=failed?'MUSIC UNAVAILABLE':playing?'MUSIC ON':!allowed||!levels()?'MUSIC OFF':active===lobby&&blocked.has(lobby)?'TAP FOR MUSIC':active===lobby?'MUSIC STARTING…':'ENABLE MUSIC';
  toggle.disabled=failed;
 }
 function canPlay(track){return track===active&&pageActive&&!document.hidden&&allowed&&levels()>0;}
 function pauseAll(){
  rememberLobby();pending.clear();if(title){title.autoplay=false;title.pause();}lobby.autoplay=false;lobby.pause();updateControl();
 }
 function sync(fromGesture=false){
  const next=title&&homeScreen&&!homeScreen.hidden?title:lobby;
  if(active!==next){rememberLobby();if(active){pending.delete(active);active.autoplay=false;active.pause();}active=next;}
  if(title)title.volume=.32*levels();
  lobby.volume=.38*levels();
  if(!canPlay(active)){pauseAll();return;}
  const track=active;
  // Let the browser prepare and autoplay the lobby track as soon as it becomes active.
  // The front page retains its existing soundtrack and does not preload lobby audio.
  if(track===lobby){lobby.preload='auto';lobby.autoplay=true;}
  updateControl();
  if(!track.paused||track.error||(!fromGesture&&pending.has(track)))return;
  // Retry directly inside a trusted gesture, even if an earlier autoplay attempt is unresolved.
  const attempt={};pending.set(track,attempt);
  try{Promise.resolve(track.play()).then(()=>{if(pending.get(track)===attempt)blocked.delete(track);if(!canPlay(track))track.pause();}).catch(err=>{if(pending.get(track)===attempt&&err?.name==='NotAllowedError')blocked.add(track);}).finally(()=>{if(pending.get(track)===attempt)pending.delete(track);updateControl();});}catch{if(pending.get(track)===attempt)pending.delete(track);updateControl();}
 }
 toggle?.addEventListener('click',()=>{
  allowed=!(active&&!active.paused);
  try{window.localStorage.setItem(MUTE,String(!allowed));}catch{}
  sync(true);
 });
 const unlock=event=>{if(event.target?.closest?.('#musicToggle'))return;sync(true);};
 // Touch platforms may only grant activation on pointerup/click rather than pointerdown.
 for(const name of ['pointerdown','pointerup','touchend','click','keydown'])document.addEventListener(name,unlock,{capture:true,passive:true});
 window.addEventListener('sg-menu-screen',()=>sync(true));
 window.addEventListener('focus',()=>sync());
 lobby.addEventListener('canplay',()=>sync());
 window.addEventListener('storage',event=>{if(event.key===MUTE||event.key===LEVELS||event.key===null){allowed=read('localStorage',MUTE)!=='true';sync();}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseAll();else sync();});
 window.addEventListener('pagehide',()=>{pageActive=false;pauseAll();});
 window.addEventListener('pageshow',()=>{pageActive=true;sync();});
 for(const track of [title,lobby].filter(Boolean)){
  track.addEventListener('play',()=>{if(!canPlay(track))track.pause();else blocked.delete(track);updateControl();});
  for(const event of ['pause','error'])track.addEventListener(event,updateControl);
 }
 sync();
})();
