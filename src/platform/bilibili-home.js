const SELECTOR='.bili-video-card';
export const ROOT_ID='bilimash-csgo-root';
const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
const inside=(p,r)=>p.x>=r.left&&p.x<r.right&&p.y>=r.top&&p.y<r.bottom;
const inViewport=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y)&&p.x>=0&&p.y>=0&&p.x<innerWidth&&p.y<innerHeight;
const rectOf=el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height};};
function visibleRegions(rect,excluded){
  let regions=[{left:Math.max(0,rect.left),top:Math.max(0,rect.top),right:Math.min(innerWidth,rect.right),bottom:Math.min(innerHeight,rect.bottom)}].filter(r=>r.right>r.left&&r.bottom>r.top);
  for(const ex of excluded)regions=regions.flatMap(r=>!overlaps(r,ex)?[r]:[
    {...r,bottom:Math.max(r.top,ex.top)},
    {...r,top:Math.min(r.bottom,ex.bottom)},
    {left:r.left,right:Math.max(r.left,ex.left),top:Math.max(r.top,ex.top),bottom:Math.min(r.bottom,ex.bottom)},
    {left:Math.min(r.right,ex.right),right:r.right,top:Math.max(r.top,ex.top),bottom:Math.min(r.bottom,ex.bottom)}
  ].filter(part=>part.right>part.left&&part.bottom>part.top));
  return regions;
}
function describe(el){
  if(el.closest('.recommended-swipe,.carousel,[data-ad]')||el.querySelector('.bili-video-card__info--ad,.bili-video-card__info--ad-card,[class*="ad-icon"]'))return null;
  const cover=el.querySelector('a.bili-video-card__image--link')||[...el.querySelectorAll('a[href*="/video/"]')].find(a=>a.querySelector('img,picture'));
  if(!cover)return null;
  let url;try{url=new URL(cover.href,location.href);}catch{return null;}
  if(url.hostname!=='www.bilibili.com'&&url.hostname!=='bilibili.com')return null;
  const contentId=url.pathname.match(/^\/video\/(BV[0-9A-Za-z]+|av\d+)(?:\/|$)/)?.[1];
  if(!contentId)return null;
  const titleContainer=el.querySelector('.bili-video-card__info--tit,h3');
  const titleElement=titleContainer?.querySelector('a[href]')||titleContainer;
  const title=(titleElement?.textContent||'').trim();
  if(!title)return null;
  const authorElement=el.querySelector('.bili-video-card__info--author');
  const authorLink=authorElement?.closest('a[href]')||el.querySelector('.bili-video-card__info--owner,a[href*="space.bilibili.com/"]');
  const author=(authorElement?.textContent||authorLink?.textContent||'').trim();
  let authorId=null;
  try{const authorURL=new URL(authorLink?.href,location.href);if(authorURL.hostname==='space.bilibili.com')authorId=authorURL.pathname.match(/^\/(\d+)(?:\/|$)/)?.[1]||null;}catch{}
  return {element:el,cover,contentId,title,titleElement,titleRect:rectOf(titleElement),author,authorId,coverUrl:cover.querySelector('img')?.currentSrc||'',coverRect:rectOf(cover),kind:'video'};
}

export class BilibiliAdapter {
  constructor({excludedRects=()=>[]}={}){this.epoch=crypto.randomUUID();this.serial=0;this.ids=new Map();this.excludedRects=excludedRects;}
  supported(){return location.hostname==='www.bilibili.com'&&location.pathname==='/';}
  topAt(point){return document.elementsFromPoint(point.x,point.y).find(el=>el.id!==ROOT_ID&&!el.closest('#'+ROOT_ID));}
  coverUsable(t){
    const r=t.coverRect,s=getComputedStyle(t.cover);
    const image=t.cover.querySelector('img');
    if(!t.element.isConnected||t.element.hasAttribute('data-bm-csgo-hidden'))return false;
    if(!image||!image.complete||image.naturalWidth<16)return false;
    if(r.width<80||r.height<45||s.visibility!=='visible'||s.display==='none'||Number(s.opacity)===0||!t.cover.checkVisibility({opacityProperty:true,visibilityProperty:true}))return false;
    return true;
  }
  visible(t){
    if(!this.coverUsable(t))return false;
    return visibleRegions(t.coverRect,this.excludedRects()).some(r=>[[.12,.12],[.88,.12],[.5,.5],[.12,.88],[.88,.88]].some(([x,y])=>t.cover.contains(this.topAt({x:r.left+(r.right-r.left)*x,y:r.top+(r.bottom-r.top)*y}))));
  }
  scan(){
    const seen=new Set(),targets=[];
    for(const el of document.querySelectorAll(SELECTOR)){
      const t=describe(el);if(!t||seen.has(t.contentId)||!this.visible(t))continue;
      if(!this.ids.has(t.contentId))this.ids.set(t.contentId,`${this.epoch}:${++this.serial}`);
      seen.add(t.contentId);targets.push({...t,id:this.ids.get(t.contentId),epoch:this.epoch,available:true,onscreen:true});
    }
    return targets.slice(0,13);
  }
  hitTest(point,roster){
    if(!inViewport(point))return null;
    if(this.excludedRects().some(r=>inside(point,r)))return null;
    const top=this.topAt(point);if(!top)return null;
    for(const t of roster){
      if(t.element.hasAttribute('data-bm-csgo-hidden')||!t.element.isConnected)continue;
      const current=describe(t.element);
      if(current?.contentId!==t.contentId||!inside(point,current.coverRect)||!current.cover.contains(top)||!this.coverUsable(current))continue;
      return {...t,coverRect:current.coverRect,weak:(point.y-current.coverRect.top)/current.coverRect.height<=.2};
    }
    return null;
  }
  hitObjective(point,target){
    if(!inViewport(point))return false;
    if(!target?.element.isConnected||target.element.hasAttribute('data-bm-csgo-hidden')||this.excludedRects().some(r=>inside(point,r)))return false;
    const current=describe(target.element);
    if(current?.contentId!==target.contentId||!current.titleElement.isConnected||!inside(point,current.titleRect))return false;
    const titleLink=current.titleElement.closest('a[href]');
    if(titleLink){
      try{const url=new URL(titleLink.href,location.href);if(!['www.bilibili.com','bilibili.com'].includes(url.hostname)||url.pathname.match(/^\/video\/(BV[0-9A-Za-z]+|av\d+)(?:\/|$)/)?.[1]!==target.contentId)return false;}catch{return false;}
    }
    if(!current.titleElement.checkVisibility({visibilityProperty:true,opacityProperty:true}))return false;
    const top=this.topAt(point),heading=current.titleElement.closest('h3');
    return !!top&&(current.titleElement.contains(top)||(top===heading&&current.element.contains(heading)));
  }
  objectiveReachable(target){
    if(!target?.element.isConnected)return false;
    const current=describe(target.element);
    if(current?.contentId!==target.contentId)return false;
    const lines=[...current.titleElement.getClientRects()];
    // Include the bounding box because multiline inline titles expose their H3 in line gaps.
    return [...lines,current.titleRect].some(r=>{
      const left=Math.max(0,r.left),top=Math.max(0,r.top),right=Math.min(innerWidth,r.right),bottom=Math.min(innerHeight,r.bottom);
      if(right<=left||bottom<=top)return false;
      return [.1,.5,.9].some(x=>[.1,.5,.9].some(y=>this.hitObjective({x:left+(right-left)*x,y:top+(bottom-top)*y},target)));
    });
  }
  refresh(roster,eliminated=new Set(),mutations){
    let candidates;
    for(const t of roster){
      let current=t.element.isConnected?describe(t.element):null;
      if(current?.contentId!==t.contentId){
        candidates??=[...document.querySelectorAll(SELECTOR)].map(describe);
        current=candidates.find(x=>x?.contentId===t.contentId)||null;
      }
      if(!current){mutations?.restoreTarget?.(t);t.available=false;t.onscreen=false;continue;}
      if(current.element!==t.element||current.titleElement!==t.titleElement)mutations?.restoreTarget?.(t);
      Object.assign(t,current,{available:true});
      if(eliminated.has(t.id))mutations?.hide(t);
      mutations?.markObjective?.(t);
      t.onscreen=!eliminated.has(t.id)&&this.visible(t);
    }
    return null;
  }
  validate(roster,eliminated,mutations){return this.refresh(roster,eliminated,mutations);}
  dispose(){this.ids.clear();}
}
