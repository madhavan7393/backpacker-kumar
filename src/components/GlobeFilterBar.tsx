import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Filter, Info, RotateCcw, X } from 'lucide-react';
import {
  BUDGET_TIER_META,
  VISA_DISCLAIMER_TEXT,
  getCountryGuide,
  type BudgetTier,
} from '../data/country-guides';
import type { DestinationSeries } from '../types/atlas';

export type VisaFilter = 'all' | 'easy-or-evisa' | 'sticker';

interface GlobeFilterBarProps {
  destinations: DestinationSeries[];
  activeBudget: 'all' | BudgetTier;
  activeVisa: VisaFilter;
  placement?: 'up' | 'down';
  onBudgetChange: (next: 'all' | BudgetTier) => void;
  onVisaChange: (next: VisaFilter) => void;
}

export const GlobeFilterBar: React.FC<GlobeFilterBarProps> = ({
  destinations,
  activeBudget,
  activeVisa,
  placement = 'up',
  onBudgetChange,
  onVisaChange,
}) => {
  const [open, setOpen] = useState(false);

  const activeCount = (activeBudget !== 'all' ? 1 : 0) + (activeVisa !== 'all' ? 1 : 0);

  const uniqueCountryCodes = new Set(destinations.map((d) => d.countryCode));
  const matchedCodes = new Set<string>();
  for (const d of destinations) {
    const guide = getCountryGuide(d.countryCode);
    if (!guide) continue;
    if (activeBudget !== 'all' && guide.budgetTier !== activeBudget) continue;
    if (activeVisa === 'easy-or-evisa' && guide.visaCategory !== 'easy' && guide.visaCategory !== 'evisa') {
      continue;
    }
    if (activeVisa === 'sticker' && guide.visaCategory !== 'sticker') continue;
    matchedCodes.add(d.countryCode);
  }

  const panelContent = (
    <>
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="font-title text-sm font-bold leading-tight">Budget &amp; Visa</h3>
          <p className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Showing {activeCount === 0 ? uniqueCountryCodes.size : matchedCodes.size} /{' '}
            {uniqueCountryCodes.size} countries
          </p>
        </div>
        <div className="flex items-center gap-1">
          {activeCount > 0 && (
            <button
              type="button"
              onClick={() => {
                onBudgetChange('all');
                onVisaChange('all');
              }}
              title="Reset filters"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-on-surface font-label text-[10px] font-bold cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          )}
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close filter panel"
            className="w-7 h-7 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-on-surface flex items-center justify-center cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="font-label text-[11px] font-bold uppercase tracking-wide text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Approx. Budget Tier
        </span>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'pocket', label: BUDGET_TIER_META.pocket.label },
              { id: 'moderate', label: BUDGET_TIER_META.moderate.label },
              { id: 'higher', label: BUDGET_TIER_META.higher.label },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onBudgetChange(opt.id)}
              className={`px-2.5 py-1 rounded-full border-2 font-label text-[11px] font-bold cursor-pointer transition-colors ${
                activeBudget === opt.id
                  ? 'bg-light-on-surface text-light-surface-container-lowest border-light-on-surface'
                  : 'bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="font-label text-[11px] font-bold uppercase tracking-wide text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Typical Visa (Indians)
        </span>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'easy-or-evisa', label: 'Easy / E-Visa' },
              { id: 'sticker', label: 'Sticker Visa' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onVisaChange(opt.id)}
              className={`px-2.5 py-1 rounded-full border-2 font-label text-[11px] font-bold cursor-pointer transition-colors ${
                activeVisa === opt.id
                  ? 'bg-light-primary text-light-on-primary border-light-on-surface'
                  : 'bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-600/60 px-2.5 py-1.5 flex items-start gap-1.5 text-[10.5px] leading-snug text-amber-950 dark:text-amber-100">
        <Info className="w-3.5 h-3.5 mt-0.5 text-amber-700 dark:text-amber-400 shrink-0" />
        <span>{VISA_DISCLAIMER_TEXT}</span>
      </div>
    </>
  );

  return (
    <div className="pointer-events-auto relative z-30">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`interactive-lift inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border-2 border-light-on-surface sticker-shadow-sm font-label text-xs font-bold cursor-pointer ${
          activeCount > 0 || open
            ? 'bg-sand-gold text-on-sand-gold'
            : 'bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface'
        }`}
      >
        <Filter className="w-3.5 h-3.5" />
        <span>Budget &amp; Visa</span>
        {activeCount > 0 && (
          <span className="px-1.5 py-0.2 rounded-full bg-light-on-surface text-light-surface-container-lowest text-[10px] font-mono">
            {matchedCodes.size}
          </span>
        )}
      </button>

      {/* Desktop Popover */}
      {open && (
        <div
          role="dialog"
          aria-label="Filter globe by budget and visa"
          className={`hidden sm:flex flex-col gap-3 absolute right-0 w-[320px] rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border-2 border-light-on-surface sticker-shadow-lg p-3.5 ${
            placement === 'down' ? 'top-full mt-2' : 'bottom-full mb-2.5'
          }`}
        >
          {panelContent}
        </div>
      )}

      {/* Mobile Bottom Sheet */}
      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="sm:hidden fixed inset-0 z-50 flex flex-col justify-end bg-black/50 backdrop-blur-sm"
            onClick={(e) => {
              if (e.target === e.currentTarget) setOpen(false);
            }}
          >
            <div
              role="dialog"
              aria-label="Filter globe by budget and visa"
              className="animate-sheet-up w-full rounded-t-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border-t-2 border-x-2 border-light-on-surface sticker-shadow-lg p-4 pb-6 flex flex-col gap-3"
            >
              {panelContent}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
