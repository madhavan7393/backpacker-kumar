import React, { useEffect, useRef, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { BIOME_OPTIONS, CONTINENT_TABS, VIBE_TABS } from '../data/expeditions';
import type { BiomeId, ContinentId, VibeId } from '../types/atlas';

interface FilterPopoverProps {
  activeContinent: ContinentId;
  activeVibe: VibeId;
  biomeOverride: 'auto' | BiomeId;
  onSelectContinent: (c: ContinentId) => void;
  onSelectVibe: (v: VibeId) => void;
  onSelectBiome: (b: 'auto' | BiomeId) => void;
}

export const FilterPopover: React.FC<FilterPopoverProps> = ({
  activeContinent,
  activeVibe,
  biomeOverride,
  onSelectContinent,
  onSelectVibe,
  onSelectBiome,
}) => {
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement | null>(null);

  const hasActiveFilter =
    activeContinent !== 'all' || activeVibe !== 'all' || biomeOverride !== 'auto';

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={`interactive-lift relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border-2 border-light-on-surface sticker-shadow font-label text-xs font-semibold cursor-pointer ${
          open || hasActiveFilter
            ? 'bg-sand-gold text-on-sand-gold'
            : 'bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface'
        }`}
      >
        <SlidersHorizontal className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Filters</span>
        {hasActiveFilter && (
          <span className="w-2 h-2 rounded-full bg-light-secondary border border-light-on-surface" />
        )}
      </button>

      {open && (
        <div
          style={{ transformOrigin: 'top right' }}
          className="absolute right-0 mt-2 w-72 sm:w-80 rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-2 border-light-on-surface sticker-shadow-lg p-4 z-50 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between">
            <span className="font-title text-sm font-bold">Map Filters &amp; Climate</span>
            <div className="flex items-center gap-2">
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectContinent('all');
                    onSelectVibe('all');
                    onSelectBiome('auto');
                  }}
                  className="font-label text-[11px] font-bold text-light-secondary hover:underline cursor-pointer"
                >
                  Reset
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close filters"
                className="w-6 h-6 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-on-surface flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="font-label text-[11px] font-bold uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Continent
            </span>
            <div className="flex flex-wrap gap-1.5">
              {CONTINENT_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSelectContinent(t.id)}
                  className={`px-2.5 py-1 rounded-full border border-light-on-surface font-label text-[11px] font-semibold cursor-pointer ${
                    activeContinent === t.id
                      ? 'bg-light-primary text-light-on-primary'
                      : 'bg-light-surface-container-low dark:bg-dark-surface-container-high'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="font-label text-[11px] font-bold uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Travel Vibe
            </span>
            <div className="flex flex-wrap gap-1.5">
              {VIBE_TABS.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => onSelectVibe(v.id)}
                  className={`px-2.5 py-1 rounded-full border border-light-on-surface font-label text-[11px] font-semibold cursor-pointer ${
                    activeVibe === v.id
                      ? 'bg-sand-gold text-on-sand-gold'
                      : 'bg-light-surface-container-low dark:bg-dark-surface-container-high'
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="font-label text-[11px] font-bold uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Backdrop Climate
            </span>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => onSelectBiome('auto')}
                className={`px-2.5 py-1 rounded-full border border-light-on-surface font-label text-[11px] font-semibold cursor-pointer ${
                  biomeOverride === 'auto'
                    ? 'bg-light-tertiary text-light-on-tertiary'
                    : 'bg-light-surface-container-low dark:bg-dark-surface-container-high'
                }`}
              >
                Auto
              </button>
              {BIOME_OPTIONS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onSelectBiome(b.id)}
                  className={`px-2.5 py-1 rounded-full border border-light-on-surface font-label text-[11px] font-semibold cursor-pointer ${
                    biomeOverride === b.id
                      ? 'bg-light-tertiary text-light-on-tertiary'
                      : 'bg-light-surface-container-low dark:bg-dark-surface-container-high'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
