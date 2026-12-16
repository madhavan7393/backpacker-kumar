import React, { useState } from 'react';
import { Compass, Globe2, Play } from 'lucide-react';
import { CONTINENT_TABS } from '../data/expeditions';
import type { ContinentId, DestinationSeries } from '../types/atlas';

interface ContinentExplorerViewProps {
  destinations: DestinationSeries[];
  onJumpToGlobe: (destId: string, continent: ContinentId) => void;
  onOpenEpisode: (dest: DestinationSeries, epIndex: number) => void;
}

export const ContinentExplorerView: React.FC<ContinentExplorerViewProps> = ({
  destinations,
  onJumpToGlobe,
  onOpenEpisode,
}) => {
  const [selectedContinent, setSelectedContinent] = useState<ContinentId>('asia');

  const matching =
    selectedContinent === 'all'
      ? destinations
      : destinations.filter((d) => d.continent === selectedContinent);

  const totalEpisodes = matching.reduce((acc, d) => acc + d.videos.length, 0);

  return (
    <div className="w-full h-full flex flex-col lg:grid lg:grid-cols-[1fr_220px] gap-3 lg:gap-4 min-h-0">
      {/* Compact Sticky Continent Panel (Top on mobile, Right Sidebar on desktop) */}
      <section className="shrink-0 lg:order-2 rounded-xl bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low/95 border-2 border-light-on-surface sticker-shadow p-3 flex flex-col gap-2.5 lg:self-start">
        <div className="flex flex-wrap lg:flex-col items-center lg:items-start justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Compass className="w-4 h-4 text-light-tertiary dark:text-dark-tertiary shrink-0" />
            <h1 className="font-headline text-lg sm:text-xl text-light-on-surface dark:text-dark-on-surface">
              Continents
            </h1>
          </div>

          <div className="flex items-center gap-1.5 font-label text-[11px] font-semibold tabular-nums">
            <span className="px-2 py-0.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-on-surface">
              {matching.length} Series
            </span>
            <span className="px-2 py-0.5 rounded-full bg-sand-gold text-on-sand-gold border border-light-on-surface">
              {totalEpisodes} Eps
            </span>
          </div>
        </div>

        <div className="flex lg:flex-col items-center lg:items-stretch gap-1.5 overflow-x-auto lg:overflow-visible atlas-scroll pb-0.5 lg:pb-0">
          {CONTINENT_TABS.map((tab) => {
            const count =
              tab.id === 'all'
                ? destinations.length
                : destinations.filter((d) => d.continent === tab.id).length;
            const active = selectedContinent === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedContinent(tab.id)}
                className={`shrink-0 px-3 py-1 rounded-full border-2 border-light-on-surface font-label text-xs font-semibold cursor-pointer transition-colors duration-150 ${
                  active
                    ? 'bg-light-primary text-light-on-primary'
                    : 'bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface hover:bg-lagoon-sky hover:text-on-lagoon-sky'
                }`}
              >
                {tab.label} ({count})
              </button>
            );
          })}
        </div>
      </section>

      {/* Internally Scrollable Country Grid */}
      <div className="flex-1 min-h-0 overflow-y-auto atlas-scroll pr-1 pb-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 content-start">
        {matching.map((dest) => (
          <article
            key={dest.id}
            className="rounded-xl bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low/95 border-2 border-light-on-surface sticker-shadow p-3.5 flex flex-col gap-2.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span className="font-label text-[11px] font-semibold text-light-primary dark:text-dark-primary uppercase">
                  {dest.seasonLabel}
                </span>
                <h2 className="font-title text-lg font-semibold truncate">{dest.shortName}</h2>
              </div>
              <span className="die-cut-sticker rotate-2 bg-lagoon-sky text-on-lagoon-sky px-2 py-0.5 rounded-full font-label text-[11px] font-bold shrink-0">
                {dest.stickerLabel}
              </span>
            </div>

            {dest.videos[0] && (
              <div className="relative h-32 rounded-md overflow-hidden border-2 border-light-on-surface bg-black">
                <img
                  src={dest.videos[0].thumb}
                  alt={dest.videos[0].title}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <p className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
              {dest.name} · {dest.videos.length} episodes
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenEpisode(dest, 0)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full bg-sand-gold text-on-sand-gold border-2 border-light-on-surface sticker-shadow-sm font-label text-xs font-semibold hover:-translate-y-0.5 transition-transform duration-150 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Play Series</span>
              </button>
              <button
                type="button"
                onClick={() => onJumpToGlobe(dest.id, dest.continent)}
                className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface font-label text-xs font-semibold hover:bg-light-primary hover:text-light-on-primary cursor-pointer"
              >
                <Globe2 className="w-3.5 h-3.5" />
                <span>Globe</span>
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
