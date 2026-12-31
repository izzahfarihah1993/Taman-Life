import type { BestRecord, DeathSummary } from '../game/types';

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
}

export function PauseModal({ onResume, onRestart, onTitle }: PauseModalProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#1e1a16]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Jeda"
    >
      <div className="game-modal-panel animate-pop-in w-full max-w-sm rounded-[26px] border-2 border-[#e3d2b8] bg-[#fffaf0] p-6 text-center shadow-[0_20px_50px_rgba(32,24,18,0.28)]">
        <h2 className="font-display text-2xl font-extrabold text-[#33271c]">Jeda</h2>
        <p className="mt-1 text-sm text-[#6e5a46]">Menarik nafas tenang sebentar di taman.</p>
        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="min-h-[46px] w-full cursor-pointer rounded-2xl bg-[#d66a45] px-5 py-2.5 font-bold text-[#fffaf0] shadow-[0_3px_0_#9c4327] transition-colors hover:bg-[#e07651]"
          >
            Sambung Bermain
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="min-h-[44px] w-full cursor-pointer rounded-2xl border-2 border-[#e5d6c0] bg-[#f7efe0] px-5 py-2.5 font-bold text-[#33271c] hover:bg-[#eee2cb]"
          >
            Mula Hidup Baharu
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="min-h-[44px] w-full cursor-pointer rounded-xl px-5 py-2 text-sm font-semibold text-[#2b241d]/70 hover:text-[#2b241d]"
          >
            Kembali ke Skrin Utama
          </button>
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
      <div className="game-modal-panel animate-pop-in w-full max-w-md rounded-[26px] border-2 border-[#e3d2b8] bg-[#fffaf0] p-6 text-[#33271c] shadow-[0_24px_60px_rgba(28,20,14,0.34)]">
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
          className="mt-1 font-display text-3xl font-extrabold text-[#33271c]"
        >
          {summary.title}
        </h2>
        <p className="mt-1.5 text-sm text-[#5c4938]">{summary.subtitle}</p>

        <div className="mt-5 grid grid-cols-2 gap-3 rounded-2xl border border-[#e5d6c0] bg-[#f7efe0] p-4 tabular-nums">
          <div>
            <div className="text-[11px] font-bold tracking-wider text-[#6e5a46] uppercase">
              Usia Akhir
            </div>
            <div className="font-display text-2xl font-extrabold text-[#33271c]">
              {summary.finalAge} thn
            </div>
          </div>
          <div>
            <div className="text-[11px] font-bold tracking-wider text-[#6e5a46] uppercase">
              Nilai Harta
            </div>
            <div className="font-display text-2xl font-extrabold text-[#2f7553]">
              RM {summary.netWorth.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-bold tracking-wider text-[#6e5a46] uppercase">
              Keluarga & Haiwan
            </div>
            <div className="text-sm font-bold text-[#33271c]">
              {summary.spousesCount} Pasangan · {summary.childrenCount} Anak · {summary.petsCount} Haiwan
            </div>
          </div>
          <div>
            <div className="text-[11px] font-bold tracking-wider text-[#6e5a46] uppercase">
              Rekod Terbaik
            </div>
            <div className="text-sm font-bold text-[#33271c]">
              Umur {best.bestAge} · {best.reached101Count}× 101
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-[#6e5a46]">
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
            className="min-h-[48px] w-full cursor-pointer rounded-xl bg-[#c96240] px-6 py-3 font-display text-base font-bold text-[#fcf8ee] shadow-[0_4px_0_#8c3e26] transition-transform hover:bg-[#d86d49] active:translate-y-0.5"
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
