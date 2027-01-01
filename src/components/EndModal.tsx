import { useState } from 'react';
import type { BestRecord, DeathSummary } from '../game/types';

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
}

export function PauseModal({ onResume, onRestart, onTitle }: PauseModalProps) {
  const [leave,setLeave]=useState<"restart"|"title"|null>(null);
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#1e1a16]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Jeda"
    >
      <div className="game-modal-panel animate-pop-in w-full max-w-sm rounded-[26px] border-2 border-[#e5d6ca] bg-[#fffaf5] p-6 text-center shadow-[0_20px_50px_rgba(32,24,18,0.28)]">
        <h2 className="font-display text-2xl font-extrabold text-[#3e4b3f]">Jeda</h2>
        <p className="mt-1 text-sm text-[#6e6a60]">Menarik nafas tenang sebentar di taman.</p>
        <div className="mt-5 flex flex-col gap-2.5">
          {leave ? <>
            <p className="rounded-xl bg-[#fdf0f4] p-3 text-sm text-[#733953]">Kisah semasa tidak disimpan. Teruskan?</p>
            <button type="button" onClick={()=>setLeave(null)} className="min-h-[48px] rounded-xl bg-[#f7f1e8] font-bold">Kembali</button>
            <button type="button" onClick={leave==='restart'?onRestart:onTitle} className="min-h-[48px] rounded-xl bg-[#b95770] font-bold text-white">Ya, teruskan</button>
          </> : <>
          <button
            type="button"
            onClick={onResume}
            className="min-h-[46px] w-full cursor-pointer rounded-2xl bg-[#b95770] px-5 py-2.5 font-bold text-[#fffaf5] shadow-[0_3px_0_#8a3850] transition-colors hover:bg-[#c76e85]"
          >
            Sambung Bermain
          </button>
          <button
            type="button"
            onClick={()=>setLeave('restart')}
            className="min-h-[44px] w-full cursor-pointer rounded-2xl border-2 border-[#e6d9d0] bg-[#f7f1e8] px-5 py-2.5 font-bold text-[#3e4b3f] hover:bg-[#eee2cb]"
          >
            Mula Hidup Baharu
          </button>
          <button
            type="button"
            onClick={()=>setLeave('title')}
            className="min-h-[44px] w-full cursor-pointer rounded-xl px-5 py-2 text-sm font-semibold text-[#2b241d]/70 hover:text-[#2b241d]"
          >
            Kembali ke Skrin Utama
          </button>
          </>}
        </div>
      </div>
    </div>
  );
}

interface EndModalProps {
  summary: DeathSummary;
  best: BestRecord;
  onRespawn: () => void;
  onTitle: () => void;
}

export function EndModal({ summary, best, onRespawn, onTitle }: EndModalProps) {
  const accent =
    summary.cause === 'max_age_101'
      ? '#c98e2c'
      : summary.cause === 'rejected'
        ? '#c4455d'
        : summary.cause === 'murdered'
          ? '#8b1e24'
          : summary.cause === 'early_death'
            ? '#a8443b'
            : '#3f7d65';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1e1a16]/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="end-modal-title"
    >
      <div className="game-modal-panel animate-pop-in w-full max-w-md rounded-[26px] border-2 border-[#e5d6ca] bg-[#fffaf5] p-6 text-[#3e4b3f] shadow-[0_24px_60px_rgba(28,20,14,0.34)]">
        <div
          className="text-xs font-bold tracking-wider uppercase"
          style={{ color: accent }}
        >
          {summary.cause === 'rejected'
            ? 'Hidup Semula Diperlukan'
            : summary.cause === 'murdered'
              ? 'Balasan Karma · Dendam'
              : summary.cause === 'max_age_101'
                ? 'Usia Maksimum Tercapai'
                : 'Tamat Sebuah Kisah'}
        </div>

        <h2
          id="end-modal-title"
          className="mt-1 font-display text-3xl font-extrabold text-[#3e4b3f]"
        >
          {summary.title}
        </h2>
        <p className="mt-1.5 text-sm text-[#526357]">{summary.subtitle}</p>

        <div className="ending-stats mt-5 grid grid-cols-2 gap-3 rounded-2xl border border-[#e6d9d0] bg-[#f7f1e8] p-4 tabular-nums">
          <div>
            <div className="text-[11px] font-bold tracking-wider text-[#6e6a60] uppercase">
              Usia Akhir
            </div>
            <div className="font-display text-2xl font-extrabold text-[#3e4b3f]">
              {summary.finalAge} thn
            </div>
          </div>
          <div>
            <div className="text-[11px] font-bold tracking-wider text-[#6e6a60] uppercase">
              Nilai Harta
            </div>
            <div className="ending-worth font-display text-2xl font-extrabold text-[#2f7553]">
              RM {summary.netWorth.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-bold tracking-wider text-[#6e6a60] uppercase">
              Keluarga & Haiwan
            </div>
            <div className="text-sm font-bold text-[#3e4b3f]">
              {summary.spousesCount} Pasangan · {summary.childrenCount} Anak · {summary.petsCount} Haiwan
            </div>
          </div>
          <div>
            <div className="text-[11px] font-bold tracking-wider text-[#6e6a60] uppercase">
              Rekod Terbaik
            </div>
            <div className="text-sm font-bold text-[#3e4b3f]">
              Umur {best.bestAge} · {best.reached101Count}× 101
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-[#6e6a60]">
          <span>{summary.bracket}</span>
          <span aria-hidden="true">·</span>
          <span>{summary.spmGrade}</span>
          <span aria-hidden="true">·</span>
          <span>{summary.careerTitle}</span>
          <span aria-hidden="true">·</span>
          <span>{summary.exesCount} bekas</span>
          <span aria-hidden="true">·</span>
          <span>{summary.harvestsCount} tuaian</span>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onRespawn}
            className="min-h-[48px] w-full cursor-pointer rounded-xl bg-[#ad526b] px-6 py-3 font-display text-base font-bold text-[#fcf8ee] shadow-[0_4px_0_#8c3e26] transition-transform hover:bg-[#d86d49] active:translate-y-0.5"
          >
            {summary.cause === 'rejected' ? 'Lahir Semula' : 'Main Lagi'}
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="min-h-[40px] w-full cursor-pointer rounded-xl px-4 py-2 text-sm font-semibold text-[#2b241d]/70 hover:text-[#2b241d]"
          >
            Pilih Jantina / Utama
          </button>
        </div>
      </div>
    </div>
  );
}
