import type { Gender } from '../game/types';
type Person={name:string;gender:Gender;skinTone:string;outfitColor:string;hairColor:string};
export function PersonPortrait({person,size=42}:{person:Person;size?:number}){
 const hash=[...person.name].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,0);
 const girl=person.gender==='girl',hijab=girl&&hash%5===0,glasses=hash%7===0;
 const bgs=['#f8e2e8','#e1ecde','#e3ebf8','#f7eddc','#eee2f6'];
 return <svg role="img" aria-label={'Potret '+person.name} width={size} height={size} viewBox="0 0 72 72" className="shrink-0 rounded-2xl border border-[#e4d3ba]" xmlns="http://www.w3.org/2000/svg">
  <rect width="72" height="72" rx="14" fill={bgs[hash%bgs.length]}/>
  {girl&&<ellipse cx="36" cy="33" rx={hijab?21:18} ry="25" fill={hijab?person.outfitColor:person.hairColor}/>}
  <path d="M9 72 Q12 55 27 52 L45 52 Q61 56 64 72Z" fill={person.outfitColor}/>
  <rect x="30" y="46" width="12" height="14" rx="5" fill={person.skinTone}/>
  <circle cx="18" cy="33" r="4.5" fill={person.skinTone}/><circle cx="54" cy="33" r="4.5" fill={person.skinTone}/>
  <ellipse cx="36" cy="32" rx="17" ry={hash%3===0?21:19} fill={person.skinTone}/>
  {!hijab&&<path d={hash%3===0?'M18 32 Q10 7 33 9 Q56 3 55 28 Q45 25 35 17 Q26 29 18 32Z':hash%3===1?'M17 30 Q12 11 32 9 Q57 7 55 30 L48 23 Q36 25 28 16Z':'M17 26 Q14 7 36 8 Q58 8 55 27 Q40 14 25 24Z'} fill={person.hairColor}/>}
  {hijab&&<path d="M16 31 Q15 8 36 7 Q58 9 57 33 L52 27 Q35 11 20 29Z M17 39 Q19 52 31 52 L22 63 L10 53Z M55 37 Q51 53 41 53 L51 64 L62 54Z" fill={person.outfitColor}/>}
  <circle cx="29" cy="33" r="2.1" fill="#3b302b"/><circle cx="43" cy="33" r="2.1" fill="#3b302b"/>
  {glasses&&<g stroke="#64574c" strokeWidth="1.3" fill="none"><rect x="23" y="28" width="12" height="9" rx="3"/><rect x="37" y="28" width="12" height="9" rx="3"/><path d="M35 32h2"/></g>}
  <ellipse cx="24" cy="39" rx="4" ry="2.2" fill="#e58f91" opacity=".5"/><ellipse cx="48" cy="39" rx="4" ry="2.2" fill="#e58f91" opacity=".5"/>
  <path d="M32 42 Q36 46 40 42" fill="none" stroke="#a35256" strokeWidth="1.6" strokeLinecap="round"/>
  <path d="M32 61 L36 65 L40 61" fill="none" stroke="#ffffff" strokeOpacity=".65" strokeWidth="2"/>
 </svg>
}
