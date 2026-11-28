/** Rescue rules; the adapter owns all real author-row and dynamic-entry geometry. */
export class RescueRound {
  constructor(roster,protectedId,now,durationMs=90000){
    if(!Array.isArray(roster)||roster.length<3||roster.length>13||roster.some(target=>typeof target?.id!=='string'||!target.id)||new Set(roster.map(target=>target.id)).size!==roster.length||!roster.some(target=>target.id===protectedId))throw Error('连接需要一位真实 UP 主和至少两名不同的视频干扰信号');
    if(!Number.isFinite(now)||!Number.isFinite(durationMs)||durationMs<=0||!Number.isFinite(now+durationMs))throw Error('回合时间无效');
    this.hp=new Map(roster.map(target=>[target.id,100]));this.protectedId=protectedId;
    this.start=now;this.lastNow=now;this.deadline=now+durationMs;this.finishedAt=null;
    this.mode='rescue';this.state='playing';this.outcome=null;this.phase='combat';
    this.hits=0;this.kills=0;this.carrying=false;this.holdStart=null;this.interactProgress=0;
  }
  get activeLandmarkId(){return this.phase==='escort'?'rescue-exit':'hostage';}
  get snapshot(){
    return {state:this.state,outcome:this.outcome,kills:this.kills,hits:this.hits,total:this.hp.size-1,deadline:this.deadline,
      elapsedMs:(this.finishedAt??this.lastNow)-this.start,mode:this.mode,phase:this.phase,carrying:this.carrying,
      activeLandmarkId:this.activeLandmarkId,interactProgress:this.interactProgress,
      rescueProgress:this.phase==='rescue'?this.interactProgress:0,extractProgress:this.phase==='escort'?this.interactProgress:0};
  }
  resetHold(){this.holdStart=null;this.interactProgress=0;}
  canInteract(kind){return this.state==='playing'&&((this.phase==='rescue'&&kind==='hostage')||(this.phase==='escort'&&kind==='rescue-exit'));}
  finish(outcome,now){
    if(this.state!=='playing'||!Number.isFinite(now)||now<this.lastNow)return null;
    this.state='result';this.outcome=outcome;this.finishedAt=now;
    if(outcome!=='win')this.resetHold();
    return {outcome};
  }
  tick(now){
    if(this.state!=='playing'||!Number.isFinite(now)||now<this.lastNow)return null;
    this.lastNow=now;return now>=this.deadline?this.finish('timeout',now):null;
  }
  hit(id,weak,now,damage=36){
    if(this.state!=='playing'||!Number.isFinite(now)||now<this.lastNow)return null;
    const expired=this.tick(now);if(expired)return expired;
    if(!this.hp.has(id)||this.hp.get(id)<=0||!Number.isFinite(damage)||damage<=0)return null;
    this.hits++;
    if(id===this.protectedId)return this.finish('protected',now);
    const hp=Math.max(0,this.hp.get(id)-damage*(weak?4:1));this.hp.set(id,hp);
    const killed=hp===0;if(killed)this.kills++;
    if(this.kills===this.hp.size-1)this.phase='rescue';
    return {killed,hp,weak};
  }
  /** active means E remains held over the expected live DOM landmark. */
  interact(kind,active,now){
    if(this.state!=='playing')return null;
    if(!Number.isFinite(now)||now<this.lastNow){this.resetHold();return null;}
    const expired=this.tick(now);if(expired)return expired;
    if(!active||!this.canInteract(kind)){this.resetHold();return null;}
    if(this.holdStart===null)this.holdStart=now;
    this.interactProgress=Math.min(1,(now-this.holdStart)/(this.phase==='rescue'?3000:2000));
    if(this.interactProgress<1)return null;
    if(this.phase==='escort')return this.finish('win',now);
    this.carrying=true;this.phase='escort';this.resetHold();return {carried:true};
  }
  abort(){
    this.resetHold();
    if(this.state==='playing'){this.state='aborted';this.outcome=null;this.carrying=false;}
  }
}
