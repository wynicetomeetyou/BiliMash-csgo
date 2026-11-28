const inside=(point,rect)=>point.x>=rect.left&&point.x<rect.right&&point.y>=rect.top&&point.y<rect.bottom;
const rectOf=element=>{
  const r=element.getBoundingClientRect();
  return {x:r.x,y:r.y,left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height};
};
function pageURL(anchor){
  const href=anchor.getAttribute('href');if(!href)return null;
  try{
    const url=new URL(href,location.href);
    if(!['https:','http:'].includes(url.protocol)||!['www.bilibili.com','bilibili.com'].includes(url.hostname)||url.username||url.password||url.port)return null;
    return url;
  }catch{return null;}
}

/** Reads real homepage controls, retaining selected landmark identities during a round. */
export class HomeLandmarks {
  constructor({rootId='bilimash-csgo-root',onRelease=()=>{}}={}){
    this.rootId=rootId;this.onRelease=onRelease;this.current={arsenal:null,stations:[],exit:null};this.bindings=new Map();
  }
  owned(element){const root=document.getElementById(this.rootId);return !!root&&(element===root||root.contains(element));}
  pageElements(selector){return [...document.querySelectorAll(selector)].filter(element=>!this.owned(element));}
  candidates(){
    const arsenal=this.pageElements('input.nav-search-input').map(input=>input.closest('.nav-search-content'))
      .filter(element=>element&&!this.owned(element))
      .map(element=>({id:'arsenal',kind:'arsenal',label:'搜索框',identity:'search',element}));
    const stations=this.pageElements('a.channel-link').flatMap(element=>{
      const url=pageURL(element),label=element.querySelector('.channel-link__text')?.textContent.trim();
      if(!url||!/^\/c\/[\w-]+\/?$/.test(url.pathname)||!label)return [];
      const identity=`https://www.bilibili.com${url.pathname.replace(/\/$/,'')}/`;
      return [{id:`station:${identity}`,kind:'station',label,identity,element}];
    });
    const logos=this.pageElements('a.inner-logo');
    // An offscreen (or invalid) banner logo must not silently move extraction to the sticky header.
    const exits=logos.length?logos:this.pageElements('.home-page-entry a.left-entry__item-trigger');
    const exit=exits.flatMap(element=>{
      const url=pageURL(element),logo=logos.length>0;
      if(!url||url.pathname!=='/'||(logo?!element.querySelector('img[alt~="B站"],img[alt~="b站"]'):!element.querySelector('svg')))return [];
      return [{id:'exit',kind:'exit',label:'B站',identity:logo?'banner-logo':'header-home',element}];
    });
    return {arsenal,stations,exit};
  }
  visible(element){
    if(!element?.isConnected||element.hidden)return false;
    const style=getComputedStyle(element);
    if(style.display==='none'||style.visibility==='hidden'||style.visibility==='collapse'||(style.opacity!==''&&Number(style.opacity)===0))return false;
    return typeof element.checkVisibility!=='function'||element.checkVisibility({opacityProperty:true,visibilityProperty:true});
  }
  topAt(point){return document.elementsFromPoint(point.x,point.y).find(element=>!this.owned(element));}
  onscreen(landmark){
    if(!this.visible(landmark.element))return false;
    const r=landmark.rect,left=Math.max(0,r.left),top=Math.max(0,r.top),right=Math.min(innerWidth,r.right),bottom=Math.min(innerHeight,r.bottom);
    if(right<=left||bottom<=top)return false;
    return [.1,.5,.9].some(x=>[.1,.5,.9].some(y=>{
      const upper=this.topAt({x:left+(right-left)*x,y:top+(bottom-top)*y});
      return !!upper&&landmark.element.contains(upper);
    }));
  }
  bind(candidate){
    const landmark={id:candidate.id,kind:candidate.kind,label:candidate.label,element:candidate.element,rect:rectOf(candidate.element),available:true,onscreen:false};
    this.bindings.set(landmark.id,{identity:candidate.identity,landmark});
    landmark.onscreen=this.onscreen(landmark);return landmark;
  }
  scan(){
    const candidates=this.candidates(),seen=new Set(),unique=candidates.stations.filter(candidate=>{
      if(seen.has(candidate.identity))return false;seen.add(candidate.identity);return true;
    });
    const preferred=['游戏','鬼畜','知识'].map(label=>unique.find(candidate=>candidate.label===label)).filter(Boolean);
    const chosen=[...preferred,...unique.filter(candidate=>!preferred.includes(candidate))].slice(0,3);
    this.bindings.clear();
    this.current={arsenal:candidates.arsenal[0]?this.bind(candidates.arsenal[0]):null,
      stations:chosen.map(candidate=>this.bind(candidate)),exit:candidates.exit[0]?this.bind(candidates.exit[0]):null};
    return this.current;
  }
  refresh(){
    const candidates=this.candidates();
    for(const {identity,landmark} of this.bindings.values()){
      const pool=candidates[landmark.kind==='station'?'stations':landmark.kind];
      const candidate=pool.find(item=>item.identity===identity&&item.element===landmark.element)||pool.find(item=>item.identity===identity);
      if(landmark.element&&candidate?.element!==landmark.element)this.onRelease(landmark.element);
      if(!candidate){landmark.element=null;landmark.rect=null;landmark.available=false;landmark.onscreen=false;continue;}
      landmark.element=candidate.element;landmark.label=candidate.label;landmark.rect=rectOf(candidate.element);landmark.available=true;
      landmark.onscreen=this.onscreen(landmark);
    }
    return this.current;
  }
  get(id){return this.bindings.get(id)?.landmark??null;}
  hit(point,landmark){
    if(!landmark||!Number.isFinite(point?.x)||!Number.isFinite(point?.y)||point.x<0||point.y<0||point.x>=innerWidth||point.y>=innerHeight||this.get(landmark.id)!==landmark)return false;
    this.refresh();
    // The exact aim point is authoritative even if visibility samples missed a narrow exposed edge.
    if(!landmark.available||!inside(point,landmark.rect)||!this.visible(landmark.element))return false;
    const upper=this.topAt(point);
    return !!upper&&landmark.element.contains(upper);
  }
}
