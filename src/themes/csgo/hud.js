import css from './hud.css';
import {KnifeHUD} from './knife-hud.js';
import {ROOT_ID} from '../../platform/bilibili-home.js';
const rectStyle=r=>({left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
const options={ak47:'连续脉冲',awp:'双级缩放',deagle:'随身备用'};
const visibleTarget=t=>!!t&&t.available!==false&&t.onscreen!==false&&!!t.coverRect;
export class HUD{
 constructor(assetURL,onAction){
  Object.assign(this,{assetURL,markers:new Map(),radar:new Map(),landmarkMarkers:new Map(),rescueMarkers:new Map(),mode:'raid',scopeLevel:0,shopOpen:false});
  this.root=document.createElement('div');this.root.id=ROOT_ID;this.root.tabIndex=-1;
  this.shadow=this.root.attachShadow({mode:'open'});const style=document.createElement('style');style.textContent=css;
  this.shadow.append(style);
  const s=document.createElement('div');s.className='surface';s.innerHTML=`
   <div class="markers"></div><div class="landmarks"></div><div class="rescue-landmarks"></div><div class="smoke-cloud" hidden aria-label="遮蔽场"></div><div class="damage-flash" hidden><img alt="受击方向"></div><div class="knife-reach" hidden></div><div class="weapon"><canvas aria-label="浮游光学装置"></canvas></div>
   <div class="scope" hidden aria-label="偏振镜 瞄准镜"><div class="scope-window"><img class="scope-arc arc-tl" alt=""><img class="scope-arc arc-tr" alt=""><img class="scope-arc arc-bl" alt=""><img class="scope-arc arc-br" alt=""><img class="scope-line scope-line-v" alt=""><img class="scope-line scope-line-h" alt=""></div><span class="scope-level"></span></div>
   <aside class="radar-block"><div class="location">首页 · 演习区域</div><div class="radar"><div class="radar-targets"></div><span class="radar-label">A</span></div><small>当前屏幕的真实视频位置</small></aside>
   <div class="top"><div class="team"><img class="team-ct" alt="演习者"><span class="ct-score">0</span></div><div class="timer"><div class="time">0:40</div><div class="remaining">准备中</div></div><div class="team terrorist"><span class="t-score">0</span><img class="team-t" alt="未处理信号"></div></div>
   <div class="top-right"><button class="exit" data-action="exit">退出 / Esc</button><div class="feed"></div></div>
   <div class="equipment"><div class="money">积分 <span>5000</span></div><div class="weapon-slot"><span>1</span><img class="weapon-icon" alt="折光环"><b>折光环</b></div><div class="weapon-keys">1 主装置　2 火花球　3 探头　Q 切换<br>F 检视　B 装置站</div><div class="grenade-slot"><span>G</span><img class="grenade-icon" alt="环形脉冲"><b class="grenade-count">1</b></div><div class="smoke-slot"><span>V</span><img class="smoke-icon" alt="遮蔽场"><b class="smoke-count">1</b></div></div>
   <div class="ammo"><span class="mag"></span><span class="separator">/</span><span class="reserve"></span><img class="bullet-icon" alt="能量"><span class="status">折光环</span></div>
   <div class="vitals"><img class="health-icon" alt="活力"><span class="health-value">100</span><img class="armor-icon" alt="护盾"><span class="armor-value">100</span></div><div class="escort" hidden><img class="hostage-icon" alt="护送点"><span class="hostage-name"></span></div><div class="mission"><img class="objective-icon" alt="任务"><div><b class="mission-title">校准信标</b><span class="mission-detail">选择信标视频</span></div></div>
   <section class="panel"><div class="mode-tabs"><button data-action="mode" data-value="raid" aria-pressed="true">首页闯关</button><button data-action="mode" data-value="defuse">校准信标</button><button data-action="mode" data-value="protect">守护视频</button><button data-action="mode" data-value="rescue">护送 UP</button></div><h1>载入光学装置…</h1><p class="description"></p><p class="hint"></p><div class="actions"><button class="primary" data-action="start" disabled>开始回合</button><button data-action="retry" hidden>再来一局</button><button data-action="undo" hidden>撤销本局</button></div><label class="volume">音量 <input aria-label="游戏音量" type="range" min="0" max="60" value="30"></label></section>
   <section class="shop" hidden aria-label="本局装置站"><header><h2>装置站</h2><button data-action="shop-close">关闭 / B</button></header><p>用演习积分升级本局装置。</p><div class="shop-balance">积分 <span>5000</span></div><div class="shop-items"></div><small>更换主装置后按 1 使用；火花球已配备，按 2 切换。</small></section>
   <div class="win-banner" hidden><img class="win-logo" alt="演习结果"><h2></h2><div class="win-detail"></div></div>
   <div class="defuse" hidden><img class="defuser-icon" alt="校准器"><div><b>正在校准信标</b><div class="defuse-track"><div class="defuse-fill"></div></div><small>保持准星对准视频标题 · 按住 E</small></div></div>
   <div class="countdown" hidden></div><div class="tips" hidden>左键 发出脉冲　R 充能　Esc 退出</div><div class="crosshair hidden"><i></i><i></i><i></i><i></i></div><div class="blast" hidden></div>`;
  this.shadow.append(s);this.surface=s;this.knifeHUD=new KnifeHUD(s,assetURL);this.q=selector=>this.shadow.querySelector(selector);
  for(const [selector,file] of Object.entries({'.health-icon':'health.svg','.armor-icon':'armor.svg','.smoke-icon':'veil.svg','.hostage-icon':'escort.svg','.damage-flash img':'hit-direction.svg','.team-ct':'signal.svg','.team-t':'interference.svg','.weapon-icon':'halo.svg','.grenade-icon':'ring-pulse.svg','.bullet-icon':'cell.svg','.objective-icon':'beacon.svg','.defuser-icon':'calibrator.svg','.win-logo':'signal.svg'}))this.q(selector).src=assetURL('ui/'+file);
  for(const img of this.shadow.querySelectorAll('.scope-arc'))img.src=assetURL('ui/scope-arc.svg');
  for(const img of this.shadow.querySelectorAll('.scope-line'))img.src=assetURL('ui/scope-line.svg');
  s.addEventListener('click',e=>{e.preventDefault();const b=e.target.closest('button');if(b)onAction(b.dataset.action,b.dataset.value);});
  this.q('input').addEventListener('input',e=>onAction('volume',Number(e.target.value)/100));
  for(let i=0;i<7;i++){const img=document.createElement('img');img.alt='';img.style.setProperty('--i',i);this.q('.smoke-cloud').append(img);}
  document.documentElement.append(this.root);this.root.focus({preventScroll:true});
 }
 get canvas(){return this.q('canvas');}
 excludedRects(){const rects=[];if(!this.scopeLevel)rects.push({left:innerWidth*.60,right:innerWidth,top:innerHeight*.60,bottom:innerHeight});if(!this.surface.classList.contains('aiming-top'))rects.push({left:0,right:205,top:0,bottom:234},{left:innerWidth-290,right:innerWidth,top:0,bottom:175});else{const r=this.q('.exit').getBoundingClientRect();if(r.width&&r.height)rects.push(r);}if(this.shopOpen){const r=this.q('.shop').getBoundingClientRect();if(r.width&&r.height)rects.push(r);}return rects;}
 setState(state){const changed=this.root.dataset.state!==state;this.root.dataset.state=state;this.q('.crosshair').classList.toggle('hidden',state!=='playing');this.q('.panel').hidden=!['loading','selecting','result'].includes(state);this.q('.mission').hidden=state!=='playing';this.q('.tips').hidden=state!=='playing';this.q('.countdown').hidden=state!=='countdown';if(state!=='playing'){this.knifeHUD.clear();this.q('.defuse').hidden=true;this.setScope(0);this.showShop(false);}if(changed)this.root.focus({preventScroll:true});}
 showSelection(roster,protectedId,mode='raid',landmarks,rescueSet){
  this.mode=mode;this.setState('selecting');const raid=mode==='raid',bomb=mode==='defuse',rescue=mode==='rescue',minimum=raid||bomb||rescue?3:4,enough=roster.length>=minimum;
  const rescueReady=!!rescueSet?.hostage?.available&&!!rescueSet?.extraction?.available;
  const stations=(landmarks?.stations||[]).filter(station=>station.available!==false),landmarksReady=stations.length>=3&&new Set(stations.map(station=>station.id)).size>=3&&landmarks?.exit?.available!==false&&!!landmarks?.exit;
  for(const b of this.shadow.querySelectorAll('[data-action=mode]'))b.setAttribute('aria-pressed',String(b.dataset.value===mode));
  this.q('.mode-tabs').hidden=false;this.q('h1').textContent=!enough?'目标不足':raid?(landmarksReady?'清场 → 破封 → 占领 → 撤离':'缺少任务节点'):rescue?(protectedId?(rescueReady?'UP 主已选':'缺少护送节点'):'点击视频或 UP 主'):bomb?(protectedId?'信标卡已选':'点击一张信标卡'):(protectedId?'保护卡已选':'点击一张保护卡');
  this.q('.description').textContent=!enough?`${roster.length} / ${minimum} 张视频 · 滚动寻找目标`:raid?(landmarksReady?'90 秒 · 3 切换探头破封，E 占领 / 撤离':`${stations.length} / 3 个频道${landmarks?.exit?.available?'':' · 缺少 Logo'}，可切换模式`):rescue?(!rescueSet?.extraction?.available?'未找到真实动态入口':'90 秒 · 清场，护送 UP 主并送到动态'):bomb?'40 秒 · 清场后，对准标题按住 E 5 秒':'45 秒 · 清除其他目标，避免误伤保护卡';
  this.q('.hint').textContent='';
  this.q('[data-action=start]').hidden=false;this.q('[data-action=start]').disabled=!enough||(raid?!landmarksReady:rescue?!rescueReady:!protectedId);this.q('[data-action=retry]').hidden=true;this.q('[data-action=undo]').hidden=true;
  this.q('.time').textContent=raid||rescue?'1:30':bomb?'0:40':'0:45';this.q('.remaining').textContent=`${Math.max(0,roster.length-(raid?0:1))} 个目标`;this.q('.mission-title').textContent=raid?'首页闯关':rescue?'护送 UP 主':bomb?'信标待校准':'守护视频';this.q('.mission-detail').textContent=raid?'清除干扰信号 → 占领三站 → Logo 撤离':protectedId?(bomb?'先清场，再按住 E 校准信标':'避免向保护卡发出脉冲'):'点击任意标记封面选择';this.q('.objective-icon').src=this.assetURL(rescue?'ui/escort.svg':bomb?'ui/beacon.svg':'ui/signal.svg');this.q('.location').textContent=raid?'推荐页 · 首页闯关':'首页 · 演习区域';
  this.q('.markers').replaceChildren();this.q('.radar-targets').replaceChildren();this.markers.clear();this.radar.clear();
  roster.forEach((t,i)=>{const selected=!raid&&t.id===protectedId,m=document.createElement('div');m.className='mark'+(selected?' protected':'');m.dataset.targetId=t.id;m.dataset.contentId=t.contentId;if(t.coverRect)Object.assign(m.style,rectStyle(t.coverRect));m.innerHTML='<div class="zone"></div><span class="label"></span><div class="hp"></div>';m.querySelector('.label').textContent=selected?(bomb?'A · 信标点':rescue?'护送点 · 禁止误伤':'保护视频'):`${i+1} · ${t.author||'守点目标'}`;
   if(selected&&bomb){const icon=document.createElement('img');icon.src=this.assetURL('ui/beacon.svg');icon.className='planted-icon';icon.alt='信标';m.append(icon);}
   this.q('.markers').append(m);this.markers.set(t.id,m);const dot=document.createElement('span');dot.className='radar-dot'+(selected?' selected':'');dot.textContent=selected?'A':String(i+1);this.q('.radar-targets').append(dot);this.radar.set(t.id,dot);
   if(selected&&bomb){const title=document.createElement('div');title.className='objective-target';title.innerHTML='<span class="bomb-title"></span><small>清场后 · 对准此标题按住 E</small>';title.querySelector('.bomb-title').textContent=t.title;this.q('.markers').append(title);this.syncObjective(t);}
  });
  this.syncTargets(roster,new Set());this.syncLandmarks(landmarks);this.syncRescue(rescue?rescueSet:null);
 }
 count(n){this.setState('countdown');this.q('.mode-tabs').hidden=true;this.q('.countdown').textContent=n;}
 syncTargets(roster,eliminated=new Set()){
  const current=new Map(roster.map(target=>[target.id,target]));
  for(const [id,marker] of this.markers){const target=current.get(id),dot=this.radar.get(id),hidden=!visibleTarget(target)||eliminated.has(id)||marker.dataset.killed==='true';marker.hidden=hidden;if(dot)dot.hidden=hidden;
   if(!target?.coverRect)continue;Object.assign(marker.style,rectStyle(target.coverRect));if(dot){dot.style.left=(target.coverRect.left+target.coverRect.width/2)/innerWidth*100+'%';dot.style.top=(target.coverRect.top+target.coverRect.height/2)/innerHeight*100+'%';}
  }
 }
 syncObjective(target){const cue=this.q('.objective-target');if(!cue)return;cue.hidden=!target||target.available===false||target.onscreen===false||!target.titleRect;if(!cue.hidden){Object.assign(cue.style,rectStyle(target.titleRect));cue.querySelector('.bomb-title').textContent=target.title;}}
 syncLandmarks(landmarks,round){
  this.landmarks=landmarks;const all=[landmarks?.arsenal,...(this.mode==='raid'?[...(landmarks?.stations||[]),landmarks?.exit]:[])].filter(Boolean),seen=new Set();
  for(const landmark of all){seen.add(landmark.id);let marker=this.landmarkMarkers.get(landmark.id);if(!marker){marker=document.createElement('div');marker.className='landmark';marker.dataset.landmarkId=landmark.id;marker.innerHTML='<span class="landmark-tag"></span>';this.q('.landmarks').append(marker);this.landmarkMarkers.set(landmark.id,marker);}
   marker.hidden=landmark.available===false||landmark.onscreen===false||!landmark.rect;marker.dataset.kind=landmark.kind;if(marker.hidden)continue;
   const index=(landmarks.stations||[]).findIndex(station=>station.id===landmark.id),captured=index>=0&&index<(round?.capturedCount||0),active=round?.activeStationId===landmark.id;
   marker.classList.toggle('active',active);marker.classList.toggle('captured',captured);Object.assign(marker.style,rectStyle(landmark.rect));
   marker.querySelector('.landmark-tag').textContent=landmark.kind==='arsenal'?'B · 装置站':landmark.kind==='exit'?'E · 撤离':String(index+1);
   marker.title=`${landmark.label}${captured?' · 已占领':active?' · 当前任务':''}`;marker.classList.toggle('tag-below',landmark.rect.top<23);
  }
  for(const [id,marker] of this.landmarkMarkers)if(!seen.has(id)){marker.remove();this.landmarkMarkers.delete(id);}
 }
 syncMechanisms(states){this.knifeHUD.sync(states);}
 knifeCue(target,timing){this.knifeHUD.cue(target,timing);}
 knifeHit(target,action,event,now){this.knifeHUD.hit(target,action,event,now);}
 configureAssets({weapons,effects}){
  this.devices=weapons;
  this.knifeHUD.configure(effects);
  for(const img of this.q('.smoke-cloud').children)img.src=this.assetURL(effects.smoke.sprite);
  for(const [id,mode] of Object.entries(options)){
   const device=weapons[id],row=document.createElement('div');
   row.className='shop-item';row.dataset.weapon=id;
   row.innerHTML='<img alt=""><div><b></b><small></small></div><button data-action="purchase"></button>';
   row.querySelector('img').src=this.assetURL(device.icon);
   row.querySelector('b').textContent=device.label;
   row.querySelector('small').textContent=`${mode} · ${device.stats.magSize} 格能量`;
   row.querySelector('button').dataset.value=id;
   this.q('.shop-items').append(row);
  }
 }
 smoke(field){const cloud=this.q('.smoke-cloud');cloud.hidden=!field;if(!field)return;Object.assign(cloud.style,{left:field.x+'px',top:field.y+'px',width:field.radius*2+'px',height:field.radius*2+'px',opacity:String(Math.min(1,field.remainingMs/1200))});}
 combat(status={health:100,armor:100,warnings:[]}){
  this.q('.health-value').textContent=String(status.health??100);this.q('.armor-value').textContent=String(status.armor??100);this.q('.vitals').classList.toggle('critical',(status.health??100)<=25);
  const warnings=new Map((status.warnings||[]).map(w=>[w.id,w.progress]));for(const [id,m] of this.markers){m.classList.toggle('threat',warnings.has(id));m.style.setProperty('--threat',String(warnings.get(id)||0));}
 }
 hurt(target,now){const el=this.q('.damage-flash'),r=target?.coverRect;el.hidden=false;el.style.setProperty('--direction',(r?Math.atan2(r.top+r.height/2-innerHeight/2,r.left+r.width/2-innerWidth/2)*180/Math.PI+90:0)+'deg');this.hurtUntil=now+260;}
 syncRescue(set,round){
  const all=[set?.hostage,set?.extraction].filter(Boolean),seen=new Set();
  for(const target of all){seen.add(target.id);let marker=this.rescueMarkers.get(target.id);if(!marker){marker=document.createElement('div');marker.className='landmark rescue-landmark';marker.innerHTML='<span class="landmark-tag"></span>';marker.dataset.landmarkId=target.id;this.q('.rescue-landmarks').append(marker);this.rescueMarkers.set(target.id,marker);}
   marker.hidden=!target.available||!target.onscreen||!target.rect;if(marker.hidden)continue;Object.assign(marker.style,rectStyle(target.rect));marker.classList.toggle('active',round?.activeLandmarkId===target.id);marker.classList.toggle('carried',!!round?.carrying&&target.id==='hostage');marker.classList.toggle('tag-below',target.rect.top<23);marker.querySelector('span').textContent=target.id==='hostage'?(round?.carrying?'已连接':'E · 连接'):'E · 撤离';
  }
  for(const [id,m] of this.rescueMarkers)if(!seen.has(id)){m.remove();this.rescueMarkers.delete(id);}
  this.q('.hostage-name').textContent=set?.hostage?.label||'';this.q('.escort').hidden=!round?.carrying;
 }
 setScope(level,point){
  this.scopeLevel=Math.max(0,Math.min(2,Math.trunc(Number(level)||0)));this.root.dataset.scope=String(this.scopeLevel);this.q('.scope').hidden=!this.scopeLevel;this.q('.weapon').hidden=!!this.scopeLevel;
  this.q('.scope-level').textContent=this.scopeLevel===2?'偏振镜 · 二级瞄准':'偏振镜 · 一级瞄准';if(point)this.aim(point);else if(this.scopeLevel)this.aim(this.aimPoint||{x:innerWidth/2,y:innerHeight/2});
 }
 showShop(open,loadout){
  this.shopOpen=!!open;this.q('.shop').hidden=!this.shopOpen;this.root.dataset.shop=String(this.shopOpen);if(!open)return;if(loadout)this.loadout=loadout;
  const current=this.loadout||{money:5000,primary:'ak47'};this.q('.shop-balance span').textContent=String(current.money??0);
  for(const id of Object.keys(options)){const {price}=this.devices[id],row=this.q(`.shop-item[data-weapon="${id}"]`),button=row.querySelector('button'),owned=id===current.primary||id==='deagle',short=(current.money??0)<price;button.disabled=owned||short;button.textContent=owned?(id==='deagle'?'已配备 · 2':'已装备'):short?`积分不足 · ${price}`:`兑换 · ${price}`;row.classList.toggle('owned',owned);}
 }
 aim(p){if(!Number.isFinite(p?.x)||!Number.isFinite(p?.y))return;this.aimPoint={x:p.x,y:p.y};const el=this.q('.crosshair');el.style.left=p.x+'px';el.style.top=p.y+'px';this.surface.classList.toggle('aiming-top',p.y<260);const scope=this.q('.scope-window');scope.style.left=p.x+'px';scope.style.top=p.y+'px';}
 shot(hit,now){this.q('.crosshair').classList.add(hit?'hit':'shot');this.flashUntil=now+85;}
 grenade(point,now){const el=this.q('.blast');el.hidden=false;el.style.left=point.x+'px';el.style.top=point.y+'px';this.blastUntil=now+350;}
 tick(now,weapon,round,extra={}){
  if(now>this.hurtUntil)this.q('.damage-flash').hidden=true;
  if(now>this.flashUntil)this.q('.crosshair').classList.remove('shot','hit');if(now>this.blastUntil)this.q('.blast').hidden=true;
  const loadout=extra.loadout;if(loadout){this.loadout=loadout;this.q('.weapon-icon').src=this.assetURL(loadout.icon||'ui/halo.svg');this.q('.weapon-icon').alt=loadout.label||'装置';this.q('.weapon-slot b').textContent=loadout.label||'折光环';this.q('.weapon-slot span').textContent=loadout.active==='knife'?'3':loadout.active==='deagle'?'2':'1';this.q('.money span').textContent=String(loadout.money??0);if(this.shopOpen)this.showShop(true,loadout);}
  const current=weapon||loadout;if(current){this.q('.knife-reach').hidden=true;this.q('.ammo').classList.toggle('melee',!!current.melee);this.q('.mag').textContent=current.melee?'':current.mag;this.q('.reserve').textContent=current.reserve;this.q('.status').textContent=current.melee?'左轻触 · 右加强':current.reloading?'正在充能':current.mag===0?'能量已空 · R':loadout?.label||'折光环';}
  this.q('.grenade-count').textContent=String(extra.grenades??1);this.q('.grenade-slot').classList.toggle('empty',extra.grenades===0);
  this.q('.smoke-count').textContent=String(extra.smokes??1);this.q('.smoke-slot').classList.toggle('empty',extra.smokes===0);
  if(round){const sec=Math.max(0,Math.ceil((round.deadline-now)/1000));this.q('.time').textContent=`${Math.floor(sec/60)}:${String(sec%60).padStart(2,'0')}`;this.q('.timer').classList.toggle('urgent',sec<=10);this.q('.remaining').textContent=round.phase==='defuse'?'立即校准':`${round.total-round.kills} 个目标`;this.q('.ct-score').textContent=round.kills;this.q('.t-score').textContent=round.total-round.kills;
   const raid=round.mode==='raid',rescue=round.mode==='rescue',progress=raid?round.captureProgress:rescue?round.interactProgress:round.defuseProgress,interacting=raid?['capture','extract'].includes(round.phase):rescue?['rescue','escort'].includes(round.phase):round.mode==='defuse'&&round.phase==='defuse',inRange=raid||rescue?!!(extra.interactValid??extra.raidValid??extra.defuseValid):!!extra.defuseValid;
   this.q('.defuse-fill').style.width=Math.round(Math.max(0,Math.min(1,progress||0))*100)+'%';this.q('.defuse').hidden=!interacting||!!extra.sealed;this.q('.defuse').classList.toggle('in-range',inRange);this.q('.objective-target')?.classList.toggle('ready',round.phase==='defuse');
   if(raid){const label=extra.landmarkLabel||this.landmarks?.stations?.find(station=>station.id===round.activeStationId)?.label||'频道据点',extract=round.phase==='extract';this.q('.remaining').textContent=extract?'Logo 撤离':`${round.capturedCount||0} / 3 据点`;this.q('.mission-title').textContent=extract?'撤离':`${label}据点`;this.q('.mission-detail').textContent=round.phase==='combat'?`再清除 ${Math.max(0,round.requiredKills-round.kills)} 个目标`:extract?'瞄准 B站 Logo · E 3 秒':extra.sealed?'3 切换探头 · 右键破封':'瞄准频道 · E 2 秒';this.q('.defuse b').textContent=extract?'正在撤离':`正在占领 ${label}`;this.q('.defuse small').textContent=extract?'保持准星对准 B站 Logo · 按住 E 3 秒':'保持准星对准真实频道 · 按住 E 2 秒';this.q('.defuser-icon').src=this.assetURL('ui/signal.svg');}
   else if(rescue){const escort=round.carrying;this.q('.remaining').textContent=escort?'护送中':round.phase==='rescue'?'护送 UP':`${round.total-round.kills} 个目标`;this.q('.mission-title').textContent=escort?'护送 UP 主':'护送 UP 主';this.q('.mission-detail').textContent=round.phase==='combat'?`清除 ${round.total-round.kills} 个干扰信号`:escort?'瞄准动态 · E 2 秒':'瞄准 UP 主 · E 3 秒';this.q('.defuse b').textContent=escort?'正在撤离':'正在连接';this.q('.defuse small').textContent=escort?'保持准星对准动态 · 按住 E':'保持准星对准 UP 主 · 按住 E';this.q('.defuser-icon').src=this.assetURL('ui/escort.svg');}
   else{this.q('.mission-detail').textContent=round.phase==='defuse'?('瞄准信标标题 · E 5 秒'):`清除 ${round.total-round.kills} 个目标`;this.q('.defuse b').textContent='正在校准信标';this.q('.defuse small').textContent='保持准星对准视频标题 · 按住 E';this.q('.defuser-icon').src=this.assetURL('ui/calibrator.svg');}
  }
 }
 hit(target,event){const m=this.markers.get(target.id);if(!m)return;if(event.killed){m.hidden=true;m.dataset.killed='true';const dot=this.radar.get(target.id);if(dot)dot.hidden=true;const item=document.createElement('div');item.className='kill';const p=document.createElement('b');p.className='killer';p.textContent='你';const icon=document.createElement('img');icon.src=this.assetURL(event.grenade?'ui/ring-pulse.svg':event.weaponIcon||'ui/halo.svg');icon.alt=event.grenade?'环形脉冲':event.weaponLabel||'折光环';const victim=document.createElement('span');victim.textContent=target.title;item.append(p,icon);if(event.weak&&!event.grenade){const head=document.createElement('img');head.className='headshot';head.src=this.assetURL('ui/weak-point.svg');head.alt='核心命中';item.append(head);}item.append(victim);this.q('.feed').prepend(item);while(this.q('.feed').children.length>4)this.q('.feed').lastChild.remove();}else if(event.hp!=null)m.querySelector('.hp').style.width=Math.max(0,Math.min(100,event.hp))+'%';}
 result(round,weapon){this.setState('result');const win=round.outcome==='win';this.q('.win-banner').hidden=false;this.q('.win-banner').classList.toggle('lost',!win);this.q('.win-logo').src=this.assetURL(win?'ui/signal.svg':'ui/interference.svg');this.q('.win-banner h2').textContent=win?'演习完成':'演习结束';const reason=win?(round.mode==='raid'?'三个据点已占领 · 成功撤离':round.mode==='defuse'?'信标已校准':round.mode==='rescue'?'UP 主已安全撤离':'宝藏视频保护成功'):round.outcome==='defeated'?'装置能量耗尽':round.outcome==='protected'?(round.mode==='rescue'?'触碰了保护区':'触碰了保护视频'):round.mode==='defuse'?'信标已失稳':round.mode==='raid'?'未能及时撤离':'回合时间耗尽';this.q('.win-detail').textContent=reason;this.q('h1').textContent=reason;this.q('.description').textContent=`清除 ${round.kills} / ${round.total} 个目标${round.mode==='raid'?` · 占领 ${round.capturedCount||0} / 3 据点`:''} · ${weapon?.shots??0} 次脉冲 · ${(round.elapsedMs/1000).toFixed(1)} 秒`;this.q('.hint').textContent='';this.q('.mode-tabs').hidden=true;this.q('[data-action=start]').hidden=true;this.q('[data-action=retry]').hidden=false;this.q('[data-action=undo]').hidden=false;this.root.dataset.outcome=round.outcome;}
 clear(){this.knifeHUD.clear();this.combat();this.smoke(null);this.q('.damage-flash').hidden=true;this.q('.knife-reach').hidden=true;this.q('.smoke-count').textContent='1';this.syncRescue(null);this.q('.feed').replaceChildren();delete this.root.dataset.outcome;this.q('.win-banner').hidden=true;this.q('.defuse-fill').style.width='0%';this.q('.blast').hidden=true;this.q('.mag').textContent=this.devices.ak47.stats.magSize;this.q('.reserve').textContent=this.devices.ak47.stats.reserve;this.q('.ct-score').textContent='0';this.q('.t-score').textContent='0';this.q('.status').textContent=this.devices.ak47.label;this.setScope(0);this.showShop(false);this.surface.classList.remove('aiming-top');this.q('.landmarks').replaceChildren();this.landmarkMarkers.clear();}
 dispose(){this.knifeHUD.dispose();this.root.remove();this.markers.clear();this.radar.clear();this.landmarkMarkers.clear();this.rescueMarkers.clear();}
}
