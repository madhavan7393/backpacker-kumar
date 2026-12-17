import React from 'react';
import { ArrowLeft, Play } from 'lucide-react';
import type { DestinationSeries } from '../types/atlas';

interface SeriesEpisodesViewProps {
  destination: DestinationSeries;
  backLabel: string;
  onBack: () => void;
  onOpenEpisode: (dest: DestinationSeries, epIndex: number) => void;
}

export const SeriesEpisodesView: React.FC<SeriesEpisodesViewProps> = ({
  destination,
  backLabel,
  onBack,
  onOpenEpisode,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-end bg-black/45 backdrop-blur-sm lg:static lg:inset-auto lg:z-auto lg:block lg:bg-transparent lg:backdrop-blur-none lg:w-full lg:max-w-5xl lg:mx-auto lg:h-full"
      onClick={(e) => {
        if (e.target === e.currentTarget) onBack();
      }}
    >
      <div className="h-[82dvh] lg:h-full flex flex-col gap-3 rounded-t-2xl lg:rounded-none bg-light-surface-container-lowest dark:bg-dark-surface-container-low lg:bg-transparent lg:dark:bg-transparent border-t-2 border-x-2 border-light-on-surface lg:border-0 p-3.5 lg:p-0 lg:pb-4 overflow-hidden">
      {/* Top Bar with Back Button */}
      <div className="shrink-0 flex items-center justify-between gap-2 sm:gap-3 rounded-xl bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low/95 border-2 border-light-on-surface sticker-shadow px-3 sm:px-4 py-2.5">
        <button
          type="button"
          onClick={onBack}
          aria-label={backLabel}
          className="inline-flex items-center justify-center gap-1.5 w-8 h-8 sm:w-auto sm:h-auto sm:px-3 sm:py-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface font-label text-xs font-semibold hover:-translate-y-0.5 transition-transform duration-150 cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
          <span className="hidden sm:inline">{backLabel}</span>
        </button>

        <div className="min-w-0 flex-1 text-center">
          <p className="font-title text-sm sm:text-base font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
            {destination.shortName}
          </p>
          <p className="font-label text-[10px] sm:text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {destination.seasonLabel} · {destination.videos.length} episodes
          </p>
        </div>

        <a
          href={destination.playlistUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-sand-gold text-on-sand-gold border-2 border-light-on-surface font-label text-xs font-bold shrink-0 hover:-translate-y-0.5 transition-transform duration-150"
        >
          <svg className="w-4 h-4 text-[#FF0000] shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
          </svg>
          <span>YouTube</span>
        </a>
      </div>

      {/* Responsive Episode Grid (1 col mobile, 2 col tablet, 3 col desktop) */}
      <div className="flex-1 min-h-0 overflow-y-auto atlas-scroll pr-0.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pb-2">
          {destination.videos.map((video, idx) => (
            <button
              key={video.videoId}
              type="button"
              onClick={() => onOpenEpisode(destination, idx)}
              className="w-full text-left flex sm:flex-col items-center sm:items-stretch gap-3 sm:gap-2 p-2.5 sm:p-3 rounded-xl bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low/95 border-2 border-light-on-surface sticker-shadow-sm hover:-translate-y-0.5 transition-transform duration-150 cursor-pointer"
            >
              <div className="relative w-28 h-16 sm:w-full sm:h-36 shrink-0 rounded-md overflow-hidden border-2 border-light-on-surface bg-black">
                <img
                  src={video.thumb}
                  alt={video.title}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
                <span className="absolute bottom-1 right-1 bg-black/80 text-white font-label text-[10px] font-bold px-1.5 py-0.5 rounded">
                  EP {String(idx + 1).padStart(2, '0')}
                </span>
              </div>
              <div className="min-w-0 flex-1 flex flex-col justify-between gap-1.5">
                <p className="font-body text-xs sm:text-sm font-medium text-light-on-surface dark:text-dark-on-surface line-clamp-2">
                  {video.title}
                </p>
                <span className="inline-flex items-center gap-1 font-label text-[11px] text-light-secondary dark:text-dark-secondary font-semibold">
                  <Play className="w-3 h-3 fill-current" /> Watch Episode
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
      </div>
    </div>
  );
};
