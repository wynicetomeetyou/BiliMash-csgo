/** Web challenge rules, independent of DOM, rendering and platform accounts. */
export class Round {
  constructor(roster,protectedId,now,durationMs=45000,{mode='protect'}={}){
    const minimum=mode==='defuse'?3:4;
    if(roster.length<minimum||roster.length>13||new Set(roster.map(t=>t.id)).size!==roster.length||!roster.some(t=>t.id===protectedId))throw Error(`需要一张任务卡和 ${minimum-1}—12 张目标卡`);
    this.hp=new Map(roster.map(t=>[t.id,100]));this.protectedId=protectedId;this.start=now;this.deadline=now+durationMs;
    this.state='playing';this.outcome=null;this.kills=0;this.hits=0;this.finishedAt=null;
    this.mode=mode==='defuse'?'defuse':'protect';this.phase='combat';this.defuseStart=null;this.defuseProgress=0;
  }
  get snapshot(){return {state:this.state,outcome:this.outcome,kills:this.kills,hits:this.hits,total:this.hp.size-1,deadline:this.deadline,elapsedMs:(this.finishedAt??this.start)-this.start,mode:this.mode,phase:this.phase,defuseProgress:this.defuseProgress};}
  finish(outcome,now){if(this.state!=='playing')return null;this.state='result';this.outcome=outcome;this.finishedAt=now;return {outcome};}
  tick(now){if(this.state==='playing'&&now>=this.deadline)return this.finish('timeout',now);return null;}
  hit(id,weak,now,damage=36){
    if(this.state!=='playing')return null;
    const expired=this.tick(now);if(expired)return expired;
    if(!this.hp.has(id)||this.hp.get(id)<=0)return null;
    this.hits++;
    if(id===this.protectedId)return this.finish('protected',now);
    const hp=Math.max(0,this.hp.get(id)-damage*(weak?4:1));this.hp.set(id,hp);
    const killed=hp===0;if(killed)this.kills++;
    const result={killed,hp,weak};
    if(this.kills===this.hp.size-1){
      if(this.mode==='defuse')this.phase='defuse';
      else Object.assign(result,this.finish('win',now));
    }
    return result;
  }
  /** active means E is held while the actual bomb title is under the crosshair. */
  defuse(active,now){
    if(this.state!=='playing')return null;
    const expired=this.tick(now);if(expired)return expired;
    if(!active||this.mode!=='defuse'||this.phase!=='defuse'){
      this.defuseStart=null;this.defuseProgress=0;return null;
    }
    if(this.defuseStart===null)this.defuseStart=now;
    this.defuseProgress=Math.min(1,Math.max(0,(now-this.defuseStart)/5000));
    return this.defuseProgress===1?this.finish('win',now):null;
  }
  abort(){this.defuseStart=null;this.defuseProgress=0;if(this.state==='playing'){this.state='aborted';this.outcome=null;}}
}
