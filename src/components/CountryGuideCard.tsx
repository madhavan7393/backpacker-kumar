import React, { useState } from 'react';
import { Calendar, ChevronDown, ChevronUp, Info, Utensils, Wallet, FileText } from 'lucide-react';
import {
  BUDGET_TIER_META,
  VISA_DISCLAIMER_TEXT,
  getCountryGuide,
} from '../data/country-guides';

interface CountryGuideCardProps {
  countryCode: string;
  countryName: string;
  onToggleGuide?: (open: boolean) => void;
}

export const CountryGuideCard: React.FC<CountryGuideCardProps> = ({
  countryCode,
  countryName,
  onToggleGuide,
}) => {
  const [open, setOpen] = useState(false);
  const guide = getCountryGuide(countryCode);
  if (!guide) return null;

  const tier = BUDGET_TIER_META[guide.budgetTier];

  return (
    <button
      type="button"
      onClick={() => {
        setOpen((v) => {
          const next = !v;
          onToggleGuide?.(next);
          return next;
        });
      }}
      aria-expanded={open}
      className="w-full text-left rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface sticker-shadow-sm overflow-hidden shrink-0 cursor-pointer hover:bg-amber-50/50 dark:hover:bg-dark-surface-container-highest transition-colors duration-150"
    >
      <div className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left">
        <div className="flex items-center gap-2 min-w-0 flex-wrap">
          <span className="inline-flex items-center gap-1 font-label text-xs font-bold text-light-on-surface dark:text-dark-on-surface">
            <Utensils className="w-3.5 h-3.5 text-light-secondary dark:text-dark-secondary shrink-0" />
            <span>Quick Travel Guide</span>
          </span>
          <span
            className={`px-2 py-0.5 rounded-full border font-label text-[10px] font-bold leading-none ${tier.badgeClass}`}
          >
            {tier.label}
          </span>
        </div>
        <span className="inline-flex items-center gap-0.5 font-label text-[11px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
          {open ? 'Hide' : 'Tips'}
          {open ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </span>
      </div>

      {open && (
        <div className="px-3 pb-3 pt-2 border-t-2 border-light-surface-variant dark:border-dark-outline-variant flex flex-col gap-2 text-xs">
          {/* Reliable Info: Must-Try Dishes */}
          <div className="flex items-start gap-2">
            <Utensils className="w-3.5 h-3.5 mt-0.5 text-light-secondary dark:text-dark-secondary shrink-0" />
            <div className="min-w-0">
              <span className="font-label font-bold text-light-on-surface dark:text-dark-on-surface">
                Must-Try Dishes:{' '}
              </span>
              <span className="font-body text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {guide.mustTryDishes.join(' · ')}
              </span>
            </div>
          </div>

          {/* Reliable Info: Best Time */}
          <div className="flex items-start gap-2">
            <Calendar className="w-3.5 h-3.5 mt-0.5 text-light-primary dark:text-dark-primary shrink-0" />
            <div className="min-w-0">
              <span className="font-label font-bold text-light-on-surface dark:text-dark-on-surface">
                Best Time:{' '}
              </span>
              <span className="font-body text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {guide.bestTime}
              </span>
            </div>
          </div>

          {/* Guide Only: Approx. Budget */}
          <div className="flex items-start gap-2">
            <Wallet className="w-3.5 h-3.5 mt-0.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <span className="font-label font-bold text-light-on-surface dark:text-dark-on-surface">
                Est. Budget:{' '}
              </span>
              <span className="font-body text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {guide.budgetApprox}
              </span>
            </div>
          </div>

          {/* Guide Only: Typical Visa */}
          <div className="flex items-start gap-2">
            <FileText className="w-3.5 h-3.5 mt-0.5 text-sky-700 dark:text-sky-400 shrink-0" />
            <div className="min-w-0">
              <span className="font-label font-bold text-light-on-surface dark:text-dark-on-surface">
                Visa ({countryName}):{' '}
              </span>
              <span className="font-body text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {guide.visaGuide}
              </span>
            </div>
          </div>

          {/* Clear Disclaimer Note */}
          <div className="mt-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-600/60 px-2.5 py-1.5 flex items-start gap-1.5 text-[10.5px] leading-snug text-amber-950 dark:text-amber-100">
            <Info className="w-3.5 h-3.5 mt-0.5 text-amber-700 dark:text-amber-400 shrink-0" />
            <span>{VISA_DISCLAIMER_TEXT}</span>
          </div>
        </div>
      )}
    </button>
  );
};
