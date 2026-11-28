import {Loadout} from './loadout.js';
import {Round} from './round.js';
import {RaidRound} from './raid-round.js';
import {RescueRound} from './rescue-round.js';
import {Combat,SmokeField} from './combat.js';
import {RescueLandmarks} from '../../platform/rescue-landmarks.js';
import {Viewmodel} from './viewmodel.js';
import {GameAudio} from './audio.js';
import {HUD} from './hud.js';
import {BilibiliAdapter} from '../../platform/bilibili-home.js';
import {HomeLandmarks} from '../../platform/home-landmarks.js';
import {PageMutations} from '../../platform/page-mutations.js';
import {bindInput} from '../../platform/input.js';
import {grenadeTargets} from './mission.js';
import {KnifeAttack} from './knife.js';
import {KnifeMechanisms} from './mechanisms.js';

export class CSGOTheme {
 constructor({assetURL,storage,onExit,now=()=>performance.now()}){
  Object.assign(this,{assetURL,storage,onExit,now,state:'loading',held:false,interacting:false,mode:'raid',grenades:1,smokes:1,disposed:false,roster:[],protectedId:null,eliminated:new Set(),captured:new Set(),scopeLevel:0,shopOpen:false});
  this.smokeField=new SmokeField();this.abort=new AbortController();this.originalURL=location.href;this.originalDpr=devicePixelRatio;this.previousFocus=document.activeElement;this.aim={x:innerWidth/2,y:innerHeight/2};
 }
 async prepare(){
  try{
   this.hud=new HUD(this.assetURL,(action,value)=>this.action(action,value));this.hud.setState('loading');
   this.adapter=new BilibiliAdapter({excludedRects:()=>this.hud.excludedRects()});this.mutations=new PageMutations();this.landmarks=new HomeLandmarks({onRelease:element=>this.mutations.restoreElement(element)});this.rescueLandmarks=new RescueLandmarks({onRelease:element=>this.mutations.restoreElement(element),excludedRects:()=>this.hud.excludedRects()});
   bindInput(this.hud.root,{aim:p=>{this.aim=p;this.hud.aim(p);},down:p=>this.down(p),up:()=>{this.held=false;},cancelAttack:()=>this.cancelKnife(),reload:()=>this.reload(),interact:active=>this.interact(active),grenade:()=>this.grenade(),smoke:()=>this.smoke(),inspect:()=>this.inspect(),weapon:slot=>this.switchWeapon(slot),previousWeapon:()=>this.switchWeapon('previous'),buy:()=>this.buy(),scope:p=>this.secondary(p),layout:r=>this.layout(r),exit:r=>this.deactivate(r)},this.abort.signal);
   this.view=new Viewmodel(this.hud.canvas,()=>this.deactivate('asset-error'));
   const response=await fetch(this.assetURL('manifest.json'),{signal:this.abort.signal});if(!response.ok)throw Error('缺少素材清单');
   this.manifest=await response.json();if(this.disposed)return;this.hud.configureAssets(this.manifest);
   const saved=await this.storage.load();if(this.disposed)return;
   this.audio=new GameAudio(Math.min(.6,Math.max(0,saved?.volume??.3)));this.hud.q('input').value=this.audio.volume*100;
   this.view.load(this.manifest);this.audio.load(this.manifest);
   if(this.disposed)return;
   this.select();this.prev=this.now();this.raf=requestAnimationFrame(()=>this.frame());
  }catch(error){if(!this.disposed){console.error('[BiliMash CS:GO 风射击演习]',error);this.deactivate('asset-error');}}
 }
 select(){
  this.clearScope();this.closeShop();this.state='selecting';this.held=false;this.interacting=false;this.round=null;this.protectedId=null;this.grenades=1;this.smokes=1;this.combat?.finish();this.combat=null;this.smokeField.clear();this.defuseSound=false;this.eliminated.clear();this.captured.clear();this.mutations.restoreAll();this.audio.stop();this.loadout?.dispose();
  this.loadout=new Loadout(this.manifest.weapons);this.weapon=this.loadout.weapon;this.view.equip('ak47',this.now(),false);this.hud.clear();
  this.roster=this.adapter.scan();this.landmarkSet=this.landmarks.scan();this.resetKnife();this.rescueSet=this.rescueLandmarks.scan(this.roster,null);this.showSelection();this.refreshGeometry();
 }
 showSelection(){this.rescueSet=this.mode==='rescue'?this.rescueLandmarks?.scan(this.roster,this.protectedId):null;this.hud.showSelection(this.roster,this.protectedId,this.mode,this.landmarkSet,this.rescueSet);this.hud.syncLandmarks(this.landmarkSet,null);}
 action(name,value){
  if(this.disposed)return;
  if(name==='exit'||name==='undo'){this.deactivate(name);return;}
  if(name==='volume'){this.audio?.setVolume(value);this.storage.saveVolume(value);}
  if(name==='retry'&&this.state==='result')this.select();
  if(name==='mode'&&this.state==='selecting'&&['protect','defuse','raid','rescue'].includes(value)){this.mode=value;this.select();}
  if(name==='shop-close')this.closeShop();
  if(name==='purchase')this.purchase(value);
  if(name==='start'&&this.state==='selecting'){
   this.refreshGeometry();const raid=this.mode==='raid';
   if(this.roster.length<(this.mode==='protect'?4:3)||(!raid&&!this.protectedId))return;
   if(raid&&(this.landmarkSet.stations.length!==3||!this.landmarkSet.exit?.available||this.landmarkSet.stations.some(s=>!s.available))){this.notice('没有找到完整的真实频道和 Logo，请刷新首页后重试。');return;}
   if(this.mode==='rescue'&&(!this.rescueSet?.hostage?.available||!this.rescueSet?.extraction?.available)){this.notice('缺少真实 UP 主或动态入口，请另选视频。');return;}
   if(this.mode==='defuse'&&!this.adapter.objectiveReachable(this.roster.find(t=>t.id===this.protectedId))){this.notice('这张视频的标题被遮挡，请换一个信标点。');return;}
   this.closeShop();this.audio.resume();this.audio.stop();this.audio.sequence(this.loadout.definition.soundEvents.draw);this.audio.play('radioGo');
   if(this.mode==='defuse')this.mutations.markObjective(this.roster.find(t=>t.id===this.protectedId),'planted');
   this.view.play('draw',this.now());this.state='countdown';this.countEnd=this.now()+3000;this.hud.count(3);
  }
 }
 notice(message){this.hud.q('.hint').textContent=message;this.hud.q('.mission-detail').textContent=message;}
 layout(reason){
  this.cancelKnife();
  this.held=false;this.interact(false);this.clearScope();this.closeShop();this.combat?.update(this.now(),[]);this.geometryDirty=true;
  if(reason==='resize')this.view?.resize();
  if(this.state==='selecting')this.rescanAt=this.now()+120;
 }
 refreshGeometry(){
  this.adapter.refresh(this.roster,this.eliminated,this.mutations);this.landmarkSet=this.landmarks.refresh();
  this.hud.syncTargets(this.roster,this.eliminated);
  if(this.mode==='defuse')this.hud.syncObjective(this.roster.find(t=>t.id===this.protectedId));
  this.hud.syncLandmarks(this.landmarkSet,this.mode==='raid'?this.round?.snapshot:null);
  this.mutations.markLandmark(this.landmarkSet.arsenal,'arsenal');
  if(this.mode==='raid'){
   for(const s of this.landmarkSet.stations)this.mutations.markLandmark(s,this.captured.has(s.id)?'captured':'station');
   this.mutations.markLandmark(this.landmarkSet.exit,'exit');
  }
  this.rescueSet=this.rescueLandmarks?.refresh(this.roster,this.protectedId);
  this.hud.syncRescue?.(this.mode==='rescue'?this.rescueSet:null,this.round?.snapshot);
  this.combatTargets=this.roster.filter(t=>{if(this.eliminated.has(t.id)||!t.available||!t.onscreen)return false;const r=t.coverRect;return !!r&&this.adapter.hitTest({x:r.left+r.width/2,y:r.top+r.height/2},[t])?.id===t.id;});
  this.syncMechanisms();this.geometryDirty=false;this.nextValidate=this.now()+200;
 }
 down(p){
  this.aim=p;this.hud.aim(p);if(this.shopOpen)return;
  if(this.state==='selecting'&&this.mode!=='raid'){
   const target=(this.mode==='rescue'?this.rescueLandmarks?.candidate(p,this.roster):null)||this.adapter.hitTest(p,this.roster);if(target){
    if(this.mode==='defuse'&&!this.adapter.objectiveReachable(target)){this.notice('这张视频的标题被遮挡，请选择另一张作为信标点。');return;}
    this.protectedId=target.id;this.showSelection();
   }return;
  }
  if(this.state==='playing'){this.held=this.weapon.automatic;this.shoot(this.now());}
 }
 switchWeapon(slot){
  if(!['playing','selecting'].includes(this.state)||this.shopOpen)return;
  if(this.round?.snapshot.carrying&&slot!==2&&slot!=='deagle'){this.notice('护送中 · 使用火花球');return;}
  if(this.round?.tick(this.now())){this.finish();return;}
  const now=this.now(),result=slot==='previous'?this.loadout.previousWeapon(now):this.loadout.equip(slot,now);
  if(result.ok)this.equipped(now);
 }
 equipped(now){
  this.cancelKnife();
  this.clearScope();this.held=false;this.interact(false);if(!['playing','selecting'].includes(this.state))return;this.weapon=this.loadout.weapon;this.audio.resume();this.audio.stop();this.audio.sequence(this.loadout.definition.soundEvents.draw);this.view.equip(this.loadout.active,now);
  this.hud.tick(now,this.weapon.snapshot,this.round?.snapshot,{loadout:this.loadout.snapshot,grenades:this.grenades,smokes:this.smokes});
 }
 buy(){
  if(this.shopOpen){this.closeShop();return;}
  if(this.round?.snapshot.carrying){this.notice('先护送 UP 主到动态入口');return;}
  if(!['playing','selecting'].includes(this.state))return;
  if(this.round?.tick(this.now())){this.finish();return;}
  this.clearScope();this.refreshGeometry();
  if(!this.landmarks.hit(this.aim,this.landmarkSet.arsenal)){this.notice('将准星移到真实搜索框，再按 B 打开装置站。');return;}
  this.cancelKnife();this.held=false;this.interact(false);if(!['playing','selecting'].includes(this.state))return;this.shopOpen=true;this.hud.showShop(true,this.loadout.snapshot);
 }
 purchase(id){
  if(!this.shopOpen||!['playing','selecting'].includes(this.state)||this.round?.snapshot.carrying)return;
  if(this.round?.tick(this.now())){this.finish();return;}
  this.landmarks.refresh();if(!this.landmarkSet.arsenal?.onscreen){this.closeShop();return;}
  const result=this.loadout.buy(id,this.now());
  if(!result.ok){this.notice(result.message);return;}
  this.closeShop();this.equipped(this.now());
 }
 closeShop(){const wasOpen=this.shopOpen;this.shopOpen=false;this.hud?.showShop(false);if(wasOpen&&!this.disposed)this.hud?.root?.focus({preventScroll:true});}
 scope(){
  if(this.state!=='playing'||this.shopOpen||this.loadout.active!=='awp'||this.weapon.snapshot.reloading||!this.loadout.ready(this.now())||this.now()-this.weapon.lastShot<this.weapon.cycleMs)return;
  if(this.round.tick(this.now())){this.finish();return;}
  this.held=false;this.interact(false);if(this.state!=='playing')return;this.scopeLevel=(this.scopeLevel+1)%3;this.unscopeAt=null;
  if(!this.scopeLevel)this.clearScope();else{this.scopeOrigin={...this.aim};this.mutations.setZoom(this.scopeLevel===1?2:4,this.aim);this.hud.setScope(this.scopeLevel,this.aim);this.geometryDirty=true;}
  this.audio.play('awpZoom');
 }
 clearScope(){this.scopeLevel=0;this.scopeOrigin=null;this.unscopeAt=null;this.mutations?.clearZoom();this.hud?.setScope(0,this.aim);this.geometryDirty=true;}
 reload(){
  if(this.state!=='playing'||this.shopOpen||!this.loadout.ready(this.now()))return;const now=this.now();
  if(this.round.tick(now)){this.finish();return;}
  if(this.weapon.reload(now)){this.held=false;this.interact(false);this.clearScope();this.view.play('reload',now);this.audio.stop();this.audio.sequence(this.loadout.definition.soundEvents.reload);}
 }
 interact(active){
  if(active)this.cancelKnife();
  this.interacting=!!active&&this.state==='playing'&&!this.shopOpen;
  if(!this.interacting){const result=['raid','rescue'].includes(this.mode)?this.round?.interact(null,false,this.now()):this.round?.defuse(false,this.now());this.defuseSound=false;if(result?.outcome)this.finish();}else this.held=false;
 }
 inspect(){
  const now=this.now();if(!['playing','selecting'].includes(this.state)||this.shopOpen||!this.loadout.ready(now)||this.weapon.snapshot.reloading||!this.loadout.definition.clips.inspect)return;
  if(this.round?.tick(now)){this.finish();return;}this.cancelKnife();this.held=false;this.interact(false);this.clearScope();if(!['playing','selecting'].includes(this.state))return;this.audio.stop('weapon');this.audio.sequence(this.loadout.definition.soundEvents.inspect);this.view.play('inspect',now);
 }
 smoke(){
  const now=this.now();if(this.state!=='playing'||this.shopOpen||!this.smokes||this.weapon.snapshot.reloading||!this.loadout.ready(now))return;
  if(this.round.tick(now)){this.finish();return;}this.cancelKnife();const point=this.unzoomedAim();this.clearScope();this.held=false;this.interact(false);if(this.state!=='playing')return;
  if(!this.smokeField.throwAt(point,scrollX,scrollY,now))return;
  this.smokes--;this.audio.play('radioSmoke');this.audio.play('smokeExplode');this.audio.play('smokeEmit',150);
 }
 unzoomedAim(){const o=this.scopeOrigin,factor=this.scopeLevel===1?2:4;return this.scopeLevel&&o?{x:o.x+(this.aim.x-o.x)/factor,y:o.y+(this.aim.y-o.y)/factor}:{...this.aim};}
 smokeSnapshot(now){
  const smoke=this.smokeField?.snapshot(now,scrollX,scrollY);if(!smoke||!this.scopeLevel||!this.scopeOrigin)return smoke;
  const factor=this.scopeLevel===1?2:4,o=this.scopeOrigin;return {...smoke,x:o.x+(smoke.x-o.x)*factor,y:o.y+(smoke.y-o.y)*factor,radius:smoke.radius*factor};
 }
 updateCombat(now){
  if(!this.combat||this.state!=='playing')return;const smoke=this.smokeSnapshot(now);
  const status=this.combat.update(now,this.combatTargets||[],{excluded:this.eliminated,protectedId:this.protectedId,smoked:t=>{const r=t.coverRect;return !!smoke&&Math.hypot(r.left+r.width/2-smoke.x,r.top+r.height/2-smoke.y)<=smoke.radius;}});
  this.hud.combat?.(status);this.hud.smoke?.(smoke);
  if(status.attack){this.audio.play(status.attack.absorbed?'armorHit':'playerHurt');this.hud.hurt?.(this.roster.find(t=>t.id===status.attack.id),now);}
  if(status.dead){this.round.finish('defeated',now);this.finish();}
 }
 grenade(){
  if(this.state!=='playing'||this.shopOpen||!this.grenades||this.weapon.snapshot.reloading||!this.loadout.ready(this.now()))return;
  const now=this.now();if(this.round.tick(now)){this.finish();return;}
  this.cancelKnife();const point=this.unzoomedAim();this.clearScope();this.refreshGeometry();this.grenades--;this.held=false;this.interact(false);this.audio.play('fireInTheHole');this.audio.play('heExplode',130);this.hud.grenade(point,now);
  const targets=grenadeTargets(point,this.roster.filter(t=>t.available!==false&&t.onscreen!==false),{excluded:this.eliminated}).sort((a,b)=>Number(b.id===this.protectedId)-Number(a.id===this.protectedId));
  for(const target of targets){const event=this.round.hit(target.id,true,now);if(event)this.applyHit(target,{...event,grenade:true});if(this.state!=='playing')break;}
 }
 resetKnife(){
  this.cancelKnife();this.knife=new KnifeAttack(this.manifest.weapons.knife);
  this.mechanisms=new KnifeMechanisms({stations:this.mode==='raid'?this.landmarkSet.stations:[],arsenalId:this.landmarkSet.arsenal?.id||null});
 }
 cancelKnife(){this.knife?.cancel();this.knifeTarget=null;}
 syncMechanisms(){
  const states=[];
  for(const state of this.mechanisms?.snapshot||[]){const target=this.landmarks.get(state.id);if(!target)continue;
   if(target.available)this.mutations.markMechanism(target,state.opened?'opened':state.remaining===1?'damaged':'sealed');
   states.push({...target,...state});
  }
  this.hud.syncMechanisms?.(this.state==='playing'?states:[]);
 }
 knifeCandidate(){
  const p=this.aim;if(!Number.isFinite(p?.x)||!Number.isFinite(p?.y)||p.x<0||p.y<0||p.x>=innerWidth||p.y>=innerHeight)return null;
  if(this.hud.excludedRects?.().some(r=>p.x>=r.left&&p.x<r.right&&p.y>=r.top&&p.y<r.bottom))return null;
  for(const state of this.mechanisms?.snapshot||[]){const t=this.landmarks.get(state.id);if(!state.opened&&t&&this.landmarks.hit(p,t))return {kind:'mechanism',id:t.id,element:t.element,rect:t.rect,target:t,remaining:state.remaining};}
  let t=this.adapter.hitTest(p,this.roster);
  if(!t&&this.mode==='rescue'){const candidate=this.rescueLandmarks?.candidate(p,this.roster);if(candidate?.id===this.protectedId)t=candidate;}
  if(!t||t.available===false||t.onscreen===false||!t.element?.isConnected||this.eliminated.has(t.id))return null;
  return {kind:'video',id:t.id,element:t.element,rect:t.coverRect,target:t,danger:t.id===this.protectedId};
 }
 secondary(p){if(this.state!=='playing'||!this.loadout)return;if(p){this.aim=p;this.hud.aim(p);}if(this.loadout.active==='knife')this.beginKnife('heavy',this.now());else this.scope();}
 beginKnife(kind,now){
  if(this.state!=='playing'||this.shopOpen||this.interacting||this.loadout.active!=='knife'||!this.loadout.ready(now)||this.weapon.snapshot.reloading)return;
  if(this.round.tick(now)){this.finish();return;}
  this.refreshGeometry();const action=this.knife?.start(kind,now);if(!action)return;
  this.knifeTarget=this.knifeCandidate();this.audio.stop('weapon');this.audio.play(this.loadout.definition.sounds.fire);this.view.play(action.clip,now);
 }
 updateKnife(now){
  if(this.state!=='playing'||this.shopOpen||this.loadout.active!=='knife'){this.cancelKnife();return;}
  if(this.round.tick(now)){this.finish();return;}
  const action=this.knife?.resolve(now),latched=this.knifeTarget;
  if(!this.knife?.pending)this.knifeTarget=null;
  if(!action||!latched)return;
  this.refreshGeometry();const candidate=this.knifeCandidate();
  if(!candidate||candidate.id!==latched.id||candidate.kind!==latched.kind||candidate.element!==latched.element)return;
  let event;
  if(candidate.kind==='mechanism'){
   event=this.mechanisms.strike(candidate.id,action.kind);if(!event)return;
   if(event.reward==='ammo'){this.loadout.supply();this.notice('储备能量补满 · R 充能');}
   this.syncMechanisms();
  }else event=this.round.hit(candidate.id,false,now,action.damage);
  if(!event)return;
  this.audio.play(action.kind==='heavy'?'knifeStab':'knifeHit');this.hud.shot(true,now);this.hud.knifeHit?.(candidate,action,event,now);this.mutations.knifeHit?.(candidate.target);
  if(candidate.kind==='video')this.applyHit(candidate.target,{...event,knife:true});
 }
 applyHit(target,event){
  if(event.killed){this.eliminated.add(target.id);this.mutations.hide(target);this.loadout.credit(event.knife?1500:300);}
  this.hud.hit(target,{...event,weaponIcon:this.loadout.definition.icon,weaponLabel:this.loadout.definition.label});if(event.outcome)this.finish();
 }
 shoot(now){
  if(this.loadout.active==='knife'){this.beginKnife('light',now);return;}
  if(this.state!=='playing'||this.shopOpen||!this.loadout.ready(now))return;
  if(this.round.tick(now)){this.finish();return;}
  if(this.interacting||this.weapon.snapshot.reloading||now-this.weapon.lastShot<this.weapon.cycleMs)return;
  this.refreshGeometry();if(!this.weapon.fire(now))return;
  if(this.view.name==='inspect')this.audio.stop('weapon');this.audio.play(this.loadout.definition.sounds.fire);this.view.play('fire',now);this.audio.sequence(this.loadout.definition.soundEvents.fire);
  let target=this.adapter.hitTest(this.aim,this.roster);
  if(!target&&this.mode==='rescue'){const candidate=this.rescueLandmarks.candidate(this.aim,this.roster);if(candidate?.id===this.protectedId)target=candidate;}
  const event=target?this.round.hit(target.id,target.weak&&!this.weapon.melee,now,this.weapon.damage):null;
  this.hud.shot(!!event,now);if(this.scopeLevel)this.unscopeAt=now+(this.loadout.definition.unzoomAfterShotMs??333.3333);
  if(event&&target){if(this.weapon.melee)this.audio.play('knifeHit');this.applyHit(target,event);}
 }
 finish(){
  if(this.state!=='playing')return;
  this.cancelKnife();this.hud.knifeCue?.(null);this.hud.syncMechanisms?.([]);
  this.combat?.finish();this.smokeField?.clear();this.hud.combat?.(this.combat?.snapshot);this.hud.smoke?.(null);this.state='result';this.held=false;this.interacting=false;this.clearScope();this.closeShop();this.loadout.dispose();this.audio.stop();
  if(this.mode==='defuse'&&this.round.outcome==='win'){this.mutations.markObjective(this.roster.find(t=>t.id===this.protectedId),'defused');this.audio.play('defuseFinish');this.audio.play('bombDefused',200);this.audio.play('win',1600);}
  else {if(this.mode==='rescue'&&this.round.outcome==='win')this.audio.play('hostageRescued');if(this.mode==='defuse'&&this.round.outcome==='timeout')this.audio.play('bombExplode');this.audio.play(this.round.outcome==='win'?'win':'lose',200);}
  this.view.play('idle',this.now());this.hud.tick(this.now(),this.weapon.snapshot,this.round.snapshot,{loadout:this.loadout.snapshot,grenades:this.grenades,smokes:this.smokes});this.hud.result(this.round.snapshot,{...this.weapon.snapshot,shots:this.loadout.totalShots});
 }
 updateMission(now){
  const ready=this.interacting&&!this.shopOpen&&!this.weapon.snapshot.reloading&&this.loadout.ready(now);
  if(this.mode==='rescue'){
   const snap=this.round.snapshot,kind=snap.carrying?'rescue-exit':'hostage',target=snap.carrying?this.rescueSet?.extraction:this.rescueSet?.hostage,valid=!!target&&this.rescueLandmarks.hit(this.aim,target);
   const event=this.round.interact(kind,ready&&valid,now);
   if(event?.carried){this.held=false;this.interacting=false;const equipped=this.loadout.equip(2,now);if(equipped.ok)this.equipped(now);this.audio.play('rescueStart');this.mutations.markLandmark(this.rescueSet.hostage,'rescued');this.refreshGeometry();}
   if(event?.outcome){this.finish();return;}return {interactValid:valid,hostageName:this.rescueSet?.hostage?.label};
  }
  if(this.mode==='raid'){
   const target=this.landmarks.get(this.round.snapshot.activeStationId),r=target?.rect,inBounds=r&&this.aim.x>=r.left&&this.aim.x<r.right&&this.aim.y>=r.top&&this.aim.y<r.bottom;
   const sealed=!!this.mechanisms?.get(target?.id)&&!this.mechanisms.get(target.id).opened;
   const valid=!sealed&&!!inBounds&&this.landmarks.hit(this.aim,target),event=this.round.interact(target?.id,ready&&valid,now);
   if(event?.captured){this.captured.add(event.captured);this.loadout.credit(event.reward);this.loadout.supply();this.audio.play('defuseFinish');this.audio.play('radioGo',200);this.refreshGeometry();}
   if(event?.outcome){this.finish();return;}
   return {defuseValid:valid,sealed,landmarkLabel:target?.label||'任务节点暂不可见'};
  }
  const bomb=this.roster.find(t=>t.id===this.protectedId),valid=this.mode==='defuse'&&this.round.snapshot.phase==='defuse'&&this.adapter.hitObjective(this.aim,bomb),active=ready&&valid;
  if(active&&!this.defuseSound){this.audio.play('defuseStart');this.defuseSound=true;}else if(!active)this.defuseSound=false;
  if(this.round.defuse(active,now)){this.finish();return;}
  if(this.mode==='defuse'&&now>=this.nextBeep){const urgent=this.round.deadline-now<10000;this.audio.play(urgent?'bombBeepFast':'bombBeep');this.nextBeep=now+(urgent?450:1050);}
  return {defuseValid:valid};
 }
 frame(){
  if(this.disposed)return;const now=this.now();
  if(location.href!==this.originalURL||!this.adapter.supported()){this.deactivate('route');return;}
  if(devicePixelRatio!==this.originalDpr){this.originalDpr=devicePixelRatio;this.layout('resize');}
  if(this.scopeLevel&&this.unscopeAt!=null&&now>=this.unscopeAt)this.clearScope();
  if(this.state==='selecting'&&this.rescanAt&&now>=this.rescanAt){this.rescanAt=null;this.roster=this.adapter.scan();if(!this.roster.some(t=>t.id===this.protectedId))this.protectedId=null;this.showSelection();}
  if(this.geometryDirty||now>=(this.nextValidate??0))this.refreshGeometry();
  if(this.state==='countdown'){
   this.hud.count(Math.max(1,Math.ceil((this.countEnd-now)/1000)));
   if(now>=this.countEnd){
    this.round=this.mode==='raid'?new RaidRound(this.roster,this.landmarkSet.stations,this.countEnd):this.mode==='rescue'?new RescueRound(this.roster,this.protectedId,this.countEnd):new Round(this.roster,this.protectedId,this.countEnd,this.mode==='defuse'?40000:45000,{mode:this.mode});
    this.combat=new Combat({start:this.countEnd});this.state='playing';this.held=false;this.hud.setState('playing');this.hud.aim(this.aim);this.nextBeep=now+1400;if(this.mode==='defuse')this.audio.play('bombPlanted');
   }
  }
  if(this.state==='playing'){
   if(this.round.tick(now))this.finish();
   else {
    this.updateKnife(now);this.updateCombat(now);if(this.state==='playing'){this.weapon.tick(now);const extra=this.updateMission(now);
    if(this.state==='playing'){
     if(this.held&&this.weapon.automatic)this.shoot(now);if(this.disposed)return;
     this.hud.tick(now,this.weapon.snapshot,this.round.snapshot,{...extra,loadout:this.loadout.snapshot,grenades:this.grenades,smokes:this.smokes});
    }}
   }
  }else if(this.state==='selecting')this.hud.tick(now,this.weapon.snapshot,null,{loadout:this.loadout.snapshot,grenades:this.grenades,smokes:this.smokes});
  this.hud.knifeCue?.(this.state==='playing'&&this.loadout.active==='knife'&&!this.shopOpen?this.knifeCandidate():null,{now,readyAt:this.knife?.readyAt||0});
  this.view.aim(this.aim,innerWidth,innerHeight,this.state==='playing'&&!this.scopeLevel&&!this.shopOpen);
  this.view.update((now-this.prev)/1000,now);this.prev=now;this.raf=requestAnimationFrame(()=>this.frame());
 }
 deactivate(reason='exit'){
  this.cancelKnife();
  if(this.disposed)return;this.disposed=true;this.state='disposed';this.held=false;this.interacting=false;this.abort.abort();cancelAnimationFrame(this.raf);
  this.combat?.finish();this.smokeField?.clear();this.loadout?.dispose();this.round?.abort();this.audio?.dispose();this.view?.dispose();this.mutations?.dispose();this.adapter?.dispose();this.hud?.dispose();
  if(this.previousFocus?.isConnected)this.previousFocus.focus({preventScroll:true});this.onExit?.(reason);
 }
 dispose(){this.deactivate('dispose');}
}

