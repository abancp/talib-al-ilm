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

export interface BadgeDefinition {
  key: BadgeKey;
  label: string;
  description: string;
}

export const BADGES: Record<BadgeKey, BadgeDefinition> = {
  first_lesson: {
    key: 'first_lesson',
    label: 'First lesson',
    description: 'You completed your first lesson.',
  },
  first_note: {
    key: 'first_note',
    label: 'First note',
    description: 'You wrote your first study note.',
  },
  streak_3: {
    key: 'streak_3',
    label: 'Three-day streak',
    description: 'You studied for three days in a row, with earned rest days counted.',
  },
  streak_7: {
    key: 'streak_7',
    label: 'Seven-day streak',
    description: 'You kept a seven-day learning streak.',
  },
  streak_30: {
    key: 'streak_30',
    label: 'Thirty-day streak',
    description: 'A full month of steady learning.',
  },
  streak_100: {
    key: 'streak_100',
    label: 'Hundred-day streak',
    description: 'One hundred days of showing up for your studies.',
  },
  hours_10: {
    key: 'hours_10',
    label: 'Ten hours',
    description: 'You have watched ten hours of lessons.',
  },
  hours_50: {
    key: 'hours_50',
    label: 'Fifty hours',
    description: 'Fifty hours of learning and counting.',
  },
  hours_100: {
    key: 'hours_100',
    label: 'One hundred hours',
    description: 'A hundred hours spent learning.',
  },
  first_course: {
    key: 'first_course',
    label: 'First course',
    description: 'You finished your first course.',
  },
  courses_5: {
    key: 'courses_5',
    label: 'Five courses',
    description: 'You completed five courses.',
  },
  track_level: {
    key: 'track_level',
    label: 'Level complete',
    description: 'You finished every course in a track level.',
  },
  track_complete: {
    key: 'track_complete',
    label: 'Track complete',
    description: 'You completed a whole learning track.',
  },
  note_taker_50: {
    key: 'note_taker_50',
    label: 'Note taker',
    description: 'You wrote fifty study notes.',
  },
  early_return: {
    key: 'early_return',
    label: 'Early return',
    description: 'You returned after a long pause and finished the course.',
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
