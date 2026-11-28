const DEFAULTS={
  light:{damage:40,cycleMs:500,impactMs:100,clip:'fire'},
  heavy:{damage:65,cycleMs:1000,impactMs:200,clip:'stab'}
};
const isRecord=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);

/** Pure swing timing. The host revalidates its latched DOM target when resolve returns an action. */
export class KnifeAttack {
  #modes;
  #pending=null;
  #readyAt=-Infinity;
  #lastNow=-Infinity;

  constructor(definition={}){
    if(!isRecord(definition)||(definition.melee!==undefined&&!isRecord(definition.melee)))throw Error('Invalid knife definition');
    const overrides=definition.melee??{};
    this.#modes={};
    for(const kind of ['light','heavy']){
      if(overrides[kind]!==undefined&&!isRecord(overrides[kind]))throw Error('Invalid knife attack definition');
      const mode={...DEFAULTS[kind],...overrides[kind]};
      if(!Number.isFinite(mode.damage)||mode.damage<=0||
        !Number.isFinite(mode.cycleMs)||mode.cycleMs<=0||
        !Number.isFinite(mode.impactMs)||mode.impactMs<=0||mode.impactMs>mode.cycleMs||
        typeof mode.clip!=='string'||!mode.clip.trim())throw Error('Invalid knife attack timing, damage or clip');
      this.#modes[kind]=mode;
    }
  }

  get pending(){return this.#pending;}
  get readyAt(){return this.#readyAt;}
  /** Recovery is evaluated against the most recent valid start/resolve timestamp. */
  get busy(){return this.#pending!==null||this.#lastNow<this.#readyAt;}

  #validTime(now){return Number.isFinite(now)&&now>=0&&now>=this.#lastNow;}

  start(kind,now){
    if((kind!=='light'&&kind!=='heavy')||!this.#validTime(now))return null;
    const mode=this.#modes[kind],impactAt=now+mode.impactMs,readyAt=now+mode.cycleMs;
    // Reject overflow and timestamps too large to retain the configured delays.
    if(!Number.isFinite(impactAt)||!Number.isFinite(readyAt)||impactAt<=now||readyAt<=now)return null;
    this.#lastNow=now;
    if(this.#pending!==null||now<this.#readyAt)return null;
    this.#readyAt=readyAt;
    this.#pending=Object.freeze({kind,damage:mode.damage,clip:mode.clip,impactAt,readyAt});
    return this.#pending;
  }

  resolve(now){
    if(!this.#validTime(now))return null;
    this.#lastNow=now;
    const action=this.#pending;
    if(!action||now<action.impactAt)return null;
    this.#pending=null;
    // A throttled frame must not hit whatever moved under the reticle while it was absent.
    return now-action.impactAt>250?null:action;
  }

  /** Input changes cancel damage, but never refund the recovery time of a committed swing. */
  cancel(){this.#pending=null;}
}
