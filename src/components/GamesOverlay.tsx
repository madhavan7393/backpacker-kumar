import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CalendarDays,
  Check,
  Eye,
  Flame,
  HelpCircle,
  Play,
  Share2,
  SkipForward,
  Target,
  Timer,
  X,
} from 'lucide-react';
import type { DestinationSeries, VlogEpisode } from '../types/atlas';
import { getCountryGuide } from '../data/country-guides';
import { STAMP_HUNT_QUESTS } from '../data/stampHunts';

export type GameMode = 'daily' | 'quiz' | 'higher-lower' | 'pin-hunt' | 'stamp-hunt';

const DAILY_STORAGE_KEY = 'bpk_daily_challenge_v2';
const DAILY_QUESTION_COUNT = 3;

interface DailyState {
  lastDate: string;
  /** Array of booleans for each answered question (true = correct) */
  results: boolean[];
  /** Last picked option name for showing feedback before Next */
  lastPicked: string | null;
  finished: boolean;
  streak: number;
}

function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getDailyNumber(): number {
  const epoch = new Date('2026-12-01T00:00:00Z').getTime();
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.max(1, Math.floor((todayUtc - epoch) / 86_400_000) + 1);
}

function loadDailyState(todayKey: string): DailyState {
  try {
    const raw = localStorage.getItem(DAILY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DailyState;
      if (parsed.lastDate === todayKey && Array.isArray(parsed.results)) return parsed;
      const yesterdayWon =
        Array.isArray(parsed.results) && parsed.results.some(Boolean);
      return {
        lastDate: todayKey,
        results: [],
        lastPicked: null,
        finished: false,
        streak: yesterdayWon ? parsed.streak : 0,
      };
    }
  } catch {
    // ignore
  }
  return { lastDate: todayKey, results: [], lastPicked: null, finished: false, streak: 0 };
}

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
  activeHuntIndex?: number;
  huntFoundIds?: string[];
  unlockedHuntIds?: string[];
  onSelectHunt?: (index: number) => void;
  onStartHunt?: () => void;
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
  activeHuntIndex = 0,
  huntFoundIds = [],
  unlockedHuntIds = [],
  onSelectHunt,
  onStartHunt,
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

  // Daily Travel Challenge state (3-question set pulled from ALL episodes, same worldwide each day)
  const todayKey = useMemo(() => getTodayKey(), []);
  const dailyNumber = useMemo(() => getDailyNumber(), []);
  const uniqueDestinations = useMemo(() => {
    const seen = new Set<string>();
    const list: DestinationSeries[] = [];
    for (const d of destinations) {
      if (!seen.has(d.shortName)) {
        seen.add(d.shortName);
        list.push(d);
      }
    }
    return list;
  }, [destinations]);

  const allDailyEpisodes = useMemo(() => {
    const list: { dest: DestinationSeries; ep: VlogEpisode }[] = [];
    for (const d of destinations) {
      for (const ep of d.videos) {
        list.push({ dest: d, ep });
      }
    }
    return list;
  }, [destinations]);

  const dailyQuestions = useMemo(() => {
    if (allDailyEpisodes.length === 0) {
      return [{ dest: quizTarget, ep: quizTarget.videos[0] }];
    }
    const picked: { dest: DestinationSeries; ep: VlogEpisode }[] = [];
    const usedCountries = new Set<string>();
    const total = allDailyEpisodes.length;
    for (let step = 0; step < total && picked.length < DAILY_QUESTION_COUNT; step++) {
      const idx = (dailyNumber * 31 + step * 223) % total;
      const item = allDailyEpisodes[idx];
      if (!usedCountries.has(item.dest.shortName)) {
        usedCountries.add(item.dest.shortName);
        picked.push(item);
      }
    }
    return picked;
  }, [allDailyEpisodes, dailyNumber, quizTarget]);

  const [dailyState, setDailyState] = useState<DailyState>(() => loadDailyState(todayKey));
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const getSiteOrigin = () =>
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : 'https://backpackerkumar.vercel.app';

  const shareOrCopy = async (text: string, key: string) => {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        const isMobile =
          /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
          window.matchMedia?.('(pointer: coarse)').matches;
        if (isMobile) {
          await navigator.share({ text });
          return;
        }
      }
    } catch {
      // Fall through to clipboard copy if share sheet dismissed/unsupported
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2200);
    } catch {
      // ignore
    }
  };

  const currentDailyIndex = Math.min(dailyState.results.length, dailyQuestions.length - 1);
  const currentDailyItem = dailyQuestions[currentDailyIndex] ?? {
    dest: quizTarget,
    ep: quizTarget.videos[0],
  };

  const dailyOptions = useMemo(() => {
    const target = currentDailyItem.dest;
    const sameCont = uniqueDestinations.filter(
      (d) => d.shortName !== target.shortName && d.continent === target.continent
    );
    const pool =
      sameCont.length >= 3
        ? sameCont
        : uniqueDestinations.filter((d) => d.shortName !== target.shortName);
    const picked: DestinationSeries[] = [];
    const seen = new Set<string>([target.shortName]);
    for (let i = 0; i < pool.length && picked.length < 3; i++) {
      const candidate = pool[(i * 5 + dailyNumber + currentDailyIndex * 3) % pool.length];
      if (!seen.has(candidate.shortName)) {
        seen.add(candidate.shortName);
        picked.push(candidate);
      }
    }
    return [target, ...picked].sort((a, b) => a.shortName.localeCompare(b.shortName));
  }, [uniqueDestinations, currentDailyItem.dest, dailyNumber, currentDailyIndex]);

  const handleDailyGuess = (countryName: string) => {
    if (dailyState.finished) return;
    const isCorrect = countryName === currentDailyItem.dest.shortName;
    const nextResults = [...dailyState.results, isCorrect];
    const isFinished = nextResults.length >= dailyQuestions.length;
    const totalCorrect = nextResults.filter(Boolean).length;
    const nextStreak =
      isFinished ? (totalCorrect > 0 ? dailyState.streak + 1 : 0) : dailyState.streak;
    const updated: DailyState = {
      lastDate: todayKey,
      results: nextResults,
      lastPicked: countryName,
      finished: isFinished,
      streak: nextStreak,
    };
    setDailyState(updated);
    try {
      localStorage.setItem(DAILY_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
    if (isFinished) {
      onStamp(
        `Daily #${dailyNumber} Done!`,
        `${totalCorrect}/${dailyQuestions.length} correct · Streak ${nextStreak}`
      );
    }
  };

  const handleCopyDailyScore = async () => {
    const boxes = dailyState.results.map((ok) => (ok ? '🟩' : '🟥')).join('');
    const totalCorrect = dailyState.results.filter(Boolean).length;
    const vibeLine =
      totalCorrect === dailyQuestions.length
        ? 'True Backpacker Kumar fan! 🏆'
        : totalCorrect === 2
        ? 'Almost got all 3 stops! ✈️'
        : totalCorrect === 1
        ? 'Time to rewatch a few seasons 😅'
        : 'Stumped today — your turn! 🌍';
    const origin = getSiteOrigin();
    const streakPart = dailyState.streak > 0 ? ` · Day ${dailyState.streak} Streak 🔥` : '';
    const text = `🌍 Backpacker Kumar Daily #${dailyNumber}\n${boxes} · ${totalCorrect}/${dailyQuestions.length}${streakPart}\n${vibeLine}\nPlay today's 3 stops: ${origin}`;
    await shareOrCopy(text, 'daily');
  };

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
      className="relative w-full max-w-md min-w-0 rounded-2xl bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low/95 border-2 border-light-on-surface sticker-shadow-lg p-3.5 sm:p-4 flex flex-col gap-3"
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
              { id: 'daily', label: 'Daily', icon: CalendarDays },
              { id: 'quiz', label: 'Mystery Quiz', icon: HelpCircle },
              { id: 'higher-lower', label: 'Views Battle', icon: Flame },
              { id: 'pin-hunt', label: '30s Pin Hunt', icon: Timer },
              { id: 'stamp-hunt', label: 'Stamp Hunt', icon: Target },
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

      {/* GAME 0: Daily Travel Challenge (3-question set from ALL episodes, same worldwide each day) */}
      {mode === 'daily' && (() => {
        const dailyTarget = currentDailyItem.dest;
        const dailyEp = currentDailyItem.ep;
        const dailyGuide = getCountryGuide(dailyTarget.countryCode);
        const dailyMasked = dailyEp
          ? maskCountryInTitle(dailyEp.title, dailyTarget.shortName)
          : dailyTarget.seasonLabel;
        const totalCorrect = dailyState.results.filter(Boolean).length;
        const boxes = dailyState.results.map((ok) => (ok ? '🟩' : '🟥')).join('');
        return (
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-[11px] font-bold uppercase text-light-secondary dark:text-dark-secondary">
                Daily #{dailyNumber} ·{' '}
                {dailyState.finished
                  ? 'Complete'
                  : `Question ${currentDailyIndex + 1} of ${dailyQuestions.length}`}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-sand-gold text-on-sand-gold border border-light-on-surface font-mono text-[10px] font-bold">
                Streak: {dailyState.streak}
              </span>
            </div>

            {!dailyState.finished ? (
              <>
                <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface p-2.5 flex flex-col gap-1.5 text-xs">
                  <div>
                    <span className="font-label font-bold">Region &amp; Season: </span>
                    <span>
                      {dailyTarget.continentLabel.split('•')[0].trim()} · {dailyTarget.seasonLabel}
                    </span>
                  </div>
                  {dailyGuide && (
                    <div>
                      <span className="font-label font-bold">Must-Try Food: </span>
                      <span>{dailyGuide.mustTryDishes.slice(0, 2).join(', ')}</span>
                    </div>
                  )}
                  <div>
                    <span className="font-label font-bold">Episode Clue: </span>
                    <span className="line-clamp-2">{dailyMasked}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {dailyOptions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleDailyGuess(opt.shortName)}
                      className="interactive-lift px-3 py-2 rounded-lg border-2 border-light-on-surface font-label text-sm font-bold text-left truncate cursor-pointer bg-light-surface-container-low dark:bg-dark-surface-container-high hover:bg-lagoon-sky hover:text-on-lagoon-sky"
                    >
                      {opt.shortName}
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between text-[11px] font-label font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <span>Progress: {boxes || '⬜⬜⬜'}</span>
                  <span>{allDailyEpisodes.length} episodes pool</span>
                </div>
              </>
            ) : (
              <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border-2 border-light-on-surface p-3 flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-title text-sm font-bold">
                    Score: {totalCorrect} / {dailyQuestions.length}
                  </span>
                  <span className="font-mono text-base">{boxes}</span>
                </div>
                <div className="flex flex-col gap-1 text-[11px]">
                  {dailyQuestions.map((q, idx) => (
                    <div key={q.ep?.id ?? idx} className="flex items-center justify-between gap-2">
                      <span className="font-label font-bold truncate">
                        {dailyState.results[idx] ? '🟩' : '🟥'} Q{idx + 1}: {q.dest.shortName}
                      </span>
                      <button
                        type="button"
                        onClick={() => onWatchDestination(q.dest)}
                        className="text-light-primary dark:text-dark-primary font-label font-bold hover:underline shrink-0 cursor-pointer"
                      >
                        Watch
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleCopyDailyScore}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full bg-sand-gold text-on-sand-gold border-2 border-light-on-surface font-label text-xs font-bold cursor-pointer"
                >
                  {copiedKey === 'daily' ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
                  <span>{copiedKey === 'daily' ? 'Copied! Paste anywhere' : 'Share Score'}</span>
                </button>
              </div>
            )}
          </div>
        );
      })()}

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

          <div className="flex flex-col gap-2 pt-0.5">
            <div className="flex items-center justify-between gap-2">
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
            {quizStatus === 'won' && (
              <button
                type="button"
                onClick={() =>
                  shareOrCopy(
                    `🕵️ I guessed ${quizTarget.shortName} in Backpacker Kumar's Mystery Quiz!\nPlay here: ${getSiteOrigin()}`,
                    'quiz'
                  )
                }
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface font-label text-xs font-bold cursor-pointer hover:bg-sand-gold hover:text-on-sand-gold"
              >
                {copiedKey === 'quiz' ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'quiz' ? 'Copied! Paste anywhere' : 'Share Score'}</span>
              </button>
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
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={pickNextHlPair}
                className="interactive-lift flex-1 py-1.5 rounded-full bg-sand-gold text-on-sand-gold border-2 border-light-on-surface font-label text-xs font-bold cursor-pointer"
              >
                {hlResult === 'correct' ? 'Next Matchup ->' : 'Wrong! Play Next Matchup'}
              </button>
              <button
                type="button"
                onClick={() =>
                  shareOrCopy(
                    `🔥 I hit a ${hlScore}-round streak in Backpacker Kumar Views Battle!\nTry it here: ${getSiteOrigin()}`,
                    'hl'
                  )
                }
                className="interactive-lift inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface font-label text-xs font-bold cursor-pointer shrink-0 hover:bg-sand-gold hover:text-on-sand-gold"
              >
                {copiedKey === 'hl' ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'hl' ? 'Copied!' : 'Share Score'}</span>
              </button>
            </div>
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
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onHuntRestart}
                className="interactive-lift flex-1 py-1.5 rounded-full bg-sand-gold text-on-sand-gold border-2 border-light-on-surface font-label text-xs font-bold cursor-pointer"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={() =>
                  shareOrCopy(
                    `⏱️ I found ${huntHits} countries in 30s on Backpacker Kumar Pin Hunt!\nTry it here: ${getSiteOrigin()}`,
                    'hunt'
                  )
                }
                className="interactive-lift inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface font-label text-xs font-bold cursor-pointer shrink-0 hover:bg-sand-gold hover:text-on-sand-gold"
              >
                {copiedKey === 'hunt' ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'hunt' ? 'Copied!' : 'Share Score'}</span>
              </button>
            </div>
          ) : (
            <p className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Region clue: <strong>{huntTarget.continentLabel}</strong> ({huntTarget.seasonLabel})
            </p>
          )}
        </div>
      )}

      {/* GAME 4: Stamp Hunt (Map Quests) */}
      {mode === 'stamp-hunt' && (() => {
        const idx = activeHuntIndex;
        const quest = STAMP_HUNT_QUESTS[idx] ?? STAMP_HUNT_QUESTS[0];
        const found = huntFoundIds;
        const unlocked = new Set(unlockedHuntIds);
        return (
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-lg leading-none" aria-hidden="true">{quest.emoji}</span>
                <div className="min-w-0">
                  <p className="font-label text-xs font-bold leading-tight truncate">{quest.title}</p>
                  <p className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {quest.prompt}
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-full border-2 border-light-on-surface bg-sand-gold px-2.5 py-0.5 font-mono text-xs font-bold text-on-sand-gold tabular-nums">
                {found.length}/{quest.goal}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {STAMP_HUNT_QUESTS.map((q, i) => {
                const isActive = i === idx;
                const isDone = unlocked.has(q.id);
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => onSelectHunt?.(i)}
                    className={`inline-flex items-center gap-1 rounded-full border-2 border-light-on-surface px-2.5 py-1 font-label text-[11px] font-bold cursor-pointer ${
                      isActive
                        ? 'bg-sand-gold text-on-sand-gold sticker-shadow-sm'
                        : isDone
                          ? 'bg-light-tertiary-container text-white'
                          : 'bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface'
                    }`}
                  >
                    <span aria-hidden="true">{q.emoji}</span>
                    <span>{q.title}</span>
                    {isDone && <Check className="h-3 w-3" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
            {onStartHunt && (
              <button
                type="button"
                onClick={onStartHunt}
                className="interactive-lift inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-full border-2 border-light-on-surface bg-sand-gold px-4 py-1.5 font-label text-xs font-bold text-on-sand-gold sticker-shadow-sm cursor-pointer"
              >
                <Play className="h-3.5 w-3.5 fill-current shrink-0" aria-hidden="true" />
                <span>Start Hunt on Globe</span>
              </button>
            )}
          </div>
        );
      })()}
    </aside>
  );
};
