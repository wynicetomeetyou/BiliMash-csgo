/** Capture only inside the explicitly activated mode; never synthesize site events. */
export function bindInput(root,callbacks,signal){
  const on=(target,type,fn,options={})=>target.addEventListener(type,fn,{...options,signal});
  let interacting=false;
  const pressed=new Set();
  const interact=active=>{if(interacting===active)return;interacting=active;callbacks.interact?.(active);};
  const release=()=>{interact(false);pressed.clear();callbacks.up();callbacks.cancelAttack?.();};
  const exit=reason=>{release();callbacks.exit(reason);};
  const layout=reason=>{release();callbacks.layout?.(reason);};
  const editing=e=>e.composedPath().some(el=>el?.matches?.('input,textarea,[contenteditable=true]'));
  const focused=e=>e.composedPath().includes(root)&&(document.activeElement===root||root.contains(document.activeElement));
  const blocked=e=>e.isComposing||e.keyCode===229||e.ctrlKey||e.metaKey||e.altKey||editing(e);
  const actions={KeyE:()=>interact(true),KeyG:()=>callbacks.grenade?.(),KeyV:()=>callbacks.smoke?.(),KeyF:()=>callbacks.inspect?.(),KeyR:()=>callbacks.reload(),Digit1:()=>callbacks.weapon?.(1),Digit2:()=>callbacks.weapon?.(2),Digit3:()=>callbacks.weapon?.(3),KeyQ:()=>callbacks.previousWeapon?.(),KeyB:()=>callbacks.buy?.()};
  const navigation=new Set(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageUp','PageDown','Home','End']);
  signal?.addEventListener('abort',release,{once:true});
  on(root,'pointermove',e=>callbacks.aim({x:e.clientX,y:e.clientY}));
  on(root,'pointerdown',e=>{
    if(!focused(e)||editing(e)||e.composedPath().some(el=>el?.matches?.('button,input,.panel,.top')))return;
    e.preventDefault();e.stopPropagation();
    if(e.button===0)callbacks.down({x:e.clientX,y:e.clientY});
    else if(e.button===2)callbacks.scope?.({x:e.clientX,y:e.clientY});
  });
  on(window,'pointerup',()=>callbacks.up(),{capture:true});
  on(document,'pointerleave',release);
  on(root,'contextmenu',e=>e.preventDefault());
  on(root,'click',e=>e.stopPropagation());
  on(window,'keydown',e=>{
    if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();exit('exit');return;}
    if(!focused(e)){exit('focus');return;}
    if(e.key==='Tab'){
      e.preventDefault();e.stopImmediatePropagation();
      const controls=[...root.shadowRoot.querySelectorAll('button:not([disabled]),input:not([disabled]),[tabindex="0"]')].filter(el=>el.checkVisibility({visibilityProperty:true,opacityProperty:true})&&el.getClientRects().length);
      const index=controls.indexOf(root.shadowRoot.activeElement);
      const next=index<0?(e.shiftKey?controls.length-1:0):(index+(e.shiftKey?-1:1)+controls.length)%controls.length;
      (controls[next]||root).focus({preventScroll:true});return;
    }
    if(blocked(e))return;
    if(actions[e.code]){
      e.preventDefault();e.stopImmediatePropagation();
      if(!e.repeat&&!pressed.has(e.code)){pressed.add(e.code);actions[e.code]();}
      return;
    }
    if(navigation.has(e.code)){
      e.preventDefault();e.stopImmediatePropagation();
      const page=Math.max(80,innerHeight*.8),height=document.scrollingElement?.scrollHeight||document.documentElement.scrollHeight;
      const delta={ArrowUp:[0,-80],ArrowDown:[0,80],ArrowLeft:[-80,0],ArrowRight:[80,0],PageUp:[0,-page],PageDown:[0,page],Home:[0,-scrollY],End:[0,height-scrollY]};
      const [left,top]=delta[e.code];window.scrollBy({left,top,behavior:'instant'});return;
    }
    if(e.code==='Space'){e.preventDefault();e.stopImmediatePropagation();}
  },{capture:true});
  on(window,'keyup',e=>{
    if(!pressed.has(e.code)&&(!focused(e)||blocked(e)||!actions[e.code]&&!navigation.has(e.code)&&e.code!=='Space'))return;
    e.preventDefault();e.stopImmediatePropagation();pressed.delete(e.code);
    if(e.code==='KeyE')interact(false);
  },{capture:true});
  on(document,'focusin',e=>{if(!e.composedPath().includes(root))exit('focus');else if(editing(e))interact(false);},{capture:true});
  on(window,'blur',()=>exit('blur'));
  on(document,'visibilitychange',()=>{if(document.hidden)exit('hidden');});
  on(window,'resize',()=>layout('resize'));
  on(window,'scroll',()=>layout('scroll'),{capture:true,passive:true});
  on(document,'fullscreenchange',()=>layout('resize'));
  on(window,'pagehide',()=>exit('route'));
  on(window,'popstate',()=>exit('route'));
}
