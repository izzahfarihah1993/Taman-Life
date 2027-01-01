import {Children,useState,type ReactNode} from 'react';
import {ChevronLeft,ChevronRight,type LucideIcon} from 'lucide-react';

export type QuickAction={id:string;label:string;hint?:string;icon:LucideIcon;color:string;onClick:()=>void;disabled?:boolean;quiet?:boolean;description?:string};
export function QuickTile({action}: {action:QuickAction}){
 const Icon=action.icon;
 return <button type="button" data-animated-card="shortcut" data-tap-tone={action.quiet?'quiet':undefined} className="quick-tile" disabled={action.disabled} onClick={action.onClick} title={action.description} aria-label={action.label} aria-description={action.description}>
  <span className="quick-sticker" style={{color:action.color,backgroundColor:action.color+'20'}} aria-hidden="true"><Icon size={17} strokeWidth={2.2}/></span>
  <span className="quick-label">{action.label}</span>{action.hint&&<span className="quick-hint">{action.hint}</span>}
 </button>;
}
export function CompactHeader({title,controls}:{title:string;controls?:ReactNode}){
 return <div className="quick-header"><strong>{title}</strong><div className="quick-header-actions">{controls}</div></div>;
}
export function CompactPages({title,actions,pageSize=6,controls,columns=3,hideSingleHeader=false}:{title:string;actions:QuickAction[];pageSize?:number;controls?:ReactNode;columns?:2|3;hideSingleHeader?:boolean}){
 const [page,setPage]=useState(0);
 const pages=Math.max(1,Math.ceil(actions.length/pageSize)),current=Math.min(page,pages-1);
 return <div className="quick-panel" aria-label={title}>
  {(!hideSingleHeader||pages>1)&&<CompactHeader title={title} controls={<>{pages>1&&<><button type="button" aria-label="Halaman sebelumnya" disabled={current===0} onClick={()=>setPage(current-1)}><ChevronLeft size={17}/></button><span className="quick-page-count" aria-live="polite">{current+1}/{pages}</span><button type="button" aria-label="Halaman seterusnya" disabled={current===pages-1} onClick={()=>setPage(current+1)}><ChevronRight size={17}/></button></>}{controls}</>}/>}
  <div className={`quick-grid quick-cols-${columns}`} key={current}>{actions.slice(current*pageSize,(current+1)*pageSize).map(a=><QuickTile key={a.id} action={a}/>)}</div>
 </div>
}


// Short subpages keep long lists navigable without burying the next-page control.
export function DetailPager({enabled,size=3,children}:{enabled:boolean;size?:number;children:ReactNode}){
 const [page,setPage]=useState(0);
 if(!enabled)return <>{children}</>;
 const items=Children.toArray(children),pages=Math.max(1,Math.ceil(items.length/size)),current=Math.min(page,pages-1);
 return <>
  {pages>1&&<div className="detail-pager"><button type="button" aria-label="Butiran sebelumnya" disabled={current===0} onClick={()=>setPage(current-1)}><ChevronLeft size={18}/></button><span aria-live="polite">Halaman {current+1}/{pages}</span><button type="button" aria-label="Butiran seterusnya" disabled={current===pages-1} onClick={()=>setPage(current+1)}><ChevronRight size={18}/></button></div>}
  {items.slice(current*size,(current+1)*size)}
 </>;
}
