import { ArrowRight, House, Sparkles, Sun, Heart } from 'lucide-react';
import type { BestRecord, Gender } from '../game/types';
interface TitleScreenProps { gender:Gender; onSelectGender:(g:Gender)=>void; onStart:()=>void; best:BestRecord; }
export function TitleScreen({gender,onSelectGender,onStart,best}:TitleScreenProps){
 return <div className="title-shell pointer-events-none fixed inset-0 z-20 flex">
  <header className="title-brand">
    <div className="brand-sticker" aria-hidden="true"><House size={37} strokeWidth={2.6}/><Sun className="brand-sun" size={18}/><Heart className="brand-heart" size={13} fill="currentColor"/></div>
    <div><div className="brand-eyebrow"><Sparkles size={13}/> KEHIDUPAN JIRAN CILIK</div><h1>Taman <span>Life</span><span className="brand-dot">✿</span></h1><p>Kisah kecil, kenangan besar.</p></div>
  </header>
  <section className="title-card cozy-panel pointer-events-auto">
    <div className="welcome-pill"><span>✿</span> SELAMAT DATANG KE TAMAN</div>
    <h2>Jom mulakan kisah!</h2>
    <p>Kenali jiran, bina keluarga dan cipta kenangan sendiri di taman kecil kita.</p>
    <div className="gender-choice" role="group" aria-label="Pilih watak">
      <button type="button" aria-pressed={gender==='guy'} onClick={()=>onSelectGender('guy')}><span className="gender-face guy">👦🏻</span><span>Lelaki</span></button>
      <button type="button" aria-pressed={gender==='girl'} onClick={()=>onSelectGender('girl')}><span className="gender-face girl">👧🏻</span><span>Perempuan</span></button>
    </div>
    <button type="button" data-start="true" onClick={onStart} className="start-life"><span>Mula Hidup</span><ArrowRight size={22}/></button>
    <div className="title-start-age">Mula di umur 7 tahun · Tahun 1</div>
    {best.livesPlayed>0&&<div className="title-record">Rekod: umur {best.bestAge} · {best.livesPlayed}× main · RM {best.bestNetWorth.toLocaleString()}</div>}
  </section>
  <div className="title-tips">
    <span className="desktop-instructions">WASD / Anak Panah · Klik tanah · Seret pusing · E interaksi · Esc jeda</span>
    <span className="touch-instructions">Ketik tanah untuk berjalan · Seret untuk pusing · Cubit untuk zoom</span>
  </div>
 </div>
}
