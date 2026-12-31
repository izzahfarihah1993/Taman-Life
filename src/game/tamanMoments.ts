import type {ActiveEvent,LifeState,ChoiceOption} from './types';
type Moment={id:string;min:number;max?:number;title:string;body:string;options:ChoiceOption[]};
const option=(id:string,label:string,detail:string,logText:string,extra:Partial<ChoiceOption['effect']>={}):ChoiceOption=>({id,label,detail,hint:'',effect:{logText,logTone:'good',...extra}});
const moments:Moment[]=[
 {id:'oyen-fish',min:4,title:'Oyen, Pulangkan Ikan Tu!',body:'Ikan goreng baru diangkat dari kuali. Oyen berjalan dengan penuh yakin, mulutnya ada… ekor ikan.',options:[
  option('chase','Kejar Oyen satu taman','Cuba selamatkan lauk tengah hari.','Oyen menang perlumbaan. Anda dapat senaman percuma!',{health:4,happiness:4}),
  option('share','Bagi Oyen sedikit makanan kucing','Ambil makanan yang sesuai untuk Oyen.','Oyen duduk manja di sebelah anda. Lauk terselamat.',{happiness:7,money:-5})]},
 {id:'slipper',min:4,title:'Selipar Hilang Sebelah',body:'Balik dari surau, selipar kiri hilang. Yang tinggal pula selipar warna terang saiz gergasi.',options:[
  option('ask','Tanya semua jiran','Misi mencari selipar sebenar.','Jiran jumpa selipar di tepi pasu. Satu taman ketawa.',{reputation:5}),
  option('walk','Balik berkaki ayam','Buat muka selamba.','Selipar ditemui di rumah. Anda tersalah pakai sejak pagi.',{happiness:6})]},
 {id:'kenduri',min:10,title:'Kenduri Tiga Rumah Serentak',body:'Satu lorong ada tiga kenduri. Semua mak cik tanya, “Dah makan belum?”',options:[
  option('all','Ziarah semua rumah','Cuba ingat nama tuan rumah.','Balik bawa tiga bungkus nasi dan empat cerita jiran.',{happiness:9,stress:3,reputation:4}),
  option('help','Tolong angkat kerusi','Jadi sukarelawan kenduri.','Tuan rumah bungkus lauk untuk anda. Misi berjaya!',{health:4,reputation:7})]},
 {id:'mamak',min:16,title:'Teh Tarik Kurang Manis?',body:'Abang gerai kata teh tarik kurang manis. Lepas teguk, semua kawan termenung.',options:[
  option('joke','Buat muka paling dramatik','Lakonan spontan di meja mamak.','Semua ketawa. Abang gerai belanja segelas air kosong.',{happiness:8}),
  option('water','Order air kosong','Teguk dengan penuh berhemah.','Anda menang pertandingan paling tenang di gerai.',{health:5})]},
 {id:'group-chat',min:18,title:'WhatsApp Taman Berbunyi Lagi',body:'72 mesej belum dibaca. Rupanya jiran berdebat tentang siapa alihkan kon oren depan rumah.',options:[
  option('mute','Mute group sampai esok','Sambung urusan sendiri.','Tidur lena walaupun group masih bergaduh tentang kon.',{stress:-7,happiness:4}),
  option('solve','Cadang letak kon di tempat asal','Jadi pendamai kejiranan.','Kon kembali. Anda dilantik ketua kon tanpa rela.',{reputation:7,stress:2})]},
 {id:'boss',min:18,title:'Mesyuarat Boleh Jadi E-mel',body:'Anda masuk mesyuarat. Selepas 45 minit, semua orang setuju untuk buat mesyuarat lagi.',options:[
  option('notes','Tulis ringkasan yang jelas','Bantu rakan sekerja.','Seorang rakan hantar emoji tepuk tangan. Bos suka ringkasan anda.',{reputation:6,stress:4}),
  option('smile','Senyum dan angguk','Buat muka yakin.','Kamera terlupa dimute ketika anda menguap. Satu pejabat ketawa.',{happiness:5,stress:-2})]},
 {id:'kid-home',min:27,title:'Rumah Jadi Pusat Seni',body:'Ada lukisan besar di dinding. Senimannya berdiri sambil memegang krayon dan tersenyum.',options:[
  option('frame','Buat galeri mini di rumah','Alihkan hasil seni ke kertas.','Lukisan masuk diari keluarga. Dinding diselamatkan.',{happiness:8}),
  option('clean','Ajak bersihkan bersama','Jadikan kerja rumah satu permainan.','Si kecil bersungguh-sungguh mengelap. Kemudian melukis di kertas.',{happiness:5,stress:-3})]},
 {id:'open-house',min:18,title:'Open House, Periuk Tak Cukup',body:'Jiran bawa lebih ramai tetamu daripada jangkaan. Nasi dah tinggal sikit!',options:[
  option('potluck','Buat potluck spontan','Minta semua kongsi hidangan yang ada.','Gerai dan jiran selamatkan majlis. Semua dapat makan.',{reputation:9,happiness:5}),
  option('simple','Hidangkan biskut dan teh','Santai sambil berborak.','Tetamu gelak dan puji tuan rumah pandai improvise.',{happiness:7})]},
 {id:'morning',min:60,title:'Pagi-Pagi Dah Jadi Influencer',body:'Jiran rakam anda berjoget semasa senaman pagi. Telefon semua orang keluar.',options:[
  option('dance','Sambung satu lagi lagu','Nikmati masa bersama kawan.','Video jadi kenangan kelakar satu taman.',{health:6,happiness:8}),
  option('wave','Lambai dan balik rehat','Jaga rentak sendiri.','Jiran hantar ucapan manis dalam group taman.',{stress:-5,happiness:4})]},
 {id:'rain',min:7,title:'Hujan Lebat, Jemuran!',body:'Bunyi guruh, kain masih di luar. Jiran sebelah pula sedang cuba payung terbalik.',options:[
  option('help','Selamatkan kain dan bantu jiran','Lari masuk sebelum basah kuyup.','Kain selamat, jiran ketawa bila payung terbalik lagi.',{reputation:6,health:2}),
  option('tea','Buat minuman panas','Tunggu ribut selesai.','Kain basah, tapi teh panas menyelamatkan mood.',{happiness:5,stress:-4})]},
];
export function buildTamanMoment(state:LifeState,rng:()=>number=Math.random):ActiveEvent|null{
 const available=moments.filter(m=>state.age>=m.min&&(!m.max||state.age<=m.max)&&
   (m.id!=='kid-home'||state.children.some(c=>c.alive!==false&&!c.movedOut&&c.age>=3&&c.age<10))&&
   (m.id!=='boss'||state.currentJobId));
 const fresh=available.filter(m=>!state.seenEvents.includes('moment-'+m.id));
 const pool=fresh.length?fresh:available;if(!pool.length)return null;
 const m=pool[Math.floor(rng()*pool.length)%pool.length];
 state.seenEvents.push('moment-'+m.id);
 return {id:'moment-'+m.id+'-'+state.age,kind:'random_life',title:m.title,subtitle:'Cerita Taman Harmoni',body:m.body,options:m.options.filter(o=>!o.effect.money||state.stats.money>=-o.effect.money)};
}
export function openTamanMoment(state:LifeState,rng:()=>number=Math.random):boolean{
 if(!state.alive||state.age<4||state.activeEvent||state.jail.inJail)return false;
 const key='activity-'+state.age;if(state.seenEvents.includes(key)){state.lastToast='Aktiviti taman tahun ini sudah selesai. Jumpa lagi tahun depan!';return false;}
 const ev=buildTamanMoment(state,rng);if(!ev)return false;state.seenEvents.push(key);state.activeEvent=ev;return true;
}
