import type { SupabaseClient } from '@supabase/supabase-js';
import { watchProgressPct } from './progress';
import {
  LEVEL_RANK,
  type Course,
  type CourseItem,
  type Enrollment,
  type ItemProgress,
  type Subject,
  type Track,
  type TrackCourse,
} from './types/database';

export interface LearningCourse {
  course: Course;
  enrollment: Enrollment;
  subjectName: string | null;
  completedCount: number;
  progressPct: number;
  lastItemTitle: string | null;
}

export interface LearningCourseOptions {
  status?: 'in_progress' | 'completed';
  limit?: number;
}

/**
 * Loads a user's enrollments together with the course metadata needed by the
 * dashboard and the home "Continue Learning" strip.
 */
export async function getLearningCourses(
  supabase: SupabaseClient,
  userId: string,
  options: LearningCourseOptions = {},
): Promise<LearningCourse[]> {
  let query = supabase.from('enrollments').select('*').eq('user_id', userId);

  if (options.status === 'in_progress') {
    query = query.is('completed_at', null);
  } else if (options.status === 'completed') {
    query = query.not('completed_at', 'is', null);
  }

  const { data: enrollmentData, error } = await query.order('updated_at', { ascending: false });
  if (error) return [];

  const enrollments = (enrollmentData as Enrollment[] | null) ?? [];
  if (enrollments.length === 0) return [];

  const courseIds = [...new Set(enrollments.map((enrollment) => enrollment.course_id))];
  const lastItemIds = [
    ...new Set(
      enrollments
        .map((enrollment) => enrollment.last_item_id)
        .filter((id): id is string => Boolean(id)),
    ),
  ];

  const [coursesRes, subjectsRes, itemsRes, progressRes, durationRes] = await Promise.all([
    supabase.from('courses').select('*').in('id', courseIds),
    supabase.from('subjects').select('id, name_en'),
    lastItemIds.length > 0
      ? supabase.from('course_items').select('id, title').in('id', lastItemIds)
      : Promise.resolve({ data: [] as Pick<CourseItem, 'id' | 'title'>[] }),
    supabase
      .from('item_progress')
      .select('course_id, item_id, max_position_sec')
      .eq('user_id', userId)
      .in('course_id', courseIds),
    supabase.from('course_items').select('id, course_id, duration_sec').in('course_id', courseIds),
  ]);

  const courseMap = new Map(
    ((coursesRes.data as Course[] | null) ?? []).map((course) => [course.id, course]),
  );
  const subjectMap = new Map(
    ((subjectsRes.data as Pick<Subject, 'id' | 'name_en'>[] | null) ?? []).map((subject) => [
      subject.id,
      subject.name_en,
    ]),
  );
  const itemTitleMap = new Map(
    ((itemsRes.data as Pick<CourseItem, 'id' | 'title'>[] | null) ?? []).map((item) => [
      item.id,
      item.title,
    ]),
  );

  const progressByCourse = new Map<string, Pick<ItemProgress, 'item_id' | 'max_position_sec'>[]>();
  for (const row of (progressRes.data as Pick<
    ItemProgress,
    'course_id' | 'item_id' | 'max_position_sec'
  >[] | null) ?? []) {
    const list = progressByCourse.get(row.course_id) ?? [];
    list.push(row);
    progressByCourse.set(row.course_id, list);
  }

  const durationByCourse = new Map<string, Pick<CourseItem, 'id' | 'duration_sec'>[]>();
  for (const row of (durationRes.data as Pick<
    CourseItem,
    'id' | 'course_id' | 'duration_sec'
  >[] | null) ?? []) {
    const list = durationByCourse.get(row.course_id) ?? [];
    list.push(row);
    durationByCourse.set(row.course_id, list);
  }

  const list = enrollments.flatMap((enrollment) => {
    const course = courseMap.get(enrollment.course_id);
    if (!course) return [];

    const completedCount = Math.min(enrollment.completed_item_ids.length, course.item_count);
    const completedPct =
      course.item_count > 0 ? Math.round((completedCount / course.item_count) * 100) : 0;
    const watchedPct = watchProgressPct(
      durationByCourse.get(course.id) ?? [],
      progressByCourse.get(course.id) ?? [],
      enrollment.completed_item_ids,
    );
    const rawPct = Math.max(completedPct, watchedPct);

    return [
      {
        course,
        enrollment,
        subjectName: subjectMap.get(course.subject_id) ?? null,
        completedCount,
        progressPct: Math.max(0, Math.min(100, rawPct)),
        lastItemTitle: enrollment.last_item_id
          ? (itemTitleMap.get(enrollment.last_item_id) ?? null)
          : null,
      },
    ];
  });

  if (options.status === 'completed') {
    list.sort((a, b) =>
      (b.enrollment.completed_at ?? '').localeCompare(a.enrollment.completed_at ?? ''),
    );
  }

  return options.limit ? list.slice(0, options.limit) : list;
}

export function getContinueLearning(
  supabase: SupabaseClient,
  userId: string,
  limit = 3,
): Promise<LearningCourse[]> {
  return getLearningCourses(supabase, userId, { status: 'in_progress', limit });
}

export interface TrackEntry {
  trackCourse: TrackCourse;
  course: Course;
  completed: boolean;
  progressPct: number;
}

/**
 * Returns the ordered ladder for a track, including per-course completion for
 * a signed-in user.
 */
export async function getTrackEntries(
  supabase: SupabaseClient,
  trackId: string,
  userId?: string | null,
  options: { includeUnpublished?: boolean } = {},
): Promise<TrackEntry[]> {
  const { data: trackCourseData, error } = await supabase
    .from('track_courses')
    .select('*')
    .eq('track_id', trackId);

  if (error) return [];

  const trackCourses = (trackCourseData as TrackCourse[] | null) ?? [];
  if (trackCourses.length === 0) return [];

  const courseIds = [...new Set(trackCourses.map((trackCourse) => trackCourse.course_id))];

  let courseQuery = supabase.from('courses').select('*').in('id', courseIds);
  if (!options.includeUnpublished) {
    courseQuery = courseQuery.eq('status', 'published');
  }

  const [coursesRes, enrollmentsRes, progressRes, durationRes] = await Promise.all([
    courseQuery,
    userId
      ? supabase.from('enrollments').select('*').eq('user_id', userId).in('course_id', courseIds)
      : Promise.resolve({ data: [] as Enrollment[] }),
    userId
      ? supabase
          .from('item_progress')
          .select('course_id, item_id, max_position_sec')
          .eq('user_id', userId)
          .in('course_id', courseIds)
      : Promise.resolve({
          data: [] as Pick<ItemProgress, 'course_id' | 'item_id' | 'max_position_sec'>[],
        }),
    supabase.from('course_items').select('id, course_id, duration_sec').in('course_id', courseIds),
  ]);

  const courseMap = new Map(
    ((coursesRes.data as Course[] | null) ?? []).map((course) => [course.id, course]),
  );
  const enrollmentMap = new Map(
    ((enrollmentsRes.data as Enrollment[] | null) ?? []).map((enrollment) => [
      enrollment.course_id,
      enrollment,
    ]),
  );

  const progressByCourse = new Map<string, Pick<ItemProgress, 'item_id' | 'max_position_sec'>[]>();
  for (const row of (progressRes.data as Pick<
    ItemProgress,
    'course_id' | 'item_id' | 'max_position_sec'
  >[] | null) ?? []) {
    const list = progressByCourse.get(row.course_id) ?? [];
    list.push(row);
    progressByCourse.set(row.course_id, list);
  }

  const durationByCourse = new Map<string, Pick<CourseItem, 'id' | 'duration_sec'>[]>();
  for (const row of (durationRes.data as Pick<
    CourseItem,
    'id' | 'course_id' | 'duration_sec'
  >[] | null) ?? []) {
    const list = durationByCourse.get(row.course_id) ?? [];
    list.push(row);
    durationByCourse.set(row.course_id, list);
  }

  return trackCourses
    .filter((trackCourse) => courseMap.has(trackCourse.course_id))
    .map((trackCourse) => {
      const course = courseMap.get(trackCourse.course_id)!;
      const enrollment = enrollmentMap.get(trackCourse.course_id);
      const completedCount = Math.min(enrollment?.completed_item_ids.length ?? 0, course.item_count);
      const completedPct =
        course.item_count > 0 ? Math.round((completedCount / course.item_count) * 100) : 0;
      const watchedPct = watchProgressPct(
        durationByCourse.get(course.id) ?? [],
        progressByCourse.get(course.id) ?? [],
        enrollment?.completed_item_ids ?? [],
      );

      return {
        trackCourse,
        course,
        completed: Boolean(enrollment?.completed_at),
        progressPct: Math.max(completedPct, watchedPct),
      };
    })
    .sort((a, b) => {
      const levelDiff = LEVEL_RANK[a.trackCourse.level] - LEVEL_RANK[b.trackCourse.level];
      return levelDiff !== 0 ? levelDiff : a.trackCourse.position - b.trackCourse.position;
    });
}

export interface TrackSummary {
  track: Track;
  subjectName: string | null;
  courseCount: number;
  completedCount: number;
  progressPct: number;
  nextCourseSlug: string | null;
}

/**
 * Loads published tracks with aggregate progress for the /tracks directory.
 */
export async function getTrackSummaries(
  supabase: SupabaseClient,
  userId?: string | null,
): Promise<TrackSummary[]> {
  const [tracksRes, subjectsRes] = await Promise.all([
    supabase.from('tracks').select('*').eq('status', 'published').order('position'),
    supabase.from('subjects').select('id, name_en'),
  ]);

  const tracks = (tracksRes.data as Track[] | null) ?? [];
  if (tracks.length === 0) return [];

  const trackIds = tracks.map((track) => track.id);
  const { data: trackCourseData } = await supabase
    .from('track_courses')
    .select('*')
    .in('track_id', trackIds);

  const trackCourses = (trackCourseData as TrackCourse[] | null) ?? [];
  const courseIds = [...new Set(trackCourses.map((trackCourse) => trackCourse.course_id))];

  const [coursesRes, enrollmentsRes] = await Promise.all([
    courseIds.length > 0
      ? supabase.from('courses').select('*').in('id', courseIds).eq('status', 'published')
      : Promise.resolve({ data: [] as Course[] }),
    userId && courseIds.length > 0
      ? supabase.from('enrollments').select('*').eq('user_id', userId).in('course_id', courseIds)
      : Promise.resolve({ data: [] as Enrollment[] }),
  ]);

  const courseMap = new Map(
    ((coursesRes.data as Course[] | null) ?? []).map((course) => [course.id, course]),
  );
  const enrollmentMap = new Map(
    ((enrollmentsRes.data as Enrollment[] | null) ?? []).map((enrollment) => [
      enrollment.course_id,
      enrollment,
    ]),
  );
  const subjectMap = new Map(
    ((subjectsRes.data as Pick<Subject, 'id' | 'name_en'>[] | null) ?? []).map((subject) => [
      subject.id,
      subject.name_en,
    ]),
  );

  return tracks.map((track) => {
    const entries = trackCourses
      .filter((trackCourse) => trackCourse.track_id === track.id)
      .filter((trackCourse) => courseMap.has(trackCourse.course_id))
      .sort((a, b) => {
        const levelDiff = LEVEL_RANK[a.level] - LEVEL_RANK[b.level];
        return levelDiff !== 0 ? levelDiff : a.position - b.position;
      });

    const completedCount = entries.filter(
      (entry) => enrollmentMap.get(entry.course_id)?.completed_at,
    ).length;
    const nextEntry = entries.find(
      (entry) => !enrollmentMap.get(entry.course_id)?.completed_at,
    );

    return {
      track,
      subjectName: track.subject_id ? (subjectMap.get(track.subject_id) ?? null) : null,
      courseCount: entries.length,
      completedCount,
      progressPct: entries.length > 0 ? Math.round((completedCount / entries.length) * 100) : 0,
      nextCourseSlug: nextEntry ? (courseMap.get(nextEntry.course_id)?.slug ?? null) : null,
    };
  });
}
