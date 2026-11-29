export type BadgeKey =
  | 'first_lesson'
  | 'first_note'
  | 'streak_3'
  | 'streak_7'
  | 'streak_30'
  | 'streak_100'
  | 'hours_10'
  | 'hours_50'
  | 'hours_100'
  | 'first_course'
  | 'courses_5'
  | 'track_level'
  | 'track_complete'
  | 'note_taker_50'
  | 'early_return';

export type BadgeCategory =
  | 'lesson'
  | 'note'
  | 'streak'
  | 'time'
  | 'course'
  | 'track'
  | 'return';

export interface BadgeDefinition {
  key: BadgeKey;
  label: string;
  description: string;
  category: BadgeCategory;
  hint: string;
}

export const BADGES: Record<BadgeKey, BadgeDefinition> = {
  first_lesson: {
    key: 'first_lesson',
    label: 'First lesson',
    description: 'You completed your first lesson.',
    category: 'lesson',
    hint: 'Finish one lesson to begin.',
  },
  first_note: {
    key: 'first_note',
    label: 'First note',
    description: 'You wrote your first study note.',
    category: 'note',
    hint: 'Write a note of at least 20 characters.',
  },
  streak_3: {
    key: 'streak_3',
    label: 'Three-day streak',
    description: 'You studied for three days in a row, with earned rest days counted.',
    category: 'streak',
    hint: 'Study on three active days in a row.',
  },
  streak_7: {
    key: 'streak_7',
    label: 'Seven-day streak',
    description: 'You kept a seven-day learning streak.',
    category: 'streak',
    hint: 'Keep a seven-day chain going.',
  },
  streak_30: {
    key: 'streak_30',
    label: 'Thirty-day streak',
    description: 'A full month of steady learning.',
    category: 'streak',
    hint: 'Reach thirty days of steady learning.',
  },
  streak_100: {
    key: 'streak_100',
    label: 'Hundred-day streak',
    description: 'One hundred days of showing up for your studies.',
    category: 'streak',
    hint: 'Build a hundred-day learning chain.',
  },
  hours_10: {
    key: 'hours_10',
    label: 'Ten hours',
    description: 'You have watched ten hours of lessons.',
    category: 'time',
    hint: 'Watch ten hours of lessons.',
  },
  hours_50: {
    key: 'hours_50',
    label: 'Fifty hours',
    description: 'Fifty hours of learning and counting.',
    category: 'time',
    hint: 'Reach fifty hours of watch time.',
  },
  hours_100: {
    key: 'hours_100',
    label: 'One hundred hours',
    description: 'A hundred hours spent learning.',
    category: 'time',
    hint: 'Reach one hundred hours of watch time.',
  },
  first_course: {
    key: 'first_course',
    label: 'First course',
    description: 'You finished your first course.',
    category: 'course',
    hint: 'Complete a whole course.',
  },
  courses_5: {
    key: 'courses_5',
    label: 'Five courses',
    description: 'You completed five courses.',
    category: 'course',
    hint: 'Complete five courses.',
  },
  track_level: {
    key: 'track_level',
    label: 'Level complete',
    description: 'You finished every course in a track level.',
    category: 'track',
    hint: 'Finish every course in one track level.',
  },
  track_complete: {
    key: 'track_complete',
    label: 'Track complete',
    description: 'You completed a whole learning track.',
    category: 'track',
    hint: 'Complete every course in a track.',
  },
  note_taker_50: {
    key: 'note_taker_50',
    label: 'Note taker',
    description: 'You wrote fifty study notes.',
    category: 'note',
    hint: 'Write fifty study notes.',
  },
  early_return: {
    key: 'early_return',
    label: 'Early return',
    description: 'You returned after a long pause and finished the course.',
    category: 'return',
    hint: 'Return after a pause and finish a course.',
  },
};

export const BADGE_ORDER: BadgeKey[] = [
  'first_lesson',
  'first_note',
  'streak_3',
  'streak_7',
  'streak_30',
  'streak_100',
  'hours_10',
  'hours_50',
  'hours_100',
  'first_course',
  'courses_5',
  'track_level',
  'track_complete',
  'note_taker_50',
  'early_return',
];
