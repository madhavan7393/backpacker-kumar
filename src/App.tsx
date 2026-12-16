import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Compass,
  Dices,
  Download,
  ExternalLink,
  Globe2,
  HelpCircle,
  Moon,
  Pause,
  Plane,
  Play,
  Square,
  Sun,
} from 'lucide-react';
import {
  BIOME_OPTIONS,
  CHANNEL_META,
  CONTINENT_TABS,
  DESTINATIONS,
  VIBE_TABS,
} from './data/expeditions';
import type {
  AtlasView,
  BiomeId,
  ContinentId,
  DestinationSeries,
  VibeId,
} from './types/atlas';
import { HawaiianBackdrop } from './components/HawaiianBackdrop';
import { InteractiveGlobe } from './components/InteractiveGlobe';
import { MobilePlaylistRail, PlaylistDrawer } from './components/PlaylistDrawer';
import { StickerStage } from './components/StickerStage';
import { StampConfettiOverlay, type StampEvent } from './components/StampConfettiOverlay';
import { GuessCountryCard } from './components/GuessCountryCard';
import { VideoTheaterModal } from './components/VideoTheaterModal';
import { PassportModal } from './components/PassportModal';
import { SouvenirsModal } from './components/SouvenirsModal';
import { SeasonsTimelineView } from './components/SeasonsTimelineView';
import { ContinentExplorerView } from './components/ContinentExplorerView';
import { SelectPill } from './components/SelectPill';

const STORAGE_THEME_KEY = 'bpk_tiki_night_v1';

export function App() {
  const [activeView, setActiveView] = useState<AtlasView>('globe');
  const [selectedId, setSelectedId] = useState<string>(DESTINATIONS[0]?.id ?? '');
  const [activeContinent, setActiveContinent] = useState<ContinentId>('all');
  const [activeVibe, setActiveVibe] = useState<VibeId>('all');
  const [biomeOverride, setBiomeOverride] = useState<'auto' | BiomeId>('auto');
  const [deskStickersVisible, setDeskStickersVisible] = useState(true);

  const [isNight, setIsNight] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_THEME_KEY) === '1';
    } catch {
      return false;
    }
  });

  // Modals
  const [theaterState, setTheaterState] = useState<{
    dest: DestinationSeries;
    index: number;
  } | null>(null);
  const [passportOpen, setPassportOpen] = useState(false);
  const [souvenirsOpen, setSouvenirsOpen] = useState(false);

  // Stamp & Confetti Feedback
  const [stampEvent, setStampEvent] = useState<StampEvent | null>(null);
  const stampTimerRef = useRef<number | null>(null);

  const triggerStamp = (title: string, subtitle: string) => {
    if (stampTimerRef.current) window.clearTimeout(stampTimerRef.current);
    setStampEvent({ id: Date.now(), title, subtitle });
    stampTimerRef.current = window.setTimeout(() => setStampEvent(null), 2300);
  };

  // Challenge 1: Guess the Country
  const [guessActive, setGuessActive] = useState(false);
  const [guessTarget, setGuessTarget] = useState<DestinationSeries>(DESTINATIONS[0]);
  const [guessStatus, setGuessStatus] = useState<'playing' | 'won' | 'wrong'>('playing');
  const [lastGuessedName, setLastGuessedName] = useState<string | null>(null);
  const [guessHintShown, setGuessHintShown] = useState(false);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);

  // Challenge 2: Fly Route (Season 1 -> Season 17)
  const chronologicalStops = useMemo(() => {
    return [...DESTINATIONS]
      .filter((d) => d.seasonNumber > 0)
      .sort((a, b) => a.seasonNumber - b.seasonNumber);
  }, []);
  const [flyActive, setFlyActive] = useState(false);
  const [flyPaused, setFlyPaused] = useState(false);
  const [flySpeed, setFlySpeed] = useState<1 | 2>(1);
  const [flyIndex, setFlyIndex] = useState(0);
  const [flyProgress, setFlyProgress] = useState(0);

  // Challenge 3: Spin Roulette
  const [spinTrigger, setSpinTrigger] = useState(0);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isNight);
    try {
      localStorage.setItem(STORAGE_THEME_KEY, isNight ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }, [isNight]);

  // Animate Fly Route seaplane leg-by-leg
  useEffect(() => {
    if (!flyActive || flyPaused || chronologicalStops.length < 2) return;
    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      setFlyProgress((prev) => {
        const next = prev + dt * 0.65 * flySpeed;
        if (next >= 1) {
          setFlyIndex((idx) => {
            const nextIdx = idx + 1;
            if (nextIdx >= chronologicalStops.length - 1) {
              setFlyActive(false);
              setSelectedId(chronologicalStops[chronologicalStops.length - 1].id);
              triggerStamp('World Tour Complete!', 'Seasons 1 to 17 Flown');
              return 0;
            }
            setSelectedId(chronologicalStops[nextIdx].id);
            return nextIdx;
          });
          return 0;
        }
        return next;
      });
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [flyActive, flyPaused, flySpeed, chronologicalStops]);

  const visibleDestinations = useMemo(
    () =>
      DESTINATIONS.filter((d) => {
        const matchCont = activeContinent === 'all' || d.continent === activeContinent;
        const matchVibe = activeVibe === 'all' || d.vibes.includes(activeVibe);
        return matchCont && matchVibe;
      }),
    [activeContinent, activeVibe]
  );

  const selectedDestination =
    DESTINATIONS.find((d) => d.id === selectedId) ?? DESTINATIONS[0];

  const activeBiome: BiomeId =
    biomeOverride === 'auto' ? selectedDestination?.biome ?? 'tropical-beach' : biomeOverride;

  const totalVideos = useMemo(
    () => DESTINATIONS.reduce((sum, d) => sum + d.videos.length, 0),
    []
  );

  const startGuessRound = () => {
    const pool = visibleDestinations.length > 0 ? visibleDestinations : DESTINATIONS;
    const pick = pool[Math.floor(Math.random() * pool.length)] ?? DESTINATIONS[0];
    setGuessTarget(pick);
    setGuessStatus('playing');
    setLastGuessedName(null);
    setGuessHintShown(false);
    setFlyActive(false);
    setGuessActive(true);
    setActiveView('globe');
  };

  const handleSelectDestination = (id: string) => {
    if (guessActive && guessStatus !== 'won') {
      const clicked = DESTINATIONS.find((d) => d.id === id);
      if (!clicked) return;
      if (clicked.countryCode === guessTarget.countryCode || clicked.id === guessTarget.id) {
        const nextStreak = streak + 1;
        setStreak(nextStreak);
        setBestStreak((b) => Math.max(b, nextStreak));
        setGuessStatus('won');
        setSelectedId(guessTarget.id);
        triggerStamp(`Stamped · ${guessTarget.shortName}!`, `${guessTarget.seasonLabel} Match`);
      } else {
        setStreak(0);
        setGuessStatus('wrong');
        setLastGuessedName(clicked.shortName);
      }
      return;
    }
    setSelectedId(id);
  };

  const handleContinentSelect = (continent: ContinentId) => {
    setActiveContinent(continent);
    const first = DESTINATIONS.find(
      (d) =>
        (continent === 'all' || d.continent === continent) &&
        (activeVibe === 'all' || d.vibes.includes(activeVibe))
    );
    if (first) setSelectedId(first.id);
  };

  const handleVibeSelect = (vibe: VibeId) => {
    setActiveVibe(vibe);
    const first = DESTINATIONS.find(
      (d) =>
        (activeContinent === 'all' || d.continent === activeContinent) &&
        (vibe === 'all' || d.vibes.includes(vibe))
    );
    if (first) setSelectedId(first.id);
  };

  const handleSpinRoulette = () => {
    setGuessActive(false);
    setFlyActive(false);
    setActiveView('globe');
    const pool = visibleDestinations.length > 1 ? visibleDestinations : DESTINATIONS;
    const others = pool.filter((d) => d.id !== selectedId);
    const pick = others[Math.floor(Math.random() * others.length)] ?? pool[0];
    setSpinTrigger((n) => n + 1);
    window.setTimeout(() => {
      if (pick) {
        setSelectedId(pick.id);
        triggerStamp(`Landed in ${pick.shortName}!`, `${pick.seasonLabel} · ${pick.videos.length} Vlogs`);
      }
    }, 550);
  };

  const handleStartFlyRoute = () => {
    setGuessActive(false);
    setActiveContinent('all');
    setActiveVibe('all');
    setActiveView('globe');
    if (flyActive) {
      setFlyActive(false);
      return;
    }
    setFlyIndex(0);
    setFlyProgress(0);
    setFlyPaused(false);
    setFlyActive(true);
  };

  const handlePrevStop = () => {
    const list = visibleDestinations.length > 0 ? visibleDestinations : DESTINATIONS;
    const idx = list.findIndex((d) => d.id === selectedId);
    const prev = list[(idx - 1 + list.length) % list.length];
    if (prev) setSelectedId(prev.id);
  };

  const handleNextStop = () => {
    const list = visibleDestinations.length > 0 ? visibleDestinations : DESTINATIONS;
    const idx = list.findIndex((d) => d.id === selectedId);
    const next = list[(idx + 1) % list.length];
    if (next) setSelectedId(next.id);
  };

  const selectedIndexInVisible = Math.max(
    0,
    visibleDestinations.findIndex((d) => d.id === selectedId)
  );

  const currentFlightLeg =
    flyActive && chronologicalStops.length > 1
      ? {
          from: chronologicalStops[flyIndex],
          to: chronologicalStops[Math.min(chronologicalStops.length - 1, flyIndex + 1)],
          progress: flyProgress,
        }
      : null;

  return (
    <div className="relative h-[100dvh] w-full flex flex-col overflow-hidden text-light-on-surface dark:text-dark-on-surface">
      <HawaiianBackdrop activeBiome={activeBiome} isNight={isNight} />
      <StampConfettiOverlay event={stampEvent} />

      {/* Top Fixed Header */}
      <header className="shrink-0 relative z-20 px-3 sm:px-6 pt-2.5 sm:pt-3.5 pb-1.5 flex flex-wrap items-center justify-between gap-2">
        {/* Brand Identity Pill */}
        <div className="flex items-center gap-2 bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low/95 border-2 border-light-on-surface rounded-full pl-1 pr-3.5 py-1 sticker-shadow">
          <img
            src="/logo.jpg"
            alt="Backpacker Kumar logo"
            width={38}
            height={38}
            className="w-9 h-9 rounded-full object-cover border-2 border-light-on-surface shrink-0"
          />
          <div className="flex flex-col leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="font-title text-xs sm:text-sm font-bold">
                Backpacker Kumar
              </span>
              <span className="hidden sm:inline-block px-2 py-0.5 rounded-full bg-light-secondary text-light-on-secondary border border-light-on-surface font-label text-[10px] font-bold uppercase tracking-wide">
                World Map
              </span>
            </div>
            <span className="font-label text-[10px] sm:text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {CHANNEL_META.countriesFilmedCount} Countries · {DESTINATIONS.length} Playlists · {totalVideos} Vlogs
            </span>
          </div>
        </div>

        {/* 3-Tab View Switcher */}
        <nav
          aria-label="Primary sections"
          className="order-3 lg:order-2 w-full lg:w-auto flex items-center justify-center gap-1.5 bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low/95 border-2 border-light-on-surface rounded-full px-1.5 py-1 sticker-shadow"
        >
          {(
            [
              { id: 'globe', label: '3D Globe', icon: Globe2 },
              { id: 'timeline', label: 'Seasons', icon: Calendar },
              { id: 'continents', label: 'Continents', icon: Compass },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = activeView === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveView(id)}
                className={`flex-1 lg:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-full border-2 font-label text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors duration-150 ${
                  active
                    ? 'bg-light-primary text-light-on-primary border-light-on-surface'
                    : 'bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border-transparent hover:border-light-on-surface'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Controls: Biome Scene Switcher + Passport + Tiki Night */}
        <div className="order-2 lg:order-3 flex items-center gap-1.5 sm:gap-2">
          <SelectPill
            aria-label="Background climate scene"
            wrapperClassName="hidden sm:inline-flex"
            className="sticker-shadow"
            value={biomeOverride}
            onChange={(e) => setBiomeOverride(e.target.value as 'auto' | BiomeId)}
          >
            <option value="auto">Climate: Auto</option>
            {BIOME_OPTIONS.map((b) => (
              <option key={b.id} value={b.id}>
                {b.label}
              </option>
            ))}
          </SelectPill>

          <button
            type="button"
            onClick={() => setPassportOpen(true)}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-light-tertiary text-light-on-tertiary border-2 border-light-on-surface sticker-shadow hover:-translate-y-0.5 transition-transform duration-150 cursor-pointer"
            title="World Countries Passport"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="font-label text-xs font-bold tabular-nums">
              {CHANNEL_META.countriesFilmedCount}/195
            </span>
          </button>

          <button
            type="button"
            onClick={() => setIsNight((v) => !v)}
            aria-label={isNight ? 'Switch to Day theme' : 'Switch to Night theme'}
            title={isNight ? 'Day Mode' : 'Tiki Night Mode'}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-high border-2 border-light-on-surface sticker-shadow flex items-center justify-center hover:bg-sand-gold hover:text-on-sand-gold cursor-pointer"
          >
            {isNight ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Viewport-Locked Content */}
      <main className="relative z-10 flex-1 min-h-0 px-3 sm:px-6 py-1.5 sm:py-2 flex flex-col overflow-hidden">
        {activeView === 'globe' && selectedDestination && (
          <div className="max-w-7xl w-full h-full mx-auto flex flex-col justify-between gap-2 min-h-0">
            {/* Single-Line Scrollable Filter Strip (Continents + Vibes) */}
            <div className="shrink-0 flex items-center gap-1.5 overflow-x-auto atlas-scroll pb-0.5">
              {CONTINENT_TABS.map((tab) => {
                const active = activeContinent === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleContinentSelect(tab.id)}
                    className={`shrink-0 px-2.5 py-1 rounded-full border-2 border-light-on-surface font-label text-[11px] sm:text-xs font-semibold cursor-pointer transition-colors duration-150 ${
                      active
                        ? 'bg-light-on-surface text-light-surface-container-lowest'
                        : 'bg-light-surface-container-lowest/90 dark:bg-dark-surface-container-low/90 text-light-on-surface dark:text-dark-on-surface hover:bg-lagoon-sky hover:text-on-lagoon-sky'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}

              <span className="shrink-0 w-0.5 h-4 bg-light-on-surface/30 mx-1" />

              {VIBE_TABS.map((vibe) => {
                const active = activeVibe === vibe.id;
                return (
                  <button
                    key={vibe.id}
                    type="button"
                    onClick={() => handleVibeSelect(vibe.id)}
                    className={`shrink-0 px-2.5 py-1 rounded-full border-2 border-light-on-surface font-label text-[11px] sm:text-xs font-semibold cursor-pointer transition-colors duration-150 ${
                      active
                        ? 'bg-sand-gold text-on-sand-gold'
                        : 'bg-light-surface-container-lowest/90 dark:bg-dark-surface-container-low/90 text-light-on-surface dark:text-dark-on-surface hover:bg-sand-gold/50'
                    }`}
                  >
                    {vibe.label}
                  </button>
                );
              })}
            </div>

            {/* 3-Column Stage on Desktop, Zero-Scroll Stack on Mobile */}
            <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 items-center gap-3 lg:gap-4">
              {/* Left Column (Desktop): Active Card OR Guess Quiz + Draggable Sticker Tray */}
              <aside className="hidden lg:flex lg:col-span-3 flex-col gap-3">
                {guessActive ? (
                  <GuessCountryCard
                    target={guessTarget}
                    streak={streak}
                    bestStreak={bestStreak}
                    status={guessStatus}
                    lastGuessedName={lastGuessedName}
                    hintShown={guessHintShown}
                    onShowHint={() => setGuessHintShown(true)}
                    onSkip={startGuessRound}
                    onNextRound={startGuessRound}
                    onWatchEpisode={() => setTheaterState({ dest: guessTarget, index: 0 })}
                    onClose={() => setGuessActive(false)}
                  />
                ) : (
                  <article className="p-4 rounded-xl bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low/95 border-2 border-light-on-surface sticker-shadow-lg flex flex-col gap-3">
                    <header className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="inline-flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-light-secondary" />
                          <span className="font-label text-[11px] font-bold text-light-secondary dark:text-dark-secondary uppercase tracking-wider">
                            {selectedDestination.seasonLabel}
                          </span>
                        </div>
                        <h1 className="font-headline text-3xl leading-tight mt-0.5 truncate">
                          {selectedDestination.shortName}
                        </h1>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-lagoon-sky text-on-lagoon-sky border-2 border-light-on-surface font-label text-[11px] font-bold shrink-0">
                        {selectedDestination.videos.length} vlogs
                      </span>
                    </header>

                    <div className="flex items-center justify-between text-xs font-label bg-light-surface-container-low dark:bg-dark-surface-container-high px-3 py-2 rounded-lg border-2 border-light-outline-variant dark:border-dark-outline-variant">
                      <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Stop {selectedIndexInVisible + 1} / {visibleDestinations.length}
                      </span>
                      <span className="font-semibold text-light-primary dark:text-dark-primary truncate max-w-[140px]">
                        {selectedDestination.stickerLabel}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handlePrevStop}
                        aria-label="Previous country playlist"
                        className="w-9 h-9 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-high border-2 border-light-on-surface sticker-shadow-sm flex items-center justify-center hover:bg-sand-gold hover:text-on-sand-gold shrink-0 cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>

                      <div className="flex-1 flex items-center justify-center gap-1.5 overflow-hidden">
                        {visibleDestinations.slice(0, 7).map((d) => (
                          <button
                            key={d.id}
                            type="button"
                            aria-label={`Jump to ${d.shortName}`}
                            onClick={() => setSelectedId(d.id)}
                            className={`w-3 h-3 rounded-full border-2 border-light-on-surface cursor-pointer transition-transform duration-150 ${
                              d.id === selectedId
                                ? 'bg-light-secondary scale-125'
                                : 'bg-light-surface-container-high hover:bg-sand-gold'
                            }`}
                          />
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={handleNextStop}
                        aria-label="Next country playlist"
                        className="w-9 h-9 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-high border-2 border-light-on-surface sticker-shadow-sm flex items-center justify-center hover:bg-sand-gold hover:text-on-sand-gold shrink-0 cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </article>
                )}

                <StickerStage
                  visible={deskStickersVisible}
                  onToggleVisible={() => setDeskStickersVisible((v) => !v)}
                  onStickerClick={() => triggerStamp('Aloha Sticker!', 'Drag stickers anywhere on desk')}
                />
              </aside>

              {/* Center Column: Globe + 3 Playful Activity Controls */}
              <div className="lg:col-span-5 flex flex-col items-center justify-center min-h-0">
                {/* Mobile Floating Guess Card (only when Challenge 1 is active on mobile) */}
                {guessActive && (
                  <div className="lg:hidden w-full mb-1.5">
                    <GuessCountryCard
                      target={guessTarget}
                      streak={streak}
                      bestStreak={bestStreak}
                      status={guessStatus}
                      lastGuessedName={lastGuessedName}
                      hintShown={guessHintShown}
                      onShowHint={() => setGuessHintShown(true)}
                      onSkip={startGuessRound}
                      onNextRound={startGuessRound}
                      onWatchEpisode={() => setTheaterState({ dest: guessTarget, index: 0 })}
                      onClose={() => setGuessActive(false)}
                    />
                  </div>
                )}

                {/* Active Fly Route HUD */}
                {flyActive && currentFlightLeg && (
                  <div className="mb-1.5 px-3 py-1 rounded-full bg-sand-gold text-on-sand-gold border-2 border-light-on-surface sticker-shadow-sm flex items-center gap-2 text-xs font-label font-bold">
                    <Plane className="w-3.5 h-3.5" />
                    <span className="truncate max-w-[180px] sm:max-w-none">
                      {currentFlightLeg.from.seasonLabel}: {currentFlightLeg.from.shortName} →{' '}
                      {currentFlightLeg.to.shortName}
                    </span>
                    <button
                      type="button"
                      onClick={() => setFlyPaused((p) => !p)}
                      aria-label={flyPaused ? 'Resume flight' : 'Pause flight'}
                      className="p-0.5 rounded bg-white border border-light-on-surface cursor-pointer"
                    >
                      {flyPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setFlySpeed((s) => (s === 1 ? 2 : 1))}
                      className="px-1.5 rounded bg-white border border-light-on-surface text-[10px] cursor-pointer"
                    >
                      {flySpeed}x
                    </button>
                    <button
                      type="button"
                      onClick={() => setFlyActive(false)}
                      aria-label="Stop flight"
                      className="p-0.5 rounded bg-light-secondary text-white border border-light-on-surface cursor-pointer"
                    >
                      <Square className="w-3 h-3" />
                    </button>
                  </div>
                )}

                <InteractiveGlobe
                  destinations={DESTINATIONS}
                  selectedId={selectedId}
                  activeContinent={activeContinent}
                  activeVibe={activeVibe}
                  isNight={isNight}
                  guessMode={guessActive && guessStatus !== 'won'}
                  spinTrigger={spinTrigger}
                  flightLeg={currentFlightLeg}
                  onSelectDestination={handleSelectDestination}
                />

                {/* Playful Challenges Action Bar */}
                <div className="mt-1.5 flex items-center justify-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => (guessActive ? setGuessActive(false) : startGuessRound())}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border-2 border-light-on-surface sticker-shadow-sm font-label text-[11px] sm:text-xs font-semibold cursor-pointer ${
                      guessActive
                        ? 'bg-light-secondary text-light-on-secondary'
                        : 'bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-high hover:bg-sand-gold hover:text-on-sand-gold'
                    }`}
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    <span>{guessActive ? 'Exit Quiz' : 'Guess Country'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleStartFlyRoute}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border-2 border-light-on-surface sticker-shadow-sm font-label text-[11px] sm:text-xs font-semibold cursor-pointer ${
                      flyActive
                        ? 'bg-light-tertiary text-light-on-tertiary'
                        : 'bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-high hover:bg-lagoon-sky hover:text-on-lagoon-sky'
                    }`}
                  >
                    <Plane className="w-3.5 h-3.5" />
                    <span>{flyActive ? 'Stop Tour' : 'Fly S1 to S17'}</span>
                  </button>
                </div>
              </div>

              {/* Right Column (Desktop): Playlist Drawer */}
              <aside className="hidden lg:block lg:col-span-4">
                <PlaylistDrawer
                  destination={selectedDestination}
                  onOpenEpisode={(dest, index) => setTheaterState({ dest, index })}
                />
              </aside>
            </div>

            {/* Mobile Bottom-Pinned Horizontal Card Rail (Zero Page Scroll!) */}
            <MobilePlaylistRail
              destination={selectedDestination}
              onOpenEpisode={(dest, index) => setTheaterState({ dest, index })}
            />
          </div>
        )}

        {activeView === 'timeline' && (
          <SeasonsTimelineView
            destinations={DESTINATIONS}
            onJumpToGlobe={(id) => {
              setSelectedId(id);
              setActiveContinent('all');
              setActiveVibe('all');
              setActiveView('globe');
            }}
            onOpenEpisode={(dest, index) => setTheaterState({ dest, index })}
          />
        )}

        {activeView === 'continents' && (
          <ContinentExplorerView
            destinations={DESTINATIONS}
            onJumpToGlobe={(id, cont) => {
              setSelectedId(id);
              setActiveContinent(cont);
              setActiveVibe('all');
              setActiveView('globe');
            }}
            onOpenEpisode={(dest, index) => setTheaterState({ dest, index })}
          />
        )}
      </main>

      {/* Bottom Fixed Dock */}
      <footer className="shrink-0 relative z-20 px-3 sm:px-6 pb-2.5 pt-1 flex justify-center">
        <div className="inline-flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low/95 border-2 border-light-on-surface rounded-full px-2.5 sm:px-4 py-1.5 sticker-shadow-lg">
          <button
            type="button"
            onClick={() => setPassportOpen(true)}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-transparent hover:border-light-on-surface font-label text-[11px] sm:text-xs font-semibold cursor-pointer"
          >
            <Globe2 className="w-3.5 h-3.5 text-light-tertiary dark:text-dark-tertiary" />
            <span>Countries ({CHANNEL_META.countriesFilmedCount})</span>
          </button>

          <button
            type="button"
            onClick={handleSpinRoulette}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sand-gold text-on-sand-gold border-2 border-light-on-surface sticker-shadow-sm font-label text-[11px] sm:text-xs font-bold hover:-translate-y-0.5 transition-transform duration-150 cursor-pointer"
          >
            <Dices className="w-3.5 h-3.5" />
            <span>Spin Random Trip</span>
          </button>

          <button
            type="button"
            onClick={() => setSouvenirsOpen(true)}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-lagoon-sky text-on-lagoon-sky border-2 border-light-on-surface sticker-shadow-sm font-label text-[11px] sm:text-xs font-bold hover:-translate-y-0.5 transition-transform duration-150 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Free Postcards &amp; Stickers</span>
          </button>

          <a
            href={CHANNEL_META.playlistsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-transparent hover:border-light-on-surface font-label text-xs font-semibold"
          >
            <span>YouTube</span>
            <ExternalLink className="w-3.5 h-3.5 text-light-secondary dark:text-dark-secondary" />
          </a>
        </div>
      </footer>

      {/* Modals */}
      <VideoTheaterModal
        destination={theaterState?.dest ?? null}
        episodeIndex={theaterState?.index ?? 0}
        onClose={() => setTheaterState(null)}
        onChangeIndex={(newIdx) =>
          setTheaterState((prev) => (prev ? { ...prev, index: newIdx } : null))
        }
        onOpenPostcard={(destId) => {
          setSelectedId(destId);
          setSouvenirsOpen(true);
        }}
      />

      <PassportModal
        open={passportOpen}
        destinations={DESTINATIONS}
        countriesFilmedCount={CHANNEL_META.countriesFilmedCount}
        onClose={() => setPassportOpen(false)}
        onSelectDestination={(id) => {
          setSelectedId(id);
          setActiveContinent('all');
          setActiveVibe('all');
          setActiveView('globe');
        }}
      />

      <SouvenirsModal
        open={souvenirsOpen}
        destinations={DESTINATIONS}
        selectedDestination={selectedDestination}
        onClose={() => setSouvenirsOpen(false)}
        onDownloaded={(label) => triggerStamp('Saved!', label)}
      />
    </div>
  );
}

export default App;
