import {GIRL_NAMES,GUY_NAMES,OUTFIT_COLORS_GIRL,OUTFIT_COLORS_GUY} from './content';
import {catalogueProfile} from './matchCatalogue';
import type {Child,LifeState,MemorialEntry,PassingCause,Spouse,ActiveEvent} from './types';
type Rng=()=>number;
const clamp=(n:number,min=0,max=100)=>Math.max(min,Math.min(max,Math.round(n)));
const pick=<T>(items:readonly T[],rng:Rng)=>items[Math.floor(rng()*items.length)%items.length];
function log(state:LifeState,text:string,tone:'good'|'warn'|'love'|'milestone'='warn'){
 state.log.unshift({age:state.age,text,tone});
 if(state.log.length>80)state.log.length=80;
 state.lastToast=text;
}
export function maritalStatus(state:LifeState):string{
 if(state.spouses.length)return 'Berkahwin';
 if(state.widowed.length||state.exes.length)return state.gender==='guy'?'Duda':'Janda';
 return 'Bujang';
}
export function addMemorial(state:LifeState,entry:Omit<MemorialEntry,'year'>){
 if(state.memorials.some(m=>m.id===entry.id))return;
 state.memorials.push({...entry,year:state.age});
}
function deathRoll(age:number,rng:Rng):PassingCause|null{
 if(age>=98)return 'usia lanjut';
 if(age<20)return null;
 const r=rng();
 if(age>=70&&r<Math.min(.85,.045+(age-70)*.024))return 'usia lanjut';
 if(age>=20&&r>.997)return 'kemalangan';
 if(age>=20&&r>.994&&r<=.997)return 'sakit';
 return null;
}
export function loseSpouse(state:LifeState,id:string,cause:PassingCause){
 const index=state.spouses.findIndex(sp=>sp.id===id);
 if(index<0)return;
 const [sp]=state.spouses.splice(index,1);
 const n=state.neighbours.find(n=>n.id===sp.neighbourId);
 if(n){n.alive=false;n.deathCause=cause;n.isSingle=false;n.dating=false;}
 state.widowed.push(sp);
 addMemorial(state,{id:sp.neighbourId??sp.id,name:sp.name,age:sp.age,cause,relation:state.gender==='guy'?'Isteri':'Suami',infant:false});
 state.stats.happiness=clamp(state.stats.happiness-20);
 state.stats.stress=clamp(state.stats.stress+14);
 log(state,`${sp.name} meninggal dunia akibat ${cause}. Semoga kenangan bersama menjadi penguat hati.`);
}
export function countChildren(state:LifeState){return state.children.length;}
export function babyRequirement(state:LifeState,spouseId:string):string|null{
 const sp=state.spouses.find(s=>s.id===spouseId);
 if(!sp)return 'Berkahwin dahulu.';
 if(state.age<26)return 'Usia minimum untuk membina keluarga ialah 26 tahun.';
 if(state.children.length>=7)return 'Had maksimum tujuh orang anak sepanjang kehidupan.';
 if(state.pregnancy)return 'Satu kehamilan sedang berlangsung.';
 if(state.lastBabyAttemptAge===state.age)return 'Cuba lagi tahun depan.';
 if(state.lastPregnancyEndedAge!==null&&state.age-state.lastPregnancyEndedAge<2)return 'Beri ruang pemulihan sekurang-kurangnya dua tahun.';
 const mother=state.gender==='girl'?state.age:sp.age;
 if(mother<18||mother>45)return 'Fasa kehamilan tidak tersedia pada usia ini.';
 return null;
}
export function tryForBaby(state:LifeState,id:string,rng:Rng=Math.random):{ok:boolean;message:string}{
 const requirement=babyRequirement(state,id);
 if(requirement)return {ok:false,message:requirement};
 const sp=state.spouses.find(x=>x.id===id)!;
 const motherAge=state.gender==='girl'?state.age:sp.age;
 const chance=motherAge>=40?.30:motherAge>=35?.50:.68;
 state.lastBabyAttemptAge=state.age;
 if(rng()>=chance){
  const message='Belum ada rezeki kali ini. Beri masa dan cuba lagi tahun depan.';
  log(state,message);return {ok:false,message};
 }
 state.pregnancy={spouse:{...sp},conceivedAtAge:state.age,motherIsPlayer:state.gender==='girl',motherAge};
 const message='Berita gembira! Kehamilan bermula. Tunggu tahun hadapan untuk berita kelahiran.';
 log(state,message,'love');return {ok:true,message};
}
function createBaby(state:LifeState,sp:Spouse,rng:Rng):Child{
 const gender=rng()<.5?'guy':'girl';
 return {id:'child-'+state.age+'-'+state.children.length,name:pick(gender==='guy'?GUY_NAMES:GIRL_NAMES,rng),age:0,gender,
 motherOrFatherName:sp.name,parentId:sp.id,otherParentNeighbourId:sp.neighbourId,skinTone:state.skinTone,
 outfitColor:pick(gender==='guy'?OUTFIT_COLORS_GUY:OUTFIT_COLORS_GIRL,rng),hairColor:state.hairColor,alive:true};
}
function outcomeEvent(state:LifeState,title:string,body:string):ActiveEvent{
 return {id:'birth-outcome-'+state.age,kind:'random_life',title,subtitle:'Bab keluarga',body,options:[{id:'continue',label:'Teruskan hidup',hint:'',effect:{logText:'Menerima apa yang berlaku dan meneruskan kehidupan.',logTone:'good'}}]};
}
/** Fictional simulated outcomes, deliberately not real-world medical probabilities. */
export function resolvePregnancy(state:LifeState,rng:Rng=Math.random):{playerDied:boolean}{
 const p=state.pregnancy;
 if(!p||p.conceivedAtAge>=state.age)return {playerDied:false};
 state.pregnancy=null;state.lastPregnancyEndedAge=state.age;
 const r=rng(),motherLoss=r<.008||r>=.008&&r<.018,babyLoss=r<.008||(r>=.018&&r<.105);
 const motherName=p.motherIsPlayer?state.playerName:p.spouse.name;
 let baby:Child|undefined;
 if(babyLoss){
  addMemorial(state,{id:'pregnancy-'+p.conceivedAtAge,name:'Si Kecil '+(state.memorials.filter(m=>m.infant).length+1),age:0,cause:motherLoss?'komplikasi kelahiran':'keguguran',relation:'Bayi',infant:true});
  state.stats.happiness=clamp(state.stats.happiness-18);state.stats.stress=clamp(state.stats.stress+12);
  log(state,motherLoss?'Keluarga kehilangan ibu dan bayi semasa kelahiran.':'Kehamilan tidak dapat diteruskan. Keluarga mengambil masa untuk pulih.');
 }else{
  if(state.children.length<7){
   baby=createBaby(state,p.spouse,rng);state.children.push(baby);
   state.stats.money=Math.max(0,state.stats.money-1200);state.stats.happiness=clamp(state.stats.happiness+14);
   log(state,`Selamat datang ke dunia, ${baby.name}!`,'love');
  }
 }
 if(motherLoss){
  if(p.motherIsPlayer){addMemorial(state,{id:'player',name:motherName,age:state.age,cause:'komplikasi kelahiran',relation:'Ibu',infant:false});return {playerDied:true};}
  if(state.spouses.some(sp=>sp.id===p.spouse.id))loseSpouse(state,p.spouse.id,'komplikasi kelahiran');
  else{
   const n=state.neighbours.find(n=>n.id===p.spouse.neighbourId);
   if(n){n.alive=false;n.isSingle=false;n.deathCause='komplikasi kelahiran';}
   addMemorial(state,{id:p.spouse.neighbourId??p.spouse.id,name:motherName,age:p.motherAge+1,cause:'komplikasi kelahiran',relation:'Ibu kepada anak',infant:false});
  }
 }
 const title=motherLoss?'Perpisahan yang menyentuh hati':babyLoss?'Kenangan Si Kecil':'Cahaya mata baharu!';
 const body=motherLoss?(baby?`${motherName} meninggal dunia akibat komplikasi kelahiran. ${baby.name} selamat dan memerlukan kasih sayang anda.`:`Keluarga kehilangan ${motherName} dan bayi. Mereka kekal dalam kenangan.`):babyLoss?'Kehamilan berakhir dengan keguguran. Si kecil dikenang di taman memorial. Beri masa untuk diri dan keluarga.':`${baby?.name??'Bayi'} lahir dengan selamat! Masa untuk belajar menjaga si kecil.`;
 state.activeEvent=outcomeEvent(state,title,body);
 return {playerDied:false};
}
export function adoptOutChild(state:LifeState,id:string):{ok:boolean;message:string}{
 const c=state.children.find(c=>c.id===id);
 if(!c||c.alive===false||c.adoptedOut||c.age>1)return {ok:false,message:'Pilihan ini hanya tersedia untuk bayi yang masih bersama keluarga.'};
 c.adoptedOut=true;c.movedOut=true;
 const message=`${c.name} kini dijaga oleh keluarga angkat melalui proses pengangkatan dalam permainan. Rekod keluarga kekal.`;
 log(state,message,'milestone');return {ok:true,message};
}
export function adultChildMatches(state:LifeState,child:Child){
 const gender=child.gender==='guy'?'girl':'guy';
 const index=(state.children.indexOf(child)*11+child.age*3)%100;
 return [0,7,19].map(n=>catalogueProfile(gender,(index+n)%100,child.age));
}
export function marryAdultChild(state:LifeState,id:string,partnerId:string):{ok:boolean;message:string}{
 const c=state.children.find(c=>c.id===id);
 if(!c||c.age<21||c.alive===false||c.adoptedOut||c.movedOut)return {ok:false,message:'Anak belum bersedia untuk membina keluarga sendiri.'};
 const p=adultChildMatches(state,c).find(p=>p.id===partnerId);
 if(!p)return {ok:false,message:'Kenalan ini tidak tersedia.'};
 c.partnerName=p.name;c.marriedAtAge=c.age;c.movedOut=true;
 const message=`${c.name} dan ${p.name} bersetuju mendirikan rumah tangga sendiri. Rumah kembali lapang!`;
 log(state,message,'love');return {ok:true,message};
}
export function familyMortality(state:LifeState,rng:Rng){
 for(const f of state.family){
  if(!f.alive)continue;
  const cause=deathRoll(f.age,rng);if(!cause)continue;
  f.alive=false;f.deathCause=cause;
  addMemorial(state,{id:f.id,name:f.name,age:f.age,cause,relation:f.relation==='mother'?'Ibu':f.relation==='father'?'Ayah':'Adik-beradik',infant:false});
  log(state,`${f.relation==='mother'?'Ibu':f.relation==='father'?'Ayah':f.name} telah meninggal dunia akibat ${cause}.`);
  state.stats.happiness=clamp(state.stats.happiness-12);
 }
 for(const sp of [...state.spouses]){
  const cause=deathRoll(sp.age,rng);if(!cause)continue;
  // Avoid duplicate pregnancy outcomes; expectant mothers are handled by the birth event.
  if(state.pregnancy?.spouse.id===sp.id&&!state.pregnancy.motherIsPlayer)continue;
  loseSpouse(state,sp.id,cause);
 }
 for(const n of state.neighbours){
  if(n.alive===false||state.spouses.some(sp=>sp.neighbourId===n.id))continue;
  // Untouched profiles never enter this array; virtual contacts are only archived if ageing out.
  const cause=deathRoll(n.age,rng);if(!cause)continue;
  n.alive=false;n.deathCause=cause;n.isSingle=false;n.dating=false;
  if(state.activePartnerId===n.id)state.activePartnerId=null;
  if(state.activeFocusNeighbourId===n.id)state.activeFocusNeighbourId=null;
  if(!n.onlineOnly)addMemorial(state,{id:n.id,name:n.name,age:n.age,cause,relation:'Jiran',infant:false});
  if(!n.onlineOnly)log(state,`${n.name}, jiran Taman Harmoni, telah meninggal dunia akibat ${cause}.`);
 }
 for(const c of state.children){
  if(c.alive===false||c.age<20)continue;
  const cause=deathRoll(c.age,rng);if(!cause)continue;
  c.alive=false;c.deathCause=cause;
  addMemorial(state,{id:c.id,name:c.name,age:c.age,cause,relation:'Anak',infant:false});
  log(state,`${c.name} meninggal dunia akibat ${cause}.`);
  state.stats.happiness=clamp(state.stats.happiness-20);
 }
}
