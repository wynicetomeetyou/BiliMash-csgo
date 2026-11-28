export class PageMutations {
  constructor(){
    this.token=crypto.randomUUID();this.elements=new Map();this.objectives=new Map();this.impacts=new Map();this.disposed=false;
    this.style=document.createElement('style');this.style.dataset.bmCsgoStyle=this.token;
    this.style.textContent=`[data-bm-csgo-hidden="${this.token}"],[data-bm-csgo-hidden="${this.token}"] * {visibility:hidden!important;pointer-events:none!important}
      [data-bm-csgo-objective="${this.token}:planted"] {text-decoration:underline dotted #e5b45d!important;text-underline-offset:3px}
      [data-bm-csgo-objective="${this.token}:defused"] {text-decoration:line-through!important;opacity:.55!important}
      [data-bm-csgo-landmark="${this.token}:captured"] {background-color:#274b50!important;color:#d1f2f5!important;box-shadow:inset 0 -3px #9dd6d9!important}
      [data-bm-csgo-landmark="${this.token}:rescued"] {color:#428a98!important;text-decoration:underline dotted!important}
      [data-bm-csgo-landmark="${this.token}:arsenal"] {box-shadow:inset 0 -2px #c9ba84!important}`;
    (document.head||document.documentElement).append(this.style);
  }
  setOwned(el,name,value){
    if(this.disposed||!el)return;
    if(!this.elements.has(el))this.elements.set(el,new Map());
    const attrs=this.elements.get(el);
    if(!attrs.has(name))attrs.set(name,{before:el.getAttribute(name),value});
    else {const owned=attrs.get(name);if(el.getAttribute(name)!==owned.value)return;owned.value=value;}
    if(el.getAttribute(name)!==value)el.setAttribute(name,value);
  }
  hide(target){this.setOwned(target.element,'data-bm-csgo-hidden',this.token);}
  restoreElement(el){this.impacts.get(el)?.cancel();this.impacts.delete(el);const attrs=this.elements.get(el);if(!attrs)return;for(const [name,{before,value}] of attrs){if(el.getAttribute(name)!==value)continue;if(before===null)el.removeAttribute(name);else el.setAttribute(name,before);}this.elements.delete(el);}
  restoreTarget(target){this.restoreElement(target.element);this.restoreElement(target.titleElement);}
  markLandmark(target,state){if(!target?.element||!['arsenal','station','captured','exit','rescued'].includes(state))return;this.setOwned(target.element,'data-bm-csgo-landmark',`${this.token}:${state}`);}
  markMechanism(target,state){if(!target?.element||!['sealed','damaged','opened'].includes(state))return;this.setOwned(target.element,'data-bm-csgo-mechanism',`${this.token}:${state}`);}
  knifeHit(target){
    const el=target?.element;if(this.disposed||!el?.isConnected||!el.animate)return;
    this.impacts.get(el)?.cancel();
    const animation=el.animate([{translate:'0px 0px'},{translate:'-3px 0px'},{translate:'3px 0px'},{translate:'0px 0px'}],{duration:150,composite:'add'});
    this.impacts.set(el,animation);animation.onfinish=()=>{if(this.impacts.get(el)===animation)this.impacts.delete(el);animation.cancel();};
  }
  setZoom(factor,point){
    this.clearZoom();if(this.disposed||factor<=1)return;
    const body=document.body,r=body.getBoundingClientRect();this.zoomBody=body;this.setOwned(body,'data-bm-csgo-zoom',this.token);
    this.zoomStyle=document.createElement('style');this.zoomStyle.dataset.bmCsgoZoom=this.token;
    this.zoomStyle.textContent=`body[data-bm-csgo-zoom="${this.token}"]{transform:scale(${Math.min(4,factor)})!important;transform-origin:${point.x-r.left}px ${point.y-r.top}px!important}`;document.documentElement.append(this.zoomStyle);
  }
  clearZoom(){if(this.zoomBody){this.restoreElement(this.zoomBody);this.zoomBody=null;}this.zoomStyle?.remove();this.zoomStyle=null;}
  markObjective(target,state=this.objectives.get(target.id)){
    if(this.disposed||!['planted','defused'].includes(state))return;
    this.objectives.set(target.id,state);
    this.setOwned(target.titleElement,'data-bm-csgo-objective',`${this.token}:${state}`);
  }
  restoreAll(){
    for(const animation of this.impacts.values())animation.cancel();this.impacts.clear();
    this.clearZoom();
    for(const [el,attrs] of this.elements)for(const [name,{before,value}] of attrs){
      if(el.getAttribute(name)!==value)continue;
      if(before===null)el.removeAttribute(name);else el.setAttribute(name,before);
    }
    this.elements.clear();this.objectives.clear();
  }
  dispose(){if(this.disposed)return;this.restoreAll();this.style.remove();this.disposed=true;}
}
