import React, { useEffect, useState } from 'react';
import { X, ChevronLeft, ChevronRight, Download, ExternalLink, Share2 } from 'lucide-react';
import type { DestinationSeries } from '../types/atlas';

interface VideoTheaterModalProps {
  destination: DestinationSeries | null;
  episodeIndex: number;
  onClose: () => void;
  onChangeIndex: (newIndex: number) => void;
  onOpenPostcard: (destId: string) => void;
}

export const VideoTheaterModal: React.FC<VideoTheaterModalProps> = ({
  destination,
  episodeIndex,
  onClose,
  onChangeIndex,
  onOpenPostcard,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!destination) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [destination, onClose]);

  if (!destination) return null;
  const episode = destination.videos[episodeIndex];
  if (!episode) return null;

  const embedSrc = `https://www.youtube.com/embed/${episode.videoId}?list=${destination.playlistId}&autoplay=1&rel=0`;

  const handleShareVideo = async () => {
    const shareData = {
      title: episode.title,
      text: `${destination.shortName} · ${destination.seasonLabel} · ${episode.ep}`,
      url: episode.youtubeUrl,
    };

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        if ((err as DOMException)?.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(episode.youtubeUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="theater-episode-title"
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 sm:bg-black/65 sm:backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-sheet-up w-full sm:max-w-3xl max-h-[94dvh] sm:h-auto sm:max-h-[90dvh] rounded-t-2xl sm:rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border-t-2 border-x-2 sm:border-2 border-light-on-surface sticker-shadow-lg p-3.5 sm:p-6 flex flex-col gap-3 sm:gap-4 overflow-hidden">
        <header className="flex items-start justify-between gap-3 shrink-0">
          <div className="flex flex-col gap-1 min-w-0">
            <span className="font-label text-xs font-semibold text-light-primary dark:text-dark-primary uppercase">
              {destination.shortName} · {destination.seasonLabel} · {episode.ep}
            </span>
            <h2
              id="theater-episode-title"
              className="font-title text-lg sm:text-xl font-semibold leading-snug"
            >
              {episode.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close video player"
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface flex items-center justify-center hover:bg-sand-gold hover:text-on-sand-gold shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden atlas-scroll pr-0.5 flex flex-col gap-3 sm:gap-4">
          <div className="relative w-full aspect-video rounded-lg overflow-hidden border-2 border-light-on-surface bg-black shrink-0">
            <iframe
              key={episode.videoId}
              src={embedSrc}
              title={episode.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="w-full h-full"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-label text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span className="font-mono tabular-nums">
              {episode.views} · Published {episode.duration}
            </span>
            <a
              href={episode.youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-light-primary dark:text-dark-primary font-semibold hover:underline"
            >
              <span>Open on YouTube</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onChangeIndex(
                  (episodeIndex - 1 + destination.videos.length) % destination.videos.length
                )
              }
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface font-label text-sm font-semibold hover:bg-sand-gold hover:text-on-sand-gold cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            <button
              type="button"
              onClick={() => onChangeIndex((episodeIndex + 1) % destination.videos.length)}
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-light-primary text-light-on-primary border-2 border-light-on-surface font-label text-sm font-semibold hover:-translate-y-0.5 transition-transform duration-150 cursor-pointer"
            >
              <span>Next Episode</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <p className="font-body text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {episode.description}
          </p>
        </div>

        <footer className="shrink-0 pt-1 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleShareVideo}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-full bg-light-tertiary text-light-on-tertiary border-2 border-light-on-surface sticker-shadow-sm font-label text-sm font-bold hover:-translate-y-0.5 transition-transform duration-150 cursor-pointer"
          >
            <Share2 className="w-4 h-4 shrink-0" />
            <span className="truncate">{copiedLink ? 'Link Copied!' : 'Share Video'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenPostcard(destination.id);
            }}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-full bg-sand-gold text-on-sand-gold border-2 border-light-on-surface sticker-shadow-sm font-label text-sm font-bold hover:-translate-y-0.5 transition-transform duration-150 cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span className="truncate">Get Postcard</span>
          </button>
        </footer>
      </div>
    </div>
  );
};
