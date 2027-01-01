import {useState} from 'react';
import {ArrowDown,ArrowLeft,ArrowRight,ArrowUp,Compass,Footprints,Minus,Plus,RotateCcw,RotateCw} from 'lucide-react';
type Direction='up'|'down'|'left'|'right';
interface Props{
 onRotate:(direction:-1|1)=>void;
 onZoom:(direction:-1|1)=>void;
 onReset:()=>void;
 onMove:(direction:Direction,pressed:boolean)=>void;
}
export function TouchControls({onRotate,onZoom,onReset,onMove}:Props){
 const [showPad,setShowPad]=useState(false);
 const [cameraOpen,setCameraOpen]=useState(false);
 const btn='touch-camera-button flex items-center justify-center rounded-xl border border-[#e5d6ca] bg-[#fffaf5]/95 font-bold text-[#4a392a] shadow-sm active:bg-[#ead9c3]';
 const dirs=[['up','Jalan ke depan',ArrowUp,'col-start-2 row-start-1'],['left','Jalan ke kiri',ArrowLeft,'col-start-1 row-start-2'],['down','Jalan ke belakang',ArrowDown,'col-start-2 row-start-2'],['right','Jalan ke kanan',ArrowRight,'col-start-3 row-start-2']] as const;
 return <div className={`touch-world-controls pointer-events-none ${cameraOpen?'camera-expanded':'camera-collapsed'}`}>
   <button type="button" className="camera-toggle cozy-panel pointer-events-auto" aria-label="Kawalan kamera" aria-expanded={cameraOpen} onClick={()=>{setCameraOpen(v=>!v);setShowPad(false);for(const d of dirs)onMove(d[0],false);}}><Compass size={19}/></button>
   <div className="touch-camera-group cozy-panel pointer-events-auto" role="group" aria-label="Kawalan kamera sentuh">
    <button type="button" className={btn} aria-label="Pusing kamera kiri" title="Pusing kiri" onClick={()=>onRotate(-1)}><RotateCcw size={19}/></button>
    <button type="button" className={btn} aria-label="Pusing kamera kanan" title="Pusing kanan" onClick={()=>onRotate(1)}><RotateCw size={19}/></button>
    <button type="button" className={btn} aria-label="Zoom dekat" title="Zoom dekat" onClick={()=>onZoom(-1)}><Plus size={19}/></button>
    <button type="button" className={btn} aria-label="Zoom jauh" title="Zoom jauh" onClick={()=>onZoom(1)}><Minus size={19}/></button>
    <button type="button" className={btn} aria-label="Reset kamera" title="Pandang semula" onClick={onReset}><Compass size={19}/></button>
    <button type="button" className={btn+(showPad?' touch-camera-active':'')} aria-label="Kawalan jalan" title="Kawalan jalan" aria-pressed={showPad} onClick={()=>{setShowPad(v=>!v);for(const d of dirs)onMove(d[0],false);}}><Footprints size={18}/></button>
   </div>
   {showPad&&<div role="group" aria-label="Pad arah jalan" className="touch-direction-pad pointer-events-auto grid grid-cols-3 grid-rows-2 gap-1">
    {dirs.map(([direction,label,Icon,placement])=><button type="button" key={direction} aria-label={label} className={btn+' '+placement}
      onPointerDown={e=>{e.preventDefault();try{e.currentTarget.setPointerCapture(e.pointerId);}catch{}onMove(direction,true);}}
      onPointerUp={e=>{onMove(direction,false);try{if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);}catch{}}}
      onPointerCancel={()=>onMove(direction,false)} onLostPointerCapture={()=>onMove(direction,false)}
      onBlur={()=>onMove(direction,false)} onKeyDown={e=>{if(e.key===' '||e.key==='Enter')onMove(direction,true);}} onKeyUp={()=>onMove(direction,false)}><Icon size={20}/></button>)}
   </div>}
 </div>
}
