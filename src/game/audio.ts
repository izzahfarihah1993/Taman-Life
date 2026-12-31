// Original whimsical toy SFX: a tiny wooden kalimba, soft bell and bouncing bubble.
// No harsh square/saw waves, no background music or external asset downloads.
type Timbre='wood'|'bubble'|'bell'|'felt';
type Note={hz:number;seconds:number;level:number;delay?:number;endHz?:number;timbre:Timbre};
type Cue={notes:Note[];cooldown:number};
const n=(hz:number,seconds:number,level:number,delay=0,endHz?:number,timbre:Timbre='wood'):Note=>({hz,seconds,level,delay,endHz,timbre});
export const SOFT_MASTER_GAIN=.36;
export const SOFT_CUES={
 click:{notes:[n(447,.125,.039,0,542,'bubble')],cooldown:.13},
 start:{notes:[n(440,.20,.048,0,undefined,'wood'),n(587,.23,.043,.095,undefined,'bell'),n(659,.31,.035,.21,undefined,'bell')],cooldown:.54},
 step:{notes:[n(220,.085,.013,0,183,'felt')],cooldown:.31},
 cash:{notes:[n(530,.15,.043,0,undefined,'wood'),n(700,.25,.041,.09,undefined,'bell')],cooldown:.40},
 water:{notes:[n(338,.16,.041,0,510,'bubble'),n(452,.17,.032,.10,572,'bubble')],cooldown:.32},
 harvest:{notes:[n(455,.18,.044,0,undefined,'wood'),n(610,.21,.040,.10,undefined,'bell'),n(545,.30,.036,.21,undefined,'wood')],cooldown:.54},
 talk:{notes:[n(390,.11,.035,0,495,'bubble'),n(530,.12,.032,.085,484,'wood'),n(428,.17,.029,.18,548,'bubble')],cooldown:.38},
 love:{notes:[n(410,.22,.044,0,459,'wood'),n(558,.25,.041,.12,undefined,'bell'),n(665,.36,.037,.23,undefined,'bell')],cooldown:.62},
 year:{notes:[n(480,.17,.043,0,undefined,'wood'),n(655,.23,.040,.09,undefined,'bell'),n(582,.28,.033,.205,undefined,'wood')],cooldown:.50},
 bad:{notes:[n(345,.16,.038,0,277,'bubble')],cooldown:.32},
 rejected:{notes:[n(460,.20,.035,0,419,'felt'),n(385,.29,.032,.135,341,'wood')],cooldown:.54},
 meow:{notes:[n(475,.18,.040,0,625,'bubble'),n(520,.21,.032,.13,412,'bubble')],cooldown:.48},
 bark:{notes:[n(326,.105,.032,0,432,'felt'),n(392,.14,.029,.095,330,'bubble')],cooldown:.43},
 adopt:{notes:[n(496,.18,.043,0,undefined,'wood'),n(620,.22,.041,.10,undefined,'wood'),n(740,.33,.036,.22,undefined,'bell')],cooldown:.54},
} satisfies Record<string,Cue>;
type CueName=keyof typeof SOFT_CUES;

/** Same quiet, slightly spacious audio bus for both game playback and waveform checks. */
export function createSoftBus(ctx:BaseAudioContext){
 const smooth=ctx.createBiquadFilter();
 smooth.type='lowpass';smooth.frequency.value=1600;smooth.Q.value=.66;
 const master=ctx.createGain();master.gain.value=SOFT_MASTER_GAIN;
 const room=ctx.createDelay(.25);room.delayTime.value=.085;
 const roomGain=ctx.createGain();roomGain.gain.value=.085;
 smooth.connect(master);smooth.connect(room);room.connect(roomGain);roomGain.connect(master);master.connect(ctx.destination);
 return {input:smooth,master};
}
const colours:Record<Timbre,Array<{ratio:number;weight:number;tail:number}>>={
 wood:[{ratio:1,weight:1,tail:1},{ratio:2.02,weight:.20,tail:.46},{ratio:3.03,weight:.055,tail:.22}],
 bell:[{ratio:1,weight:1,tail:1},{ratio:2.01,weight:.18,tail:.58},{ratio:2.74,weight:.045,tail:.32}],
 bubble:[{ratio:1,weight:1,tail:1},{ratio:2,weight:.13,tail:.48}],
 felt:[{ratio:1,weight:1,tail:1},{ratio:1.99,weight:.09,tail:.35}],
};
export function scheduleSoftCue(ctx:BaseAudioContext,destination:AudioNode,name:CueName,at=ctx.currentTime){
 for(const note of SOFT_CUES[name].notes){
  const start=at+(note.delay??0);
  for(const partial of colours[note.timbre]){
   const duration=Math.max(.04,note.seconds*partial.tail);
   const oscillator=ctx.createOscillator(),envelope=ctx.createGain();
   oscillator.type='sine';oscillator.frequency.setValueAtTime(note.hz*partial.ratio,start);
   if(note.endHz!==undefined)oscillator.frequency.exponentialRampToValueAtTime(note.endHz*partial.ratio,start+duration*.78);
   const attack=Math.min(note.timbre==='felt'?.024:.017,duration*.38),peak=note.level*partial.weight;
   envelope.gain.setValueAtTime(.0001,start);
   envelope.gain.linearRampToValueAtTime(peak,start+attack);
   envelope.gain.exponentialRampToValueAtTime(Math.max(.00014,peak*.25),start+Math.max(attack+.005,duration*.56));
   envelope.gain.exponentialRampToValueAtTime(.0001,start+duration);
   oscillator.connect(envelope);envelope.connect(destination);
   oscillator.onended=()=>{oscillator.disconnect();envelope.disconnect();};
   oscillator.start(start);oscillator.stop(start+duration+.015);
  }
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
