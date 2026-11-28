import * as THREE from 'three';

const baseColor=0x202c4d;
const crystalColor=0xf3fdff;

/** Build four floating optical instruments from geometric primitives. */
export function makeDevice(definition){
  const {shape,color}=definition;
  const root=new THREE.Group(),frame=new THREE.Group(),core=new THREE.Group();
  const shell=new THREE.MeshStandardMaterial({color:baseColor,metalness:.32,roughness:.38});
  const enamel=new THREE.MeshStandardMaterial({color:crystalColor,metalness:.12,roughness:.34});
  const lit=new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.65,roughness:.3});
  const beam=new THREE.MeshBasicMaterial({color,transparent:true,opacity:.36,depthWrite:false});
  root.add(frame,core);
  const fit=(group,geometry,material,x=0,y=0,z=0)=>{
    const part=new THREE.Mesh(geometry,material);
    part.position.set(x,y,z);
    group.add(part);
    return part;
  };
  const ring=(group,radius,tube,sides,material,z=0)=>fit(group,new THREE.TorusGeometry(radius,tube,6,sides),material,0,0,z);
  const crystal=(size,z=0)=>fit(core,new THREE.OctahedronGeometry(size),lit,0,0,z);

  if(shape==='halo'){
    ring(frame,.19,.026,6,shell);
    ring(frame,.158,.008,6,lit,-.03);
    ring(frame,.127,.006,24,enamel,-.045);
    crystal(.076);
    for(let i=0;i<6;i++){
      const angle=i*Math.PI/3;
      fit(frame,new THREE.BoxGeometry(.043,.052,.055),i%2?enamel:lit,Math.cos(angle)*.174,Math.sin(angle)*.174,-.016).rotation.z=angle;
    }
  }else if(shape==='orb'){
    fit(frame,new THREE.IcosahedronGeometry(.141,0),shell);
    crystal(.105,-.052);
    ring(frame,.148,.009,5,enamel,-.04).rotation.y=.34;
    ring(core,.125,.005,24,lit,-.115);
    for(let i=0;i<3;i++){
      const angle=i*Math.PI*2/3;
      fit(frame,new THREE.SphereGeometry(.024,8,6),lit,Math.cos(angle)*.14,Math.sin(angle)*.14,-.026);
    }
  }else if(shape==='prism'){
    for(let i=0;i<3;i++){
      ring(frame,.185-i*.023,.014,3,i%2?enamel:shell,i*.072-.075).rotation.z=Math.PI/2;
    }
    crystal(.105,-.027).scale.set(1,1.14,.85);
    ring(core,.105,.006,3,lit,-.11).rotation.z=Math.PI/2;
  }else{
    crystal(.080,-.026);
    for(const side of [-1,1]){
      const tine=fit(frame,new THREE.TorusGeometry(.136,.024,6,16,Math.PI*.68),enamel,side*.037,0,0);
      tine.rotation.z=side>0?-1.08:Math.PI-1.08;
      fit(frame,new THREE.BoxGeometry(.043,.042,.064),lit,side*.137,0,-.025);
    }
    ring(frame,.112,.011,4,shell,.04).rotation.z=Math.PI/4;
  }

  const glow=ring(root,.225,.004,32,beam,-.12);
  const flare=fit(root,new THREE.IcosahedronGeometry(.17,1),beam,0,0,.08);
  flare.material=beam.clone();
  return {root,frame,core,glow,flare,lit};
}

function motion(action,progress,time){
  const ripple=Math.sin(Math.PI*Math.min(progress,1));
  const bob=Math.sin(time*.003)*.013;
  return {
    lift:action==='draw'?-.25*Math.pow(1-Math.min(progress,1),2):action==='reload'?-.085*ripple:bob,
    thrust:action==='fire'?-.12*ripple:action==='stab'?.20*ripple:0,
    sweep:action==='inspect'?progress*Math.PI*2:action==='reload'?.33*ripple:0,
    energy:action==='fire'||action==='stab'?1.3*ripple:0
  };
}

export function poseDevice(device,action,progress,time,aspect){
  const {root,frame,core,glow,flare,lit}=device;
  const pose=motion(action,progress,time);
  root.position.set(-Math.min(.61,aspect*.40),-.28+pose.lift,1.34+pose.thrust);
  root.rotation.set(.24,-.23+pose.sweep,-.16);
  frame.rotation.z=.055*Math.sin(time*.0019);
  core.rotation.set(time*.0011,time*.0017,time*.0007);
  glow.rotation.z=time*.00055;
  glow.scale.setScalar(1+pose.energy*.15);
  lit.emissiveIntensity=.65+pose.energy;
  flare.visible=pose.energy>.08;
  flare.scale.setScalar(.5+pose.energy);
  flare.material.opacity=pose.energy*.14;
}

/** Give browsers without WebGL the same color, shape and motion cues. */
export function paintDevice(context,{shape,color},action,progress,time,aim){
  const {width,height}=context.canvas;
  const pose=motion(action,progress,time);
  const size=Math.max(22,Math.min(height*.115,width*.12,94));
  context.clearRect(0,0,width,height);
  context.save();
  context.translate(width*.775+aim.yaw*width,height*.78-pose.lift*height+aim.pitch*height);
  context.rotate(time*.0003+pose.sweep);
  context.scale(size,size);
  context.strokeStyle=color;
  context.fillStyle='#202c4d';
  context.lineWidth=.105;
  context.shadowColor=color;
  context.shadowBlur=12+pose.energy*17;
  const sides={halo:6,orb:10,prism:3,probe:4}[shape];
  context.beginPath();
  for(let i=0;i<=sides;i++){
    const angle=-Math.PI/2+i*2*Math.PI/sides;
    const x=Math.cos(angle),y=Math.sin(angle);
    if(i===0)context.moveTo(x,y);else context.lineTo(x,y);
  }
  context.closePath();
  context.fill();
  context.stroke();
  context.fillStyle=color;
  context.rotate(-time*.001);
  context.beginPath();
  context.moveTo(0,-.5);
  context.lineTo(.36,0);
  context.lineTo(0,.5);
  context.lineTo(-.36,0);
  context.closePath();
  context.fill();
  context.restore();
}
