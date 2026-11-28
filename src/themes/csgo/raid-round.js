/** Homepage raid rules. Every roster member is a guard; landmarks stay in the DOM adapter. */
export class RaidRound {
  constructor(roster,stations,now,durationMs=90000){
    const validIds=items=>Array.isArray(items)&&items.every(item=>typeof item?.id==='string'&&item.id.length>0)&&new Set(items.map(item=>item.id)).size===items.length;
    if(!validIds(roster)||roster.length<3)throw Error('首页闯关需要至少三名不同的视频干扰信号');
    if(!validIds(stations)||stations.length!==3||stations.some(station=>station.id==='exit'))throw Error('首页闯关需要三个不同的真实频道据点');
    if(!Number.isFinite(now)||!Number.isFinite(durationMs)||durationMs<=0)throw Error('回合时间无效');
    this.hp=new Map(roster.map(target=>[target.id,100]));
    this.stations=stations.map(station=>station.id);
    this.start=now;this.deadline=now+durationMs;this.lastNow=now;this.finishedAt=null;
    this.mode='raid';this.state='playing';this.outcome=null;
    this.kills=0;this.hits=0;this.capturedCount=0;
    this.phase='combat';this.holdStart=null;this.captureProgress=0;
  }
  get requiredKills(){return Math.ceil(this.hp.size*Math.min(this.capturedCount+1,3)/3);}
  get activeStationId(){return this.stations[this.capturedCount]??'exit';}
  get snapshot(){
    return {state:this.state,outcome:this.outcome,kills:this.kills,hits:this.hits,total:this.hp.size,deadline:this.deadline,
      elapsedMs:(this.finishedAt??this.lastNow)-this.start,mode:this.mode,phase:this.phase,activeStationId:this.activeStationId,
      capturedCount:this.capturedCount,captureProgress:this.captureProgress,requiredKills:this.requiredKills};
  }
  resetHold(){this.holdStart=null;this.captureProgress=0;}
  updatePhase(){this.phase=this.capturedCount===3?'extract':this.kills>=this.requiredKills?'capture':'combat';}
  finish(outcome,now){
    if(this.state!=='playing')return null;
    this.state='result';this.outcome=outcome;this.finishedAt=now;
    if(outcome!=='win')this.resetHold();
    return {outcome};
  }
  tick(now){
    if(this.state!=='playing')return null;
    this.lastNow=Math.max(this.lastNow,now);
    return now>=this.deadline?this.finish('timeout',now):null;
  }
  hit(id,weak,now,damage=36){
    if(this.state!=='playing')return null;
    const expired=this.tick(now);if(expired)return expired;
    if(!this.hp.has(id)||this.hp.get(id)<=0||!Number.isFinite(damage)||damage<=0)return null;
    this.hits++;
    const hp=Math.max(0,this.hp.get(id)-damage*(weak?4:1));this.hp.set(id,hp);
    const killed=hp===0;if(killed)this.kills++;
    this.updatePhase();
    return {killed,hp,weak};
  }
  /** active means E is held with the current, real landmark under the crosshair. */
  interact(id,active,now){
    if(this.state!=='playing')return null;
    const expired=this.tick(now);if(expired)return expired;
    if(!active||id!==this.activeStationId||this.phase==='combat'){
      this.resetHold();return null;
    }
    if(this.holdStart===null)this.holdStart=now;
    const duration=this.phase==='extract'?3000:2000;
    this.captureProgress=Math.min(1,Math.max(0,(now-this.holdStart)/duration));
    if(this.captureProgress<1)return null;
    if(this.phase==='extract')return this.finish('win',now);
    this.capturedCount++;this.resetHold();this.updatePhase();
    return {captured:id,reward:600};
  }
  abort(){
    this.resetHold();
    if(this.state==='playing'){this.state='aborted';this.outcome=null;}
  }
}
