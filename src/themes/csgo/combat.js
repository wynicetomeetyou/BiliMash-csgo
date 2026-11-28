const usableCover=rect=>rect&&['left','top','right','bottom','width','height'].every(key=>Number.isFinite(rect[key]))
  &&rect.width>0&&rect.height>0&&rect.right>rect.left&&rect.bottom>rect.top;
const finitePoint=point=>Number.isFinite(point?.x)&&Number.isFinite(point?.y);

/** Return-fire rules. The host additionally verifies the cover center is exposed in the DOM. */
export class Combat {
  constructor(options){this.reset(options);}
  reset({start,health=100,armor=100}){
    if(!Number.isFinite(start)||!Number.isFinite(health)||health<0||!Number.isFinite(armor)||armor<0)throw Error('交火状态无效');
    this.health=health;this.armor=armor;this.nextAt=start+3000;
    this.pending=null;this.lastSelectedId=null;this.warnings=[];this.lastNow=start;this.finished=false;
  }
  get snapshot(){return {warnings:this.warnings.map(w=>({...w})),health:this.health,armor:this.armor,dead:this.health===0};}
  finish(){this.finished=true;this.pending=null;this.warnings=[];}
  update(now,targets,{excluded=new Set(),protectedId=null,smoked=()=>false,paused=false}={}){
    if(this.finished||this.health===0||!Number.isFinite(now))return {attack:null,...this.snapshot};
    now=Math.max(now,this.lastNow);
    let attack=null;
    const eligible=paused?[]:targets.filter(target=>target.available===true&&target.onscreen===true
      &&(target.hp==null||target.hp>0)&&usableCover(target.coverRect)
      &&target.id!==protectedId&&!excluded.has(target.id)&&!smoked(target));
    // An unobserved gap cannot count as a visible telegraph or bank delayed shots.
    if(now-this.lastNow>2000||!eligible.some(target=>target.id===this.pending?.id)){
      this.pending=null;this.warnings=[];
    }
    this.lastNow=now;
    if(this.pending){
      const progress=Math.min(1,(now-this.pending.start)/1400);
      this.warnings=[{id:this.pending.id,progress}];
      if(progress===1){
        const absorbed=Math.min(this.armor,9),damage=18-absorbed;
        this.armor-=absorbed;this.health=Math.max(0,this.health-damage);
        attack={id:this.pending.id,damage,absorbed,rawDamage:18};
        this.pending=null;this.warnings=[];this.nextAt=now+2400;
      }
    }else if(now>=this.nextAt&&eligible.length){
      const index=eligible.findIndex(target=>target.id===this.lastSelectedId);
      const target=eligible[(index+1)%eligible.length];
      this.lastSelectedId=target.id;this.pending={id:target.id,start:now};
      this.warnings=[{id:target.id,progress:0}];
    }
    return {attack,...this.snapshot};
  }
}

/** One transient smoke cloud, anchored to document coordinates rather than the viewport. */
export class SmokeField {
  constructor(){this.field=null;}
  throwAt(point,scrollX,scrollY,now){
    if(!finitePoint(point)||![scrollX,scrollY,now].every(Number.isFinite))return null;
    this.field={x:point.x+scrollX,y:point.y+scrollY,start:now};
    return this.snapshot(now,scrollX,scrollY);
  }
  snapshot(now,scrollX=0,scrollY=0){
    if(!this.field||![now,scrollX,scrollY].every(Number.isFinite))return null;
    const elapsed=Math.max(0,now-this.field.start);
    if(elapsed>=10000){this.clear();return null;}
    return {x:this.field.x-scrollX,y:this.field.y-scrollY,radius:180,remainingMs:10000-elapsed,progress:elapsed/10000};
  }
  contains(point,now,scrollX=0,scrollY=0){
    if(!finitePoint(point))return false;
    const field=this.snapshot(now,scrollX,scrollY);
    return !!field&&Math.hypot(point.x-field.x,point.y-field.y)<=field.radius;
  }
  clear(){this.field=null;}
}
