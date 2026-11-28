const position=(node,r)=>Object.assign(node.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
/** Local task cues; icons and impact decal come from the asset manifest. */
export class KnifeHUD {
 constructor(surface,assetURL){
  this.assetURL=assetURL;this.seals=new Map();this.cuts=[];
  this.layer=document.createElement('div');this.layer.className='knife-feedback';
  this.contact=document.createElement('div');this.contact.className='knife-contact';this.contact.innerHTML='<span></span><i></i>';this.contact.hidden=true;
  this.toast=document.createElement('div');this.toast.className='knife-toast';this.toast.hidden=true;
  this.layer.append(this.contact,this.toast);surface.append(this.layer);
 }
 configure(effects){this.slash=effects?.knife?.slash;}
 sync(states){
  const seen=new Set();
  for(const state of states){seen.add(state.id);let node=this.seals.get(state.id);
   if(!node){node=document.createElement('div');node.className='knife-seal';node.dataset.id=state.id;node.innerHTML='<i></i><i></i><span><img alt=""><b></b></span>';node.querySelector('img').src=this.assetURL(state.kind==='supply'?'ui/cell.svg':'ui/probe.svg');node.querySelector('b').textContent=state.kind==='supply'?'补给':'探头';this.layer.prepend(node);this.seals.set(state.id,node);}
   node.hidden=!state.rect||state.available===false||state.onscreen===false;
   if(state.rect)position(node,state.rect);node.dataset.remaining=String(state.remaining);node.classList.toggle('opened',state.opened);
  }
  for(const [id,node] of this.seals)if(!seen.has(id)){node.remove();this.seals.delete(id);}
 }
 cue(target,{now=performance.now(),readyAt=0}={}){
  this.contact.hidden=!target?.rect;if(target?.rect){position(this.contact,target.rect);this.contact.classList.toggle('danger',!!target.danger);this.contact.querySelector('span').textContent=target.danger?'任务对象 · 勿伤':now<readyAt?'探头复位中':'左轻触 / 右加强';this.contact.querySelector('i').style.width=(Math.min(1,Math.max(0,(readyAt-now)/1000))*100)+'%';}
  for(const cut of this.cuts)if(now>=cut.until)cut.node.remove();this.cuts=this.cuts.filter(c=>now<c.until);
  if(now>=this.toastUntil)this.toast.hidden=true;
 }
 hit(target,action,event,now){
  if(target.rect&&this.slash){const node=document.createElement('div');node.className='knife-cut '+action.kind;position(node,target.rect);const img=document.createElement('img');img.src=this.assetURL(this.slash);img.alt='';node.append(img);this.layer.append(node);this.cuts.push({node,until:now+500});}
  if(event.reward==='ammo'||event.opened){this.toast.textContent=event.reward==='ammo'?'储备能量补满 · R 充能':'封条已破';this.toast.hidden=false;this.toastUntil=now+1200;}
 }
 clear(){this.sync([]);this.contact.hidden=true;this.toast.hidden=true;for(const {node} of this.cuts)node.remove();this.cuts=[];}
 dispose(){this.clear();this.layer.remove();}
}
