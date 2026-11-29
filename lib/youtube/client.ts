export interface YouTubeImportedItem {
  position: number;
  youtube_video_id: string;
  title: string;
  duration_sec: number;
  is_available: boolean;
}

export interface YouTubePlaylistImport {
  playlistId: string;
  title: string;
  description: string;
  coverUrl: string | null;
  items: YouTubeImportedItem[];
}

export function extractVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  try {
    const url = new URL(trimmed);
    const v = url.searchParams.get('v');
    if (v && /^[A-Za-z0-9_-]{11}$/.test(v)) return v;

    if (url.hostname === 'youtu.be') {
      const seg = url.pathname.replace(/^\//, '').split('/')[0];
      if (seg && /^[A-Za-z0-9_-]{11}$/.test(seg)) return seg;
    }

    const match = url.pathname.match(/\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})/);
    if (match) return match[1];
  } catch {
    return null;
  }

  return null;
}

export function extractPlaylistId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (/^[A-Za-z0-9_-]{10,}$/.test(trimmed) && !trimmed.includes('/')) {
    return trimmed;
  }

  try {
    const url = new URL(trimmed);
    const listParam = url.searchParams.get('list');
    if (listParam && /^[A-Za-z0-9_-]{10,}$/.test(listParam)) {
      return listParam;
    }
  } catch {
    return null;
  }

  return null;
}

function parseIsoDurationSeconds(iso: string): number {
  const match = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i);
  if (!match) return 0;
  const hours = Number(match[1] ?? 0);
  const minutes = Number(match[2] ?? 0);
  const seconds = Number(match[3] ?? 0);
  return hours * 3600 + minutes * 60 + seconds;
}

export async function fetchVideoDurationSeconds(videoId: string): Promise<number> {
  try {
    const res = await fetch(`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
      headers: {
        'User-Agent':
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });
    if (!res.ok) return 0;
    const html = await res.text();

    const lengthMatch = html.match(/"lengthSeconds"\s*:\s*"(\d+)"/);
    if (lengthMatch) {
      const parsed = Number(lengthMatch[1]);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }

    const approxMatch = html.match(/"approxDurationMs"\s*:\s*"(\d+)"/);
    if (approxMatch) {
      const ms = Number(approxMatch[1]);
      if (Number.isFinite(ms) && ms > 0) return Math.round(ms / 1000);
    }

    const metaMatch = html.match(/itemprop=["']duration["'][^>]*content=["']([^"']+)["']/i);
    if (metaMatch) {
      return parseIsoDurationSeconds(metaMatch[1]);
    }

    return 0;
  } catch {
    return 0;
  }
}

export async function fetchVideoMetadata(
  videoId: string,
): Promise<{ title: string; thumbnailUrl: string | null; durationSec: number }> {
  const [oembed, durationSec] = await Promise.all([
    fetchVideoOEmbed(videoId),
    fetchVideoDurationSeconds(videoId),
  ]);
  return {
    title: oembed.title,
    thumbnailUrl: oembed.thumbnailUrl,
    durationSec,
  };
}

export async function fetchVideoOEmbed(
  videoId: string,
): Promise<{ title: string; thumbnailUrl: string | null }> {
  try {
    const res = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}&format=json`,
      { cache: 'no-store' },
    );
    if (!res.ok) {
      return { title: `Lesson (${videoId})`, thumbnailUrl: null };
    }
    const data = (await res.json()) as { title?: string; thumbnail_url?: string };
    return {
      title: data.title?.trim() || `Lesson (${videoId})`,
      thumbnailUrl: data.thumbnail_url ?? null,
    };
  } catch {
    return { title: `Lesson (${videoId})`, thumbnailUrl: null };
  }
}

function durationTextToSeconds(text: string): number {
  const parts = text
    .trim()
    .split(':')
    .map((part) => Number(part));
  if (parts.length === 0 || parts.some((part) => !Number.isFinite(part))) return 0;
  return parts.reduce((total, part) => total * 60 + part, 0);
}

function findBadgeText(node: unknown): string | null {
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findBadgeText(item);
      if (found) return found;
    }
    return null;
  }

  const record = node as Record<string, unknown>;
  const badge = record.thumbnailBadgeViewModel as { text?: string } | undefined;
  if (badge?.text?.trim()) return badge.text.trim();

  for (const value of Object.values(record)) {
    const found = findBadgeText(value);
    if (found) return found;
  }
  return null;
}

function collectPlaylistVideos(
  node: unknown,
  out: Array<{ videoId: string; title: string; durationSec: number }>,
  seen: Set<string>,
) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node) collectPlaylistVideos(item, out, seen);
    return;
  }

  const record = node as Record<string, unknown>;

  const renderer = record.playlistVideoRenderer as Record<string, unknown> | undefined;
  if (renderer && typeof renderer.videoId === 'string') {
    const videoId = renderer.videoId;
    if (!seen.has(videoId)) {
      seen.add(videoId);
      const titleObj = renderer.title as {
        runs?: Array<{ text?: string }>;
        simpleText?: string;
      } | undefined;
      const title =
        titleObj?.runs?.map((r) => r.text ?? '').join('').trim() ||
        titleObj?.simpleText?.trim() ||
        `Lesson (${videoId})`;
      const durationSec = Number(renderer.lengthSeconds ?? 0) || 0;
      out.push({ videoId, title, durationSec });
    }
  }

  // Current YouTube playlists use lockupViewModel instead of playlistVideoRenderer.
  const lockup = record.lockupViewModel as Record<string, unknown> | undefined;
  if (
    lockup &&
    typeof lockup.contentId === 'string' &&
    /^[A-Za-z0-9_-]{11}$/.test(lockup.contentId) &&
    lockup.contentType === 'LOCKUP_CONTENT_TYPE_VIDEO'
  ) {
    const videoId = lockup.contentId;
    if (!seen.has(videoId)) {
      seen.add(videoId);
      const metadata = lockup.metadata as {
        lockupMetadataViewModel?: { title?: { content?: string } };
      } | undefined;
      const title =
        metadata?.lockupMetadataViewModel?.title?.content?.trim() || `Lesson (${videoId})`;
      const badgeText = findBadgeText(lockup.contentImage);
      const durationSec = badgeText ? durationTextToSeconds(badgeText) : 0;
      out.push({ videoId, title, durationSec });
    }
  }

  for (const val of Object.values(record)) {
    if (val && typeof val === 'object') {
      collectPlaylistVideos(val, out, seen);
    }
  }
}

export async function fetchPlaylistKeyless(
  playlistUrlOrId: string,
): Promise<YouTubePlaylistImport> {
  const playlistId = extractPlaylistId(playlistUrlOrId);
  if (!playlistId) {
    throw new Error('Invalid YouTube playlist URL or ID.');
  }

  const res = await fetch(
    `https://www.youtube.com/playlist?list=${encodeURIComponent(playlistId)}`,
    {
      headers: {
        'Accept-Language': 'en-US,en;q=0.9',
        'User-Agent':
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      },
      cache: 'no-store',
    },
  );

  if (!res.ok) {
    throw new Error(`Could not load YouTube playlist page (${res.status}). Try pasting video URLs directly.`);
  }

  const html = await res.text();
  const dataMatch = html.match(/var ytInitialData\s*=\s*(\{[\s\S]*?\});\s*<\/script>/);
  if (!dataMatch) {
    throw new Error('Could not parse playlist data from YouTube. Try pasting video URLs directly.');
  }

  const ytData = JSON.parse(dataMatch[1]) as {
    metadata?: {
      playlistMetadataRenderer?: {
        title?: string;
        description?: string;
      };
    };
  };

  const collected: Array<{ videoId: string; title: string; durationSec: number }> = [];
  collectPlaylistVideos(ytData, collected, new Set());

  if (collected.length === 0) {
    throw new Error('No public videos found in this playlist. Try pasting video URLs directly.');
  }

  const meta = ytData.metadata?.playlistMetadataRenderer;
  const firstId = collected[0].videoId;

  return {
    playlistId,
    title: meta?.title?.trim() || 'Untitled Course',
    description: meta?.description?.trim() || '',
    coverUrl: `https://i.ytimg.com/vi/${firstId}/hqdefault.jpg`,
    items: collected.map((v, idx) => ({
      position: idx + 1,
      youtube_video_id: v.videoId,
      title: v.title,
      duration_sec: v.durationSec,
      is_available: true,
    })),
  };
}
