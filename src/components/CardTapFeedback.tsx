import {useEffect,useRef,useState} from 'react';
import type {CSSProperties} from 'react';

/** A visual tap acknowledgement, not a success signal. No effect on game logic. */
export function CardTapFeedback(){
 const serial=useRef(0);
 const [tap,setTap]=useState<{id:number;x:number;y:number;quiet:boolean}|null>(null);
 useEffect(()=>{
  let timer:ReturnType<typeof setTimeout>|undefined;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const clear=()=>{if(timer)clearTimeout(timer);setTap(null);};
  const onClick=(event:MouseEvent)=>{
   if(reduced.matches||!(event.target instanceof Element))return;
   const card=event.target.closest<HTMLButtonElement>('button[data-animated-card]');
   if(!card||card.disabled||card.getAttribute('aria-disabled')==='true')return;
   const rect=card.getBoundingClientRect();
   if(!rect.width||!rect.height)return;
   const x=event.detail?event.clientX:rect.left+rect.width/2;
   const y=event.detail?event.clientY:rect.top+rect.height/2;
   if(timer)clearTimeout(timer);
   setTap({id:++serial.current,x:Math.max(22,Math.min(innerWidth-22,x)),y:Math.max(22,Math.min(innerHeight-22,y)),quiet:card.dataset.tapTone==='quiet'});
   timer=setTimeout(()=>setTap(null),480);
  };
  document.addEventListener('click',onClick,true);
  reduced.addEventListener('change',clear);
  return()=>{document.removeEventListener('click',onClick,true);reduced.removeEventListener('change',clear);if(timer)clearTimeout(timer);};
 },[]);
 if(!tap)return null;
 return <div aria-hidden="true" data-testid="card-tap-feedback" key={tap.id} className={'card-tap-feedback'+(tap.quiet?' quiet':'')} style={{left:tap.x,top:tap.y}}>
  <span className="tap-ring"/>
  {!tap.quiet&&[[-22,-18,'#c96e88'],[22,-21,'#83aa85'],[-29,5,'#e1af56'],[28,6,'#bb86bc'],[2,-31,'#e4b1bf']].map(([x,y,color],i)=><span key={i} className="tap-spark" style={{'--dx':x+'px','--dy':y+'px','--spark-color':color} as CSSProperties}/>)}
 </div>;
}
