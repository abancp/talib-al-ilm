import { describe, expect, it } from 'vitest';
import {
  computeStreaks,
  heatmapLevel,
  paceMessage,
  pointsForDay,
  weekRange,
  weeklyProgress,
  type ActivityDay,
} from './activity';

function day(day: string, overrides: Partial<ActivityDay> = {}): ActivityDay {
  return {
    day,
    points: 1,
    seconds_watched: 0,
    lessons_completed: 0,
    notes_written: 0,
    ...overrides,
  };
}

describe('pointsForDay', () => {
  it('matches the custom plan examples', () => {
    expect(
      pointsForDay({
        seconds_watched: 20,
        lessons_completed: 0,
        notes_written: 0,
        courses_completed: 0,
      }),
    ).toBe(0);
    expect(
      pointsForDay({
        seconds_watched: 1_200,
        lessons_completed: 0,
        notes_written: 0,
        courses_completed: 0,
      }),
    ).toBe(2);
    expect(
      pointsForDay({
        seconds_watched: 2_100,
        lessons_completed: 1,
        notes_written: 1,
        courses_completed: 0,
      }),
    ).toBe(5);
    expect(
      pointsForDay({
        seconds_watched: 7_200,
        lessons_completed: 2,
        notes_written: 3,
        courses_completed: 0,
      }),
    ).toBe(17);
    expect(
      pointsForDay({
        seconds_watched: 1_800,
        lessons_completed: 1,
        notes_written: 1,
        courses_completed: 1,
      }),
    ).toBe(15);
  });

  it('applies watch and note caps', () => {
    expect(
      pointsForDay({
        seconds_watched: 11_400,
        lessons_completed: 0,
        notes_written: 0,
        courses_completed: 0,
      }),
    ).toBe(18);
    expect(
      pointsForDay({
        seconds_watched: 0,
        lessons_completed: 0,
        notes_written: 8,
        courses_completed: 0,
      }),
    ).toBe(5);
  });
});

describe('heatmapLevel', () => {
  it('uses the specified boundaries', () => {
    expect([0, 1, 2, 3, 5, 6, 9, 10].map(heatmapLevel)).toEqual([0, 1, 1, 2, 2, 3, 3, 4]);
  });
});

describe('computeStreaks with earned rest days', () => {
  it('earns one rest day after six active days', () => {
    const days = Array.from({ length: 6 }, (_, i) => day(`2026-11-${(i + 1).toString().padStart(2, '0')}`));
    const result = computeStreaks(days, '2026-11-08');
    expect(result.current).toBe(7);
    expect(result.restDays).toEqual(['2026-11-07']);
    expect(result.availableRest).toBe(0);
  });

  it('earns two rest days after twelve active days', () => {
    const days = Array.from({ length: 12 }, (_, i) => {
      const date = new Date(Date.UTC(2026, 10, 1 + i)).toISOString().slice(0, 10);
      return day(date);
    });
    const result = computeStreaks(days, '2026-11-15');
    expect(result.current).toBe(14);
    expect(result.restDays).toEqual(['2026-11-13', '2026-11-14']);
  });

  it('breaks on an uncovered miss', () => {
    const days = [
      day('2026-11-01'),
      day('2026-11-02'),
      day('2026-11-04'),
      day('2026-11-05'),
    ];
    expect(computeStreaks(days, '2026-11-05').current).toBe(2);
  });

  it('does not let today break yesterday', () => {
    const days = [day('2026-11-01'), day('2026-11-02'), day('2026-11-03')];
    expect(computeStreaks(days, '2026-11-04').current).toBe(3);
  });

  it('crosses a year boundary', () => {
    const days = [day('2025-12-31'), day('2026-01-01'), day('2026-01-02')];
    expect(computeStreaks(days, '2026-01-02').current).toBe(3);
  });
});

describe('weeklyProgress', () => {
  it('respects the configured week start', () => {
    expect(weekRange('2026-11-27', 0)).toEqual({ start: '2026-11-22', end: '2026-11-28' });
    expect(weekRange('2026-11-27', 1)).toEqual({ start: '2026-11-23', end: '2026-11-29' });
  });

  it('computes each goal type', () => {
    const days = [
      day('2026-11-23', { points: 2, seconds_watched: 1_800, lessons_completed: 2 }),
      day('2026-11-24', { points: 0, seconds_watched: 600, lessons_completed: 0 }),
    ];
    expect(weeklyProgress(days, { type: 'lessons', target: 4 }, 1, '2026-11-27').current).toBe(2);
    expect(weeklyProgress(days, { type: 'minutes', target: 60 }, 1, '2026-11-27').current).toBe(40);
    expect(weeklyProgress(days, { type: 'days', target: 3 }, 1, '2026-11-27').current).toBe(1);
  });
});

describe('paceMessage', () => {
  it('stays gentle', () => {
    expect(paceMessage(12, '2026-12-15', '2026-11-27')).toContain('1 lesson every 2 days');
    expect(paceMessage(12, '2026-11-30', '2026-11-27')).toContain('back on track');
    expect(paceMessage(0, null, '2026-11-27')).toContain('Course complete');
  });
});
