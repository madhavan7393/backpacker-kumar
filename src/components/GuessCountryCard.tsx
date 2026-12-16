import React from 'react';
import { HelpCircle, Play, SkipForward, Trophy, X } from 'lucide-react';
import type { DestinationSeries } from '../types/atlas';

interface GuessCountryCardProps {
  target: DestinationSeries;
  streak: number;
  bestStreak: number;
  status: 'playing' | 'won' | 'wrong';
  lastGuessedName: string | null;
  hintShown: boolean;
  onShowHint: () => void;
  onSkip: () => void;
  onNextRound: () => void;
  onWatchEpisode: () => void;
  onClose: () => void;
}

function maskCountryInTitle(title: string, country: string): string {
  if (!title) return 'Mystery Episode';
  const words = country
    .replace(/[()]/g, '')
    .split(/\s+/)
    .filter((w) => w.length > 2);
  let masked = title;
  for (const w of words) {
    const escaped = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    masked = masked.replace(new RegExp(escaped, 'gi'), '_____');
  }
  return masked;
}

export const GuessCountryCard: React.FC<GuessCountryCardProps> = ({
  target,
  streak,
  bestStreak,
  status,
  lastGuessedName,
  hintShown,
  onShowHint,
  onSkip,
  onNextRound,
  onWatchEpisode,
  onClose,
}) => {
  const episode = target.videos[0];
  const maskedTitle = episode ? maskCountryInTitle(episode.title, target.shortName) : target.seasonLabel;

  return (
    <article className="p-3.5 rounded-xl bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low/95 border-2 border-light-on-surface sticker-shadow-lg flex flex-col gap-2.5">
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="px-2.5 py-0.5 rounded-full bg-sand-gold text-on-sand-gold border border-light-on-surface font-label text-[11px] font-bold inline-flex items-center gap-1">
            <Trophy className="w-3 h-3" />
            Streak {streak} (Best {bestStreak})
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Exit Guess the Country game"
          className="w-7 h-7 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface flex items-center justify-center hover:bg-sand-gold hover:text-on-sand-gold cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </header>

      <div className="flex items-center gap-3">
        {episode && (
          <img
            src={episode.thumb}
            alt="Mystery vlog clue"
            className="w-24 h-16 rounded-md object-cover border-2 border-light-on-surface shrink-0"
          />
        )}
        <div className="min-w-0 flex flex-col gap-0.5">
          <span className="font-label text-[11px] font-bold uppercase text-light-secondary dark:text-dark-secondary">
            Guess the Country · {target.seasonLabel}
          </span>
          <p className="font-title text-xs sm:text-sm font-semibold line-clamp-2">
            {status === 'won' ? episode?.title : maskedTitle}
          </p>
        </div>
      </div>

      {hintShown && status !== 'won' && (
        <p className="px-2.5 py-1 rounded-md bg-lagoon-sky/45 text-on-lagoon-sky font-label text-xs font-semibold">
          Hint: Region is {target.continentLabel.split('•')[0].trim()} · Clue: &ldquo;{target.stickerLabel}&rdquo;
        </p>
      )}

      {status === 'wrong' && lastGuessedName && (
        <p className="px-2.5 py-1 rounded-md bg-light-error-container text-light-on-error-container font-label text-xs font-semibold">
          Not {lastGuessedName}! Try another pin on the globe.
        </p>
      )}

      {status === 'won' ? (
        <div className="flex items-center gap-2 pt-0.5">
          <button
            type="button"
            onClick={onWatchEpisode}
            className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-full bg-light-secondary text-light-on-secondary border-2 border-light-on-surface sticker-shadow-sm font-label text-xs font-semibold cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Watch {target.shortName}</span>
          </button>
          <button
            type="button"
            onClick={onNextRound}
            className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-full bg-sand-gold text-on-sand-gold border-2 border-light-on-surface sticker-shadow-sm font-label text-xs font-bold cursor-pointer"
          >
            <span>Next Clue</span>
            <SkipForward className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <button
            type="button"
            onClick={onShowHint}
            disabled={hintShown}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface font-label text-xs font-semibold disabled:opacity-50 cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>{hintShown ? 'Hint Shown' : 'Show Hint'}</span>
          </button>
          <button
            type="button"
            onClick={onSkip}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface font-label text-xs font-semibold hover:bg-sand-gold hover:text-on-sand-gold cursor-pointer"
          >
            <span>Skip</span>
            <SkipForward className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </article>
  );
};
