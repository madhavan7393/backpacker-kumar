import React from 'react';
import { Play } from 'lucide-react';
import type { DestinationSeries } from '../types/atlas';

interface IntroOverlayProps {
  destinations: DestinationSeries[];
  onStart: () => void;
}

const FLOAT_SLOTS = [
  { top: '8%', left: '6%', width: 'w-44 sm:w-56', delay: '0s', rotate: '-rotate-3' },
  { top: '12%', right: '7%', width: 'w-40 sm:w-52', delay: '1.2s', rotate: 'rotate-3' },
  { top: '38%', left: '3%', width: 'w-36 sm:w-48', delay: '0.7s', rotate: 'rotate-2' },
  { top: '36%', right: '4%', width: 'w-40 sm:w-52', delay: '1.8s', rotate: '-rotate-2' },
  { bottom: '20%', left: '10%', width: 'w-40 sm:w-48', delay: '2.1s', rotate: '-rotate-2' },
  { bottom: '18%', right: '10%', width: 'w-44 sm:w-52', delay: '0.4s', rotate: 'rotate-3' },
];

export const IntroOverlay: React.FC<IntroOverlayProps> = ({ destinations, onStart }) => {
  const sampleCards = destinations.slice(0, 6);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to Backpacker Kumar World Map"
      className="fixed inset-0 z-40 flex flex-col items-center justify-center px-4 overflow-hidden bg-gradient-to-b from-[#071826]/82 via-[#0A2538]/72 to-[#071826]/45 backdrop-blur-[3px]"
    >
      {/* Drifting Muted Ambient Vlog Cards (Expedia x Speed inspired) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {sampleCards.map((dest, idx) => {
          const slot = FLOAT_SLOTS[idx];
          const thumb = dest.videos[0]?.thumb;
          if (!slot || !thumb) return null;
          return (
            <div
              key={dest.id}
              style={{
                top: slot.top,
                bottom: slot.bottom,
                left: slot.left,
                right: slot.right,
                animationDelay: slot.delay,
              }}
              className={`animate-float-slow hidden sm:block absolute ${slot.width} ${slot.rotate} rounded-xl overflow-hidden border-2 border-white/30 opacity-35 shadow-xl`}
            >
              <img
                src={thumb}
                alt=""
                className="w-full aspect-video object-cover"
              />
            </div>
          );
        })}
      </div>

      {/* Hero Center */}
      <div className="relative z-10 max-w-2xl w-full flex flex-col items-center text-center gap-4">
        <div className="flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/95 border-2 border-light-on-surface sticker-shadow">
          <img
            src="/logo.jpg"
            alt="Backpacker Kumar"
            width={34}
            height={34}
            className="w-8 h-8 rounded-full object-cover border border-light-on-surface"
          />
          <span className="font-label text-xs sm:text-sm font-bold text-light-on-surface">
            @BackpackerKumar · 67 Countries · 17 Seasons
          </span>
        </div>

        <div className="flex flex-col items-center leading-none">
          <span className="font-title text-xl sm:text-3xl font-semibold text-white tracking-wide drop-shadow-[0_3px_0_#181C20]">
            GO PLACES LIKE
          </span>
          <h1 className="font-headline text-5xl sm:text-7xl text-sand-gold tracking-wide drop-shadow-[0_5px_0_#181C20] mt-1">
            BACKPACKER KUMAR
          </h1>
        </div>

        <p className="font-body text-sm sm:text-base text-white/90 max-w-md drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]">
          Spin the interactive 3D globe, explore 71 real YouTube travel playlists, and play travel challenges across every continent.
        </p>

        <button
          type="button"
          onClick={onStart}
          className="interactive-lift mt-1 inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-sand-gold text-on-sand-gold border-[3px] border-light-on-surface sticker-shadow-lg font-headline text-2xl tracking-wide cursor-pointer"
        >
          <Play className="w-5 h-5 fill-current" />
          <span>START EXPLORING</span>
        </button>
      </div>
    </div>
  );
};
