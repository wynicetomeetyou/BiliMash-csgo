import * as THREE from 'three';
import {AimFollow} from './viewmodel-aim.js';
import {makeDevice,poseDevice,paintDevice} from './range-models.js';

export class Viewmodel {
  constructor(canvas,onError=()=>{}) {
    this.canvas=canvas;
    this.models=new Map();
    this.aimFollow=new AimFollow();
    this.name='idle';
    try {
      this.renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});
    } catch {
      const replacement=canvas.cloneNode();
      canvas.replaceWith(replacement);
      this.canvas=replacement;
      this.context=replacement.getContext('2d');
    }

    if(this.renderer){
      this.renderer.setClearColor(0,0);
      this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
      this.renderer.outputColorSpace=THREE.SRGBColorSpace;
      this.scene=new THREE.Scene();
      this.rig=new THREE.Group();
      this.scene.add(this.rig,new THREE.HemisphereLight(0xcfecff,0x413464,2.25));
      this.camera=new THREE.PerspectiveCamera(57,1,.01,20);
      this.camera.rotation.y=Math.PI;
      const key=new THREE.DirectionalLight(0xfff1ff,2.6);
      key.position.set(-1,3,-2);
      this.scene.add(key);
      this.lost=event=>{event.preventDefault();onError(new Error('显卡渲染中断，请重新进入'));};
      canvas.addEventListener('webglcontextlost',this.lost);
    }
    this.resize();
  }
  load(manifest) {
    for(const [id,definition] of Object.entries(manifest.weapons)){
      const model=this.renderer?makeDevice(definition):null;
      this.models.set(id,{model,definition});
      if(model){model.root.visible=false;this.rig.add(model.root);}
    }
    this.equip('ak47',0,false);
    this.update(0,0);
  }
  equip(id,now,draw=true){
    const next=this.models.get(id);
    if(!next||this.disposed)return false;
    if(this.active?.model)this.active.model.root.visible=false;
    this.active=next;
    if(next.model)next.model.root.visible=true;
    return this.play(draw?'draw':'idle',now);
  }
  resize(){
    const w=this.canvas.clientWidth||innerWidth,h=this.canvas.clientHeight||innerHeight;
    this.width=w;
    this.height=h;
    if(this.renderer){
      this.renderer.setSize(w,h,false);
      this.camera.aspect=w/h;
      this.camera.updateProjectionMatrix();
    } else {
      this.canvas.width=w;
      this.canvas.height=h;
    }
  }
  aim(point,width,height,enabled=true){
    this.aimFollow.setTarget(point,width,height,enabled);
  }
  play(name,now){
    const duration=this.active?.definition.clips[name]?.durationMs;
    if(!duration||this.disposed)return false;
    this.name=name;
    this.duration=duration;
    this.started=now;
    return true;
  }
  update(dt,now){
    if(this.disposed||!this.active)return;
    if(this.name!=='idle'&&now>=this.started+this.duration)this.play('idle',now);
    const progress=Math.max(0,(now-this.started)/this.duration);
    const strength=['reload','inspect'].includes(this.name)?.3:this.name==='draw'?.6:1;
    const aim=this.aimFollow.update(dt,strength);
    if(this.renderer){
      poseDevice(this.active.model,this.name,progress,now,this.width/this.height);
      this.rig.rotation.set(aim.pitch,aim.yaw,0,'YXZ');
      this.renderer.render(this.scene,this.camera);
    } else if(this.context){
      paintDevice(this.context,this.active.definition,this.name,progress,now,aim);
    }
  }
  dispose(){
    if(this.disposed)return;
    this.disposed=true;
    if(this.renderer){
      this.canvas.removeEventListener('webglcontextlost',this.lost);
      const materials=new Set(),geometries=new Set();
      this.rig.traverse(node=>{
        if(node.geometry)geometries.add(node.geometry);
        if(node.material)materials.add(node.material);
      });
      for(const material of materials)material.dispose();
      for(const geometry of geometries)geometry.dispose();
      this.rig.clear();
      this.renderer.dispose();
      this.renderer.forceContextLoss();
    }
    this.models.clear();
  }
}
