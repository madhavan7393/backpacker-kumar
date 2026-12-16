export type ContinentId = 'all' | 'asia' | 'africa' | 'oceania' | 'americas' | 'europe';

export type VibeId = 'all' | 'islands' | 'cold' | 'borders' | 'culture';

export type BiomeId =
  | 'tropical-beach'
  | 'rainforest-river'
  | 'desert-oasis'
  | 'alpine-snow'
  | 'savannah-coast';

export type AtlasView = 'globe' | 'timeline' | 'continents';

export interface VlogEpisode {
  id: string;
  videoId: string;
  ep: string;
  title: string;
  duration: string;
  views: string;
  publishedAt?: string;
  thumb: string;
  description: string;
  youtubeUrl: string;
}

export interface DestinationSeries {
  id: string;
  countryCode: string;
  name: string;
  shortName: string;
  continent: Exclude<ContinentId, 'all'>;
  continentLabel: string;
  seasonNumber: number;
  seasonLabel: string;
  year: string;
  lat: number;
  lon: number;
  playlistId: string;
  playlistUrl: string;
  stickerLabel: string;
  stickerColor: string;
  description: string;
  episodeCountLabel?: number;
  biome: BiomeId;
  vibes: Exclude<VibeId, 'all'>[];
  videos: VlogEpisode[];
}

export interface ChannelMeta {
  name: string;
  handle: string;
  channelUrl: string;
  playlistsUrl: string;
  subscribersLabel: string;
  countriesFilmedCount: number;
  lastSyncedAt: string;
}
