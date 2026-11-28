const inside=(point,rect)=>point.x>=rect.left&&point.x<rect.right&&point.y>=rect.top&&point.y<rect.bottom;
const inViewport=point=>Number.isFinite(point?.x)&&Number.isFinite(point?.y)&&point.x>=0&&point.y>=0&&point.x<innerWidth&&point.y<innerHeight;
const rectOf=element=>{
  const r=element.getBoundingClientRect();
  return {x:r.x,y:r.y,left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height};
};
function safeURL(element,hosts){
  const href=element?.getAttribute('href');if(!href)return null;
  try{
    const url=new URL(href,location.href);
    return ['https:','http:'].includes(url.protocol)&&hosts.includes(url.hostname)&&!url.username&&!url.password&&!url.port?url:null;
  }catch{return null;}
}

/** Real homepage controls only. Discovery and aiming never activate a page link. */
export class RescueLandmarks {
  constructor({rootId='bilimash-csgo-root',onRelease=()=>{},excludedRects=()=>[]}={}){
    this.rootId=rootId;this.onRelease=onRelease;this.excludedRects=excludedRects;
    this.bindings=new Map();this.current={hostage:null,extraction:null};this.roster=[];this.protectedId=null;
  }
  owned(element){const root=document.getElementById(this.rootId);return !!root&&(element===root||root.contains(element));}
  author(target,card=target?.element){
    if(!card?.isConnected||!card.matches('.bili-video-card')||this.owned(card)||card.hasAttribute('data-bm-csgo-hidden'))return null;
    const cover=card.querySelector('a.bili-video-card__image--link')||[...card.querySelectorAll('a[href*="/video/"]')].find(anchor=>anchor.querySelector('img,picture'));
    const video=safeURL(cover,['www.bilibili.com','bilibili.com']);
    const contentId=video?.pathname.match(/^\/video\/(BV[0-9A-Za-z]+|av\d+)(?:\/|$)/)?.[1];
    if(!contentId||contentId!==target?.contentId)return null;
    const name=card.querySelector('.bili-video-card__info--author');
    const element=name?.closest('a[href]')||card.querySelector('a.bili-video-card__info--owner');
    if(!element||!card.contains(element)||this.owned(element))return null;
    const account=safeURL(element,['space.bilibili.com']),authorId=account?.pathname.match(/^\/(\d+)\/?$/)?.[1];
    const label=(name?.textContent||element.textContent||'').trim();
    if(!authorId||!label||(target.authorId&&target.authorId!==authorId))return null;
    return {id:'hostage',kind:'hostage',label,element,contentId,authorId,targetId:target.id};
  }
  extractions(){
    const accountSelector=['.bili-header','.bili-header__bar','.international-header','.mini-header'].map(header=>`${header} a.right-entry__outside`).join(',');
    const roles=[
      {selector:accountSelector,text:'.right-entry-text',identity:'header-account-dynamic'},
      {selector:'.bili-header__channel a.channel-icons__item',text:'.icon-title',identity:'header-channel-dynamic'}
    ];
    return roles.flatMap(role=>[...document.querySelectorAll(role.selector)].flatMap(element=>{
      if(this.owned(element))return [];
      const url=safeURL(element,['t.bilibili.com']);
      const label=(element.querySelector(role.text)?.textContent||'').trim();
      if(!url||url.pathname!=='/'||label!=='动态')return [];
      return [{id:'rescue-exit',kind:'rescue-exit',label:'动态',element,identity:role.identity}];
    }));
  }
  visible(element){
    if(!element?.isConnected||element.hidden)return false;
    const style=getComputedStyle(element);
    if(style.display==='none'||style.visibility==='hidden'||style.visibility==='collapse'||(style.opacity!==''&&Number(style.opacity)===0))return false;
    return typeof element.checkVisibility!=='function'||element.checkVisibility({opacityProperty:true,visibilityProperty:true});
  }
  topAt(point){return document.elementsFromPoint(point.x,point.y).find(element=>!this.owned(element));}
  aim(point,element,rect){
    if(!inViewport(point)||!rect||!inside(point,rect)||this.excludedRects().some(excluded=>inside(point,excluded))||!this.visible(element))return false;
    const top=this.topAt(point);return !!top&&element.contains(top);
  }
  onscreen(landmark){
    if(!this.visible(landmark.element))return false;
    const r=landmark.rect,left=Math.max(0,r.left),top=Math.max(0,r.top),right=Math.min(innerWidth,r.right),bottom=Math.min(innerHeight,r.bottom);
    if(right<=left||bottom<=top)return false;
    return [.1,.5,.9].some(x=>[.1,.5,.9].some(y=>this.aim({x:left+(right-left)*x,y:top+(bottom-top)*y},landmark.element,r)));
  }
  bind(candidate){
    const landmark={id:candidate.id,kind:candidate.kind,label:candidate.label,element:candidate.element,rect:rectOf(candidate.element),available:true,onscreen:false};
    this.bindings.set(landmark.id,{landmark,targetId:candidate.targetId,contentId:candidate.contentId,authorId:candidate.authorId,identity:candidate.identity});
    landmark.onscreen=this.onscreen(landmark);return landmark;
  }
  scan(roster=[],protectedId=null){
    for(const {landmark} of this.bindings.values())if(landmark.element)this.onRelease(landmark.element);
    this.bindings.clear();this.roster=roster;this.protectedId=protectedId;
    const hostage=this.author(roster.find(target=>target.id===protectedId));
    const extraction=this.extractions()[0];
    this.current={hostage:hostage?this.bind(hostage):null,extraction:extraction?this.bind(extraction):null};
    return this.current;
  }
  refresh(roster=this.roster,protectedId=this.protectedId){
    this.roster=roster;
    for(const binding of this.bindings.values()){
      const {landmark}=binding;let candidate=null;
      if(landmark.kind==='hostage'){
        const target=roster.find(item=>item.id===binding.targetId&&item.contentId===binding.contentId);
        if(target&&protectedId===binding.targetId){
          const identity={id:binding.targetId,contentId:binding.contentId,authorId:binding.authorId};
          candidate=this.author(identity,target.element);
          if(!candidate){
            const matches=[...document.querySelectorAll('.bili-video-card')].map(card=>this.author(identity,card)).filter(Boolean);
            if(matches.length===1)candidate=matches[0];
          }
        }
      }else{
        // A selected channel entry stays the same role even after scrolling reveals another header.
        const candidates=this.extractions().filter(item=>item.identity===binding.identity);
        candidate=candidates.find(item=>item.element===landmark.element)||candidates[0];
      }
      if(landmark.element&&candidate?.element!==landmark.element)this.onRelease(landmark.element);
      if(!candidate){landmark.element=null;landmark.rect=null;landmark.available=false;landmark.onscreen=false;continue;}
      landmark.element=candidate.element;landmark.label=candidate.label;landmark.rect=rectOf(candidate.element);landmark.available=true;
      landmark.onscreen=this.onscreen(landmark);
    }
    return this.current;
  }
  get(id){return this.bindings.get(id)?.landmark??null;}
  hit(point,landmark){
    if(!inViewport(point)||!landmark||this.get(landmark.id)!==landmark)return false;
    this.refresh();
    return landmark.available&&this.aim(point,landmark.element,landmark.rect);
  }
  /** Author-row selection does not change the currently frozen round landmarks. */
  candidate(point,roster){
    if(!inViewport(point))return null;
    for(const target of roster){const author=this.author(target);if(author&&this.aim(point,author.element,rectOf(author.element)))return target;}
    return null;
  }
}
