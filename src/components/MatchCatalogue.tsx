import {useMemo,useState} from 'react';
import {ChevronRight,MessageCircle,Heart,Gift} from 'lucide-react';
import type {LifeState,Neighbour} from '../game/types';
import {listCatalogue} from '../game/matchCatalogue';
import {PERSONALITY_BM,getProposalChance,isPotentialMatch,getMaxSpouses} from '../game/lifeSim';
import {PersonPortrait} from './PersonPortrait';

type Props={
 life:LifeState;
 compact?:boolean;
 onConnect:(id:string)=>void;
 onMeetOnline:()=>void;
 onAction:(id:string,action:'talk'|'flirt'|'gift'|'help')=>void;
 onDate:(id:string)=>void;
 onPropose:(id:string)=>void;
 onBreakup:(id:string)=>void;
};
export function MatchCatalogue({life,compact=false,onConnect,onMeetOnline,onAction,onDate,onPropose,onBreakup}:Props){
 const SIZE=compact?3:8;
 const [query,setQuery]=useState('');
 const [page,setPage]=useState(0);
 const [view,setView]=useState<'browse'|'known'>('browse');
 const [chosen,setChosen]=useState<string|null>(null);
 const profiles=useMemo(()=>listCatalogue(life),[life]);
 const knownIds=new Set(life.neighbours.map(n=>n.id));
 const formerNames=new Set(life.exes.map(e=>e.name));
 const virtual=life.neighbours.filter(n=>n.onlineOnly&&n.gender!==life.gender&&n.alive!==false);
 const fresh=profiles.filter(n=>!knownIds.has(n.id));
 const source=view==='browse'?fresh:virtual;
 const filtered=source.filter(n=>(n.name+' '+n.role+' '+PERSONALITY_BM[n.personality]).toLowerCase().includes(query.toLowerCase()));
 const pages=Math.max(1,Math.ceil(filtered.length/SIZE));
 const safePage=Math.min(page,pages-1);
 const active=life.neighbours.find(n=>n.id===chosen&&n.onlineOnly&&n.alive!==false)??(view==='known'?virtual.find(n=>n.id===life.activeFocusNeighbourId):undefined);
 const opposite=life.gender==='guy'?'perempuan':'lelaki';
 const canMarry=life.age>=26&&life.spouses.length<getMaxSpouses(life.gender);
 const button='rounded-lg bg-[#b95778] px-2 py-1.5 text-[10px] font-extrabold text-white disabled:opacity-40 disabled:cursor-not-allowed';
 const neutral='rounded-lg border border-[#e5d6ca] bg-[#fffaf5] px-2 py-1 text-[10px] font-bold text-[#6e6a60] disabled:opacity-40';
 const select=(n:Neighbour)=>{if(view==='browse')onConnect(n.id);setChosen(n.id);setView('known');setPage(0);setQuery('');};
 return <div className="flex min-w-0 flex-col gap-2">
  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#fdf0f4] px-3 py-2">
   <div><div className="text-xs font-extrabold text-[#733953]">💗 Cari Jodoh · 100 profil {opposite}</div>
    <div className="text-[10px] text-[#71685f]">{fresh.length} kenalan baru · {virtual.length} pernah dikenali · {life.age<26?'Lamar dibuka pada usia 26 tahun.':'Kenali dahulu, kemudian lamar.'}</div>
    <div className="text-[9px] text-[#71685f]">Watak rekaan sahaja. Hanya pasangan berkahwin muncul di taman.</div>
   </div>
   {life.age>=18&&<button type="button" className={neutral} onClick={()=>{onMeetOnline();setView('known');setChosen(null);setQuery('');setPage(0);}}>Kenalan Rawak</button>}
  </div>
  {life.age<18?<p className="rounded-lg bg-[#fffaf5] p-3 text-xs text-[#71685f]">Cari Jodoh dibuka pada umur 18 tahun.</p>:<>
   {active&&<div className="match-active flex flex-wrap items-center gap-2 rounded-xl border-2 border-[#b95778] bg-[#fff7fa] px-2 py-2" data-testid="active-match">
     <div className="portrait-row match-person"><PersonPortrait person={active} size={58}/>
     <div className="portrait-copy min-w-0 flex-1"><div className="text-xs font-extrabold text-[#3e4b3f]">{active.name} · {active.age}t {active.dating?'♥ Bercinta':''}</div><div className="text-[10px] text-[#71685f]">{active.role} · {PERSONALITY_BM[active.personality]} · {active.bracket}</div>
      <div className="text-[10px] font-bold text-[#733953]">Hubungan {active.relationship}% · Cinta {active.romance}% {(active.proposalRetryAge??0)>life.age?' · Perlukan ruang':''}</div>
     </div></div>
     <div className="action-row match-actions flex flex-wrap gap-1">
      <button type="button" data-animated-card="match-action" className={neutral} onClick={()=>onAction(active.id,'talk')}><MessageCircle size={14} className="inline mr-1" aria-hidden="true"/>Chat</button>
      <button type="button" data-animated-card="match-action" className={neutral} onClick={()=>onAction(active.id,'flirt')} disabled={!isPotentialMatch(life,active)}><Heart size={14} className="inline mr-1" aria-hidden="true"/>Bermesra</button>
      <button type="button" data-animated-card="match-action" className={neutral} disabled={life.stats.money<120} onClick={()=>onAction(active.id,'gift')}><Gift size={14} className="inline mr-1" aria-hidden="true"/>Hadiah</button>
      {!active.dating?<button type="button" className={button} disabled={!isPotentialMatch(life,active)||active.relationship<100} onClick={()=>onDate(active.id)}>Bercinta</button>:<>
       <button type="button" className={button} disabled={!canMarry||!isPotentialMatch(life,active)} onClick={()=>onPropose(active.id)}>Lamar ({Math.round(getProposalChance(life,active.id)*100)}%)</button>
       <button type="button" className={neutral} onClick={()=>onBreakup(active.id)}>Berpisah baik</button>
      </>}
     </div>
    </div>}
   <div className="match-search flex flex-wrap items-center gap-1.5">
    <button type="button" aria-pressed={view==='browse'} className={view==='browse'?button:neutral} onClick={()=>{setView('browse');setPage(0);setQuery('');}}>Cari Jodoh ({fresh.length})</button>
    <button type="button" aria-pressed={view==='known'} className={view==='known'?button:neutral} onClick={()=>{setView('known');setPage(0);setQuery('');}}>Kenalan Saya ({virtual.length})</button>
    <input aria-label="Cari profil jodoh" placeholder="Nama, kerja, personaliti…" value={query} onChange={e=>{setQuery(e.target.value);setPage(0);}} className="min-w-[112px] flex-1 rounded border border-[#e5d6ca] bg-white px-2 py-1 text-[10px]"/>
   </div>
   <div className="match-list grid max-h-[206px] grid-cols-2 gap-1.5 overflow-y-auto sm:grid-cols-3 md:grid-cols-4">
    {filtered.slice(safePage*SIZE,(safePage+1)*SIZE).map(n=><button key={n.id} type="button" data-animated-card="match-profile" onClick={()=>select(n)} className="match-entry portrait-row flex items-center gap-1.5 rounded-xl border border-[#e5d6ca] bg-[#fffaf5] p-1.5 text-left hover:border-[#b95778] hover:bg-[#fff0f5]">
      <PersonPortrait person={n} size={40}/>
      <span className="portrait-copy min-w-0"><span className="block text-[10px] font-extrabold leading-tight text-[#3e4b3f]">{n.name} · {n.age}t</span>
       <span className="block text-[9px] leading-tight text-[#71685f]">{n.role} · {PERSONALITY_BM[n.personality]} · {n.bracket}</span>
       <span className="text-[9px] font-bold text-[#a54b6b]">{view==='browse'?'Kenali ♥':formerNames.has(n.name)?'Bekas pasangan':n.dating?'Bercinta':(n.proposalRetryAge??0)>life.age?'Perlukan ruang':'Sambung kenal'}</span>
      </span><ChevronRight aria-hidden="true" className="match-chevron card-chevron" size={16}/>
     </button>)}
    {!filtered.length&&<div className="col-span-full py-3 text-center text-[10px] text-[#71685f]">Tiada profil sepadan. Cuba carian lain.</div>}
   </div>
   <div className="match-pagination flex flex-wrap items-center justify-center gap-2">
    <button type="button" className={neutral} disabled={safePage===0} onClick={()=>setPage(safePage-1)}>← Sebelum</button>
    <span className="text-[10px] font-bold text-[#71685f]">Halaman {safePage+1}/{pages}</span>
    <button type="button" className={neutral} disabled={safePage>=pages-1} onClick={()=>setPage(safePage+1)}>Seterusnya →</button>
   </div>
  </>}
 </div>;
}
