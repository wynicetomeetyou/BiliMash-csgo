import {Weapon} from './weapon.js';
/** Local demo economy. Points are held for the current round. */
export class Loadout{
 constructor(definitions,money=5000){this.definitions=definitions;this.money=money;this.primary='ak47';this.active='ak47';this.previous='deagle';this.readyAt=0;this.guns=new Map();this.make('ak47');if(definitions.deagle)this.make('deagle');if(definitions.knife)this.make('knife');}
 make(id){const d=this.definitions[id];if(!d)throw Error('缺少装置数据：'+id);const w=new Weapon({...d.stats,reloadCommitMs:d.reloadCommitMs,reloadDurationMs:d.clips.reload.durationMs});this.guns.set(id,w);return w;}
 get weapon(){return this.guns.get(this.active);}
 get definition(){return this.definitions[this.active];}
 get snapshot(){return {active:this.active,primary:this.primary,money:this.money,label:this.definition.label,icon:this.definition.icon,readyAt:this.readyAt,...this.weapon.snapshot};}
 get totalShots(){return [...this.guns.values()].reduce((sum,w)=>sum+(w.melee?0:w.shots),0)+ (this.discardedShots||0);}
 ready(now){return now>=this.readyAt;}
 equip(slot,now){const id=slot===1?this.primary:slot===2?'deagle':slot===3?'knife':slot;if(!this.guns.has(id)||![this.primary,'deagle','knife'].includes(id)||id===this.active)return {ok:false};this.weapon.interruptReload(now);this.previous=this.active;this.active=id;this.readyAt=now+this.definition.clips.draw.durationMs;return {ok:true,id};}
 previousWeapon(now){return this.equip(this.previous,now);}
 buy(id,now){
  const d=this.definitions[id];if(!['ak47','awp'].includes(id)||!d||id===this.primary)return {ok:false,message:'已经使用此主装置。'};
  if(this.money<d.price)return {ok:false,message:'本局积分不足。'};
  this.weapon.interruptReload(now);const old=this.primary;this.discardedShots=(this.discardedShots||0)+(this.guns.get(old)?.shots||0);this.guns.delete(old);this.money-=d.price;this.primary=id;this.make(id);this.active='deagle';this.previous='deagle';return this.equip(id,now);
 }
 credit(value){if(Number.isFinite(value)&&value>0)this.money=Math.min(16000,this.money+value);}
 supply(){for(const w of this.guns.values())w.reserve=w.maxReserve;}
 dispose(){for(const w of this.guns.values())w.cancel();}
}
