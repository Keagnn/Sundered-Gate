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
