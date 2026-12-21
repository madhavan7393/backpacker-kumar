import React, { useEffect, useState } from 'react';
import { X, CheckCircle2, Search, MapPin } from 'lucide-react';
import type { ContinentId, DestinationSeries } from '../types/atlas';
import { NUMERIC_TO_ALPHA2 } from '../data/country-flags';
import { SelectPill } from './SelectPill';

interface PassportModalProps {
  open: boolean;
  destinations: DestinationSeries[];
  countriesFilmedCount: number;
  onClose: () => void;
  onSelectDestination: (id: string) => void;
}

export const PassportModal: React.FC<PassportModalProps> = ({
  open,
  destinations,
  countriesFilmedCount,
  onClose,
  onSelectDestination,
}) => {
  const [query, setQuery] = useState('');
  const [continentFilter, setContinentFilter] = useState('all');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const filtered = destinations.filter((d) => {
    const q = query.trim().toLowerCase();
    const matchQuery =
      !q ||
      d.shortName.toLowerCase().includes(q) ||
      d.name.toLowerCase().includes(q) ||
      d.continentLabel.toLowerCase().includes(q);
    const matchCont = continentFilter === 'all' || d.continent === continentFilter;
    return matchQuery && matchCont;
  });

  const progressPct = Math.min(100, Math.round((countriesFilmedCount / 197) * 100));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="passport-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-sheet-up w-full sm:max-w-2xl h-full sm:h-auto max-h-none sm:max-h-[88vh] rounded-none sm:rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border-0 sm:border-2 border-light-on-surface sticker-shadow-lg p-5 sm:p-6 flex flex-col gap-4">
        <div className="relative -mx-5 -mt-5 sm:-mx-6 sm:-mt-6 h-24 sm:h-28 overflow-hidden sm:rounded-t-[10px] border-b-2 border-light-on-surface shrink-0">
          <img
            src="/banner.webp"
            alt="Backpacker Kumar — Raw and Real Content"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent flex items-end px-5 pb-2.5">
            <span className="font-label text-xs font-bold text-white tracking-wide">
              Backpacker Kumar · Raw and Real Content
            </span>
          </div>
        </div>
        <header className="shrink-0 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <img
              src="/mascot/passport-stamp.webp"
              alt=""
              aria-hidden="true"
              className="w-24 h-24 sm:w-28 sm:h-28 object-contain shrink-0 -my-3 drop-shadow-[0_6px_10px_rgba(0,0,0,0.38)]"
            />
            <div className="min-w-0">
              <span className="font-label text-[11px] font-semibold text-light-tertiary dark:text-dark-tertiary uppercase tracking-wide">
                World Passport
              </span>
              <div className="flex items-baseline gap-2 flex-wrap">
                <h2 id="passport-title" className="font-headline text-2xl sm:text-3xl tabular-nums whitespace-nowrap">
                  {countriesFilmedCount} / 197
                </h2>
                <span className="font-body text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                  countries ({progressPct}%)
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close passport"
            className="shrink-0 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface flex items-center justify-center hover:bg-sand-gold hover:text-on-sand-gold cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {/* Progress Bar */}
        <div className="shrink-0 w-full h-3.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high border-2 border-light-on-surface overflow-hidden">
          <div
            className="h-full bg-light-tertiary-container rounded-full transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Search + Continent Dropdown */}
        <div className="shrink-0 flex items-center gap-2">
          <label className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-light-on-surface-variant" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search country or season..."
              className="w-full pl-9 pr-3 py-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface font-body text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-light-primary"
            />
          </label>

          <SelectPill
            aria-label="Filter by continent"
            value={continentFilter}
            onChange={(e) => setContinentFilter(e.target.value as 'all' | ContinentId)}
            wrapperClassName="shrink-0"
            className="py-1.5 bg-light-surface-container-low dark:bg-dark-surface-container-high"
          >
            <option value="all">All</option>
            <option value="asia">Asia</option>
            <option value="africa">Africa</option>
            <option value="oceania">Oceania</option>
            <option value="americas">Americas</option>
            <option value="europe">Europe</option>
          </SelectPill>
        </div>

        {/* Country List */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 overflow-y-auto atlas-scroll pr-1">
          {filtered.map((d) => {
            const code = d.countryCode ? String(d.countryCode).padStart(3, '0') : '';
            const alpha2 = code ? NUMERIC_TO_ALPHA2[code] : undefined;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  onSelectDestination(d.id);
                  onClose();
                }}
                className="p-2.5 rounded-md border-2 border-light-on-surface bg-light-surface-container-low dark:bg-dark-surface-container-high hover:bg-lagoon-sky/40 flex items-center justify-between text-left cursor-pointer transition-colors duration-150"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {alpha2 ? (
                    <img
                      src={`https://flagcdn.com/w80/${alpha2}.png`}
                      alt={`${d.shortName} flag`}
                      loading="lazy"
                      className="w-7 h-7 rounded-full object-cover border border-light-on-surface shrink-0 bg-black/10"
                    />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-light-tertiary dark:text-dark-tertiary shrink-0" />
                  )}
                  <div className="flex flex-col min-w-0">
                    <span className="font-title text-sm font-semibold truncate">{d.shortName}</span>
                    <span className="font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      {d.seasonLabel} · {d.videos.length} videos
                    </span>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 font-label text-xs font-semibold text-light-primary dark:text-dark-primary shrink-0">
                  <MapPin className="w-3.5 h-3.5" />
                  Fly
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
