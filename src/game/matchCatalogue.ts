import {HAIR_COLORS,OUTFIT_COLORS_GIRL,OUTFIT_COLORS_GUY,SKIN_TONES} from './content';
import type { Gender, LifeState, Neighbour, TaxBracket } from './types';
import { NEIGHBOUR_HOUSES } from './worldData';

// 100 original fictional people per gender. Small data records, not 3D actors.
const names={
 girl:[
  [['Nur Alya','Sofea','Maisarah','Nadhirah','Adelia'],['Imani','Zahra','Amani','Batrisya','Husna']],
  [['Li','Tan','Lim','Wong','Goh'],['Xin Yi','Hui Min','Siew Li','Jia En','Pei Shan']],
  [['Anitha','Meera','Divya','Shalini','Roshini'],['Raj','Kumar','Nair','Devi','Menon']],
  [['Qaseh','Dahlia','Ariana','Maryam','Jasmine'],['Nadira','Farhana','Laila','Serena','Elina']],
 ],
 guy:[
  [['Muhammad Rayyan','Irfan Hakim','Zayne','Luqman','Mikail'],['Afiq','Haris','Zafran','Azim','Adib']],
  [['Lee','Chen','Ong','Ng','Chong'],['Jun Hao','Wei Jie','Zi Xuan','Jian Ming','Ming Kai']],
  [['Kavin','Vijay','Suresh','Karthik','Darshan'],['Rao','Nair','Rajan','Kumar','Menon']],
  [['Adrian','Imran','Nazif','Ashraf','Rafiq'],['Ilham','Zikri','Aqil','Hakeem','Shah']],
 ],
};
const careers:{role:string;routine:Neighbour['routine']}[]=[
 {role:'Guru',routine:'school'},{role:'Pereka Grafik',routine:'home'},{role:'Jurutera',routine:'bus'},
 {role:'Barista',routine:'gerai'},{role:'Akauntan',routine:'bus'},{role:'Jururawat',routine:'home'},
 {role:'Pustakawan',routine:'library'},{role:'Usahawan',routine:'shop'},{role:'Chef',routine:'gerai'},
 {role:'Jurugambar',routine:'park'},{role:'Pembantu Makmal',routine:'bus'},{role:'Peniaga Kuih',routine:'stall'},
];
const traits:Neighbour['personality'][]=['loyal','chill','ambitious','playful','loyal','jealous','chill','loyal'];
const brackets:TaxBracket[]=['M40','B40','M40','T20','B40','M40','T1','T20'];
export const CATALOGUE_SIZE=100;
export function catalogueProfile(gender:Gender,index:number,playerAge:number):Neighbour{
 const block=Math.floor(index/25),within=index%25, group=names[gender][block];
 const seed=index*37+(gender==='girl'?13:23);
 const house=NEIGHBOUR_HOUSES[index%NEIGHBOUR_HOUSES.length],job=careers[seed%careers.length];
 return {
  id:'jodoh-'+gender+'-'+index,name:group[0][Math.floor(within/5)]+' '+group[1][within%5],
  gender,age:Math.min(95,Math.max(18,playerAge+(seed%13)-6)),
  role:job.role,bracket:brackets[(index+Math.floor(index/5))%brackets.length],
  skinTone:SKIN_TONES[seed%SKIN_TONES.length],hairColor:HAIR_COLORS[(seed+index)%HAIR_COLORS.length],
  outfitColor:(gender==='girl'?OUTFIT_COLORS_GIRL:OUTFIT_COLORS_GUY)[(seed+Math.floor(index/4))%OUTFIT_COLORS_GIRL.length],
  relationship:25,romance:0,isSingle:true,isKid:false,isTeen:false,dating:false,
  personality:traits[(seed+Math.floor(index/7))%traits.length],
  homePos:[...house.doorPos],houseDoorId:house.id,routine:job.routine,talksThisYear:0,onlineOnly:true,
 };
}
export function listCatalogue(state:LifeState):Neighbour[]{
 const gender=state.gender==='guy'?'girl':'guy';
 const existing=new Map(state.neighbours.map(n=>[n.id,n]));
 return Array.from({length:CATALOGUE_SIZE},(_,i)=>{
  const n=catalogueProfile(gender,i,state.age);return existing.get(n.id)??n;
 });
}
export function connectCatalogue(state:LifeState,id:string):{ok:boolean;message:string}{
 if(state.age<18)return {ok:false,message:'Cari jodoh dibuka pada umur 18.'};
 const gender=state.gender==='guy'?'girl':'guy';
 const match=id.match(/^jodoh-(girl|guy)-(\d+)$/);
 if(!match||match[1]!==gender||Number(match[2])>=CATALOGUE_SIZE)return {ok:false,message:'Profil tidak tersedia.'};
 const old=state.neighbours.find(n=>n.id===id);
 if(old){
  if(old.alive===false||!old.onlineOnly||!old.isSingle)return {ok:false,message:'Profil ini tidak tersedia untuk kenalan baru.'};
  state.activeFocusNeighbourId=old.id;return {ok:true,message:'Sambung berkenalan dengan '+old.name+'!'};
 }
 const n=catalogueProfile(gender,Number(match[2]),state.age);
 state.neighbours.push(n);state.activeFocusNeighbourId=n.id;
 const message='Mula berkenalan dengan '+n.name+'!';
 state.lastToast=message;return {ok:true,message};
}
