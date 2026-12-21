import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, ChevronUp, Film, Play, X } from 'lucide-react';
import type { DestinationSeries, VlogEpisode } from '../types/atlas';
import { CountryGuideCard } from './CountryGuideCard';

interface PlaylistDrawerProps {
  destination: DestinationSeries;
  latestDestinations?: DestinationSeries[];
  isTouring?: boolean;
  onSelectDestination?: (id: string) => void;
  onOpenEpisode: (dest: DestinationSeries, episodeIndex: number) => void;
  onToggleGuide?: (open: boolean) => void;
  onClose: () => void;
}

export const PlaylistDrawer: React.FC<PlaylistDrawerProps> = ({
  destination,
  latestDestinations = [],
  isTouring = false,
  onSelectDestination,
  onOpenEpisode,
  onToggleGuide,
  onClose,
}) => {
  const [sortBy, setSortBy] = useState<'series' | 'recent'>('series');

  const orderedVideos: { episode: VlogEpisode; originalIndex: number }[] =
    destination.videos.map((episode, originalIndex) => ({ episode, originalIndex }));

  if (sortBy === 'recent') orderedVideos.reverse();

  return (
    <section
      key={destination.id}
      aria-label="Destination video playlist"
      className="animate-playlist-swap rounded-2xl bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low/95 border-2 border-light-on-surface sticker-shadow-lg p-4 flex flex-col gap-3 max-h-[540px]"
    >
      <header className="flex items-start justify-between gap-2 border-b-2 border-light-surface-variant dark:border-dark-outline-variant pb-3">
        <div className="flex flex-col gap-1 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            {isTouring && (
              <span className="px-2 py-0.5 rounded-full bg-light-secondary text-light-on-secondary font-label text-[10px] font-bold uppercase tracking-wide">
                On Tour
              </span>
            )}
            <span className="font-label text-xs font-semibold text-light-primary dark:text-dark-primary uppercase tracking-wide">
              {destination.continentLabel}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-light-tertiary-container text-light-on-tertiary-container font-label text-[11px] font-semibold">
              {destination.seasonLabel}
            </span>
          </div>
          <h2 className="font-title text-xl font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
            {destination.shortName}
          </h2>
          <p className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-1">
            {destination.name}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="die-cut-sticker rotate-2 bg-sand-gold text-on-sand-gold px-2 py-0.5 rounded-md font-label text-xs font-bold tabular-nums">
            {destination.videos.length} {destination.videos.length === 1 ? 'Vlog' : 'Vlogs'}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close playlist drawer"
            className="interactive-lift w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface flex items-center justify-center hover:bg-sand-gold hover:text-on-sand-gold cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSortBy('series')}
            className={`px-3 py-1 rounded-full font-label text-xs font-semibold border-2 cursor-pointer transition-colors duration-150 ${
              sortBy === 'series'
                ? 'bg-light-on-surface text-light-surface-container-lowest border-light-on-surface'
                : 'bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant'
            }`}
          >
            Episode Order
          </button>
          <button
            type="button"
            onClick={() => setSortBy('recent')}
            className={`px-3 py-1 rounded-full font-label text-xs font-semibold border-2 cursor-pointer transition-colors duration-150 ${
              sortBy === 'recent'
                ? 'bg-light-on-surface text-light-surface-container-lowest border-light-on-surface'
                : 'bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant'
            }`}
          >
            Latest First
          </button>
        </div>

        <a
          href={destination.playlistUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sand-gold text-on-sand-gold border-2 border-light-on-surface font-label text-xs font-bold shrink-0 hover:-translate-y-0.5 transition-transform duration-150"
        >
          <svg className="w-4 h-4 text-[#FF0000] shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
          </svg>
          <span>YouTube</span>
        </a>
      </div>

      <CountryGuideCard
        countryCode={destination.countryCode}
        countryName={destination.shortName}
        onToggleGuide={onToggleGuide}
      />

      <div className="flex-1 overflow-y-auto atlas-scroll flex flex-col gap-2.5 pr-1">
        {orderedVideos.map(({ episode, originalIndex }, idx) => (
          <button
            key={episode.id}
            type="button"
            style={idx < 4 ? { animationDelay: `${idx * 35}ms` } : undefined}
            onClick={() => onOpenEpisode(destination, originalIndex)}
            className="animate-episode-stagger interactive-lift group w-full text-left p-2 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border-2 border-light-on-surface sticker-shadow-sm flex gap-2.5 items-center cursor-pointer"
          >
            <div className="relative w-28 h-16 rounded-sm overflow-hidden border-2 border-light-on-surface shrink-0 bg-light-inverse-surface">
              <img
                src={episode.thumb}
                alt={episode.title}
                loading="lazy"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity duration-150 flex items-center justify-center">
                <span className="w-8 h-8 rounded-full bg-light-secondary text-light-on-secondary border-2 border-white flex items-center justify-center">
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                </span>
              </div>
            </div>

            <div className="flex-1 min-w-0 flex flex-col gap-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="px-2 py-0.5 rounded-full bg-sand-gold text-on-sand-gold border border-light-on-surface font-label text-[11px] font-bold">
                  {episode.ep}
                </span>
                <span className="font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  {episode.views}
                </span>
              </div>
              <h3 className="font-title text-sm font-semibold leading-snug line-clamp-2">
                {episode.title}
              </h3>
            </div>
          </button>
        ))}

        {orderedVideos.length === 0 && (
          <div className="py-8 text-center flex flex-col items-center gap-2 text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <Film className="w-6 h-6" />
            <span className="font-body text-sm">No episodes synced for this series yet.</span>
          </div>
        )}

        {/* Show latest sibling playlists when current series has few videos */}
        {orderedVideos.length <= 3 && latestDestinations.length > 0 && onSelectDestination && (
          <div className="mt-2 pt-3 border-t-2 border-light-surface-variant dark:border-dark-outline-variant flex flex-col gap-2">
            <span className="font-label text-[11px] font-bold uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
              More Latest Season Uploads
            </span>
            {latestDestinations
              .filter((d) => d.id !== destination.id)
              .slice(0, 3)
              .map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => onSelectDestination(d.id)}
                  className="interactive-lift w-full text-left p-2 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface flex items-center gap-2.5 cursor-pointer"
                >
                  {d.videos[0] && (
                    <img
                      src={d.videos[0].thumb}
                      alt={d.shortName}
                      className="w-20 h-12 rounded-sm object-cover border border-light-on-surface shrink-0"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <span className="font-label text-[10px] font-bold text-light-secondary dark:text-dark-secondary uppercase">
                      {d.seasonLabel} · {d.videos.length} Vlogs
                    </span>
                    <p className="font-title text-xs font-semibold truncate">{d.name}</p>
                  </div>
                </button>
              ))}
          </div>
        )}
      </div>
    </section>
  );
};

interface MobilePlaylistRailProps {
  destination: DestinationSeries;
  onOpenEpisode: (dest: DestinationSeries, episodeIndex: number) => void;
  onToggleGuide?: (open: boolean) => void;
  onClose: () => void;
  onExpandedChange?: (expanded: boolean) => void;
}

export const MobilePlaylistRail: React.FC<MobilePlaylistRailProps> = ({
  destination,
  onOpenEpisode,
  onToggleGuide,
  onClose,
  onExpandedChange,
}) => {
  const [expanded, setExpanded] = useState(false);

  const toggleExpanded = () => {
    setExpanded((v) => {
      const next = !v;
      onExpandedChange?.(next);
      return next;
    });
  };

  if (expanded) {
    const sheet = (
      <div
        className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end bg-black/45 backdrop-blur-sm"
        onClick={(e) => {
          if (e.target === e.currentTarget) toggleExpanded();
        }}
      >
        <section
          key={destination.id}
          aria-label="Mobile destination playlist"
          className="animate-sheet-up h-[82dvh] rounded-t-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border-t-2 border-x-2 border-light-on-surface sticker-shadow-lg px-3.5 py-3 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="px-2 py-0.5 rounded-full bg-sand-gold text-on-sand-gold border border-light-on-surface font-label text-[10px] font-bold shrink-0">
                {destination.seasonLabel}
              </span>
              <h2 className="font-title text-sm font-bold truncate">{destination.shortName}</h2>
              <span className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
                ({destination.videos.length})
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <a
                href={destination.playlistUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-on-surface font-label text-[11px] font-semibold inline-flex items-center gap-1"
              >
                <svg className="w-3.5 h-3.5 text-[#FF0000] shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                </svg>
                <span>YouTube</span>
              </a>

              <button
                type="button"
                onClick={toggleExpanded}
                className="px-2 h-8 rounded-full bg-light-primary text-light-on-primary border border-light-on-surface font-label text-[11px] font-semibold inline-flex items-center gap-0.5 cursor-pointer"
              >
                <span>Less</span>
                <ChevronDown className="w-3 h-3" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onExpandedChange?.(false);
                  onClose();
                }}
                aria-label="Close mobile playlist"
                className="w-7 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-on-surface flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <CountryGuideCard
            countryCode={destination.countryCode}
            countryName={destination.shortName}
          />

          <div className="flex-1 min-h-0 overflow-y-auto atlas-scroll grid grid-cols-1 gap-2 pr-1 content-start">
            {destination.videos.map((ep, idx) => (
              <button
                key={ep.id}
                type="button"
                onClick={() => onOpenEpisode(destination, idx)}
                className="w-full text-left p-2 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface flex items-center gap-2.5 cursor-pointer"
              >
                <img
                  src={ep.thumb}
                  alt={ep.title}
                  loading="lazy"
                  className="w-24 h-14 rounded-sm object-cover border border-light-on-surface shrink-0"
                />
                <div className="min-w-0 flex flex-col gap-0.5">
                  <span className="font-label text-xs font-bold text-light-secondary dark:text-dark-secondary">
                    {ep.ep} · {ep.views}
                  </span>
                  <span className="font-title text-sm font-semibold line-clamp-2">{ep.title}</span>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    );
    return typeof document !== 'undefined' ? createPortal(sheet, document.body) : sheet;
  }

  return (
    <section
      key={destination.id}
      aria-label="Mobile destination playlist"
      className="animate-playlist-swap lg:hidden flex flex-col rounded-t-2xl rounded-b-xl bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low/95 border-2 border-light-on-surface sticker-shadow-lg px-3 py-2.5 gap-2"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="px-2 py-0.5 rounded-full bg-sand-gold text-on-sand-gold border border-light-on-surface font-label text-[10px] font-bold shrink-0">
            {destination.seasonLabel}
          </span>
          <h2 className="font-title text-sm font-bold truncate">{destination.shortName}</h2>
          <span className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
            ({destination.videos.length})
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <a
            href={destination.playlistUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-2 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-on-surface font-label text-[11px] font-semibold inline-flex items-center gap-1"
          >
            <svg className="w-3.5 h-3.5 text-[#FF0000] shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
            </svg>
            <span>YouTube</span>
          </a>

          <button
            type="button"
            onClick={toggleExpanded}
            className="px-2 h-8 rounded-full bg-light-primary text-light-on-primary border border-light-on-surface font-label text-[11px] font-semibold inline-flex items-center gap-0.5 cursor-pointer"
          >
            <span>{expanded ? 'Less' : 'All'}</span>
            {expanded ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
          </button>

          <button
            type="button"
            onClick={() => {
              onExpandedChange?.(false);
              onClose();
            }}
            aria-label="Close mobile playlist"
            className="w-7 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-on-surface flex items-center justify-center cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <CountryGuideCard
        countryCode={destination.countryCode}
        countryName={destination.shortName}
        onToggleGuide={onToggleGuide}
      />

      <div
        className={`overflow-y-auto atlas-scroll grid grid-cols-1 gap-2 pr-1 content-start ${
          expanded ? 'flex-1 min-h-0' : 'max-h-[120px]'
        }`}
      >
        {destination.videos.map((ep, idx) => (
          <button
            key={ep.id}
            type="button"
            onClick={() => onOpenEpisode(destination, idx)}
            className="w-full text-left p-2 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface flex items-center gap-2.5 cursor-pointer"
          >
            <img
              src={ep.thumb}
              alt={ep.title}
              loading="lazy"
              className="w-24 h-14 rounded-sm object-cover border border-light-on-surface shrink-0"
            />
            <div className="min-w-0 flex flex-col gap-0.5">
              <span className="font-label text-xs font-bold text-light-secondary dark:text-dark-secondary">
                {ep.ep} · {ep.views}
              </span>
              <span className="font-title text-sm font-semibold line-clamp-2">{ep.title}</span>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
};
