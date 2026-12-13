import { useEffect } from 'react';
import { Droplets, Flower2, Home, Sparkles } from 'lucide-react';
import { SavedGameState } from '../game/persistence';

interface TitleIntroProps {
  savedGame: SavedGameState | null;
  onEnter: () => void;
}

export function TitleIntro({ savedGame, onEnter }: TitleIntroProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (
        e.key === 'Shift' ||
        e.key === 'CapsLock' ||
        e.key === 'Tab'
      ) {
        return;
      }
      e.preventDefault();
      onEnter();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onEnter]);

  const hasSavedProgress =
    savedGame !== null &&
    (savedGame.totalAdmissions > 0 ||
      savedGame.dewdrops > 0 ||
      savedGame.sanctuaryBlooms > 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Willowwheel Clearing Title Screen"
      onClick={() => onEnter()}
      className="safe-modal-pad fixed inset-0 z-30 flex cursor-pointer items-center justify-center bg-[#141A17]/25 select-none"
    >
      <div className="flex max-h-[92dvh] w-full max-w-[430px] flex-col items-center overflow-y-auto rounded-2xl border border-[rgba(20,26,23,0.38)] bg-[rgba(244,238,220,0.82)] px-6 py-5 text-center shadow-lg backdrop-blur-[6px] sm:px-7 sm:py-7">
        {/* Cel-Shaded Waterwheel & Lotus Emblem */}
        <div className="mb-3.5 flex h-16 w-16 items-center justify-center rounded-xl border border-[rgba(20,26,23,0.4)] bg-[#386641]/92 shadow-sm">
          <svg
            viewBox="0 0 64 64"
            className="h-12 w-12"
            aria-hidden="true"
          >
            <circle
              cx="32"
              cy="32"
              r="21"
              fill="none"
              stroke="#EBD0A3"
              strokeWidth="4.5"
            />
            <circle
              cx="32"
              cy="32"
              r="21"
              fill="none"
              stroke="#141A17"
              strokeWidth="1.6"
            />
            {[0, 45, 90, 135].map((deg) => (
              <g key={deg} transform={`rotate(${deg} 32 32)`}>
                <rect
                  x="29.5"
                  y="7"
                  width="5"
                  height="50"
                  rx="2"
                  fill="#A97142"
                  stroke="#141A17"
                  strokeWidth="1.8"
                />
              </g>
            ))}
            <circle
              cx="32"
              cy="32"
              r="8.5"
              fill="#FFD166"
              stroke="#141A17"
              strokeWidth="2.2"
            />
            <circle
              cx="32"
              cy="32"
              r="3.2"
              fill="#6A994E"
              stroke="#141A17"
              strokeWidth="1.4"
            />
          </svg>
        </div>

        <div className="mb-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[#386641]">
          <Sparkles className="h-3.5 w-3.5 text-[#7C4D2B]" strokeWidth={2.3} />
          <span>Botanical Waterwheel Sanctuary</span>
        </div>

        <h1 className="font-display mt-1 text-2xl font-extrabold tracking-tight text-[#141A17] sm:text-3xl">
          Willowwheel Clearing
        </h1>

        <p className="mt-1.5 max-w-[330px] text-xs font-medium leading-relaxed text-[#386641] sm:text-sm">
          {hasSavedProgress
            ? 'Your forest sanctuary awaits beside the mossy creek.'
            : 'Spin the wooden wheel by hand to welcome lone forest sprites into the cabin.'}
        </p>

        {hasSavedProgress && savedGame && (
          <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2 rounded-xl border border-[rgba(20,26,23,0.3)] bg-[rgba(244,238,220,0.62)] px-3 py-1.5 text-xs font-bold text-[#141A17]">
            <span className="font-mono-tabular flex items-center gap-1">
              <Home className="h-3.5 w-3.5 text-[#386641]" strokeWidth={2.3} />
              {savedGame.totalAdmissions.toLocaleString()} Admitted
            </span>
            <span aria-hidden="true" className="text-[#141A17]/35">
              ·
            </span>
            <span className="font-mono-tabular flex items-center gap-1">
              <Droplets
                className="h-3.5 w-3.5 text-[#4EA8DE]"
                strokeWidth={2.4}
              />
              {savedGame.dewdrops.toLocaleString()} Dew
            </span>
            {savedGame.sanctuaryBlooms > 0 && (
              <>
                <span aria-hidden="true" className="text-[#141A17]/35">
                  ·
                </span>
                <span className="font-mono-tabular flex items-center gap-1">
                  <Flower2
                    className="h-3.5 w-3.5 text-[#D85C8A]"
                    strokeWidth={2.3}
                  />
                  {savedGame.sanctuaryBlooms} Bloom
                  {savedGame.sanctuaryBlooms === 1 ? '' : 's'}
                </span>
              </>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onEnter();
          }}
          className="mt-5 flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[rgba(20,26,23,0.4)] bg-[#FFD166]/92 px-5 py-2 text-sm font-bold text-[#141A17] shadow-sm transition-colors hover:bg-[#FFD166]"
        >
          <span>Press Any Key or Click Anywhere to Enter</span>
        </button>
      </div>
    </div>
  );
}
