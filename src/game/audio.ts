// Quiet, rounded toy-chime sound effects. All sounds are original, lightweight Web Audio tones.
type Note = {hz:number;seconds:number;level:number;delay?:number;endHz?:number};
type Cue = {notes:Note[];cooldown:number};
const n=(hz:number,seconds:number,level:number,delay=0,endHz?:number):Note=>({hz,seconds,level,delay,endHz});
export const SOFT_MASTER_GAIN=.34;
export const SOFT_CUES={
 click:{notes:[n(430,.105,.037)],cooldown:.12},
 start:{notes:[n(440,.22,.052),n(554,.25,.044,.12),n(659,.34,.039,.24)],cooldown:.52},
 step:{notes:[n(225,.065,.014,0,205)],cooldown:.30},
 cash:{notes:[n(554,.21,.049),n(660,.27,.045,.11)],cooldown:.40},
 water:{notes:[n(392,.13,.039,0,445),n(494,.16,.031,.09,550)],cooldown:.30},
 harvest:{notes:[n(494,.21,.048),n(622,.23,.043,.12),n(740,.29,.038,.24)],cooldown:.52},
 talk:{notes:[n(415,.13,.036,0,455),n(494,.16,.032,.105,465)],cooldown:.32},
 love:{notes:[n(440,.26,.046),n(587,.31,.043,.14),n(698,.40,.035,.28)],cooldown:.65},
 year:{notes:[n(466,.23,.044),n(622,.29,.038,.13)],cooldown:.48},
 bad:{notes:[n(350,.21,.038,0,327)],cooldown:.30},
 rejected:{notes:[n(440,.23,.038),n(392,.32,.034,.15)],cooldown:.55},
 meow:{notes:[n(520,.20,.042,0,585),n(480,.22,.030,.14,395)],cooldown:.48},
 bark:{notes:[n(350,.11,.036,0,395),n(391,.14,.03,.13,362)],cooldown:.43},
 adopt:{notes:[n(523,.23,.046),n(659,.26,.041,.13),n(740,.33,.037,.26)],cooldown:.52},
} satisfies Record<string,Cue>;
type CueName=keyof typeof SOFT_CUES;

/** Same audio path for realtime playback and offline waveform checks. */
export function createSoftBus(ctx:BaseAudioContext){
 const smooth=ctx.createBiquadFilter();
 smooth.type='lowpass';smooth.frequency.value=1150;smooth.Q.value=.65;
 const master=ctx.createGain();master.gain.value=SOFT_MASTER_GAIN;
 smooth.connect(master);master.connect(ctx.destination);
 return {input:smooth,master};
}
export function scheduleSoftCue(ctx:BaseAudioContext,destination:AudioNode,name:CueName,at=ctx.currentTime){
 const cue=SOFT_CUES[name];
 for(const note of cue.notes){
  const start=at+(note.delay??0),duration=note.seconds;
  const oscillator=ctx.createOscillator(),envelope=ctx.createGain();
  oscillator.type='sine';oscillator.frequency.setValueAtTime(note.hz,start);
  if(note.endHz!==undefined)oscillator.frequency.linearRampToValueAtTime(note.endHz,start+duration);
  // A rounded attack and gently fading tail: no click, buzz or bright overtones.
  const attack=Math.min(.035,duration*.32);
  envelope.gain.setValueAtTime(.0001,start);
  envelope.gain.linearRampToValueAtTime(note.level,start+attack);
  envelope.gain.exponentialRampToValueAtTime(.0001,start+duration);
  oscillator.connect(envelope);envelope.connect(destination);
  oscillator.onended=()=>{oscillator.disconnect();envelope.disconnect();};
  oscillator.start(start);oscillator.stop(start+duration+.015);
 }
}
class SoundEngine{
 private ctx:AudioContext|null=null;
 private bus:ReturnType<typeof createSoftBus>|null=null;
 private muted=false;
 private unlocked=false;
 private lastUi=-Infinity;
 private lastByCue=new Map<CueName,number>();

 constructor(){
  if(typeof window==='undefined')return;
  const unlock=()=>{
   this.unlocked=true;
   window.removeEventListener('pointerdown',unlock);window.removeEventListener('keydown',unlock);
  };
  window.addEventListener('pointerdown',unlock,{passive:true});
  window.addEventListener('keydown',unlock,{passive:true});
 }
 private ensureContext():AudioContext|null{
  if(this.muted||!this.unlocked||typeof window==='undefined')return null;
  if(!this.ctx){
   const AC=window.AudioContext||(window as unknown as {webkitAudioContext:typeof AudioContext}).webkitAudioContext;
   if(!AC)return null;
   try{this.ctx=new AC();this.bus=createSoftBus(this.ctx);}catch{return null;}
  }
  if(this.ctx.state==='suspended')void this.ctx.resume().catch(()=>{});
  return this.ctx;
 }
 public isMuted(){return this.muted;}
 public setMuted(m:boolean){
  this.muted=m;
  // Mute also fades out notes which are already playing or scheduled.
  if(this.ctx&&this.bus){const now=this.ctx.currentTime;const gain=this.bus.master.gain;gain.cancelScheduledValues(now);gain.setTargetAtTime(m?0:SOFT_MASTER_GAIN,now,.025);}
 }
 public toggleMute(){this.setMuted(!this.muted);return this.muted;}
 private play(name:CueName){
  const ctx=this.ensureContext();if(!ctx||!this.bus)return;
  const now=ctx.currentTime,last=this.lastByCue.get(name)??-Infinity;
  if(now-last<SOFT_CUES[name].cooldown)return;
  // Rapid chat clicks, hovering near NPCs and walking should never pile up.
  if(name==='step'){if(now-this.lastUi<.23)return;}
  else{if(now-this.lastUi<.11)return;this.lastUi=now;}
  this.lastByCue.set(name,now);
  scheduleSoftCue(ctx,this.bus.input,name,now);
 }
 public playClick(){this.play('click');}
 public playStart(){this.play('start');}
 public playStep(){this.play('step');}
 public playCash(){this.play('cash');}
 public playWater(){this.play('water');}
 public playHarvest(){this.play('harvest');}
 public playTalk(){this.play('talk');}
 public playLove(){this.play('love');}
 public playYearChime(){this.play('year');}
 public playBad(){this.play('bad');}
 public playRejected(){this.play('rejected');}
 public playMeow(){this.play('meow');}
 public playBark(){this.play('bark');}
 public playAdopt(){this.play('adopt');}
}
export const sound=new SoundEngine();
