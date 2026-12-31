import type { BestRecord, Gender } from '../game/types';

interface TitleScreenProps {
  gender: Gender;
  onSelectGender: (g: Gender) => void;
  onStart: () => void;
  best: BestRecord;
}

export function TitleScreen({
  gender,
  onSelectGender,
  onStart,
  best,
}: TitleScreenProps) {
  return (
    <div className="title-shell pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-6 md:p-10">
      <div className="flex flex-col items-start gap-5 pt-4 md:pt-8">
        <div className="pointer-events-auto">
          <svg
            viewBox="0 0 420 132"
            className="h-[92px] w-auto md:h-[114px]"
            aria-label="Taman Life: Little Citizens"
            role="img"
          >
            <path
              d="M28 40 L52 16 L76 40"
              fill="none"
              stroke="#b85a3f"
              strokeWidth="7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect
              x="36"
              y="38"
              width="32"
              height="26"
              rx="4"
              fill="#f8f2e4"
              stroke="#2b241d"
              strokeWidth="4"
            />
            <rect x="47" y="47" width="10" height="17" rx="2" fill="#8f5d38" />
            <circle cx="78" cy="24" r="9" fill="#f0b643" stroke="#2b241d" strokeWidth="3.2" />

            <text
              x="98"
              y="56"
              fontFamily="Outfit, sans-serif"
              fontWeight="800"
              fontSize="48"
              letterSpacing="-1"
              fill="#fcf8ee"
              stroke="#2b241d"
              strokeWidth="9"
              strokeLinejoin="round"
              style={{ paintOrder: 'stroke fill' }}
            >
              TAMAN
            </text>
            <text
              x="98"
              y="98"
              fontFamily="Outfit, sans-serif"
              fontWeight="800"
              fontSize="44"
              letterSpacing="1"
              fill="#e9a93b"
              stroke="#2b241d"
              strokeWidth="8.5"
              strokeLinejoin="round"
              style={{ paintOrder: 'stroke fill' }}
            >
              LIFE
            </text>
            <text
              x="100"
              y="124"
              fontFamily="Outfit, sans-serif"
              fontWeight="700"
              fontSize="16.5"
              letterSpacing="2.4"
              fill="#fcf8ee"
              stroke="#2b241d"
              strokeWidth="5"
              strokeLinejoin="round"
              style={{ paintOrder: 'stroke fill' }}
            >
              KEHIDUPAN JIRAN CILIK
            </text>
          </svg>
        </div>

        <div className="pointer-events-auto flex flex-col gap-3.5 rounded-[24px] border-2 border-[#e3d2b8] bg-[#fffaf0]/95 p-4.5 shadow-[0_12px_30px_rgba(58,42,26,0.16)]">
          <div className="flex items-center gap-1.5 rounded-2xl bg-[#efe3cf] p-1.5">
            <button
              type="button"
              onClick={() => onSelectGender('guy')}
              className={`min-h-[42px] flex-1 cursor-pointer rounded-xl px-5 py-2 text-sm font-bold whitespace-nowrap transition-all ${
                gender === 'guy'
                  ? 'bg-[#3d6b87] text-[#fffaf0] shadow-[0_2px_0_#26475c]'
                  : 'text-[#524030]/75 hover:text-[#2b241d]'
              }`}
            >
              Lelaki
            </button>
            <button
              type="button"
              onClick={() => onSelectGender('girl')}
              className={`min-h-[42px] flex-1 cursor-pointer rounded-xl px-5 py-2 text-sm font-bold whitespace-nowrap transition-all ${
                gender === 'girl'
                  ? 'bg-[#d46888] text-[#fffaf0] shadow-[0_2px_0_#99415c]'
                  : 'text-[#524030]/75 hover:text-[#2b241d]'
              }`}
            >
              Perempuan
            </button>
          </div>

          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="min-h-[50px] w-full cursor-pointer rounded-2xl bg-[#d66a45] px-8 py-3 font-display text-lg font-extrabold tracking-wide text-[#fffaf0] shadow-[0_4px_0_#9c4327] transition-transform hover:bg-[#e07651] active:translate-y-0.5 active:shadow-[0_2px_0_#9c4327]"
          >
            Mula Hidup
          </button>

          <div className="text-center text-xs font-bold text-[#78634e]">Mula di umur 7 tahun · Tahun 1</div>
          {best.livesPlayed > 0 && (
            <div className="flex items-center justify-center gap-2 text-xs font-semibold text-[#5e4a38]/75 tabular-nums">
              <span>Umur Terbaik {best.bestAge}</span>
              <span aria-hidden="true">·</span>
              <span>{best.livesPlayed}× Main</span>
              <span aria-hidden="true">·</span>
              <span>RM {best.bestNetWorth.toLocaleString()}</span>
            </div>
          )}
        </div>
      </div>

      <div className="flex justify-center">
        <p className="text-center text-xs font-semibold tracking-wide text-[#2b241d]/85 [text-shadow:0_1px_4px_rgba(255,255,255,0.85)] md:text-sm">
          <span className="desktop-instructions">WASD / Anak Panah Gerak · Klik Tanah Jalan · Seret Pusing · E Interaksi Dekat · Esc Jeda</span><span className="touch-instructions">Ketik tanah untuk jalan · Seret jari untuk pusing · Cubit untuk zoom</span>
        </p>
      </div>
    </div>
  );
}
