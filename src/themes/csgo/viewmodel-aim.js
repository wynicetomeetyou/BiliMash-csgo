const clamp=(value,limit)=>Math.max(-limit,Math.min(limit,value));
const radians=degrees=>degrees*Math.PI/180;

/** Visual follow only: device animations and DOM hit detection retain their own coordinates. */
export class AimFollow {
 constructor(){this.pitch=0;this.yaw=0;this.targetPitch=0;this.targetYaw=0;}
 setTarget(point,width,height,enabled=true){
  this.targetPitch=0;this.targetYaw=0;
  if(!enabled||!Number.isFinite(point?.x)||!Number.isFinite(point?.y)||!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return;
  // The established viewmodel camera faces +Z: screen-right is world -X.
  this.targetYaw=-clamp((point.x/width-.5)*2,1)*radians(12);
  this.targetPitch=clamp((point.y/height-.5)*2,1)*radians(8);
 }
 update(dt,strength=1){
  if(Number.isFinite(dt)&&dt>0){
   const alpha=1-Math.exp(-Math.min(dt,.1)/.095),weight=Number.isFinite(strength)?Math.max(0,Math.min(1,strength)):0;
   this.pitch+=(this.targetPitch*weight-this.pitch)*alpha;this.yaw+=(this.targetYaw*weight-this.yaw)*alpha;
   if(Math.abs(this.pitch)<1e-7)this.pitch=0;if(Math.abs(this.yaw)<1e-7)this.yaw=0;
  }
  return {pitch:this.pitch,yaw:this.yaw};
 }
}
