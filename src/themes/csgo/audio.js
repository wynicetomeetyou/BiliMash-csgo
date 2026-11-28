export class GameAudio {
  constructor(volume=.3){this.volume=volume;this.sources=new Set();this.groups=new Map();this.buffers={};this.disposed=false;}
  load(manifest){
    this.context=new AudioContext();this.gain=this.context.createGain();this.gain.gain.value=this.volume;this.gain.connect(this.context.destination);
    for(const [key,recipe] of Object.entries(manifest.sounds))this.buffers[key]=synthesize(this.context,recipe);
  }
  resume(){if(!this.disposed)return this.context?.resume().catch(()=>{});}
  setVolume(value){this.volume=value;if(this.gain)this.gain.gain.value=value;}
  play(name,delayMs=0,group=null){
    if(this.disposed||!this.buffers[name])return;
    // Bound the number of overlapping cues during sustained pulses.
    if(this.sources.size>=20){const oldest=this.sources.values().next().value;oldest.stop();this.sources.delete(oldest);this.groups.delete(oldest);}
    const s=this.context.createBufferSource();s.buffer=this.buffers[name];s.connect(this.gain);this.sources.add(s);this.groups.set(s,group);
    s.onended=()=>{this.sources.delete(s);this.groups.delete(s);s.disconnect();};s.start(this.context.currentTime+delayMs/1000);
  }
  sequence(events,group='weapon'){for(const e of events||[])this.play(e.sound,e.atMs,group);}
  stop(group){for(const s of this.sources){if(group!==undefined&&this.groups.get(s)!==group)continue;s.onended=null;try{s.stop();}catch{}s.disconnect();this.sources.delete(s);this.groups.delete(s);}}
  dispose(){if(this.disposed)return;this.disposed=true;this.stop();this.context?.close().catch(()=>{});this.buffers={};}
}

/** Render short original electronic chirps in memory, with no external samples. */
function synthesize(context,{duration,notes}){
  const rate=24000,buffer=context.createBuffer(1,Math.round(rate*duration),rate);
  const samples=buffer.getChannelData(0),tau=2*Math.PI;
  for(const [start,length,frequency,slide=0,gain=.3] of notes){
    const first=Math.round(start*rate),last=Math.min(samples.length,first+Math.round(length*rate));
    for(let i=first;i<last;i++){
      const time=(i-first)/rate,progress=time/length;
      const phase=tau*(frequency*time+slide*time*progress/2);
      const envelope=Math.min(1,progress*18)*Math.pow(1-progress,1.5);
      samples[i]+=gain*envelope*(Math.sin(phase)+.21*Math.sin(phase*2.01)+.09*Math.sin(phase*3));
    }
  }
  return buffer;
}
