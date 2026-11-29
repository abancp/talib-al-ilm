export type AppRole = 'student' | 'curator' | 'admin';
export type CourseLevel = 'foundation' | 'beginner' | 'intermediate' | 'advanced' | 'specialist';
export type CourseStatus = 'draft' | 'published' | 'archived';
export type CourseFormat = 'sharh' | 'lecture_series' | 'qna' | 'short_course' | 'khutbah_series';
export type NoteVisibility = 'private' | 'link' | 'public';
export type NotePublicState = 'none' | 'requested' | 'published' | 'rejected';
export type BookmarkTarget = 'course' | 'item' | 'note';
export type RequestStatus = 'open' | 'accepted' | 'rejected' | 'resolved';
export type ReportType = 'dead_video' | 'wrong_order' | 'wrong_attribution' | 'other';
export type ScholarRole = 'class_by' | 'explanation_by' | 'author' | 'translator';
export type WeeklyGoalType = 'lessons' | 'minutes' | 'days';
export type ProfileVisibility = 'private' | 'badges_public';

export interface CourseScholar {
  course_id: string;
  scholar_id: string;
  role: ScholarRole;
  position: number;
}

export const SCHOLAR_ROLE_LABELS: Record<ScholarRole, string> = {
  class_by: 'Class by',
  explanation_by: 'Explanation by',
  author: 'Author',
  translator: 'Translated by',
};

export interface Profile {
  id: string;
  display_name: string;
  avatar_url: string | null;
  ui_lang: 'en' | 'ml' | 'ar';
  role: AppRole;
  created_at: string;
  timezone: string;
  week_start: number;
  weekly_goal_type: WeeklyGoalType | null;
  weekly_goal_target: number | null;
  profile_visibility: ProfileVisibility;
}

export interface Subject {
  id: string;
  slug: string;
  name_en: string;
  name_ml: string | null;
  name_ar: string | null;
  description: string | null;
  position: number;
}

export interface Scholar {
  id: string;
  slug: string;
  name_en: string;
  name_ml: string | null;
  name_ar: string | null;
  bio: string | null;
  notes: string | null;
  channel_url: string | null;
}

export interface Book {
  id: string;
  slug: string;
  title_en: string;
  title_ml: string | null;
  title_ar: string | null;
  author: string | null;
  original_language: string;
  subject_id: string | null;
  description: string | null;
  pdf_url?: string | null;
  thumbnail_url?: string | null;
}

export type BookAuthorRole = 'author' | 'translator';

export interface BookAuthorLink {
  book_id: string;
  scholar_id: string;
  role: BookAuthorRole;
  position: number;
}

export interface BookExplanationLink {
  source_book_id: string;
  explanation_book_id: string;
  note: string | null;
  position: number;
}

export interface BookPdf {
  id: string;
  book_id: string;
  language: string;
  label: string | null;
  pdf_url: string;
  position: number;
}

export const BOOK_PDF_LANGUAGES: Array<{ code: string; label: string }> = [
  { code: 'ar', label: 'Arabic' },
  { code: 'ml', label: 'Malayalam' },
  { code: 'en', label: 'English' },
  { code: 'ur', label: 'Urdu' },
  { code: 'other', label: 'Other' },
];

export function formatBookPdfLanguage(code: string): string {
  const normalized = code.trim().toLowerCase();
  const found = BOOK_PDF_LANGUAGES.find((item) => item.code === normalized);
  if (found) return found.label;
  return code.trim() || 'PDF';
}

export interface Tag {
  id: string;
  slug: string;
  label_en: string;
  label_ml: string | null;
  label_ar: string | null;
  description: string | null;
}

export interface Course {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  subject_id: string;
  level: CourseLevel;
  language: 'ml' | 'en' | 'ar';
  format: CourseFormat;
  scholar_id: string | null;
  book_id: string | null;
  youtube_playlist_id: string;
  cover_url: string | null;
  status: CourseStatus;
  item_count: number;
  total_duration_sec: number;
  curator_id: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CourseItem {
  id: string;
  course_id: string;
  position: number;
  youtube_video_id: string;
  title: string;
  duration_sec: number;
  is_available: boolean;
}

export interface ItemProgress {
  user_id: string;
  course_id: string;
  item_id: string;
  last_position_sec: number;
  max_position_sec: number;
  updated_at: string;
}

export interface Track {
  id: string;
  slug: string;
  subject_id: string | null;
  title: string;
  description: string | null;
  cover_url: string | null;
  status: CourseStatus;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface TrackCourse {
  track_id: string;
  course_id: string;
  level: CourseLevel;
  position: number;
}

export interface Enrollment {
  user_id: string;
  course_id: string;
  completed_item_ids: string[];
  last_item_id: string | null;
  last_position_sec: number;
  started_at: string;
  updated_at: string;
  completed_at: string | null;
  target_date: string | null;
  completion_awarded_at: string | null;
}

export interface DailyActivity {
  user_id: string;
  day: string;
  seconds_watched: number;
  lessons_completed: number;
  notes_written: number;
  courses_completed: number;
  last_course_id: string | null;
  points: number;
}

export interface UserBadge {
  user_id: string;
  badge_key: string;
  earned_at: string;
}

export interface PublicBadge {
  key: string;
  earnedAt: string;
}

export interface PublicCompletedCourse {
  title: string;
  slug: string;
  completedAt: string;
}

export interface PublicProfile {
  displayName: string;
  badges: PublicBadge[];
  completedCourses: PublicCompletedCourse[];
}

export interface Note {
  id: string;
  user_id: string;
  course_id: string;
  item_id: string | null;
  timestamp_sec: number | null;
  body_md: string;
  visibility: NoteVisibility;
  share_token: string;
  public_state: NotePublicState;
  public_description: string | null;
  review_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PublicNote {
  id: string;
  course_id: string;
  item_id: string | null;
  timestamp_sec: number | null;
  body_md: string;
  public_description: string | null;
  author_name: string;
  created_at: string;
  course_slug?: string;
  course_title?: string;
}

export interface NoteCollection {
  id: string;
  user_id: string;
  course_id: string;
  title: string;
  description: string;
  state: NotePublicState;
  share_token: string;
  review_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
  note_collection_items?: { note_id: string; position: number }[];
}

export interface PublicNoteCollection {
  id: string;
  course_id: string;
  title: string;
  description: string;
  share_token: string;
  author_name: string;
  note_count: number;
  created_at: string;
  course_slug?: string;
  course_title?: string;
}

export interface SharedNoteCollectionRow {
  collection_id: string;
  title: string;
  description: string;
  author_name: string;
  course_slug: string;
  course_title: string;
  state: NotePublicState;
  note_id: string | null;
  timestamp_sec: number | null;
  body_md: string | null;
  position: number | null;
  created_at: string;
}

export interface Bookmark {
  user_id: string;
  target_type: BookmarkTarget;
  target_id: string;
  created_at: string;
}

export interface Suggestion {
  id: string;
  user_id: string;
  playlist_url: string;
  note: string | null;
  status: RequestStatus;
  created_at: string;
}

export interface ProblemReport {
  id: string;
  user_id: string;
  course_id: string | null;
  item_id: string | null;
  type: ReportType;
  message: string | null;
  status: RequestStatus;
  created_at: string;
}

export const NOTE_PUBLIC_STATE_LABELS: Record<NotePublicState, string> = {
  none: 'Private',
  requested: 'Public requested',
  published: 'Public',
  rejected: 'Not approved',
};

export const BOOKMARK_TARGET_LABELS: Record<BookmarkTarget, string> = {
  course: 'Courses',
  item: 'Lessons',
  note: 'Notes',
};

export const REPORT_TYPE_LABELS: Record<ReportType, string> = {
  dead_video: 'Dead video',
  wrong_order: 'Wrong lesson order',
  wrong_attribution: 'Wrong attribution',
  other: 'Other issue',
};

export const REQUEST_STATUS_LABELS: Record<RequestStatus, string> = {
  open: 'Open',
  accepted: 'Accepted',
  rejected: 'Rejected',
  resolved: 'Resolved',
};

export const LEVEL_LABELS: Record<CourseLevel, string> = {
  foundation: 'Foundation',
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
  specialist: 'Specialist',
};

export const LEVEL_ORDER: CourseLevel[] = [
  'foundation',
  'beginner',
  'intermediate',
  'advanced',
  'specialist',
];

export const LEVEL_RANK: Record<CourseLevel, number> = {
  foundation: 0,
  beginner: 1,
  intermediate: 2,
  advanced: 3,
  specialist: 4,
};

export const FORMAT_LABELS: Record<CourseFormat, string> = {
  sharh: 'Book Explanation (Sharh)',
  lecture_series: 'Lecture Series',
  qna: 'Q & A',
  short_course: 'Short Course',
  khutbah_series: 'Khutbah Series',
};

export const LANGUAGE_LABELS: Record<'en' | 'ml' | 'ar', string> = {
  en: 'English',
  ml: 'Malayalam',
  ar: 'Arabic',
};

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  if (minutes > 0) {
    return `${minutes}m ${seconds.toString().padStart(2, '0')}s`;
  }
  return `${seconds}s`;
}

export function formatTimestamp(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}
