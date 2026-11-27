'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { addDays, heatmapLevel, type ActivityDay } from '@/lib/activity';

interface ActivityHeatmapProps {
  days: ActivityDay[];
  restDays: string[];
  availableRest: number;
  today: string;
  weekStart: number;
}

const WEEKS = 53;

function parseDay(day: string): Date {
  return new Date(`${day}T00:00:00Z`);
}

function startOfWeek(day: string, weekStart: number): string {
  const delta = (parseDay(day).getUTCDay() - weekStart + 7) % 7;
  return addDays(day, -delta);
}

function shortDate(day: string): string {
  return new Intl.DateTimeFormat('en', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(parseDay(day));
}

export function ActivityHeatmap({
  days,
  restDays,
  availableRest,
  today,
  weekStart,
}: ActivityHeatmapProps) {
  const years = useMemo(() => {
    const values = days.map((row) => Number(row.day.slice(0, 4)));
    values.push(Number(today.slice(0, 4)));
    return [...new Set(values)].sort((a, b) => b - a);
  }, [days, today]);

  const [year, setYear] = useState(years[0] ?? Number(today.slice(0, 4)));
  const [selected, setSelected] = useState(today);
  const cellRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const weeks = useMemo(() => {
    const currentYear = Number(today.slice(0, 4));
    const endDay = year === currentYear ? today : `${year}-12-31`;
    const end = startOfWeek(endDay, weekStart);
    return Array.from({ length: WEEKS }, (_, index) => addDays(end, -(WEEKS - 1 - index) * 7));
  }, [today, year, weekStart]);

  const byDay = useMemo(() => new Map(days.map((row) => [row.day, row])), [days]);
  const restSet = useMemo(() => new Set(restDays), [restDays]);

  const monthLabels = useMemo(() => {
    let previous = -1;
    return weeks.map((week) => {
      const month = parseDay(addDays(week, 6)).getUTCMonth();
      const label = month !== previous
        ? new Intl.DateTimeFormat('en', { month: 'short', timeZone: 'UTC' }).format(parseDay(addDays(week, 6)))
        : '';
      previous = month;
      return label;
    });
  }, [weeks]);

  const weekdayLabels = useMemo(() => {
    const sunday = '2026-11-22';
    return Array.from({ length: 7 }, (_, row) =>
      new Intl.DateTimeFormat('en', { weekday: 'short', timeZone: 'UTC' }).format(
        parseDay(addDays(sunday, (weekStart + row) % 7)),
      ),
    );
  }, [weekStart]);

  useEffect(() => {
    const currentCell = cellRefs.current[today];
    currentCell?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [today, year]);

  const selectedRow = byDay.get(selected);

  function moveFocus(event: React.KeyboardEvent<HTMLButtonElement>, day: string, row: number) {
    const moves: Record<string, string | null> = {
      ArrowUp: row > 0 ? addDays(day, -1) : null,
      ArrowDown: row < 6 ? addDays(day, 1) : null,
      ArrowLeft: addDays(day, -7),
      ArrowRight: addDays(day, 7),
    };
    const target = moves[event.key];
    if (!target) return;
    event.preventDefault();
    cellRefs.current[target]?.focus();
  }

  return (
    <section className="space-y-4 rounded-[var(--radius)] border border-line bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-en-display text-xl font-semibold text-ink">Study activity</h2>
          <p className="text-xs text-ink-muted">
            {availableRest > 0
              ? `${availableRest} earned rest day${availableRest === 1 ? '' : 's'} available.`
              : 'Every six active days earns one rest day.'}
          </p>
        </div>
        <label className="flex items-center gap-2 text-xs text-ink-muted">
          Year
          <select
            value={year}
            onChange={(event) => setYear(Number(event.target.value))}
            className="rounded-lg border border-line bg-bg px-2 py-1 text-ink"
          >
            {years.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex gap-2">
        <div className="grid shrink-0 grid-rows-7 gap-[3px] pt-6 text-[10px] text-ink-muted">
          {weekdayLabels.map((label, row) => (
            <span key={`${label}-${row}`} className="h-[11px] leading-[11px] sm:h-[13px] sm:leading-[13px]">
              {row % 2 === 1 ? label : ''}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1 overflow-x-auto pb-2">
          <div className="min-w-[720px] space-y-1">
            <div className="grid grid-cols-[repeat(53,minmax(0,1fr))] gap-[3px] text-[10px] text-ink-muted">
              {monthLabels.map((label, index) => (
                <span key={`${label}-${index}`}>{label}</span>
              ))}
            </div>
            <div className="grid grid-flow-col grid-rows-7 gap-[3px]">
              {weeks.flatMap((week, weekIndex) =>
                Array.from({ length: 7 }, (_, row) => {
                  const day = addDays(week, row);
                  const isFuture = day > today;
                  const rowData = byDay.get(day);
                  const level = isFuture ? 0 : heatmapLevel(rowData?.points ?? 0);
                  const isRest = restSet.has(day);
                  const label = `${shortDate(day)}: ${rowData?.points ?? 0} points`;
                  return (
                    <button
                      key={day}
                      ref={(node) => {
                        cellRefs.current[day] = node;
                      }}
                      type="button"
                      title={label}
                      aria-label={label}
                      onFocus={() => setSelected(day)}
                      onMouseEnter={() => setSelected(day)}
                      onClick={() => setSelected(day)}
                      onKeyDown={(event) => moveFocus(event, day, row)}
                      className={`relative h-[11px] w-[11px] rounded-[2px] border border-line/40 transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-gold sm:h-[13px] sm:w-[13px] ${
                        selected === day ? 'ring-1 ring-gold' : ''
                      }`}
                      style={{ backgroundColor: `var(--heat-${level})` }}
                    >
                      {isRest && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-0 m-auto h-[3px] w-[3px] rounded-full bg-gold"
                        />
                      )}
                      <span className="sr-only">{`week ${weekIndex + 1}, day ${row + 1}`}</span>
                    </button>
                  );
                }),
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-ink-muted">
        <p aria-live="polite">
          {selectedRow
            ? `${shortDate(selected)}: ${selectedRow.points} points, ${selectedRow.lessons_completed} lesson${
                selectedRow.lessons_completed === 1 ? '' : 's'
              }, ${Math.floor(selectedRow.seconds_watched / 60)} min, ${selectedRow.notes_written} note${
                selectedRow.notes_written === 1 ? '' : 's'
              }`
            : `${shortDate(selected)}: no activity`}
        </p>
        <div className="flex items-center gap-1.5">
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((level) => (
            <span
              key={level}
              aria-hidden="true"
              className="h-[11px] w-[11px] rounded-[2px] border border-line/40 sm:h-[13px] sm:w-[13px]"
              style={{ backgroundColor: `var(--heat-${level})` }}
            />
          ))}
          <span>More</span>
        </div>
      </div>
    </section>
  );
}
