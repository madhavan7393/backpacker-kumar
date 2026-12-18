import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  Flame,
  HelpCircle,
  Play,
  SkipForward,
  Timer,
  X,
} from 'lucide-react';
import type { DestinationSeries, VlogEpisode } from '../types/atlas';

export type GameMode = 'quiz' | 'higher-lower' | 'pin-hunt';

interface GamesOverlayProps {
  open: boolean;
  mode: GameMode;
  destinations: DestinationSeries[];
  quizTarget: DestinationSeries;
  quizStatus: 'playing' | 'won' | 'wrong' | 'revealed';
  quizRound: number;
  quizLastGuess: string | null;
  huntTarget: DestinationSeries;
  huntHits: number;
  huntTimeLeft: number;
  huntFinished: boolean;
  onChangeMode: (mode: GameMode) => void;
  onQuizPick: (destId: string) => void;
  onQuizReveal: () => void;
  onQuizNext: () => void;
  onWatchDestination: (dest: DestinationSeries) => void;
  onHuntRestart: () => void;
  onStamp: (title: string, subtitle: string) => void;
  onClose: () => void;
}

function parseViewsCount(viewsStr: string): number {
  const m = viewsStr.match(/([\d.]+)\s*([KM])?/i);
  if (!m) return 0;
  const num = parseFloat(m[1]);
  if (Number.isNaN(num)) return 0;
  const suffix = (m[2] ?? '').toUpperCase();
  if (suffix === 'M') return Math.round(num * 1_000_000);
  if (suffix === 'K') return Math.round(num * 1_000);
  return Math.round(num);
}

function maskCountryInTitle(title: string, country: string): string {
  if (!title) return 'Mystery Vlog Episode';
  const words = country
    .replace(/[(),]/g, '')
    .split(/\s+/)
    .filter((w) => w.length > 2);
  let masked = title;
  for (const w of words) {
    const escaped = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    masked = masked.replace(new RegExp(escaped, 'gi'), '_____');
  }
  return masked;
}

export const GamesOverlay: React.FC<GamesOverlayProps> = ({
  open,
  mode,
  destinations,
  quizTarget,
  quizStatus,
  quizRound,
  quizLastGuess,
  huntTarget,
  huntHits,
  huntTimeLeft,
  huntFinished,
  onChangeMode,
  onQuizPick,
  onQuizReveal,
  onQuizNext,
  onWatchDestination,
  onHuntRestart,
  onStamp,
  onClose,
}) => {
  // 4 options for Quiz (deterministic per target + round)
  const quizOptions = useMemo(() => {
    const sameCont = destinations.filter(
      (d) => d.id !== quizTarget.id && d.shortName !== quizTarget.shortName && d.continent === quizTarget.continent
    );
    const others = destinations.filter(
      (d) => d.id !== quizTarget.id && d.shortName !== quizTarget.shortName
    );
    const pool = sameCont.length >= 3 ? sameCont : others;
    const picked: DestinationSeries[] = [];
    const seenNames = new Set<string>([quizTarget.shortName]);
    for (let i = 0; i < pool.length && picked.length < 3; i++) {
      const candidate = pool[(i * 7 + quizRound) % pool.length];
      if (!seenNames.has(candidate.shortName)) {
        seenNames.add(candidate.shortName);
        picked.push(candidate);
      }
    }
    const all = [quizTarget, ...picked];
    return all.sort((a, b) => a.shortName.localeCompare(b.shortName));
  }, [destinations, quizTarget, quizRound]);

  // Higher or Lower game state
  const viewEpisodes = useMemo(() => {
    const items: { dest: DestinationSeries; ep: VlogEpisode; numViews: number }[] = [];
    for (const d of destinations) {
      for (const ep of d.videos) {
        const numViews = parseViewsCount(ep.views);
        if (numViews > 0) items.push({ dest: d, ep, numViews });
      }
    }
    return items;
  }, [destinations]);

  const [hlPair, setHlPair] = useState<[number, number]>([0, 1]);
  const [hlResult, setHlResult] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [hlScore, setHlScore] = useState(0);

  const pickNextHlPair = () => {
    if (viewEpisodes.length < 2) return;
    const a = Math.floor(Math.random() * viewEpisodes.length);
    let b = Math.floor(Math.random() * viewEpisodes.length);
    if (b === a) b = (a + 1) % viewEpisodes.length;
    setHlPair([a, b]);
    setHlResult('idle');
  };

  useEffect(() => {
    if (mode === 'higher-lower' && viewEpisodes.length >= 2) {
      pickNextHlPair();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  if (!open) return null;

  const epA = viewEpisodes[hlPair[0]];
  const epB = viewEpisodes[hlPair[1]];

  const handleHlGuess = (choice: 'higher' | 'lower') => {
    if (!epA || !epB || hlResult !== 'idle') return;
    const isHigher = epB.numViews >= epA.numViews;
    const won = (choice === 'higher' && isHigher) || (choice === 'lower' && !isHigher);
    if (won) {
      setHlResult('correct');
      setHlScore((s) => s + 1);
      onStamp('Nice Guess!', `${epB.dest.shortName} · ${epB.ep.views}`);
    } else {
      setHlResult('wrong');
      setHlScore(0);
    }
  };

  const quizEp = quizTarget.videos[0];
  const maskedTitle = quizEp
    ? maskCountryInTitle(quizEp.title, quizTarget.shortName)
    : quizTarget.seasonLabel;

  return (
    <aside
      aria-label="Travel mini-games"
      className="relative w-full max-w-md rounded-2xl bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low/95 border-2 border-light-on-surface sticker-shadow-lg p-3.5 sm:p-4 flex flex-col gap-3"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close games"
        className="interactive-lift absolute -top-3 -right-3 z-10 w-8 h-8 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-high border-2 border-light-on-surface sticker-shadow-sm flex items-center justify-center hover:bg-sand-gold hover:text-on-sand-gold cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>

      {/* Game Mode Switcher Header */}
      <div className="flex items-center gap-1.5 overflow-x-auto atlas-scroll pr-1">
          {(
            [
              { id: 'quiz', label: 'Mystery Quiz', icon: HelpCircle },
              { id: 'higher-lower', label: 'Views Battle', icon: Flame },
              { id: 'pin-hunt', label: '30s Pin Hunt', icon: Timer },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={(e) => {
                onChangeMode(id);
                e.currentTarget.scrollIntoView({
                  behavior: 'smooth',
                  inline: 'center',
                  block: 'nearest',
                });
              }}
              className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full border-2 border-light-on-surface font-label text-[11px] font-bold cursor-pointer ${
                mode === id
                  ? 'bg-sand-gold text-on-sand-gold'
                  : 'bg-light-surface-container-low dark:bg-dark-surface-container-high'
              }`}
            >
              <Icon className="w-3 h-3" />
              <span>{label}</span>
            </button>
          ))}
      </div>

      {/* GAME 1: 4-Choice Vlog Mystery */}
      {mode === 'quiz' && (
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center gap-2.5">
            {quizEp && (
              <img
                src={quizEp.thumb}
                alt="Mystery clue"
                className="w-24 h-14 rounded-md object-cover border-2 border-light-on-surface shrink-0"
              />
            )}
            <div className="min-w-0 flex flex-col gap-0.5">
              <span className="font-label text-[10px] font-bold uppercase text-light-secondary dark:text-dark-secondary">
                Round {quizRound} · {quizTarget.seasonLabel} · {quizTarget.continentLabel.split('•')[0].trim()}
              </span>
              <p className="font-title text-xs sm:text-sm font-semibold line-clamp-2">
                {quizStatus === 'won' || quizStatus === 'revealed'
                  ? quizEp?.title
                  : maskedTitle}
              </p>
            </div>
          </div>

          {quizStatus === 'wrong' && quizLastGuess && (
            <p className="px-2.5 py-1 rounded-md bg-light-error-container text-light-on-error-container font-label text-xs font-semibold">
              Not {quizLastGuess}! Pick another option or click on the globe.
            </p>
          )}

          {/* 4 Multiple Choice Country Options */}
          <div className="grid grid-cols-2 gap-1.5">
            {quizOptions.map((opt) => {
              const isAnswer = opt.shortName === quizTarget.shortName;
              const isDone = quizStatus === 'won' || quizStatus === 'revealed';
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={isDone}
                  onClick={() => onQuizPick(opt.id)}
                  className={`interactive-lift px-3 py-2 rounded-lg border-2 border-light-on-surface font-label text-sm font-bold text-left truncate cursor-pointer ${
                    isDone && isAnswer
                      ? 'bg-light-tertiary text-light-on-tertiary'
                      : 'bg-light-surface-container-low dark:bg-dark-surface-container-high hover:bg-lagoon-sky hover:text-on-lagoon-sky'
                  }`}
                >
                  {opt.shortName}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 pt-0.5">
            {quizStatus === 'won' || quizStatus === 'revealed' ? (
              <>
                <button
                  type="button"
                  onClick={() => onWatchDestination(quizTarget)}
                  className="interactive-lift flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full bg-light-secondary text-light-on-secondary border-2 border-light-on-surface font-label text-sm font-bold cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Watch {quizTarget.shortName}</span>
                </button>
                <button
                  type="button"
                  onClick={onQuizNext}
                  className="interactive-lift inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-sand-gold text-on-sand-gold border-2 border-light-on-surface font-label text-sm font-bold cursor-pointer"
                >
                  <span>Next</span>
                  <SkipForward className="w-3.5 h-3.5" />
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onQuizReveal}
                  className="interactive-lift inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface font-label text-sm font-semibold cursor-pointer"
                >
                  <Eye className="w-4 h-4" />
                  <span>Reveal Answer</span>
                </button>
                <button
                  type="button"
                  onClick={onQuizNext}
                  className="interactive-lift inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface font-label text-sm font-semibold cursor-pointer"
                >
                  <span>Skip</span>
                  <SkipForward className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* GAME 2: Higher or Lower (YouTube Views Battle) */}
      {mode === 'higher-lower' && epA && epB && (
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between text-xs font-label font-bold">
            <span className="text-light-primary dark:text-dark-primary">
              Which Backpacker Kumar vlog has more views?
            </span>
            <span className="px-2 py-0.5 rounded-full bg-sand-gold text-on-sand-gold border border-light-on-surface">
              Score {hlScore}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {/* Left Video (Known Views) */}
            <div className="p-2 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface flex flex-col gap-1.5">
              <img
                src={epA.ep.thumb}
                alt={epA.ep.title}
                className="w-full h-20 rounded object-cover border border-light-on-surface"
              />
              <span className="font-label text-[10px] font-bold text-light-secondary dark:text-dark-secondary uppercase truncate">
                {epA.dest.shortName} · {epA.ep.ep}
              </span>
              <span className="font-title text-xs font-semibold line-clamp-2 flex-1">
                {epA.ep.title}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-light-primary text-light-on-primary font-mono text-xs font-bold text-center">
                {epA.ep.views}
              </span>
            </div>

            {/* Right Video (Guess Higher or Lower) */}
            <div className="p-2 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface flex flex-col gap-1.5">
              <img
                src={epB.ep.thumb}
                alt={epB.ep.title}
                className="w-full h-20 rounded object-cover border border-light-on-surface"
              />
              <span className="font-label text-[10px] font-bold text-light-secondary dark:text-dark-secondary uppercase truncate">
                {epB.dest.shortName} · {epB.ep.ep}
              </span>
              <span className="font-title text-xs font-semibold line-clamp-2 flex-1">
                {epB.ep.title}
              </span>

              {hlResult === 'idle' ? (
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => handleHlGuess('higher')}
                    className="interactive-lift inline-flex items-center justify-center gap-0.5 py-1 rounded-md bg-light-tertiary text-light-on-tertiary border border-light-on-surface font-label text-[11px] font-bold cursor-pointer"
                  >
                    <ArrowUp className="w-3 h-3" />
                    <span>More</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleHlGuess('lower')}
                    className="interactive-lift inline-flex items-center justify-center gap-0.5 py-1 rounded-md bg-light-secondary text-light-on-secondary border border-light-on-surface font-label text-[11px] font-bold cursor-pointer"
                  >
                    <ArrowDown className="w-3 h-3" />
                    <span>Less</span>
                  </button>
                </div>
              ) : (
                <span
                  className={`px-2 py-0.5 rounded-full font-mono text-xs font-bold text-center ${
                    hlResult === 'correct'
                      ? 'bg-light-tertiary text-light-on-tertiary'
                      : 'bg-light-error text-white'
                  }`}
                >
                  {epB.ep.views}
                </span>
              )}
            </div>
          </div>

          {hlResult !== 'idle' && (
            <button
              type="button"
              onClick={pickNextHlPair}
              className="interactive-lift w-full py-1.5 rounded-full bg-sand-gold text-on-sand-gold border-2 border-light-on-surface font-label text-xs font-bold cursor-pointer"
            >
              {hlResult === 'correct' ? 'Next Matchup ->' : 'Wrong! Play Next Matchup'}
            </button>
          )}
        </div>
      )}

      {/* GAME 3: 30-Second Pin Hunt */}
      {mode === 'pin-hunt' && (
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2 bg-light-surface-container-low dark:bg-dark-surface-container-high px-3 py-2 rounded-xl border-2 border-light-on-surface">
            <div className="flex flex-col">
              <span className="font-label text-[10px] font-bold uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {huntFinished ? 'Time Up!' : 'Spin & Click This Pin:'}
              </span>
              <span className="font-headline text-2xl text-light-primary dark:text-dark-primary">
                {huntFinished ? `Found ${huntHits} Countries!` : huntTarget.shortName}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-full bg-sand-gold text-on-sand-gold border border-light-on-surface font-mono text-xs font-bold tabular-nums">
                {huntTimeLeft}s
              </span>
              <span className="px-2.5 py-1 rounded-full bg-light-tertiary text-light-on-tertiary border border-light-on-surface font-mono text-xs font-bold tabular-nums">
                {huntHits} hits
              </span>
            </div>
          </div>

          {huntFinished ? (
            <button
              type="button"
              onClick={onHuntRestart}
              className="interactive-lift w-full py-1.5 rounded-full bg-sand-gold text-on-sand-gold border-2 border-light-on-surface font-label text-xs font-bold cursor-pointer"
            >
              Play 30s Pin Hunt Again
            </button>
          ) : (
            <p className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Region clue: <strong>{huntTarget.continentLabel}</strong> ({huntTarget.seasonLabel})
            </p>
          )}
        </div>
      )}
    </aside>
  );
};
