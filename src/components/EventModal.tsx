import { BookOpen, Sparkles, Heart, GraduationCap, Briefcase, Stethoscope, Scale, MessageCircle } from 'lucide-react';
import type { ActiveEvent } from '../game/types';
import {LifeChoiceDeck} from './LifeChoiceDeck';

interface EventModalProps {
  event: ActiveEvent;
  age: number;
  onChoose: (optionId: string) => void;
}

const KIND_ACCENT: Record<ActiveEvent['kind'], string> = {
  school: '#3c7a99',
  bully_victim: '#c95b4e',
  bully_perpetrator: '#b56e35',
  asrama_offer: '#3f7d65',
  spm_result: '#c98e2c',
  uni_offer: '#4d6ea8',
  spouse_cheated: '#c4455d',
  affair_caught: '#b33647',
  random_life: '#4b8a62',
  health_scare: '#c95b4e',
  work_event: '#466a8f',
  marriage_drama: '#b84b70',
  uni_ldr: '#4c79a6',
  court_trial: '#6e5034',
  lawyer_case: '#2f5d7c',
  revenge_ambush: '#8b1e24',
};

export function EventModal({ event, age, onChoose }: EventModalProps) {
  const accent = KIND_ACCENT[event.kind] ?? '#ad526b';
  const calm=['bully_victim','bully_perpetrator','spouse_cheated','affair_caught','health_scare','court_trial','lawyer_case','revenge_ambush','marriage_drama','uni_ldr'].includes(event.kind);
  const EventIcon=event.kind==='school'||event.kind==='spm_result'||event.kind==='uni_offer'||event.kind==='asrama_offer'?GraduationCap:event.kind==='work_event'?Briefcase:event.kind==='health_scare'?Stethoscope:event.kind==='court_trial'||event.kind==='lawyer_case'?Scale:event.kind==='uni_ldr'||event.kind==='marriage_drama'||event.kind==='spouse_cheated'||event.kind==='affair_caught'?Heart:calm?MessageCircle:Sparkles;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#1e1a16]/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-modal-title"
    >
      <div
        key={event.id}
        className="story-modal game-modal-panel animate-pop-in w-full max-w-2xl rounded-[28px] border-2 border-[#e5d6ca] bg-[#fffaf5] p-6 text-[#382c21] shadow-[0_24px_60px_rgba(32,24,18,0.32)]"
      >
        <div className="event-heading mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="event-chapter flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center gap-1 rounded-xl bg-[#f5ebd9] px-2.5 py-1 text-[11px] font-extrabold tracking-wide"
              style={{ color: accent }}
            >
              <BookOpen className="h-3.5 w-3.5 shrink-0" />
              {event.chapter || 'Detik Kehidupan'}
            </span>
            {event.subtitle && (
              <span className="text-xs font-semibold text-[#71685f]">{event.subtitle}</span>
            )}
          </div>
          <span className="event-age rounded-xl bg-[#f1e8e2] px-2.5 py-1 text-xs font-extrabold text-[#536858] tabular-nums">
            Umur {age}
          </span>
        </div>

        <div className="story-title-row"><span className="story-sticker" aria-hidden="true" style={{color:accent,backgroundColor:accent+'20',borderColor:accent+'35'}}><EventIcon size={27} strokeWidth={2.15}/></span><h2
          id="event-modal-title"
          className="font-display text-2xl leading-tight font-extrabold text-[#3e4b3f]"
          style={{ textWrap: 'balance' }}
        >
          {event.title}
        </h2></div>

        <p className="mt-2.5 rounded-2xl border border-[#ebdec9] bg-[#fcf6eb] px-4 py-3 text-sm leading-relaxed text-[#4f3e2e]">
          {event.body}
        </p>

        <LifeChoiceDeck key={event.id} options={event.options} accent={accent} calm={calm} onChoose={onChoose}/>
      </div>
    </div>
  );
}
