import React, { useMemo, useState } from 'react';
import { Calendar, Globe2, Play, Search } from 'lucide-react';
import type { DestinationSeries } from '../types/atlas';
import { SeriesEpisodesView } from './SeriesEpisodesView';

interface SeasonsTimelineViewProps {
  destinations: DestinationSeries[];
  onJumpToGlobe: (destId: string) => void;
  onReplaySeason?: (seasonNum: number) => void;
  onOpenEpisode: (dest: DestinationSeries, epIndex: number) => void;
  onSeriesOpenChange?: (open: boolean, destId?: string) => void;
}

export const SeasonsTimelineView: React.FC<SeasonsTimelineViewProps> = ({
  destinations,
  onJumpToGlobe,
  onReplaySeason,
  onOpenEpisode,
  onSeriesOpenChange,
}) => {
  const [activeSeason, setActiveSeason] = useState<number | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDest, setSelectedDest] = useState<DestinationSeries | null>(null);
  const [seasonMenuOpen, setSeasonMenuOpen] = useState(false);

  const selectSeries = (dest: DestinationSeries | null) => {
    setSelectedDest(dest);
    onSeriesOpenChange?.(Boolean(dest), dest?.id);
  };

  const seasonGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const map = new Map<number, DestinationSeries[]>();
    for (const d of destinations) {
      if (
        q &&
        !d.shortName.toLowerCase().includes(q) &&
        !d.name.toLowerCase().includes(q) &&
        !d.continentLabel.toLowerCase().includes(q)
      ) {
        continue;
      }
      const list = map.get(d.seasonNumber) ?? [];
      list.push(d);
      map.set(d.seasonNumber, list);
    }
    return [...map.entries()].sort((a, b) => {
      if (a[0] === 0) return 1; // Specials at end when viewing All
      if (b[0] === 0) return -1;
      return b[0] - a[0];
    });
  }, [destinations, searchQuery]);

  const allSeasonNumbers = useMemo(() => {
    const nums = [...new Set(destinations.map((d) => d.seasonNumber))];
    return nums.sort((a, b) => {
      if (a === 0) return 1;
      if (b === 0) return -1;
      return b - a;
    });
  }, [destinations]);

  const filteredGroups =
    activeSeason === 'all'
      ? seasonGroups
      : seasonGroups.filter(([num]) => num === activeSeason);

  const labelForSeason = (num: number) => (num === 0 ? 'Specials' : `Season ${num}`);
  const shortLabelForSeason = (num: number) => (num === 0 ? 'Specials' : `S${num}`);

  return (
    <div className="w-full h-full min-h-0">
      {selectedDest && (
        <SeriesEpisodesView
          destination={selectedDest}
          backLabel="Back to Seasons"
          onBack={() => selectSeries(null)}
          onOpenEpisode={onOpenEpisode}
        />
      )}
      <div className={`w-full h-full flex-col lg:grid lg:grid-cols-[1fr_220px] gap-3 lg:gap-4 min-h-0 ${selectedDest ? 'hidden' : 'flex'}`}>
      {/* Compact Sticky Filter Panel (Top on mobile, Right Sidebar on desktop) */}
      <section className="shrink-0 pt-1.5 lg:order-2 lg:rounded-lg lg:bg-light-surface-container-lowest/95 lg:dark:bg-dark-surface-container-low/95 lg:border-2 lg:border-light-on-surface lg:sticker-shadow lg:p-4 flex flex-col gap-3 lg:self-start lg:max-h-full lg:overflow-y-auto atlas-scroll">
        <div className="flex flex-wrap lg:flex-col items-center lg:items-stretch justify-end lg:justify-between gap-2">
          <div className="hidden lg:flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-light-primary dark:text-dark-primary shrink-0" />
              <h1 className="font-headline text-lg sm:text-xl text-light-on-surface dark:text-dark-on-surface">
                Travel Seasons
              </h1>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-sand-gold text-on-sand-gold border border-light-on-surface font-label text-[11px] font-bold shrink-0">
              {destinations.length}
            </span>
          </div>

          <div className="flex items-center gap-2 w-full justify-end">
            <label className="hidden lg:block relative w-full">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-light-on-surface-variant" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter country..."
                className="w-full pl-8 pr-3 py-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface font-body text-xs focus:outline-none focus:ring-2 focus:ring-light-primary"
              />
            </label>

            <div className="lg:hidden relative w-full">
              <button
                type="button"
                onClick={() => setSeasonMenuOpen((o) => !o)}
                className="w-full flex items-center justify-between gap-2 px-4 py-2 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface font-label text-sm font-semibold cursor-pointer"
              >
                <span>{activeSeason === 'all' ? 'All Seasons' : labelForSeason(activeSeason)}</span>
                <span className="text-[10px] opacity-70">▼</span>
              </button>

              {seasonMenuOpen && (
                <div className="absolute left-0 right-0 top-full mt-1.5 z-40 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-2 border-light-on-surface sticker-shadow-lg p-2 flex flex-col gap-1 max-h-60 overflow-y-auto atlas-scroll">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSeason('all');
                      setSeasonMenuOpen(false);
                    }}
                    className={`w-full text-left px-3 py-1.5 rounded-lg font-label text-xs font-semibold cursor-pointer ${
                      activeSeason === 'all'
                        ? 'bg-light-primary text-light-on-primary'
                        : 'hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
                    }`}
                  >
                    All Seasons
                  </button>
                  {allSeasonNumbers.map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => {
                        setActiveSeason(num);
                        setSeasonMenuOpen(false);
                      }}
                      className={`w-full text-left px-3 py-1.5 rounded-lg font-label text-xs font-semibold cursor-pointer ${
                        activeSeason === num
                          ? 'bg-light-primary text-light-on-primary'
                          : 'hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
                      }`}
                    >
                      {labelForSeason(num)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Season pills (Desktop Left Sidebar) */}
        <div className="hidden lg:flex flex-wrap items-center gap-1.5 pt-0.5">
          <button
            type="button"
            onClick={() => setActiveSeason('all')}
            className={`shrink-0 px-3 py-1 rounded-full border-2 border-light-on-surface font-label text-xs font-semibold cursor-pointer ${
              activeSeason === 'all'
                ? 'bg-light-primary text-light-on-primary'
                : 'bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface'
            }`}
          >
            All
          </button>
          {allSeasonNumbers.map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => setActiveSeason(num)}
              className={`shrink-0 px-3 py-1 rounded-full border-2 border-light-on-surface font-label text-xs font-semibold cursor-pointer ${
                activeSeason === num
                  ? 'bg-sand-gold text-on-sand-gold'
                  : 'bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface'
              }`}
            >
              {shortLabelForSeason(num)}
            </button>
          ))}
        </div>
      </section>

      {/* Internally Scrollable Season Grid */}
      <div className="flex-1 min-h-0 overflow-y-auto atlas-scroll pr-1 pb-4 flex flex-col gap-5">
        {filteredGroups.map(([seasonNum, items]) => (
          <section key={seasonNum} className="flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center gap-2 self-start">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-sand-gold text-on-sand-gold border-2 border-light-on-surface sticker-shadow-sm">
                <span className="font-headline text-lg">{labelForSeason(seasonNum)}</span>
                <span className="font-label text-xs font-semibold">
                  · {items.length} {items.length === 1 ? 'Playlist' : 'Playlists'}
                </span>
              </div>
              {onReplaySeason && items.length >= 2 && (
                <button
                  type="button"
                  onClick={() => onReplaySeason(seasonNum)}
                  aria-label={`Start ${labelForSeason(seasonNum)} flight tour on the globe`}
                  className="interactive-lift inline-flex min-h-[36px] items-center gap-1.5 rounded-full border-2 border-light-on-surface bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-3 py-1 font-label text-xs font-bold text-light-on-surface dark:text-dark-on-surface sticker-shadow-sm cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sand-gold"
                >
                  <Play className="h-3.5 w-3.5 fill-current shrink-0" aria-hidden="true" />
                  <span>Flight Tour</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {items.map((dest) => {
                const cover = dest.videos[0]?.thumb;
                return (
                  <article
                    key={dest.id}
                    onClick={() => selectSeries(dest)}
                    className="rounded-xl bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low/95 border-2 border-light-on-surface sticker-shadow p-3.5 flex flex-col gap-2.5 cursor-pointer hover:-translate-y-0.5 transition-transform duration-150"
                  >
                    {cover && (
                      <div className="relative h-36 rounded-md overflow-hidden border-2 border-light-on-surface bg-black">
                        <img
                          src={cover}
                          alt={dest.name}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                        <span className="die-cut-sticker absolute top-2 right-2 bg-sand-gold text-on-sand-gold px-2 py-0.5 rounded-full font-label text-[11px] font-bold">
                          {dest.videos.length} eps
                        </span>
                      </div>
                    )}

                    <div className="flex flex-col gap-0.5 flex-1">
                      <span className="font-label text-[11px] font-semibold text-light-primary dark:text-dark-primary uppercase">
                        {dest.continentLabel}
                      </span>
                      <h2 className="font-title text-base font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                        {dest.name}
                      </h2>
                      <p className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-1">
                        {dest.videos[0]?.title}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenEpisode(dest, 0);
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full bg-light-secondary text-light-on-secondary border-2 border-light-on-surface sticker-shadow-sm font-label text-xs font-semibold hover:-translate-y-0.5 transition-transform duration-150 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Watch Ep 1</span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onJumpToGlobe(dest.id);
                        }}
                        className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface font-label text-xs font-semibold hover:bg-lagoon-sky hover:text-on-lagoon-sky cursor-pointer"
                      >
                        <Globe2 className="w-3.5 h-3.5" />
                        <span>Pin</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}

        {filteredGroups.length === 0 && (
          <div className="rounded-xl bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low/95 border-2 border-light-on-surface p-8 text-center font-body text-sm">
            No seasons matched &ldquo;{searchQuery}&rdquo;.
          </div>
        )}
      </div>
      </div>
    </div>
  );
};
