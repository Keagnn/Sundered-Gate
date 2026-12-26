// Keep native selection/callout menus out of the play surface without
// cancelling pointer, click, or touch events used by game controls.
const editable='input, textarea, select, [contenteditable]:not([contenteditable="false"])';

export function installArenaGestureGuards(shell){
 const suppressNativeSelection=event=>{
  const target=typeof event.target?.closest==='function'?event.target:event.target?.parentElement;
  if(target?.closest?.(editable))return;
  if(event.cancelable)event.preventDefault();
 };
 for(const type of ['selectstart','contextmenu','dblclick']){
  shell.addEventListener(type,suppressNativeSelection,{capture:true});
 }
}

// Floating control uses the same movement vector as the fixed stick. Read
// layout only when a gesture starts, never while the thumb is moving.
const bounded=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export function joystickVector(dx,dy,range){
 const length=Math.hypot(dx,dy);if(!length||!Number.isFinite(length))return {x:0,y:0};
 const strength=Math.min(1,length/Math.max(1,range));
 return {x:dx/length*strength,y:dy/length*strength};
}

export function floatingJoystickPosition(touch,arena,size,topHud,bottomHud){
 const gap=8,w=Math.min(size.width,arena.width),h=Math.min(size.height,arena.height);
 const maxX=Math.max(0,arena.width-w-gap),minX=Math.min(gap,maxX);
 const maxY=Math.max(0,arena.height-h-gap);
 // Keep the footprint above health/XP whenever space allows. A top HUD
 // may occupy a large portion of landscape viewports, so prioritize the
 // bottom HUD when both exclusions cannot fit the whole stick.
 const bottomLimit=bottomHud&&bottomHud.height>0?bottomHud.top-arena.top-h-gap:maxY;
 const hiY=bounded(bottomLimit,0,maxY);
 const topLimit=topHud&&topHud.height>0?topHud.bottom-arena.top+gap:gap;
 const loY=bounded(topLimit,0,hiY);
 return {
  left:bounded(touch.x-arena.left-w/2,minX,maxX),
  top:bounded(touch.y-arena.top-h/2,loY,hiY)
 };
}

export function installArenaJoystick({shell,canvas,base,knob,topHud,bottomHud,isPlaying,onStart=()=>{}}){
 const state={x:0,y:0,pointerId:null,reset};
 let originX=0,originY=0,range=58,travel=32,captureTarget=null;
 function paint(){
  knob.style.left=`calc(50% + ${state.x*travel}px)`;
  knob.style.top=`calc(50% + ${state.y*travel}px)`;
 }
 function reset(){
  const id=state.pointerId,target=captureTarget;
  state.pointerId=null;captureTarget=null;state.x=state.y=0;
  if(id!==null&&target?.hasPointerCapture?.(id)){try{target.releasePointerCapture(id);}catch{}}
  base.classList.remove('joystick-floating');
  base.style.removeProperty('left');base.style.removeProperty('top');base.style.removeProperty('bottom');
  paint();
 }
 function move(event){
  if(event.pointerId!==state.pointerId||!isPlaying())return;
  const v=joystickVector(event.clientX-originX,event.clientY-originY,range);
  state.x=v.x;state.y=v.y;paint();
  if(event.cancelable)event.preventDefault();
 }
 function begin(event,floating,target){
  if(!isPlaying()||state.pointerId!==null||(floating&&event.pointerType==='mouse'))return;
  if(event.cancelable)event.preventDefault();
  onStart();state.pointerId=event.pointerId;captureTarget=target;
  // The canvas owns capture even after the visual joystick is moved over it.
  try{target.setPointerCapture(event.pointerId);}catch{}
  if(floating)base.classList.add('joystick-floating');
  const rect=base.getBoundingClientRect(),knobRect=knob.getBoundingClientRect();
  const width=rect.width||112,height=rect.height||112;
  travel=Math.max(0,Math.min(32,(Math.min(width,height)-(knobRect.width||52))/2-3));
  if(floating){
   originX=event.clientX;originY=event.clientY;range=58;
   const pos=floatingJoystickPosition({x:originX,y:originY},shell.getBoundingClientRect(),{width,height},topHud?.getBoundingClientRect(),bottomHud?.getBoundingClientRect());
   base.style.left=pos.left+'px';base.style.top=pos.top+'px';base.style.bottom='auto';
  }else{
   originX=rect.left+width/2;originY=rect.top+height/2;range=width*.34;
  }
  // An off-stick touch begins neutral, even when its visual center was
  // clamped away from the screen edge or HUD.
  move(event);
 }
 function end(event){if(event.pointerId===state.pointerId)reset();}
 for(const [target,floating] of [[canvas,true],[base,false]]){
  target.addEventListener('pointerdown',event=>begin(event,floating,target));
  target.addEventListener('pointermove',move);
  for(const name of ['pointerup','pointercancel','lostpointercapture'])target.addEventListener(name,end);
 }
 return state;
}

// Reuse the same build DOM (including open state and scroll position) as the
// device rotates or switches input type. No layout reads or per-frame work.
export function installResponsiveBuildDock({build,desktopDock,mobileDock,media}){
 if(!build||!desktopDock||!mobileDock||!media)return;
 const sync=()=>{
  const dock=media.matches?mobileDock:desktopDock;
  if(build.parentElement===dock)return;
  if(media.matches)dock.append(build);else dock.prepend(build);
 };
 sync();
 if(media.addEventListener)media.addEventListener('change',sync);
 else media.addListener?.(sync);
}
