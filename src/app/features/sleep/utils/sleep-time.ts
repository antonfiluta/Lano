import {
  SleepAverages,
  SleepEntry,
  SleepRow,
  SleepSegment,
} from '@features/sleep/models/sleep.models';
import { toLocalDateString } from '@shared/utils/date.utils';

const MINUTE = 60_000;
export const DAY_MINUTES = 1440;
const DAY_MS = DAY_MINUTES * MINUTE;
export const ROW_START_HOUR = 12; // every row starts at noon

const pad = (value: number): string => String(value).padStart(2, '0');

export const startOfDay = (date: Date): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

// The row of a day runs from 12:00 of that day to 12:00 of the next day
export const rowStart = (day: Date): Date =>
  new Date(day.getFullYear(), day.getMonth(), day.getDate(), ROW_START_HOUR);

// The day (row) that contains a moment
export const rowDayOf = (moment: Date): Date =>
  startOfDay(new Date(moment.getTime() - ROW_START_HOUR * 60 * MINUTE));

export const formatTime = (date: Date): string =>
  `${pad(date.getHours())}:${pad(date.getMinutes())}`;

export function formatDuration(minutes: number): string {
  const total = Math.round(minutes);
  return `${Math.floor(total / 60)}h ${pad(total % 60)}m`;
}

// minutes from the row start (noon) -> 'HH:MM' on the clock
export function clockFromRowMinutes(minutes: number): string {
  const total =
    (((Math.round(minutes) + ROW_START_HOUR * 60) % DAY_MINUTES) +
      DAY_MINUTES) %
    DAY_MINUTES;
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

// 'HH:MM' on the clock -> minutes from the row start (noon)
export function rowMinutesFromClock(clock: string): number {
  const [hours, minutes] = clock.split(':').map(Number);
  return (
    (((hours * 60 + minutes - ROW_START_HOUR * 60) % DAY_MINUTES) +
      DAY_MINUTES) %
    DAY_MINUTES
  );
}

function describeEntry(entry: SleepEntry): string {
  const minutes = (entry.end.getTime() - entry.start.getTime()) / MINUTE;
  const parts = [
    entry.kind === 'night' ? 'Night' : 'Day sleep',
    `${formatTime(entry.start)} → ${formatTime(entry.end)}`,
    formatDuration(minutes),
    '★'.repeat(entry.quality),
  ];
  if (entry.note) parts.push(entry.note);
  return parts.join(' · ');
}

// One row for every day of the month
export function buildRows(
  entries: SleepEntry[],
  month: Date,
  now: Date,
): SleepRow[] {
  const daysInMonth = new Date(
    month.getFullYear(),
    month.getMonth() + 1,
    0,
  ).getDate();
  const nowMs = now.getTime();

  return Array.from({ length: daysInMonth }, (_, index) => {
    const day = new Date(month.getFullYear(), month.getMonth(), index + 1);
    const start = rowStart(day).getTime();
    const end = start + DAY_MS;

    const segments: SleepSegment[] = [];
    for (const entry of entries) {
      const from = Math.max(entry.start.getTime(), start);
      const to = Math.min(entry.end.getTime(), end);
      if (to <= from) continue;

      segments.push({
        id: entry.id,
        kind: entry.kind,
        leftPct: ((from - start) / DAY_MS) * 100,
        widthPct: ((to - from) / DAY_MS) * 100,
        title: describeEntry(entry),
      });
    }

    const isToday = nowMs >= start && nowMs < end;
    return {
      key: toLocalDateString(day),
      day: day.getDate(),
      weekday: day.toLocaleDateString('en-US', { weekday: 'short' }),
      isWeekend: day.getDay() === 0 || day.getDay() === 6,
      isToday,
      nowPct: isToday ? ((nowMs - start) / DAY_MS) * 100 : null,
      segments,
    };
  });
}

// Averages of the sleeps that START between fromHour and toHour (the range may wrap over midnight)
export function computeAverages(
  entries: SleepEntry[],
  month: Date,
  fromHour: number,
  toHour: number,
): SleepAverages | null {
  const from = fromHour * 60;
  const to = toHour * 60;
  const inRange = (minuteOfDay: number): boolean => {
    if (from === to) return true;
    return from < to
      ? minuteOfDay >= from && minuteOfDay <= to
      : minuteOfDay >= from || minuteOfDay <= to;
  };

  let count = 0;
  let bedtime = 0;
  let wake = 0;
  let duration = 0;

  for (const entry of entries) {
    const day = rowDayOf(entry.start);
    if (
      day.getFullYear() !== month.getFullYear() ||
      day.getMonth() !== month.getMonth()
    )
      continue;
    if (!inRange(entry.start.getHours() * 60 + entry.start.getMinutes()))
      continue;

    const base = rowStart(day).getTime();
    bedtime += (entry.start.getTime() - base) / MINUTE;
    wake += (entry.end.getTime() - base) / MINUTE;
    duration += (entry.end.getTime() - entry.start.getTime()) / MINUTE;
    count++;
  }

  return count === 0
    ? null
    : {
        bedtime: bedtime / count,
        wake: wake / count,
        duration: duration / count,
        count,
      };
}
