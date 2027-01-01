import {useEffect,useRef,useState} from 'react';
import type {CSSProperties,KeyboardEvent,PointerEvent} from 'react';
import {ArrowUp,Check,ChevronLeft,ChevronRight,Layers,List,MoveHorizontal} from 'lucide-react';
import type {ChoiceOption} from '../game/types';
import {classifyChoiceSwipe,nextChoiceIndex,type SwipeZone} from '../game/choiceSwipe';

type Props={options:ChoiceOption[]; accent:string; calm:boolean; onChoose:(id:string)=>void};
type Drag={pointer:number;zone:SwipeZone;x:number;y:number;width:number;moved:boolean};

/** Browse with a horizontal swipe; selecting is a separate deliberate gesture. */
export function LifeChoiceDeck({options,accent,calm,onChoose}:Props){
 const [index,setIndex]=useState(0);
 const [direction,setDirection]=useState<'next'|'previous'|'initial'>('initial');
 const [showList,setShowList]=useState(false);
 const [offset,setOffset]=useState(0);
 const [committing,setCommitting]=useState(false);
 const [dragging,setDragging]=useState(false);
 const drag=useRef<Drag|null>(null);
 const once=useRef(false);
 const suppressClick=useRef(false);
 const timer=useRef<number|undefined>(undefined);
 const active=options[index];
 useEffect(()=>()=>{if(timer.current!==undefined)window.clearTimeout(timer.current);},[]);
 const go=(target:number)=>{
  if(once.current||target===index||target<0||target>=options.length)return;
  setDirection(target>index?'next':'previous');setIndex(target);setOffset(0);
 };
 const browse=(side:'next'|'previous')=>go(nextChoiceIndex(index,options.length,side));
 const choose=()=>{
  if(once.current||!active)return;
  once.current=true;
  setCommitting(true);
  setOffset(0);setDragging(false);
  const id=active.id;
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){onChoose(id);return;}
  timer.current=window.setTimeout(()=>onChoose(id),180);
 };
 const begin=(e:PointerEvent<HTMLElement>,zone:SwipeZone)=>{
  if(once.current||!e.isPrimary||e.button!==0)return;
  suppressClick.current=false;
  drag.current={pointer:e.pointerId,zone,x:e.clientX,y:e.clientY,width:e.currentTarget.getBoundingClientRect().width,moved:false};
  try{e.currentTarget.setPointerCapture(e.pointerId);}catch{}
 };
 const move=(e:PointerEvent<HTMLElement>)=>{
  const d=drag.current;if(!d||d.pointer!==e.pointerId||once.current)return;
  const dx=e.clientX-d.x,dy=e.clientY-d.y;
  if(Math.max(Math.abs(dx),Math.abs(dy))>10){d.moved=true;suppressClick.current=true;}
  if(d.zone==='browse'&&Math.abs(dx)>Math.abs(dy)*1.2){
   const atEdge=(index===0&&dx>0)||(index===options.length-1&&dx<0);
   setDragging(true);setOffset(Math.max(-105,Math.min(105,dx*(atEdge?.2:.64))));
  }
 };
 const end=(e:PointerEvent<HTMLElement>)=>{
  const d=drag.current;if(!d||d.pointer!==e.pointerId)return;
  const dx=e.clientX-d.x,dy=e.clientY-d.y;
  const result=classifyChoiceSwipe(d.zone,dx,dy,d.width);
  suppressClick.current=d.moved||Math.max(Math.abs(dx),Math.abs(dy))>10;
  drag.current=null;setDragging(false);setOffset(0);
  try{if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);}catch{}
  if(result==='next'||result==='previous')browse(result);
  else if(result==='confirm')choose();
 };
 const cancel=()=>{drag.current=null;setDragging(false);setOffset(0);suppressClick.current=true;};
 const keyboard=(e:KeyboardEvent<HTMLElement>)=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'||e.key==='Home'||e.key==='End'){
   e.preventDefault();e.stopPropagation();
   if(e.key==='ArrowLeft')browse('previous');else if(e.key==='ArrowRight')browse('next');else go(e.key==='Home'?0:options.length-1);
  }
 };
 if(!active)return null;
 return <section className="life-choice-deck" aria-label="Kad pilihan kehidupan" data-testid="life-choice-deck" style={{'--deck-accent':accent,'--deck-tint':accent+'18'} as CSSProperties}>
  <div className="deck-topline">
   <span className="deck-kicker"><Layers size={16} aria-hidden="true"/> PILIH KISAHMU</span>
   <button type="button" className="deck-list-toggle" aria-expanded={showList} onClick={()=>setShowList(v=>!v)} disabled={committing}><List size={16} aria-hidden="true"/>{showList?'Kembali ke kad':'Lihat semua'}</button>
  </div>
  <div className="deck-counter" aria-live="polite" aria-atomic="true"><span>Pilihan {index+1} daripada {options.length}<span className="sr-only">: {active.label}</span></span><span className="deck-counter-dots" aria-hidden="true">{options.map((opt,i)=><span className={i===index?'selected':''} key={opt.id}/>)}</span></div>
  {showList?<div className="deck-all-options" aria-label="Semua pilihan">
    {options.map((opt,i)=><button key={opt.id} type="button" aria-pressed={i===index} onClick={()=>{go(i);setShowList(false);}} disabled={committing}>
     <span className="deck-number">{String(i+1).padStart(2,'0')}</span><span className="deck-list-copy"><strong>{opt.label}</strong>{opt.detail&&<span>{opt.detail}</span>}{opt.hint?.trim()&&<small>{opt.hint}</small>}</span><ChevronRight size={19} aria-hidden="true"/>
    </button>)}
   </div>:<>
   <div className="deck-swipe-hint"><MoveHorizontal size={17} aria-hidden="true"/>{options.length>1?'Leret kiri atau kanan untuk melihat pilihan':'Satu pilihan untuk meneruskan kisah'}</div>
   <div className="deck-stage">
    {options.length>1&&<div className="deck-back-card" aria-hidden="true"/>}
    <div className={'deck-drag-layer'+(dragging?' dragging':'')+(committing?' committing':'')} style={{'--drag-x':offset+'px','--drag-rot':offset*.035+'deg'} as CSSProperties}
     onPointerDown={e=>begin(e,'browse')} onPointerMove={move} onPointerUp={end} onPointerCancel={cancel} onLostPointerCapture={()=>{if(drag.current)cancel();}}
     onKeyDown={keyboard} tabIndex={0} aria-label={`Pilihan ${index+1} daripada ${options.length}: ${active.label}. Gunakan anak panah untuk melihat pilihan lain.`} data-testid="swipe-card">
     <article key={active.id} className={'deck-face deck-enter-'+direction} data-option-id={active.id}>
      <div className="deck-face-top"><span className="deck-number">{String(index+1).padStart(2,'0')}</span><span className="deck-label">KAD PILIHAN</span><span className="deck-petal" aria-hidden="true">✿</span></div>
      <h3>{active.label}</h3>
      {active.detail&&<p>{active.detail}</p>}
      {active.hint?.trim()&&<div className="deck-hint-chip">{active.hint}</div>}
     </article>
    </div>
   </div>
   <div className="deck-controls">
    <button type="button" className="deck-arrow" aria-label="Pilihan sebelumnya" onClick={()=>browse('previous')} disabled={index===0||committing}><ChevronLeft size={24}/></button>
    <div className="deck-progress" aria-hidden="true">{index+1} / {options.length}</div>
    <button type="button" className="deck-arrow" aria-label="Pilihan seterusnya" onClick={()=>browse('next')} disabled={index===options.length-1||committing}><ChevronRight size={24}/></button>
   </div>
   <button type="button" className={'deck-confirm'+(committing?' choosing':'')} aria-label={`Pilih: ${active.label}`} data-testid="confirm-choice" data-animated-card="story" data-tap-tone={calm?'quiet':undefined} disabled={committing}
    onPointerDown={e=>begin(e,'confirm')} onPointerMove={move} onPointerUp={end} onPointerCancel={cancel} onLostPointerCapture={()=>{if(drag.current)cancel();}}
    onClick={e=>{if(suppressClick.current&&e.detail!==0){suppressClick.current=false;return;}choose();}}>
    {committing?<Check size={22} aria-hidden="true"/>:<ArrowUp size={22} aria-hidden="true"/>}<span>{committing?'Pilihan diterima':'Pilih kad ini'}</span>
   </button>
   <p className="deck-confirm-tip">Leret ke atas pada butang atau ketik untuk pilih.</p>
   </>}
 </section>;
}
