import type { DestinationSeries } from '../types/atlas';

export interface StampHuntQuest {
  id: string;
  title: string;
  prompt: string;
  hint: string;
  goal: number;
  emoji: string;
  matches: (dest: DestinationSeries) => boolean;
}

export const STAMP_HUNT_QUESTS: StampHuntQuest[] = [
  {
    id: 'beach-bum',
    title: 'Beach Hopper',
    prompt: 'Tap 3 beach destinations',
    hint: 'Try island or tropical stops!',
    goal: 3,
    emoji: '🏖️',
    matches: (d) => d.biome === 'tropical-beach' || d.vibes.includes('islands'),
  },
  {
    id: 'arctic-chaser',
    title: 'Cold Chaser',
    prompt: 'Tap 2 cold-weather stops',
    hint: 'Look for snowy or high-latitude stops!',
    goal: 2,
    emoji: '❄️',
    matches: (d) => d.vibes.includes('cold'),
  },
  {
    id: 'culture-seeker',
    title: 'Culture Seeker',
    prompt: 'Tap 3 culture destinations',
    hint: 'Try historic or heritage hubs!',
    goal: 3,
    emoji: '🏛️',
    matches: (d) => d.vibes.includes('culture'),
  },
  {
    id: 'wildlife-tracker',
    title: 'Wildlife Tracker',
    prompt: 'Tap 2 wildlife & safari stops',
    hint: 'Try exploring East or Southern Africa!',
    goal: 2,
    emoji: '🦁',
    matches: (d) => d.continent === 'africa',
  },
  {
    id: 'border-crosser',
    title: 'Border Crosser',
    prompt: 'Tap 2 border & offbeat stops',
    hint: 'Look for offbeat overland destinations!',
    goal: 2,
    emoji: '🛂',
    matches: (d) => d.vibes.includes('borders'),
  },
  {
    id: 'globetrotter',
    title: 'Globetrotter',
    prompt: 'Tap 5 different countries',
    hint: 'Keep exploring the globe!',
    goal: 5,
    emoji: '🌍',
    matches: () => true,
  },
];

const VISITED_KEY = 'bk_visited_destinations_v1';
const UNLOCKED_KEY = 'bk_stamp_hunt_unlocked_v1';

export function loadVisitedIds(): string[] {
  try {
    const raw = window.localStorage.getItem(VISITED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveVisitedIds(ids: string[]): void {
  try {
    window.localStorage.setItem(VISITED_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function loadUnlockedHuntIds(): string[] {
  try {
    const raw = window.localStorage.getItem(UNLOCKED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveUnlockedHuntIds(ids: string[]): void {
  try {
    window.localStorage.setItem(UNLOCKED_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}
