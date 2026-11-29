import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { ensureBookAuthorAttribution } from '@/lib/book-author';
import {
  extractVideoId,
  fetchPlaylistKeyless,
  fetchVideoDurationSeconds,
  fetchVideoMetadata,
  type YouTubeImportedItem,
} from '@/lib/youtube/client';

const manualVideoSchema = z.object({
  urlOrId: z.string().min(5).max(300),
  title: z.string().max(200).optional(),
  durationSec: z.number().int().min(0).optional(),
});

const scholarAssignmentSchema = z.object({
  scholarId: z.string().uuid(),
  role: z.enum(['class_by', 'explanation_by', 'author', 'translator']).default('class_by'),
});

const importSchema = z.object({
  mode: z.enum(['playlist', 'videos']).default('playlist'),
  playlistUrl: z.string().max(300).optional(),
  videos: z.array(manualVideoSchema).optional(),
  title: z.string().max(200).optional(),
  description: z.string().max(4000).optional(),
  subjectId: z.string().uuid(),
  level: z.enum(['foundation', 'beginner', 'intermediate', 'advanced', 'specialist']),
  language: z.enum(['ml', 'en', 'ar']),
  format: z.enum(['sharh', 'lecture_series', 'qna', 'short_course', 'khutbah_series']),
  scholarId: z.string().uuid().nullable().optional(),
  scholars: z.array(scholarAssignmentSchema).optional(),
  bookId: z.string().uuid().nullable().optional(),
  tagIds: z.array(z.string().uuid()).optional(),
  status: z.enum(['draft', 'published']).default('published'),
});

function slugify(text: string, fallback: string): string {
  const base = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${base || fallback}-${suffix}`;
}

export async function POST(request: Request) {
  const current = await getCurrentUser();
  const role = current?.profile?.role;

  if (!current || (role !== 'curator' && role !== 'admin')) {
    return NextResponse.json({ error: 'Forbidden: curator role required.' }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = importSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed.', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const input = parsed.data;

  try {
    let playlistId = `custom-${crypto.randomUUID()}`;
    let defaultTitle = 'Untitled Course';
    let defaultDescription = '';
    let coverUrl: string | null = null;
    let items: YouTubeImportedItem[] = [];

    if (input.mode === 'playlist') {
      if (!input.playlistUrl?.trim()) {
        return NextResponse.json({ error: 'Playlist URL is required.' }, { status: 400 });
      }
      const imported = await fetchPlaylistKeyless(input.playlistUrl);
      playlistId = imported.playlistId;
      defaultTitle = imported.title;
      defaultDescription = imported.description;
      coverUrl = imported.coverUrl;
      items = imported.items;
    } else {
      const entries = input.videos ?? [];
      if (entries.length === 0) {
        return NextResponse.json(
          { error: 'Add at least one YouTube video URL or ID.' },
          { status: 400 },
        );
      }

      const seen = new Set<string>();
      const resolved = await Promise.all(
        entries.map(async (entry) => {
          const videoId = extractVideoId(entry.urlOrId);
          if (!videoId || seen.has(videoId)) return null;
          seen.add(videoId);
          const hasDuration = typeof entry.durationSec === 'number' && entry.durationSec > 0;
          if (entry.title?.trim()) {
            const durationSec = hasDuration
              ? entry.durationSec!
              : await fetchVideoDurationSeconds(videoId);
            return {
              videoId,
              title: entry.title.trim(),
              durationSec,
              thumbnailUrl: null,
            };
          }

          const meta = await fetchVideoMetadata(videoId);
          return {
            videoId,
            title: meta.title,
            durationSec: hasDuration ? entry.durationSec! : meta.durationSec,
            thumbnailUrl: meta.thumbnailUrl,
          };
        }),
      );

      const valid = resolved.filter((r): r is NonNullable<typeof r> => r !== null);
      if (valid.length === 0) {
        return NextResponse.json(
          { error: 'No valid YouTube video URLs or IDs found.' },
          { status: 400 },
        );
      }

      defaultTitle = input.title?.trim() || valid[0].title;
      coverUrl =
        valid[0].thumbnailUrl ?? `https://i.ytimg.com/vi/${valid[0].videoId}/hqdefault.jpg`;
      items = valid.map((v, idx) => ({
        position: idx + 1,
        youtube_video_id: v.videoId,
        title: v.title,
        duration_sec: v.durationSec,
        is_available: true,
      }));
    }

    const supabase = await createClient();
    const courseTitle = (input.title?.trim() || defaultTitle).slice(0, 200);
    const courseDesc = (input.description?.trim() || defaultDescription).slice(0, 4000);
    const slug = slugify(courseTitle, 'course');

    const primaryScholarId = input.scholars?.[0]?.scholarId ?? input.scholarId ?? null;

    const { data: course, error: courseErr } = await supabase
      .from('courses')
      .insert({
        slug,
        title: courseTitle,
        description: courseDesc || null,
        subject_id: input.subjectId,
        level: input.level,
        language: input.language,
        format: input.format,
        scholar_id: primaryScholarId,
        book_id: input.bookId ?? null,
        youtube_playlist_id: playlistId,
        cover_url: coverUrl,
        status: input.status,
        curator_id: current.userId,
        published_at: input.status === 'published' ? new Date().toISOString() : null,
      })
      .select('id, slug')
      .single();

    if (courseErr || !course) {
      return NextResponse.json(
        { error: courseErr?.message ?? 'Failed to create course record.' },
        { status: 400 },
      );
    }

    const itemsPayload = items.map((item) => ({
      course_id: course.id,
      position: item.position,
      youtube_video_id: item.youtube_video_id,
      title: item.title,
      duration_sec: item.duration_sec,
      is_available: item.is_available,
      checked_at: new Date().toISOString(),
    }));

    const { error: itemsErr } = await supabase.from('course_items').insert(itemsPayload);
    if (itemsErr) {
      return NextResponse.json({ error: itemsErr.message }, { status: 400 });
    }

    const scholarList =
      input.scholars && input.scholars.length > 0
        ? input.scholars
        : input.scholarId
          ? [{ scholarId: input.scholarId, role: 'class_by' as const }]
          : [];

    if (scholarList.length > 0) {
      const scholarRows = scholarList.map((s, idx) => ({
        course_id: course.id,
        scholar_id: s.scholarId,
        role: s.role,
        position: idx,
      }));
      await supabase.from('course_scholars').insert(scholarRows);
    }

    await ensureBookAuthorAttribution(supabase, course.id, input.bookId ?? null);

    if (input.tagIds && input.tagIds.length > 0) {
      const tagRows = input.tagIds.map((tagId) => ({
        course_id: course.id,
        tag_id: tagId,
      }));
      await supabase.from('course_tags').insert(tagRows);
    }

    return NextResponse.json({
      id: course.id,
      slug: course.slug,
      itemCount: items.length,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Course creation failed.' },
      { status: 500 },
    );
  }
}
