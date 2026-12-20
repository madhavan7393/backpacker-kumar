import syncedData from './youtube-synced.json';
import type {
  BiomeId,
  ChannelMeta,
  ContinentId,
  DestinationSeries,
  VibeId,
} from '../types/atlas';

export const CHANNEL_META: ChannelMeta = syncedData.channel as ChannelMeta;

const BIOME_BY_NAME: Record<string, BiomeId> = {
  'Hawaii Islands (USA)': 'tropical-beach',
  Fiji: 'tropical-beach',
  Samoa: 'tropical-beach',
  'Cook Islands': 'tropical-beach',
  Vanuatu: 'tropical-beach',
  'Solomon Islands': 'tropical-beach',
  Mauritius: 'tropical-beach',
  Cuba: 'tropical-beach',
  Jamaica: 'tropical-beach',
  'Dominican Republic': 'tropical-beach',
  Belize: 'tropical-beach',
  Philippines: 'tropical-beach',

  Brazil: 'rainforest-river',
  Guyana: 'rainforest-river',
  Suriname: 'rainforest-river',
  'Borneo (Malaysia)': 'rainforest-river',
  'Papua New Guinea': 'rainforest-river',
  'Costa Rica': 'rainforest-river',
  Uganda: 'rainforest-river',
  Rwanda: 'rainforest-river',
  Madagascar: 'rainforest-river',
  Vietnam: 'rainforest-river',
  Colombia: 'rainforest-river',

  Kuwait: 'desert-oasis',
  Iraq: 'desert-oasis',
  Syria: 'desert-oasis',
  Namibia: 'desert-oasis',
  Afghanistan: 'desert-oasis',
  Uzbekistan: 'desert-oasis',
  Pakistan: 'desert-oasis',

  Antarctica: 'alpine-snow',
  Mongolia: 'alpine-snow',
  Russia: 'alpine-snow',
  Kazakhstan: 'alpine-snow',
  Kyrgyzstan: 'alpine-snow',
  Tajikistan: 'alpine-snow',
  Peru: 'alpine-snow',
  Bolivia: 'alpine-snow',
  Chile: 'alpine-snow',
};

function inferBiome(shortName: string, playlistTitle: string): BiomeId {
  const lower = playlistTitle.toLowerCase();
  if (lower.includes('spiti') || lower.includes('kashmir')) return 'alpine-snow';
  if (lower.includes('rajasthan')) return 'desert-oasis';
  return BIOME_BY_NAME[shortName] ?? 'savannah-coast';
}

function inferVibes(
  shortName: string,
  playlistTitle: string,
  biome: BiomeId
): Exclude<VibeId, 'all'>[] {
  const vibes = new Set<Exclude<VibeId, 'all'>>();
  const lower = playlistTitle.toLowerCase();

  if (
    biome === 'tropical-beach' ||
    ['Madagascar', 'Japan', 'New Zealand', 'Taiwan'].includes(shortName)
  ) {
    vibes.add('islands');
  }
  if (
    biome === 'alpine-snow' ||
    lower.includes('spiti') ||
    lower.includes('kashmir') ||
    shortName === 'Argentina'
  ) {
    vibes.add('cold');
  }
  if (
    [
      'Syria',
      'Iraq',
      'Afghanistan',
      'Pakistan',
      'Guyana',
      'Suriname',
      'Belize',
      'El Salvador',
      'Honduras',
      'Nicaragua',
      'Guatemala',
      'Bosnia & Herzegovina',
      'Moldova',
      'Papua New Guinea',
    ].includes(shortName)
  ) {
    vibes.add('borders');
  }
  if (
    [
      'Japan',
      'China',
      'South Korea',
      'Taiwan',
      'Turkey',
      'Kuwait',
      'Australia',
      'New Zealand',
      'Brazil',
      'Mexico',
      'India',
      'South Africa',
      'Kenya',
      'Tanzania',
      'Serbia',
      'Albania',
    ].includes(shortName) ||
    vibes.size === 0
  ) {
    vibes.add('culture');
  }

  return [...vibes];
}

function refineRegionalDetails(
  d: Omit<DestinationSeries, 'biome' | 'vibes'>
): Omit<DestinationSeries, 'biome' | 'vibes'> {
  const lower = d.name.toLowerCase();
  if (lower.includes('spiti')) {
    return {
      ...d,
      shortName: 'Spiti Valley, India',
      lat: 32.2461,
      lon: 78.0349,
      stickerLabel: 'Spiti Mountains',
    };
  }
  if (lower.includes('kashmir')) {
    return {
      ...d,
      shortName: 'Kashmir, India',
      lat: 34.0837,
      lon: 74.7973,
      stickerLabel: 'Dal Lake',
    };
  }
  if (lower.includes('rajasthan')) {
    return {
      ...d,
      shortName: 'Rajasthan, India',
      lat: 26.9124,
      lon: 75.7873,
      stickerLabel: 'Jodhpur Forts',
    };
  }
  if (lower.includes('brazil amazon')) {
    return {
      ...d,
      shortName: 'Amazon, Brazil',
      lat: -3.119,
      lon: -60.0217,
      stickerLabel: 'Amazon Jungle',
    };
  }
  if (d.shortName === 'Brazil') {
    return {
      ...d,
      lat: -22.9068,
      lon: -43.1729,
      stickerLabel: 'Rio & Coast',
    };
  }
  return d;
}

export const DESTINATIONS: DestinationSeries[] = (
  syncedData.destinations as Omit<DestinationSeries, 'biome' | 'vibes'>[]
).map((raw) => {
  const d = refineRegionalDetails(raw);
  const biome = inferBiome(d.shortName, d.name);
  const vibes = inferVibes(d.shortName, d.name, biome);
  return {
    ...d,
    seasonLabel: d.seasonNumber > 0 ? `Season ${d.seasonNumber}` : 'Special',
    biome,
    vibes,
  };
});

export const CONTINENT_TABS: { id: ContinentId; label: string }[] = [
  { id: 'all', label: 'All World' },
  { id: 'asia', label: 'Asia & Middle East' },
  { id: 'africa', label: 'Africa' },
  { id: 'oceania', label: 'Pacific & Oceania' },
  { id: 'americas', label: 'Americas' },
  { id: 'europe', label: 'Europe & Eurasia' },
];

export const VIBE_TABS: { id: VibeId; label: string }[] = [
  { id: 'all', label: 'All Vibes' },
  { id: 'islands', label: 'Islands & Beaches' },
  { id: 'cold', label: 'Extreme Cold & Peaks' },
  { id: 'borders', label: 'Borders & Offbeat' },
  { id: 'culture', label: 'Culture & Cities' },
];

export const BIOME_OPTIONS: { id: BiomeId; label: string; image: string }[] = [
  { id: 'tropical-beach', label: 'Tropical Lagoon', image: '/backgrounds/tropical-beach.webp' },
  { id: 'rainforest-river', label: 'Emerald Rainforest', image: '/backgrounds/rainforest-river.webp' },
  { id: 'desert-oasis', label: 'Golden Desert', image: '/backgrounds/desert-oasis.webp' },
  { id: 'alpine-snow', label: 'Alpine & Polar', image: '/backgrounds/alpine-snow.webp' },
  { id: 'savannah-coast', label: 'Savannah & Coast', image: '/backgrounds/savannah-coast.webp' },
];
