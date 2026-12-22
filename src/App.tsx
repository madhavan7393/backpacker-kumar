import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Calendar,
  Compass,
  Dices,
  Download,
  Gamepad2,
  Globe2,
  IdCard,
  Moon,
  Pause,
  Plane,
  Play,
  Square,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  isSoundMuted,
  playBusHonk,
  playClick,
  playCorrect,
  playPinChime,
  playPlaneWhoosh,
  playWrong,
  setSoundMuted,
} from './utils/sound';
import { CHANNEL_META, DESTINATIONS } from './data/expeditions';
import { getCountryGuide, type BudgetTier } from './data/country-guides';
import type {
  AtlasView,
  BiomeId,
  ContinentId,
  DestinationSeries,
  VibeId,
} from './types/atlas';
import { HawaiianBackdrop } from './components/HawaiianBackdrop';
import { InteractiveGlobe } from './components/InteractiveGlobe';
import { IntroSplash } from './components/IntroSplash';
import { MobileHeader } from './components/MobileHeader';
import { MobilePlaylistRail, PlaylistDrawer } from './components/PlaylistDrawer';
import { StampConfettiOverlay, type StampEvent } from './components/StampConfettiOverlay';
import { GamesOverlay, type GameMode } from './components/GamesOverlay';
import { VideoTheaterModal } from './components/VideoTheaterModal';
import { PassportModal } from './components/PassportModal';
import { GlobeFilterBar, type VisaFilter } from './components/GlobeFilterBar';
import { KumarMascot, type MascotMood } from './components/KumarMascot';
import { SouvenirsModal } from './components/SouvenirsModal';
import { SeasonsTimelineView } from './components/SeasonsTimelineView';
import {
  STAMP_HUNT_QUESTS,
  loadUnlockedHuntIds,
  loadVisitedIds,
  saveUnlockedHuntIds,
  saveVisitedIds,
} from './data/stampHunts';
import { ContinentExplorerView } from './components/ContinentExplorerView';

const STORAGE_THEME_KEY = 'bpk_tiki_night_v1';

const LOCAL_GREETINGS: Record<string, string> = {
  '392': 'Konnichiwa',      // Japan
  '410': 'Annyeonghaseyo',  // South Korea
  '156': 'Nǐ hǎo',          // China
  '158': 'Nǐ hǎo',          // Taiwan
  '704': 'Xin chào',        // Vietnam
  '608': 'Kumusta',         // Philippines
  '356': 'Vanakkam',        // India
  '586': 'Assalam-o-Alaikum', // Pakistan
  '004': 'Salam',           // Afghanistan
  '792': 'Merhaba',         // Turkey
  '414': 'Marhaba',         // Kuwait
  '368': 'Marhaba',         // Iraq
  '760': 'Marhaba',         // Syria
  '818': 'Marhaba',         // Egypt
  '860': 'Salom',           // Uzbekistan
  '398': 'Sälem',           // Kazakhstan
  '417': 'Salam',           // Kyrgyzstan
  '762': 'Salom',           // Tajikistan
  '496': 'Sain bainuu',     // Mongolia
  '643': 'Privet',          // Russia
  '688': 'Zdravo',          // Serbia
  '070': 'Zdravo',          // Bosnia
  '499': 'Zdravo',          // Montenegro
  '807': 'Zdravo',          // North Macedonia
  '008': 'Përshëndetje',    // Albania
  '498': 'Salut',           // Moldova
  '076': 'Olá',             // Brazil
  '484': '¡Hola!',          // Mexico
  '170': '¡Hola!',          // Colombia
  '604': '¡Hola!',          // Peru
  '032': '¡Hola!',          // Argentina
  '152': '¡Hola!',          // Chile
  '068': '¡Hola!',          // Bolivia
  '192': '¡Hola!',          // Cuba
  '188': '¡Pura vida!',     // Costa Rica
  '591': '¡Hola!',          // Panama
  '320': '¡Hola!',          // Guatemala
  '340': '¡Hola!',          // Honduras
  '222': '¡Hola!',          // El Salvador
  '558': '¡Hola!',          // Nicaragua
  '214': '¡Hola!',          // Dominican Republic
  '388': 'Wah gwaan',       // Jamaica
  '084': 'Hello',           // Belize
  '328': 'Hello',           // Guyana
  '740': 'Hallo',           // Suriname
  '404': 'Jambo',           // Kenya
  '834': 'Jambo',           // Tanzania
  '800': 'Gyebale ko',      // Uganda
  '646': 'Muraho',          // Rwanda
  '710': 'Sawubona',        // South Africa
  '516': 'Hello',           // Namibia
  '894': 'Muli bwanji',     // Zambia
  '716': 'Mhoro',           // Zimbabwe
  '454': 'Moni',            // Malawi
  '508': 'Olá',             // Mozambique
  '450': 'Salama',          // Madagascar
  '480': 'Bonzour',         // Mauritius
  '036': 'G’day',           // Australia
  '554': 'Kia ora',         // New Zealand
  '242': 'Bula',            // Fiji
  '882': 'Talofa',          // Samoa
  '184': 'Kia orana',       // Cook Islands
  '548': 'Halo',            // Vanuatu
  '598': 'Halo',            // Papua New Guinea
  '090': 'Halo',            // Solomon Islands
};

function getLocalGreeting(countryCode: string, shortName: string): string {
  const code = String(countryCode).padStart(3, '0');
  const hello = LOCAL_GREETINGS[code];
  return hello ? `${hello}! Welcome to ${shortName}!` : `Woohoo! Welcome to ${shortName}!`;
}

export function App() {
  const [activeView, setActiveView] = useState<AtlasView>('globe');
  const [viewDir, setViewDir] = useState<1 | -1>(1);
  const prefersReducedMotion = useReducedMotion();

  const switchView = (next: AtlasView) => {
    const order: Record<AtlasView, number> = { globe: 0, timeline: 1, continents: 2 };
    setViewDir(order[next] >= order[activeView] ? 1 : -1);
    setActiveView(next);
    triggerMascot('walk', 1800);
  };
  const [selectedId, setSelectedId] = useState<string>(() => {
    try {
      const slug = new URLSearchParams(window.location.search).get('country')?.toLowerCase().trim();
      if (slug) {
        const match = DESTINATIONS.find(
          (d) =>
            d.shortName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') === slug ||
            d.id.toLowerCase() === slug
        );
        if (match) return match.id;
      }
    } catch {
      // ignore
    }
    return DESTINATIONS[0]?.id ?? '';
  });
  const [drawerOpen, setDrawerOpen] = useState<boolean>(true);
  const [activeContinent, setActiveContinent] = useState<ContinentId>('all');
  const [seriesOpen, setSeriesOpen] = useState(false);
  const [mobilePlaylistExpanded, setMobilePlaylistExpanded] = useState(false);
  const [showIntro, setShowIntro] = useState(true);
  const bgAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const audio = new Audio('/bg-music.mp3');
    audio.loop = true;
    audio.volume = 0.25;
    bgAudioRef.current = audio;
    return () => {
      audio.pause();
      bgAudioRef.current = null;
    };
  }, []);
  const [activeVibe, setActiveVibe] = useState<VibeId>('all');
  const [activeBudget, setActiveBudget] = useState<'all' | BudgetTier>('all');
  const [activeVisa, setActiveVisa] = useState<VisaFilter>('all');
  const biomeOverride = 'auto' as const;

  const [isNight, setIsNight] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_THEME_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [soundMuted, setSoundMutedState] = useState<boolean>(() => isSoundMuted());

  // Modals
  const [theaterState, setTheaterState] = useState<{
    dest: DestinationSeries;
    index: number;
  } | null>(null);
  const [passportOpen, setPassportOpen] = useState(false);

  useEffect(() => {
    const audio = bgAudioRef.current;
    if (!audio) return;
    if (showIntro || soundMuted || theaterState !== null) {
      audio.pause();
    } else {
      audio.play().catch(() => {
        // Ignore autoplay restrictions if user hasn't interacted yet
      });
    }
  }, [showIntro, soundMuted, theaterState]);
  const [souvenirsOpen, setSouvenirsOpen] = useState(false);
  const [souvenirsTab, setSouvenirsTab] = useState<'postcard' | 'pass'>('postcard');

  // Stamp & Confetti Feedback
  const [stampEvent, setStampEvent] = useState<StampEvent | null>(null);
  const stampTimerRef = useRef<number | null>(null);
  const swipeStartRef = useRef<{ x: number; y: number; ignore: boolean } | null>(null);

  // Interactive Backpacker Kumar Mascot State
  const [mascotMood, setMascotMood] = useState<MascotMood | null>(null);
  const [mascotMsg, setMascotMsg] = useState<{ text: string; key: number }>({
    text: 'Tap me to switch moods!',
    key: 0,
  });
  const mascotTimerRef = useRef<number | null>(null);
  const mascotTapCountRef = useRef(0);

  const sayMascot = (text: string) => {
    setMascotMsg((prev) => ({ text, key: prev.key + 1 }));
  };

  const triggerMascot = (nextMood: MascotMood, durationMs = 2800, text?: string) => {
    if (mascotTimerRef.current) window.clearTimeout(mascotTimerRef.current);
    setMascotMood(nextMood);
    if (text) sayMascot(text);
    mascotTimerRef.current = window.setTimeout(() => {
      setMascotMood(null);
      mascotTimerRef.current = null;
    }, durationMs);
  };

  useEffect(() => {
    return () => {
      if (mascotTimerRef.current) window.clearTimeout(mascotTimerRef.current);
    };
  }, []);

  const handleViewTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    if (activeView === 'globe' || e.touches.length !== 1) {
      swipeStartRef.current = null;
      return;
    }
    const target = e.target as HTMLElement | null;
    const ignore = Boolean(target?.closest('.overflow-x-auto'));
    swipeStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
      ignore,
    };
  };

  const handleViewTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start || start.ignore || activeView === 'globe' || e.changedTouches.length !== 1) {
      return;
    }
    const dx = e.changedTouches[0].clientX - start.x;
    const dy = e.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;

    if (activeView === 'timeline') {
      if (dx > 0) switchView('globe');
      else switchView('continents');
    } else if (activeView === 'continents' && dx > 0) {
      switchView('timeline');
    }
  };

  const triggerStamp = (title: string, subtitle: string) => {
    if (stampTimerRef.current) window.clearTimeout(stampTimerRef.current);
    setStampEvent({ id: Date.now(), title, subtitle });
    stampTimerRef.current = window.setTimeout(() => setStampEvent(null), 2200);
    triggerMascot('stamp', 2200);
  };

  // Games State (Mystery Quiz, Views Battle, 30s Pin Hunt)
  const [gamesOpen, setGamesOpen] = useState(false);
  const [gameMode, setGameMode] = useState<GameMode>('daily');
  const [quizTarget, setQuizTarget] = useState<DestinationSeries>(DESTINATIONS[0]);
  const [quizStatus, setQuizStatus] = useState<'playing' | 'won' | 'wrong' | 'revealed'>('playing');
  const [quizRound, setQuizRound] = useState(1);
  const [quizLastGuess, setQuizLastGuess] = useState<string | null>(null);

  // 30s Pin Hunt state
  const [huntTarget, setHuntTarget] = useState<DestinationSeries>(DESTINATIONS[0]);
  const [huntHits, setHuntHits] = useState(0);
  const [huntTimeLeft, setHuntTimeLeft] = useState(30);
  const [huntFinished, setHuntFinished] = useState(false);

  // Fly Route (Season 1 -> Season 17)
  const chronologicalStops = useMemo(
    () =>
      [...DESTINATIONS]
        .filter((d) => d.seasonNumber > 0)
        .sort((a, b) => a.seasonNumber - b.seasonNumber),
    []
  );
  const [flyActive, setFlyActive] = useState(false);
  const [flyPaused, setFlyPaused] = useState(false);
  const [flySpeed, setFlySpeed] = useState<1 | 2>(1);
  const [flyIndex, setFlyIndex] = useState(0);
  const [flyProgress, setFlyProgress] = useState(0);
  const [flySeasonFilter, setFlySeasonFilter] = useState<number | null>(null);

  const activeTourStops = useMemo(
    () =>
      flySeasonFilter === null
        ? chronologicalStops
        : chronologicalStops.filter((d) => d.seasonNumber === flySeasonFilter),
    [chronologicalStops, flySeasonFilter]
  );

  // Spin Roulette trigger
  const [spinTrigger, setSpinTrigger] = useState(0);

  // Playable Stamp Hunt mini-game state
  const [activeHuntIndex, setActiveHuntIndex] = useState<number>(0);
  const [huntFoundIds, setHuntFoundIds] = useState<string[]>([]);
  const [unlockedHuntIds, setUnlockedHuntIds] = useState<string[]>(() => loadUnlockedHuntIds());
  const [isHunting, setIsHunting] = useState(false);
  const activeHunt = isHunting ? STAMP_HUNT_QUESTS[activeHuntIndex] ?? STAMP_HUNT_QUESTS[0] : null;

  const prevIsNightRef = useRef(isNight);
  useEffect(() => {
    if (!selectedId) return;
    const prev = loadVisitedIds();
    if (!prev.includes(selectedId)) {
      saveVisitedIds([...prev, selectedId]);
    }
  }, [selectedId]);
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isNight);
    try {
      localStorage.setItem(STORAGE_THEME_KEY, isNight ? '1' : '0');
    } catch {
      // ignore
    }
    if (!prevIsNightRef.current && isNight) {
      triggerMascot('sleep', 3500, 'Zzz… night mode vibes!');
    }
    prevIsNightRef.current = isNight;
  }, [isNight]);

  // 30s Pin Hunt countdown timer
  useEffect(() => {
    if (!gamesOpen || gameMode !== 'pin-hunt' || huntFinished) return;
    const timer = window.setInterval(() => {
      setHuntTimeLeft((t) => {
        if (t <= 1) {
          setHuntFinished(true);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [gamesOpen, gameMode, huntFinished]);

  // Fly Route animation loop
  useEffect(() => {
    if (!flyActive || flyPaused || activeTourStops.length < 2) return;
    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      setFlyProgress((prev) => {
        const next = prev + dt * 0.42 * flySpeed;
        if (next >= 1) {
          setFlyIndex((idx) => {
            const nextIdx = idx + 1;
            if (nextIdx >= activeTourStops.length - 1) {
              setFlyActive(false);
              setSelectedId(activeTourStops[activeTourStops.length - 1].id);
              triggerStamp(
                flySeasonFilter !== null ? `Season ${flySeasonFilter} Complete!` : 'World Tour Complete!',
                flySeasonFilter !== null
                  ? `${activeTourStops.length} stops flown`
                  : 'Seasons 1 to 17 Flown'
              );
              triggerMascot('celebrate', 2800);
              return 0;
            }
            setSelectedId(activeTourStops[nextIdx].id);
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
  }, [flyActive, flyPaused, flySpeed, activeTourStops, flySeasonFilter]);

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

  const selectedCountrySlug = selectedDestination?.shortName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  // Keep shareable ?country=<slug> deep link in sync with the active destination
  useEffect(() => {
    if (!selectedCountrySlug || typeof window === 'undefined') return;
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.get('country') !== selectedCountrySlug) {
        url.searchParams.set('country', selectedCountrySlug);
        window.history.replaceState({}, '', url.toString());
      }
    } catch {
      // ignore
    }
  }, [selectedCountrySlug]);

  const pickRandomDest = () => {
    const pool = visibleDestinations.length > 0 ? visibleDestinations : DESTINATIONS;
    return pool[Math.floor(Math.random() * pool.length)] ?? DESTINATIONS[0];
  };

  const startQuizRound = (nextRoundNum = quizRound + 1) => {
    setQuizTarget(pickRandomDest());
    setQuizStatus('playing');
    setQuizLastGuess(null);
    setQuizRound(nextRoundNum);
  };

  const startHuntGame = () => {
    setHuntTarget(pickRandomDest());
    setHuntHits(0);
    setHuntTimeLeft(30);
    setHuntFinished(false);
  };

  const handleOpenGames = () => {
    setFlyActive(false);
    setActiveView('globe');
    if (!gamesOpen) {
      startQuizRound(1);
      startHuntGame();
      setGamesOpen(true);
    } else {
      setGamesOpen(false);
    }
  };

  const handleSelectDestination = (id: string) => {
    const clicked = DESTINATIONS.find((d) => d.id === id);
    if (!clicked) return;

    // Handle active Quiz guess via globe pin
    if (gamesOpen && gameMode === 'quiz' && quizStatus !== 'won' && quizStatus !== 'revealed') {
      if (clicked.countryCode === quizTarget.countryCode || clicked.id === quizTarget.id) {
        playCorrect();
        setQuizStatus('won');
        setSelectedId(quizTarget.id);
        triggerStamp(`Stamped · ${quizTarget.shortName}!`, `${quizTarget.seasonLabel} Match`);
        triggerMascot('celebrate', 2800, `Nailed it! ${quizTarget.shortName}!`);
      } else {
        playWrong();
        setQuizStatus('wrong');
        setQuizLastGuess(clicked.shortName);
        triggerMascot('oops', 2600, `Oops! Not ${clicked.shortName} — try again!`);
      }
      return;
    }

    // Handle active 30s Pin Hunt hit
    if (gamesOpen && gameMode === 'pin-hunt' && !huntFinished) {
      if (clicked.countryCode === huntTarget.countryCode || clicked.id === huntTarget.id) {
        playCorrect();
        const nextHits = huntHits + 1;
        setHuntHits(nextHits);
        setSelectedId(huntTarget.id);
        triggerStamp(`Hit #${nextHits}!`, huntTarget.shortName);
        triggerMascot('celebrate', 2200, `Boom! Hit #${nextHits}!`);
        setHuntTarget(pickRandomDest());
      } else {
        playWrong();
        triggerMascot('oops', 1800, 'Nope! Keep hunting!');
      }
      return;
    }

    // Handle active Stamp Hunt quest tap
    if (activeHunt) {
      if (huntFoundIds.includes(clicked.id)) {
        triggerMascot('think', 1800, `Already stamped ${clicked.shortName}!`);
        setSelectedId(clicked.id);
        setDrawerOpen(true);
        return;
      }
      if (activeHunt.matches(clicked)) {
        playCorrect();
        const nextFound = [...huntFoundIds, clicked.id];
        setHuntFoundIds(nextFound);
        setSelectedId(clicked.id);
        setDrawerOpen(true);
        if (nextFound.length >= activeHunt.goal) {
          if (!unlockedHuntIds.includes(activeHunt.id)) {
            const nextUnlocked = [...unlockedHuntIds, activeHunt.id];
            setUnlockedHuntIds(nextUnlocked);
            saveUnlockedHuntIds(nextUnlocked);
          }
          triggerStamp(`${activeHunt.emoji} ${activeHunt.title} Unlocked!`, `${activeHunt.goal}/${activeHunt.goal} stamped`);
          setHuntFoundIds([]);
          const nextIdx = (activeHuntIndex + 1) % STAMP_HUNT_QUESTS.length;
          const nextQuest = STAMP_HUNT_QUESTS[nextIdx];
          setActiveHuntIndex(nextIdx);
          triggerMascot('celebrate', 2800, `${activeHunt.title} done! Next: ${nextQuest.title}`);
        } else {
          triggerStamp(`${activeHunt.emoji} ${nextFound.length}/${activeHunt.goal}!`, clicked.shortName);
          triggerMascot('celebrate', 2000, `Nice! ${clicked.shortName} counts!`);
        }
      } else {
        playWrong();
        triggerMascot('oops', 2400, `Not ${clicked.shortName} — ${activeHunt.hint}`);
      }
      return;
    }

    playPinChime();
    setSelectedId(id);
    setDrawerOpen(true);
  };

  const handleSpinRoulette = () => {
    playPlaneWhoosh();
    setGamesOpen(false);
    setFlyActive(false);
    setActiveView('globe');
    const pool = visibleDestinations.length > 1 ? visibleDestinations : DESTINATIONS;
    const others = pool.filter((d) => d.id !== selectedId);
    const pick = others[Math.floor(Math.random() * others.length)] ?? pool[0];
    setSpinTrigger((n) => n + 1);
    window.setTimeout(() => {
      if (pick) {
        setSelectedId(pick.id);
        setDrawerOpen(true);
        triggerStamp(`Landed in ${pick.shortName}!`, `${pick.seasonLabel} · ${pick.videos.length} Vlogs`);
        triggerMascot('celebrate', 2800, getLocalGreeting(pick.countryCode, pick.shortName));
      }
    }, 550);
  };

  const handleStartFlyRoute = () => {
    setGamesOpen(false);
    setActiveContinent('all');
    setActiveVibe('all');
    setActiveView('globe');
    if (flyActive) {
      setFlyActive(false);
      return;
    }
    playBusHonk();
    setFlySeasonFilter(null);
    if (chronologicalStops[0]) {
      setSelectedId(chronologicalStops[0].id);
    }
    setDrawerOpen(true);
    setFlyIndex(0);
    setFlyProgress(0);
    setFlyPaused(false);
    setFlyActive(true);
  };

  const currentFlightLeg =
    flyActive && activeTourStops.length > 1
      ? {
          from: activeTourStops[flyIndex],
          to: activeTourStops[Math.min(activeTourStops.length - 1, flyIndex + 1)],
          progress: flyProgress,
        }
      : null;

  return (
    <div className="relative h-[100dvh] w-full flex flex-col overflow-hidden text-light-on-surface dark:text-dark-on-surface">
      <HawaiianBackdrop
        activeBiome={activeBiome}
        countrySlug={selectedCountrySlug}
        useCountryScene={biomeOverride === 'auto'}
        isNight={isNight}
      />
      <StampConfettiOverlay event={stampEvent} />

      {/* Compact Active Stamp Hunt Return Pill (bottom, only while hunting) */}
      <div className="pointer-events-none fixed bottom-[126px] sm:bottom-[92px] inset-x-0 z-40 flex justify-center px-3">
        <AnimatePresence>
          {isHunting && activeHunt && activeView === 'globe' && !gamesOpen && (
            <motion.div
              key="stamp-hunt-pill"
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.94 }}
              animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.94 }}
              transition={{ duration: prefersReducedMotion ? 0.12 : 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border-2 border-light-on-surface bg-sand-gold pl-3.5 pr-1.5 py-1 text-on-sand-gold sticker-shadow"
            >
              <button
                type="button"
                onClick={() => {
                  setIsHunting(false);
                  setGameMode('stamp-hunt');
                  setGamesOpen(true);
                }}
                aria-label={`Open Games menu (${activeHunt.title} ${huntFoundIds.length} of ${activeHunt.goal})`}
                className="inline-flex items-center gap-2 cursor-pointer py-0.5 pr-1 rounded-full transition-transform duration-150 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-light-on-surface"
              >
                <span className="text-base leading-none" aria-hidden="true">{activeHunt.emoji}</span>
                <span className="font-label text-xs font-bold whitespace-nowrap">
                  {activeHunt.title}
                </span>
                <span className="rounded-full bg-white px-2 py-0.5 font-mono text-xs font-bold text-light-on-surface tabular-nums border border-light-on-surface">
                  {huntFoundIds.length}/{activeHunt.goal}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsHunting(false);
                  setDrawerOpen(true);
                }}
                aria-label="Close stamp hunt"
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-on-surface cursor-pointer transition-transform duration-150 active:scale-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-light-on-surface"
              >
                <X className="h-3.5 w-3.5" strokeWidth={2.75} aria-hidden="true" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Root-Level Full-Viewport Globe (z-10, always behind all z-30 UI bars & drawers!) */}
      {activeView === 'globe' && selectedDestination && (
        <InteractiveGlobe
          destinations={DESTINATIONS}
          selectedId={selectedId}
          activeContinent={activeContinent}
          activeVibe={activeVibe}
          activeBudget={activeBudget}
          activeVisa={activeVisa}
          isNight={isNight}
          highlightSelected={drawerOpen}
          drawerOpen={drawerOpen}
          hideLabels={
            gamesOpen &&
            ((gameMode === 'quiz' && quizStatus !== 'won' && quizStatus !== 'revealed') ||
              (gameMode === 'pin-hunt' && !huntFinished))
          }
          spinTrigger={spinTrigger}
          flightLeg={currentFlightLeg}
          onSelectDestination={handleSelectDestination}
        />
      )}

      {/* Click-to-Stamp Boarding Pass Intro */}
      {showIntro && (
        <IntroSplash
          onStart={() => {
            setShowIntro(false);
            if (!soundMuted && bgAudioRef.current) {
              bgAudioRef.current.play().catch(() => {});
            }
          }}
        />
      )}

      {/* Desktop Minimal Top Bar (z-30 always above globe) */}
      <header className="pointer-events-none hidden md:flex shrink-0 relative z-30 px-3 sm:px-6 pt-3 pb-1 items-center justify-between gap-2">
        {/* Top-Left Brand */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveView('globe');
              setSeriesOpen(false);
            }}
            aria-label="Go to Everywhere globe"
            className="interactive-lift flex items-center gap-2 bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low/95 border-2 border-light-on-surface rounded-full p-1 md:pl-1 md:pr-3 md:py-1 sticker-shadow cursor-pointer"
          >
            <img
              src="/logo.webp"
              alt="Backpacker Kumar logo"
              width={36}
              height={36}
              className="w-8 h-8 rounded-full object-cover border-2 border-light-on-surface shrink-0"
            />
            <div className="hidden md:flex flex-col items-start leading-tight">
              <span className="font-title text-xs sm:text-sm font-bold whitespace-nowrap">
                Backpacker Kumar
              </span>
              <span className="font-label text-[10px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                Raw and Real Content
              </span>
            </div>
          </button>
        </div>

        {/* Center 3-Tab Switcher */}
        {!(seriesOpen && activeView !== 'globe') && !mobilePlaylistExpanded && (
        <nav
          aria-label="Primary sections"
          className="pointer-events-auto hidden md:flex items-center gap-1 bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low/95 border-2 border-light-on-surface rounded-full px-1.5 py-1 sticker-shadow"
        >
          {(
            [
              { id: 'globe', label: 'Map', icon: Globe2 },
              { id: 'timeline', label: 'Seasons', icon: Calendar },
              { id: 'continents', label: 'Region', icon: Compass },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = activeView === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveView(id)}
                className={`interactive-lift inline-flex items-center gap-1.5 px-3 py-1 rounded-full border-2 font-label text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors duration-150 ${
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
        )}

        {/* Top-Right Controls: Play Games + Night Mode */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={handleOpenGames}
            className={`interactive-lift inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border-2 border-light-on-surface sticker-shadow font-label text-xs font-bold cursor-pointer ${
              gamesOpen
                ? 'bg-light-secondary text-light-on-secondary'
                : 'bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low'
            }`}
          >
            <Gamepad2 className="w-3.5 h-3.5" />
            <span>Games</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !isSoundMuted();
              setSoundMuted(next);
              setSoundMutedState(next);
              if (!next) playClick();
            }}
            aria-label={soundMuted ? 'Unmute sound effects' : 'Mute sound effects'}
            title={soundMuted ? 'Sound Off' : 'Sound On'}
            className="interactive-lift w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-high border-2 border-light-on-surface sticker-shadow flex items-center justify-center hover:bg-sand-gold hover:text-on-sand-gold cursor-pointer"
          >
            {soundMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => {
              playClick();
              setIsNight((v) => !v);
            }}
            aria-label={isNight ? 'Switch to Day theme' : 'Switch to Night theme'}
            className="interactive-lift w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-high border-2 border-light-on-surface sticker-shadow flex items-center justify-center hover:bg-sand-gold hover:text-on-sand-gold cursor-pointer"
          >
            {isNight ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Mobile Single-Row Header + Menu Drawer */}
      <MobileHeader
        activeView={activeView}
        onSelectView={setActiveView}
        hideTabs={(seriesOpen && activeView !== 'globe') || mobilePlaylistExpanded || flyActive}
        soundMuted={soundMuted}
        onToggleSound={() => {
          const next = !isSoundMuted();
          setSoundMuted(next);
          setSoundMutedState(next);
          if (!next) playClick();
        }}
        isNight={isNight}
        onToggleTheme={() => setIsNight((v) => !v)}
        onOpenGames={() => {
          setGamesOpen((g) => !g);
          setActiveView('globe');
        }}
        onGoHome={() => {
          setActiveView('globe');
          setSeriesOpen(false);
        }}
      />

      {/* Main Content */}
      <main
        onTouchStart={handleViewTouchStart}
        onTouchEnd={handleViewTouchEnd}
        className="pointer-events-none relative z-30 flex-1 min-h-0 px-3 sm:px-6 py-1 flex flex-col overflow-hidden"
      >
        {activeView === 'globe' && selectedDestination && (
          <div className="max-w-7xl w-full h-full mx-auto flex flex-col justify-between min-h-0 relative">
            {/* Active Fly Route HUD (pixel-centered under top nav) */}
            {flyActive && currentFlightLeg && (
              <div className="pointer-events-auto fixed left-1/2 -translate-x-1/2 top-[62px] px-3 py-1 rounded-full bg-sand-gold text-on-sand-gold border-2 border-light-on-surface sticker-shadow-sm flex items-center gap-2 text-xs font-label font-bold z-30">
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

            {/* Floating Side Overlays (Games left, Playlist right) */}
            <div
              className={`flex-1 min-h-0 flex justify-between gap-4 relative ${
                gamesOpen ? 'items-start pt-2 lg:pt-6' : 'items-center'
              }`}
            >
              <div className="pointer-events-auto z-30 w-full max-w-md min-w-0">
                {gamesOpen && (
                  <GamesOverlay
                    open={gamesOpen}
                    mode={gameMode}
                    destinations={DESTINATIONS}
                    quizTarget={quizTarget}
                    quizStatus={quizStatus}
                    quizRound={quizRound}
                    quizLastGuess={quizLastGuess}
                    huntTarget={huntTarget}
                    huntHits={huntHits}
                    huntTimeLeft={huntTimeLeft}
                    huntFinished={huntFinished}
                    onChangeMode={(m) => {
                      setGameMode(m);
                      if (m === 'pin-hunt') startHuntGame();
                    }}
                    onQuizPick={handleSelectDestination}
                    onQuizReveal={() => {
                      setQuizStatus('revealed');
                      setSelectedId(quizTarget.id);
                    }}
                    onQuizNext={() => startQuizRound()}
                    onWatchDestination={(dest) => {
                      setSelectedId(dest.id);
                      setTheaterState({ dest, index: 0 });
                    }}
                    onHuntRestart={startHuntGame}
                    onStamp={triggerStamp}
                    onClose={() => setGamesOpen(false)}
                    activeHuntIndex={activeHuntIndex}
                    huntFoundIds={huntFoundIds}
                    unlockedHuntIds={unlockedHuntIds}
                    onSelectHunt={(i) => {
                      setActiveHuntIndex(i);
                      setHuntFoundIds([]);
                    }}
                    onStartHunt={() => {
                      setHuntFoundIds([]);
                      setDrawerOpen(false);
                      setGamesOpen(false);
                      setIsHunting(true);
                      triggerMascot('think', 2200, STAMP_HUNT_QUESTS[activeHuntIndex]?.prompt ?? 'Spin and hunt!');
                    }}
                  />
                )}
              </div>

              {drawerOpen && (
                <aside className="pointer-events-auto hidden lg:block fixed right-3 sm:right-6 top-1/2 -translate-y-1/2 w-[360px] xl:w-[390px] z-30">
                  <PlaylistDrawer
                    destination={selectedDestination}
                    latestDestinations={DESTINATIONS.slice(0, 5)}
                    isTouring={flyActive}
                    onSelectDestination={(id) => setSelectedId(id)}
                    onOpenEpisode={(dest, index) => setTheaterState({ dest, index })}
                    onToggleGuide={(open) => {
                      if (open) {
                        const dish = getCountryGuide(selectedDestination?.countryCode ?? '')?.mustTryDishes?.[0];
                        triggerMascot('eat', 3800, dish ? `Mmm… ${dish}!` : 'Mmm… local street food!');
                      }
                    }}
                    onClose={() => setDrawerOpen(false)}
                  />
                </aside>
              )}
            </div>

            {/* Mobile Horizontal Card Rail (hidden when Games is open) */}
            {drawerOpen && !gamesOpen && (
              <div className="pointer-events-auto z-30 pb-2">
                <MobilePlaylistRail
                  destination={selectedDestination}
                  onOpenEpisode={(dest, index) => setTheaterState({ dest, index })}
                  onToggleGuide={(open) => {
                    if (open) {
                      const dish = getCountryGuide(selectedDestination?.countryCode ?? '')?.mustTryDishes?.[0];
                      triggerMascot('eat', 3800, dish ? `Mmm… ${dish}!` : 'Mmm… local street food!');
                    }
                  }}
                  onClose={() => {
                    setMobilePlaylistExpanded(false);
                    setDrawerOpen(false);
                  }}
                  onExpandedChange={setMobilePlaylistExpanded}
                />
              </div>
            )}
          </div>
        )}

        <AnimatePresence mode="wait" initial={false}>
          {activeView === 'timeline' && (
            <motion.div
              key="timeline"
              initial={prefersReducedMotion ? false : { opacity: 0, x: viewDir * 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: viewDir * -24 }}
              transition={
                prefersReducedMotion
                  ? { duration: 0.01 }
                  : { duration: 0.22, ease: [0.23, 1, 0.32, 1] }
              }
              className="pointer-events-auto h-full min-h-0"
            >
              <SeasonsTimelineView
              destinations={DESTINATIONS}
              onJumpToGlobe={(id) => {
                setSelectedId(id);
                setDrawerOpen(true);
                setActiveContinent('all');
                setActiveVibe('all');
                setActiveView('globe');
              }}
              onReplaySeason={(seasonNum) => {
                const seasonStops = chronologicalStops.filter((d) => d.seasonNumber === seasonNum);
                if (seasonStops.length < 2) return;
                setActiveContinent('all');
                setActiveVibe('all');
                setFlySeasonFilter(seasonNum);
                setSelectedId(seasonStops[0].id);
                setFlyIndex(0);
                setFlyProgress(0);
                setFlyPaused(false);
                setDrawerOpen(true);
                setActiveView('globe');
                setFlyActive(true);
              }}
              onOpenEpisode={(dest, index) => setTheaterState({ dest, index })}
              onSeriesOpenChange={(open, destId) => {
                setSeriesOpen(open);
                if (destId) setSelectedId(destId);
              }}
            />
            </motion.div>
          )}

          {activeView === 'continents' && (
            <motion.div
              key="continents"
              initial={prefersReducedMotion ? false : { opacity: 0, x: viewDir * 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: viewDir * -24 }}
              transition={
                prefersReducedMotion
                  ? { duration: 0.01 }
                  : { duration: 0.22, ease: [0.23, 1, 0.32, 1] }
              }
              className="pointer-events-auto h-full min-h-0"
            >
              <ContinentExplorerView
              destinations={DESTINATIONS}
              onJumpToGlobe={(id, cont) => {
                setSelectedId(id);
                setDrawerOpen(true);
                setActiveContinent(cont);
                setActiveVibe('all');
                setActiveView('globe');
              }}
              onOpenEpisode={(dest, index) => setTheaterState({ dest, index })}
              onSeriesOpenChange={(open, destId) => {
                setSeriesOpen(open);
                if (destId) setSelectedId(destId);
              }}
            />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Left-Aligned Bottom Floating Dock (z-30 always above globe; hidden in Seasons/Continents and when mobile playlist is full-screen) */}
      {activeView === 'globe' && (
      <footer className={`pointer-events-none shrink-0 relative z-30 px-3 sm:px-6 pb-2.5 pt-1 justify-center lg:justify-start ${mobilePlaylistExpanded ? 'hidden lg:flex' : 'flex'}`}>
        <div className="pointer-events-auto relative inline-flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low/95 border-2 border-light-on-surface rounded-2xl lg:rounded-full px-2.5 sm:px-4 py-1.5 sticker-shadow-lg">
          {(() => {
            const biomeMoodMap: Record<BiomeId, MascotMood> = {
              'alpine-snow': 'cold',
              'tropical-beach': 'beach',
              'desert-oasis': 'desert',
              'rainforest-river': 'rainforest',
              'savannah-coast': 'safari',
            };
            const restingMood: MascotMood = flyActive
              ? 'bus'
              : gamesOpen
                ? 'think'
                : biomeMoodMap[activeBiome] ?? 'idle';
            const effectiveMood = mascotMood ?? restingMood;
            const MOOD_LINES: Record<MascotMood, string> = {
              idle: `${selectedDestination?.shortName ?? 'World'} · ${selectedDestination?.videos.length ?? 0} vlogs!`,
              walk: 'Packing up… next stop!',
              stamp: 'Stamp approved!',
              celebrate: 'Woohoo! What a trip!',
              bus: 'Honk honk! On the road!',
              eat: (() => {
                const dish = getCountryGuide(selectedDestination?.countryCode ?? '')?.mustTryDishes?.[0];
                return dish ? `Mmm… ${dish}!` : 'Mmm… local street food!';
              })(),
              sleep: 'Zzz… night mode vibes!',
              think: 'Hmm… which country is it?',
              oops: 'Oops! Try another pin!',
              cold: 'Brr! Where’s my jacket?',
              beach: `${selectedDestination?.shortName ?? 'Beach'} vibes & coconut water!`,
              desert: 'Phew! Staying hydrated out here!',
              rainforest: 'Rainforest mood — GoPro ready!',
              safari: 'Spotting wildlife in the wild!',
            };
            const displayLine =
              mascotMsg.key > 0 && mascotMood !== null ? mascotMsg.text : MOOD_LINES[effectiveMood];
            return (
              <KumarMascot
                mood={effectiveMood}
                message={displayLine}
                messageKey={mascotMsg.key}
                hidden={showIntro || theaterState !== null}
                onTap={() => {
                  playClick();
                  const cycle: MascotMood[] = [
                    'celebrate',
                    'eat',
                    'beach',
                    'desert',
                    'rainforest',
                    'safari',
                    'cold',
                    'think',
                    'oops',
                    'sleep',
                    'stamp',
                    'walk',
                    'bus',
                    'idle',
                  ];
                  const nextMood = cycle[mascotTapCountRef.current % cycle.length];
                  mascotTapCountRef.current += 1;
                  if (nextMood === 'idle') {
                    if (mascotTimerRef.current) window.clearTimeout(mascotTimerRef.current);
                    setMascotMood(null);
                    sayMascot(`${selectedDestination?.shortName ?? 'World'} — tap to explore!`);
                  } else {
                    triggerMascot(nextMood, nextMood === 'bus' ? 4000 : 3200, MOOD_LINES[nextMood]);
                  }
                }}
              />
            );
          })()}
          <button
            type="button"
            onClick={() => setPassportOpen(true)}
            className="interactive-lift inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface sticker-shadow-sm font-label text-xs sm:text-[13px] font-semibold cursor-pointer"
          >
            <Globe2 className="w-3.5 h-3.5 text-light-tertiary dark:text-dark-tertiary" />
            <span>Countries ({CHANNEL_META.countriesFilmedCount})</span>
          </button>

          <button
            type="button"
            onClick={handleSpinRoulette}
            className="interactive-lift inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-sand-gold text-on-sand-gold border-2 border-light-on-surface sticker-shadow-sm font-label text-xs sm:text-[13px] font-bold cursor-pointer"
          >
            <Dices className="w-3.5 h-3.5" />
            <span>Spin Trip</span>
          </button>

          <button
            type="button"
            onClick={handleStartFlyRoute}
            className={`interactive-lift inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-full border-2 border-light-on-surface sticker-shadow-sm font-label text-xs sm:text-[13px] font-semibold cursor-pointer ${
              flyActive
                ? 'bg-[#c93b2b] text-white'
                : 'bg-light-surface-container-low dark:bg-dark-surface-container-high'
            }`}
          >
            <Plane className="w-3.5 h-3.5" />
            <span>{flyActive ? 'Stop Tour' : 'Fly S1-S17'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSouvenirsTab('postcard');
              setSouvenirsOpen(true);
            }}
            className="interactive-lift inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-full bg-lagoon-sky text-on-lagoon-sky border-2 border-light-on-surface sticker-shadow-sm font-label text-xs sm:text-[13px] font-bold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Postcards</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSouvenirsTab('pass');
              setSouvenirsOpen(true);
            }}
            className="interactive-lift inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border-2 border-light-on-surface sticker-shadow-sm font-label text-[11px] sm:text-xs font-bold cursor-pointer"
          >
            <IdCard className="w-3.5 h-3.5 text-light-primary dark:text-dark-primary" />
            <span>Season Pass</span>
          </button>

          <GlobeFilterBar
            destinations={DESTINATIONS}
            activeBudget={activeBudget}
            activeVisa={activeVisa}
            placement="up"
            onBudgetChange={setActiveBudget}
            onVisaChange={setActiveVisa}
          />
        </div>
      </footer>
      )}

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
          setSouvenirsTab('postcard');
          setSouvenirsOpen(true);
        }}
      />

      <PassportModal
        open={passportOpen}
        destinations={DESTINATIONS}
        countriesFilmedCount={CHANNEL_META.countriesFilmedCount}
        onClose={() => {
          setPassportOpen(false);
          triggerMascot('stamp', 2400);
        }}
        onSelectDestination={(id) => {
          setSelectedId(id);
          setDrawerOpen(true);
          setActiveContinent('all');
          setActiveVibe('all');
          setActiveView('globe');
          setPassportOpen(false);
          if (mascotTimerRef.current) {
            window.clearTimeout(mascotTimerRef.current);
            mascotTimerRef.current = null;
          }
          setMascotMood(null);
        }}
      />

      <SouvenirsModal
        open={souvenirsOpen}
        initialTab={souvenirsTab}
        destinations={DESTINATIONS}
        selectedDestination={selectedDestination}
        onClose={() => {
          setSouvenirsOpen(false);
          triggerMascot('stamp', 2400);
        }}
        onDownloaded={(label) => {
          const lower = label.toLowerCase();
          const title =
            lower.startsWith('could not') || lower.includes('failed')
              ? 'Notice'
              : lower.includes('copied') && !lower.includes('saved')
                ? 'Copied!'
                : 'Saved!';
          triggerStamp(title, label);
        }}
      />
    </div>
  );
}

export default App;
