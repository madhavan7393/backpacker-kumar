import React, { useState } from 'react';
import { ChevronDown, ChevronUp, ExternalLink, Film, Play, X } from 'lucide-react';
import type { DestinationSeries, VlogEpisode } from '../types/atlas';

interface PlaylistDrawerProps {
  destination: DestinationSeries;
  latestDestinations?: DestinationSeries[];
  isTouring?: boolean;
  onSelectDestination?: (id: string) => void;
  onOpenEpisode: (dest: DestinationSeries, episodeIndex: number) => void;
  onClose: () => void;
}

export const PlaylistDrawer: React.FC<PlaylistDrawerProps> = ({
  destination,
  latestDestinations = [],
  isTouring = false,
  onSelectDestination,
  onOpenEpisode,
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
          className="inline-flex items-center gap-1 font-label text-xs font-semibold text-light-primary dark:text-dark-primary hover:underline"
        >
          <span>YouTube Playlist</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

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
  onClose: () => void;
}

export const MobilePlaylistRail: React.FC<MobilePlaylistRailProps> = ({
  destination,
  onOpenEpisode,
  onClose,
}) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <section
      key={destination.id}
      aria-label="Mobile destination playlist"
      className="animate-playlist-swap lg:hidden rounded-t-2xl rounded-b-xl bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low/95 border-2 border-light-on-surface sticker-shadow-lg px-3 py-2.5 flex flex-col gap-2"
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
            className="px-2 py-0.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-on-surface font-label text-[11px] font-semibold inline-flex items-center gap-1"
          >
            <span>Playlist</span>
            <ExternalLink className="w-3 h-3" />
          </a>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="px-2 py-0.5 rounded-full bg-light-primary text-light-on-primary border border-light-on-surface font-label text-[11px] font-semibold inline-flex items-center gap-0.5 cursor-pointer"
          >
            <span>{expanded ? 'Less' : 'All'}</span>
            {expanded ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close mobile playlist"
            className="w-6 h-6 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-on-surface flex items-center justify-center cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {expanded ? (
        <div className="overflow-y-auto max-h-[36dvh] atlas-scroll grid grid-cols-1 gap-2 pr-1">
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
                <span className="font-label text-[10px] font-bold text-light-secondary dark:text-dark-secondary">
                  {ep.ep} · {ep.views}
                </span>
                <span className="font-title text-xs font-semibold line-clamp-2">{ep.title}</span>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="flex items-stretch gap-2.5 overflow-x-auto snap-x snap-mandatory pb-1 atlas-scroll">
          {destination.videos.map((ep, idx) => (
            <button
              key={ep.id}
              type="button"
              onClick={() => onOpenEpisode(destination, idx)}
              className="snap-start shrink-0 w-52 text-left p-1.5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface sticker-shadow-sm flex items-center gap-2 cursor-pointer"
            >
              <div className="relative w-20 h-14 rounded-sm overflow-hidden border border-light-on-surface shrink-0 bg-black">
                <img
                  src={ep.thumb}
                  alt={ep.title}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
                <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-black/80 text-white font-mono text-[9px] font-bold">
                  {ep.ep}
                </span>
              </div>
              <div className="min-w-0 flex flex-col gap-0.5">
                <span className="font-title text-[11px] font-semibold leading-tight line-clamp-2">
                  {ep.title}
                </span>
                <span className="font-label text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {ep.views}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </section>
  );
};
