import React, { useMemo, useState } from 'react';
import { ArrowRight, Plane, Scissors } from 'lucide-react';
import { CHANNEL_META } from '../data/expeditions';
import { playPlaneWhoosh, playStampThud } from '../utils/sound';

interface IntroSplashProps {
  onStart: () => void;
}

type SplashPhase = 'idle' | 'stamping' | 'tearing' | 'exiting';

export const IntroSplash: React.FC<IntroSplashProps> = ({ onStart }) => {
  const [phase, setPhase] = useState<SplashPhase>('idle');

  const todayLabel = useMemo(() => {
    try {
      return new Date().toLocaleDateString('en-US', {
        day: '2-digit',
        month: 'short',
      }).toUpperCase();
    } catch {
      return 'TODAY';
    }
  }, []);

  const handleStampAndBoard = () => {
    if (phase !== 'idle') return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      playStampThud();
      setPhase('exiting');
      window.setTimeout(onStart, 180);
      return;
    }

    setPhase('stamping');
    playStampThud();

    window.setTimeout(() => {
      setPhase('tearing');
      playPlaneWhoosh();
    }, 340);

    window.setTimeout(() => {
      setPhase('exiting');
    }, 660);

    window.setTimeout(() => {
      onStart();
    }, 960);
  };

  const stamped = phase !== 'idle';
  const tearing = phase === 'tearing' || phase === 'exiting';
  const exiting = phase === 'exiting';

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center p-4 sm:p-6 transition-all duration-300 ease-out select-none ${
        exiting
          ? 'bg-black/0 backdrop-blur-none opacity-0 pointer-events-none'
          : 'bg-black/45 backdrop-blur-md opacity-100'
      }`}
    >
      <style>{`
        @keyframes bk-ticket-in {
          from { opacity: 0; transform: translateY(16px) scale(0.96); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes bk-stamper-press {
          0% { opacity: 0; transform: translate(24px, -44px) rotate(14deg) scale(1.15); }
          35% { opacity: 1; transform: translate(0, 0) rotate(-6deg) scale(1); }
          65% { opacity: 1; transform: translate(0, 2px) rotate(-6deg) scale(0.97); }
          100% { opacity: 0; transform: translate(18px, -28px) rotate(10deg) scale(1.05); }
        }
        @keyframes bk-seal-pop {
          0% { opacity: 0; transform: rotate(-10deg) scale(1.45); }
          60% { opacity: 1; transform: rotate(-10deg) scale(0.95); }
          100% { opacity: 0.92; transform: rotate(-10deg) scale(1); }
        }
        .bk-ticket-in {
          animation: bk-ticket-in 420ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .bk-stamper-press {
          animation: bk-stamper-press 520ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .bk-seal-pop {
          animation: bk-seal-pop 260ms cubic-bezier(0.22, 1, 0.36, 1) 110ms both;
        }
        @media (prefers-reduced-motion: reduce) {
          .bk-ticket-in, .bk-stamper-press, .bk-seal-pop {
            animation: none !important;
          }
        }
      `}</style>

      {/* Prompt above ticket */}
      <div
        className={`mb-3 sm:mb-4 transition-all duration-200 ${
          stamped ? 'opacity-0 -translate-y-1' : 'opacity-100'
        }`}
      >
        <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-sand-gold text-on-sand-gold border-2 border-light-on-surface sticker-shadow-sm font-label text-xs sm:text-sm font-extrabold tracking-widest uppercase animate-bounce">
          Click Ticket to Stamp &amp; Board
        </span>
      </div>

      {/* Boarding Pass Container */}
      <div
        role="button"
        tabIndex={0}
        onClick={handleStampAndBoard}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleStampAndBoard();
          }
        }}
        aria-label="Stamp boarding pass and enter world atlas"
        className={`relative w-full max-w-2xl flex flex-col sm:flex-row items-stretch cursor-pointer group transition-all duration-300 ${
          exiting ? '-translate-y-5 scale-[0.97] opacity-0' : 'bk-ticket-in'
        }`}
      >
        {/* Main Boarding Pass Body */}
        <div
          className={`relative flex-1 rounded-t-2xl sm:rounded-l-2xl sm:rounded-tr-none bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-2 border-light-on-surface sticker-shadow-lg overflow-hidden transition-transform duration-200 ${
            !stamped ? 'group-hover:-translate-y-0.5' : ''
          }`}
        >
          {/* Banner Header Strip */}
          <div className="relative h-28 sm:h-32 overflow-hidden border-b-2 border-light-on-surface bg-black">
            <img
              src="/banner.webp"
              alt="Backpacker Kumar — Raw and Real Content"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
            <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <img
                  src="/logo.webp"
                  alt="Backpacker Kumar"
                  className="w-9 h-9 rounded-full object-cover border-2 border-white shrink-0"
                />
                <div>
                  <h1 className="font-headline text-base sm:text-lg text-white leading-tight">
                    Backpacker Kumar
                  </h1>
                  <p className="font-label text-[11px] font-bold text-sand-gold tracking-wide">
                    RAW AND REAL CONTENT
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-light-primary text-light-on-primary border border-white/40 font-mono text-[10px] font-bold uppercase">
                BPK · S1–S17
              </span>
            </div>
          </div>

          {/* Ticket Details */}
          <div className="relative p-4 sm:p-5 flex flex-col gap-3.5">
            {/* Route Row */}
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="block font-label text-[10px] font-semibold uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  From
                </span>
                <span className="font-headline text-xl sm:text-2xl text-light-on-surface dark:text-dark-on-surface tracking-tight">
                  HOME
                </span>
              </div>

              <div className="flex-1 flex items-center gap-1.5 px-2">
                <span className="h-[2px] flex-1 border-b-2 border-dashed border-light-on-surface/40" />
                <span className="w-7 h-7 rounded-full bg-sand-gold text-on-sand-gold border-2 border-light-on-surface flex items-center justify-center shrink-0">
                  <Plane className="w-3.5 h-3.5" />
                </span>
                <span className="h-[2px] flex-1 border-b-2 border-dashed border-light-on-surface/40" />
              </div>

              <div className="text-right">
                <span className="block font-label text-[10px] font-semibold uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Destination
                </span>
                <span className="font-headline text-xl sm:text-2xl text-light-primary dark:text-dark-primary tracking-tight">
                  {CHANNEL_META.countriesFilmedCount} COUNTRIES
                </span>
              </div>
            </div>

            {/* Metadata Grid */}
            <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-light-on-surface/15">
              <div>
                <span className="block font-label text-[10px] font-semibold uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Passenger
                </span>
                <span className="font-title text-xs sm:text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
                  Explorer
                </span>
              </div>
              <div>
                <span className="block font-label text-[10px] font-semibold uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Date
                </span>
                <span className="font-mono text-xs sm:text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
                  {todayLabel}
                </span>
              </div>
              <div className="text-right">
                <span className="block font-label text-[10px] font-semibold uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Status
                </span>
                <span
                  className={`font-label text-xs sm:text-sm font-extrabold ${
                    stamped
                      ? 'text-[#c93b2b]'
                      : 'text-light-tertiary dark:text-dark-tertiary'
                  }`}
                >
                  {stamped ? 'APPROVED' : 'READY'}
                </span>
              </div>
            </div>

            {/* Ink Stamp Seal (appears when stamped) */}
            {stamped && (
              <div className="bk-seal-pop pointer-events-none absolute right-5 bottom-3 sm:right-8 sm:bottom-4 w-24 h-24 sm:w-28 sm:h-28 rounded-full border-4 border-[#c93b2b] flex flex-col items-center justify-center text-[#c93b2b] bg-[#c93b2b]/5">
                <div className="w-[86%] h-[86%] rounded-full border-2 border-dashed border-[#c93b2b] flex flex-col items-center justify-center text-center px-1">
                  <span className="font-label text-[9px] font-black tracking-widest uppercase">
                    World Atlas
                  </span>
                  <span className="font-headline text-sm sm:text-base font-black tracking-tight uppercase leading-none my-0.5">
                    APPROVED
                  </span>
                  <span className="font-mono text-[9px] font-bold">
                    {CHANNEL_META.countriesFilmedCount} NATIONS
                  </span>
                </div>
              </div>
            )}

            {/* Physical Rubber Stamper Animation */}
            {phase === 'stamping' && (
              <svg
                viewBox="0 0 120 120"
                className="bk-stamper-press pointer-events-none absolute right-3 bottom-2 sm:right-6 sm:bottom-2 w-24 h-24 sm:w-28 sm:h-28 z-20 drop-shadow-lg"
                aria-hidden="true"
              >
                {/* Stamp base */}
                <ellipse
                  cx="54"
                  cy="76"
                  rx="30"
                  ry="16"
                  fill="#c93b2b"
                  stroke="#1c1917"
                  strokeWidth="4"
                />
                <ellipse
                  cx="54"
                  cy="71"
                  rx="28"
                  ry="14"
                  fill="#fff7ed"
                  stroke="#1c1917"
                  strokeWidth="3.5"
                />
                {/* Wooden handle */}
                <path
                  d="M50 68 L74 26 C78 19 88 22 86 30 L64 70 Z"
                  fill="#f59e0b"
                  stroke="#1c1917"
                  strokeWidth="4"
                  strokeLinejoin="round"
                />
                <circle
                  cx="82"
                  cy="24"
                  r="9"
                  fill="#fbbf24"
                  stroke="#1c1917"
                  strokeWidth="4"
                />
              </svg>
            )}
          </div>
        </div>

        {/* Tear-Off Perforated Stub */}
        <div
          className={`relative sm:w-40 shrink-0 rounded-b-2xl sm:rounded-r-2xl sm:rounded-bl-none bg-sand-gold text-on-sand-gold border-2 border-t-0 sm:border-t-2 sm:border-l-0 border-light-on-surface sticker-shadow-lg p-3.5 sm:p-4 flex sm:flex-col items-center justify-between gap-2 transition-all duration-300 ease-out ${
            tearing
              ? 'translate-y-6 sm:translate-y-2 sm:translate-x-8 rotate-6 opacity-0'
              : !stamped
                ? 'group-hover:translate-y-0.5 sm:group-hover:translate-y-0 sm:group-hover:translate-x-1'
                : ''
          }`}
        >
          {/* Perforation Tear Line */}
          <div className="pointer-events-none absolute -top-[1px] left-3 right-3 sm:top-3 sm:bottom-3 sm:-left-[1px] sm:right-auto border-t-2 sm:border-t-0 sm:border-l-2 border-dashed border-light-on-surface/70 flex items-center justify-center">
            <span className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-on-surface rounded-full p-1 -mt-3 sm:mt-0 sm:-ml-3">
              <Scissors className="w-3 h-3 text-light-on-surface dark:text-dark-on-surface sm:rotate-90" />
            </span>
          </div>

          <div className="text-left sm:text-center sm:pt-1">
            <span className="block font-label text-[10px] font-bold uppercase opacity-80">
              Boarding Stub
            </span>
            <span className="font-mono text-xs sm:text-sm font-black tracking-wider">
              GATE · WORLD
            </span>
          </div>

          {/* Crisp Mini Barcode */}
          <div
            className="hidden sm:flex items-end justify-center gap-[2px] h-10 w-full px-2 opacity-85"
            aria-hidden="true"
          >
            {[3, 1, 2, 4, 1, 3, 2, 1, 4, 2, 1, 3, 2, 4, 1, 2].map((w, i) => (
              <span
                key={i}
                className="bg-on-sand-gold rounded-[1px]"
                style={{ width: `${w * 2}px`, height: i % 3 === 0 ? '100%' : '75%' }}
              />
            ))}
          </div>

          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-light-surface-container-lowest text-light-on-surface border-2 border-light-on-surface font-label text-xs font-extrabold whitespace-nowrap">
            <span>{stamped ? 'Boarding...' : 'Stamp & Enter'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
        </div>
      </div>

      {/* Chicken Bus flush at bottom-center on all devices */}
      <div
        aria-hidden="true"
        className={`pointer-events-none select-none fixed bottom-0 left-1/2 -translate-x-1/2 z-10 w-[260px] sm:w-[340px] lg:w-[400px] leading-none transition-opacity duration-300 ${
          exiting ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <img
          src="/mascot/chicken-bus.webp"
          alt=""
          draggable={false}
          style={{
            filter:
              'drop-shadow(2px 0 0 #fff) drop-shadow(-2px 0 0 #fff) drop-shadow(0 2px 0 #fff) drop-shadow(0 -2px 0 #fff) drop-shadow(0 10px 16px rgba(0,0,0,0.48))',
          }}
          className="block w-full h-auto object-contain object-bottom"
        />
      </div>
    </div>
  );
};
