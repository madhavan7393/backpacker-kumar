/**
 * Zero-API-Key YouTube Playlist Sync for @BackpackerKumar
 *
 * 1. Fetches https://www.youtube.com/@BackpackerKumar/playlists and extracts
 *    all real playlist IDs + titles from ytInitialData.
 * 2. Fetches each playlist's public YouTube Atom RSS feed
 *    (https://www.youtube.com/feeds/videos.xml?playlist_id=...) for video IDs,
 *    titles, descriptions, thumbnails, publish dates, and view counts.
 * 3. Maps each playlist to country coordinates & continent from
 *    src/data/country-geo.json and writes src/data/youtube-synced.json.
 *
 * Usage:
 *   npm run sync:youtube
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const GEO_PATH = path.join(ROOT, 'src/data/country-geo.json');
const OUT_PATH = path.join(ROOT, 'src/data/youtube-synced.json');

const CHANNEL_PLAYLISTS_URL = 'https://www.youtube.com/@BackpackerKumar/playlists';
const HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Accept-Language': 'en-US,en;q=0.9',
};

function extractInitialData(html) {
  const marker = 'var ytInitialData = ';
  const start = html.indexOf(marker);
  if (start === -1) return null;
  const jsonStart = start + marker.length;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = jsonStart; i < html.length; i++) {
    const ch = html[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
    } else {
      if (ch === '"') inString = true;
      else if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) {
          return JSON.parse(html.slice(jsonStart, i + 1));
        }
      }
    }
  }
  return null;
}

function collectNodesByKey(obj, targetKey, results = []) {
  if (!obj || typeof obj !== 'object') return results;
  if (Array.isArray(obj)) {
    for (const item of obj) collectNodesByKey(item, targetKey, results);
    return results;
  }
  if (Object.prototype.hasOwnProperty.call(obj, targetKey)) {
    results.push(obj[targetKey]);
  }
  for (const val of Object.values(obj)) {
    collectNodesByKey(val, targetKey, results);
  }
  return results;
}

function getText(runObj) {
  if (!runObj) return '';
  if (typeof runObj === 'string') return runObj;
  if (runObj.simpleText) return runObj.simpleText;
  if (Array.isArray(runObj.runs)) return runObj.runs.map((r) => r.text).join('');
  return '';
}

function decodeXml(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function formatViews(viewsNum) {
  if (!Number.isFinite(viewsNum) || viewsNum <= 0) return 'YouTube Vlog';
  if (viewsNum >= 1_000_000) return `${(viewsNum / 1_000_000).toFixed(1)}M views`;
  if (viewsNum >= 1_000) return `${Math.round(viewsNum / 1_000)}K views`;
  return `${viewsNum} views`;
}

function matchCountryGeo(title, countries) {
  const lower = title.toLowerCase();
  for (const c of countries) {
    if (c.keywords.some((kw) => lower.includes(kw))) {
      return c;
    }
  }
  return null;
}

function extractSeasonNumber(title) {
  const m = title.match(/sea+son\s*(\d+)/i) || title.match(/\bs(\d+)\b/i);
  return m ? Number(m[1]) : 0;
}

function extractTag(block, tag) {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`);
  const m = block.match(re);
  return m ? decodeXml(m[1].trim()) : '';
}

async function fetchPlaylistFromRss(playlistId) {
  const url = `https://www.youtube.com/feeds/videos.xml?playlist_id=${playlistId}`;
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) return { title: '', videos: [] };
  const xml = await res.text();
  const feedTitleMatch = xml.match(/<feed[\s\S]*?<title>([\s\S]*?)<\/title>/);
  const feedTitle = feedTitleMatch ? decodeXml(feedTitleMatch[1].trim()) : '';

  const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map((m) => m[1]);
  const videos = entries.map((entry, idx) => {
    const videoId = extractTag(entry, 'yt:videoId');
    const title = extractTag(entry, 'title') || `Episode ${idx + 1}`;
    const publishedAt = extractTag(entry, 'published');
    const description = extractTag(entry, 'media:description')
      .split('\n')
      .filter((line) => line.trim() && !line.trim().startsWith('#'))
      .slice(0, 2)
      .join(' ')
      .slice(0, 220);

    const thumbMatch = entry.match(/<media:thumbnail[^>]*url="([^"]+)"/);
    const thumb = thumbMatch ? thumbMatch[1] : `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

    const viewsMatch = entry.match(/<media:statistics[^>]*views="(\d+)"/);
    const views = viewsMatch ? formatViews(Number(viewsMatch[1])) : 'YouTube Vlog';

    const epMatch = title.match(/\bep(?:isode)?\.?\s*(\d+)/i);
    const epNum = epMatch ? epMatch[1].padStart(2, '0') : String(idx + 1).padStart(2, '0');

    return {
      id: `${playlistId}-${videoId}`,
      videoId,
      ep: `EP ${epNum}`,
      title,
      duration: publishedAt ? publishedAt.slice(0, 10) : 'YouTube',
      views,
      publishedAt,
      thumb,
      description: description || `Watch ${title} from Backpacker Kumar's YouTube series.`,
      youtubeUrl: `https://www.youtube.com/watch?v=${videoId}&list=${playlistId}`,
    };
  });

  // Sort episodes chronologically by episode number if available
  videos.sort((a, b) => {
    const na = Number(a.ep.replace(/\D/g, '')) || 0;
    const nb = Number(b.ep.replace(/\D/g, '')) || 0;
    return na - nb;
  });

  return { title: feedTitle, videos };
}

async function main() {
  const geoRaw = await fs.readFile(GEO_PATH, 'utf8');
  const { countries } = JSON.parse(geoRaw);

  console.log(`Fetching playlists from ${CHANNEL_PLAYLISTS_URL} ...`);
  const res = await fetch(CHANNEL_PLAYLISTS_URL, { headers: HEADERS });
  if (!res.ok) throw new Error(`Failed to fetch channel playlists: HTTP ${res.status}`);
  const html = await res.text();
  const initialData = extractInitialData(html);
  if (!initialData) throw new Error('Could not parse ytInitialData from YouTube page.');

  const keyMatch = html.match(/"INNERTUBE_API_KEY":"([^"]+)"/);
  const verMatch = html.match(/"clientVersion":"([^"]+)"/);
  const apiKey = keyMatch?.[1] || '';
  const clientVersion = verMatch?.[1] || '2.20241201.00.00';

  const rawPlaylists = new Map();
  const collectFromPayload = (payload) => {
    const gridPlaylists = collectNodesByKey(payload, 'gridPlaylistRenderer');
    const lockups = collectNodesByKey(payload, 'lockupViewModel');

    for (const p of gridPlaylists) {
      const id = p.playlistId;
      const title = getText(p.title);
      if (id && title && !rawPlaylists.has(id)) {
        rawPlaylists.set(id, {
          playlistId: id,
          title,
          videoCount: Number(getText(p.videoCountShortText || p.videoCountText).replace(/\D/g, '')) || 0,
        });
      }
    }

    for (const l of lockups) {
      if (l.contentType !== 'LOCKUP_CONTENT_TYPE_PLAYLIST') continue;
      const id = l.contentId;
      const title = l.metadata?.lockupMetadataViewModel?.title?.content || '';
      if (id && title && !rawPlaylists.has(id)) {
        rawPlaylists.set(id, {
          playlistId: id,
          title,
          videoCount: 0,
        });
      }
    }
  };

  collectFromPayload(initialData);

  // Follow continuation tokens to load Seasons 1-8 and older playlists
  let currentPayload = initialData;
  const seenTokens = new Set();
  while (apiKey) {
    const continuations = collectNodesByKey(currentPayload, 'continuationCommand');
    const nextToken = continuations.map((c) => c?.token).find((t) => t && !seenTokens.has(t));
    if (!nextToken) break;
    seenTokens.add(nextToken);

    const contRes = await fetch(`https://www.youtube.com/youtubei/v1/browse?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...HEADERS },
      body: JSON.stringify({
        context: { client: { clientName: 'WEB', clientVersion } },
        continuation: nextToken,
      }),
    });
    if (!contRes.ok) break;
    const contJson = await contRes.json();
    collectFromPayload(contJson);
    currentPayload = contJson;
  }

  console.log(`Discovered ${rawPlaylists.size} playlists across all pages. Syncing via YouTube RSS feeds...`);

  const destinations = [];
  for (const pl of rawPlaylists.values()) {
    const rss = await fetchPlaylistFromRss(pl.playlistId);
    const resolvedTitle = rss.title || pl.title;
    const geo = matchCountryGeo(resolvedTitle, countries);

    if (!geo) {
      console.log(`  [skip - unmapped] ${resolvedTitle} (${pl.playlistId})`);
      continue;
    }

    if (rss.videos.length === 0) {
      console.log(`  [skip - empty] ${resolvedTitle} (${pl.playlistId})`);
      continue;
    }

    const seasonNumber = extractSeasonNumber(resolvedTitle);
    const firstYear = rss.videos[0]?.publishedAt?.slice(0, 4) || 'YouTube';

    destinations.push({
      id: `${geo.id}-${pl.playlistId.slice(-5).toLowerCase()}`,
      countryCode: geo.countryCode,
      name: resolvedTitle,
      shortName: geo.shortName,
      continent: geo.continent,
      continentLabel: geo.continentLabel,
      seasonNumber,
      seasonLabel: seasonNumber ? `Season ${seasonNumber}` : 'Travel Series',
      year: firstYear,
      lat: geo.lat,
      lon: geo.lon,
      playlistId: pl.playlistId,
      playlistUrl: `https://www.youtube.com/playlist?list=${pl.playlistId}`,
      stickerLabel: geo.stickerLabel,
      stickerColor: geo.stickerColor,
      description: `${rss.videos.length} latest episodes synced directly from Backpacker Kumar's ${resolvedTitle} playlist.`,
      episodeCountLabel: pl.videoCount || rss.videos.length,
      videos: rss.videos,
    });
    console.log(`  [synced] ${resolvedTitle} -> ${geo.shortName} (${rss.videos.length} episodes)`);
  }

  destinations.sort((a, b) => b.seasonNumber - a.seasonNumber);

  const newCountryCount = new Set(destinations.map((d) => d.countryCode)).size;

  // Safety guard: never overwrite youtube-synced.json with a partial/rate-limited sync
  try {
    const existingRaw = await fs.readFile(OUT_PATH, 'utf8');
    const existing = JSON.parse(existingRaw);
    const prevCount = existing?.channel?.countriesFilmedCount || 0;
    if (prevCount > 10 && newCountryCount < Math.floor(prevCount * 0.8)) {
      console.error(
        `ABORTING write: new sync found only ${newCountryCount} countries vs ${prevCount} previously. Keeping existing ${OUT_PATH}.`
      );
      process.exit(1);
    }
  } catch {
    // No existing file yet — safe to write
  }

  const payload = {
    channel: {
      name: 'Backpacker Kumar',
      handle: '@BackpackerKumar',
      channelUrl: 'https://www.youtube.com/@BackpackerKumar',
      playlistsUrl: CHANNEL_PLAYLISTS_URL,
      subscribersLabel: '1.8M+ Explorers',
      countriesFilmedCount: newCountryCount,
      lastSyncedAt: new Date().toISOString(),
    },
    destinations,
  };

  await fs.writeFile(OUT_PATH, JSON.stringify(payload, null, 2));
  console.log(`Saved ${destinations.length} playlists to ${OUT_PATH}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
