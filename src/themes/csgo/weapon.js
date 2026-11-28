/** Per-weapon state. All timing comes from the host's monotonic clock. */
export class Weapon {
  constructor({melee=false,magSize=30,mag=magSize,reserve=90,cycleMs=100,damage=36,automatic=true,reloadCommitMs,reloadDurationMs}) {
    if (!melee && !(reloadCommitMs>0 && reloadDurationMs>=reloadCommitMs)) throw Error('Invalid source reload timing');
    Object.assign(this,{melee,magSize,mag,reserve,maxReserve:reserve,cycleMs,damage,automatic,reloadCommitMs,reloadDurationMs,lastShot:-Infinity,loading:null,cancelled:false,shots:0});
  }
  get snapshot(){return {melee:this.melee,mag:this.mag,reserve:this.reserve,reloading:this.loading!==null,shots:this.shots};}
  fire(now){
    this.tick(now);
    if(this.cancelled||this.loading!==null||(!this.melee&&this.mag===0)||now-this.lastShot<this.cycleMs)return false;
    if(!this.melee)this.mag--;this.shots++;this.lastShot=now;return true;
  }
  reload(now){
    this.tick(now);
    if(this.melee||this.cancelled||this.loading!==null||this.mag===this.magSize||this.reserve===0)return false;
    this.loading={start:now,committed:false};return true;
  }
  tick(now){
    if(this.cancelled||!this.loading)return;
    if(!this.loading.committed&&now>=this.loading.start+this.reloadCommitMs){
      const n=Math.min(this.magSize-this.mag,this.reserve);this.mag+=n;this.reserve-=n;this.loading.committed=true;
    }
    if(now>=this.loading.start+this.reloadDurationMs)this.loading=null;
  }
  cancel(){this.cancelled=true;this.loading=null;}
  interruptReload(now){this.tick(now);this.loading=null;}
}
