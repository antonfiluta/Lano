import {
  Hobby,
  HobbyLog,
  HobbyPeriod,
  HobbyTerm,
} from '@features/habits/models/hobby.models';
import {
  addDays,
  formatShortDate,
  toLocalDateString,
} from '@shared/utils/date.utils';

export const GRID_COLUMNS = 16;
export const ROW_OPTIONS = [3, 4, 5, 6, 7];

// The goal must fit into this part of the grid, so the goal line is always inside it
const GOAL_FILL_LIMIT = 0.85;
const CELL_STEPS = [0.25, 0.5, 1, 2, 3, 4, 6, 8, 12, 24, 48, 96];
const DAY_MS = 86_400_000;

export function getPeriod(
  term: HobbyTerm,
  offset: number,
  today: Date,
): HobbyPeriod {
  let start: Date;
  let end: Date;
  let label: string;

  switch (term) {
    case 'week': {
      start = addDays(today, -((today.getDay() + 6) % 7) + offset * 7); // Monday
      end = addDays(start, 6);
      label = `${formatShortDate(toLocalDateString(start))} – ${formatShortDate(toLocalDateString(end))}`;
      break;
    }
    case 'month': {
      start = new Date(today.getFullYear(), today.getMonth() + offset, 1);
      end = new Date(start.getFullYear(), start.getMonth() + 1, 0);
      label = start.toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      });
      break;
    }
    case 'quarter': {
      start = new Date(
        today.getFullYear(),
        Math.floor(today.getMonth() / 3) * 3 + offset * 3,
        1,
      );
      end = new Date(start.getFullYear(), start.getMonth() + 3, 0);
      label = `Q${Math.floor(start.getMonth() / 3) + 1} ${start.getFullYear()}`;
      break;
    }
  }

  const days = Math.round((end.getTime() - start.getTime()) / DAY_MS) + 1;
  const passed = Math.floor((today.getTime() - start.getTime()) / DAY_MS) + 1;
  const elapsed =
    offset < 0 ? 1 : offset > 0 ? 0 : Math.min(1, Math.max(0, passed / days));

  return {
    term,
    start: toLocalDateString(start),
    end: toLocalDateString(end),
    label,
    days,
    elapsed,
  };
}

// ISO dates ('YYYY-MM-DD') compare correctly as text
export function sumHours(logs: HobbyLog[], period: HobbyPeriod): number {
  let total = 0;
  for (const log of logs) {
    if (log.date >= period.start && log.date <= period.end) total += log.hours;
  }
  return total;
}

export function goalForPeriod(hobby: Hobby, period: HobbyPeriod): number {
  return Math.round(((hobby.weeklyGoalHours * period.days) / 7) * 10) / 10;
}

// The smallest "time in one cell" so that the goal fits into the grid
export function pickCellHours(goalHours: number, rows: number): number {
  const cells = rows * GRID_COLUMNS;
  return (
    CELL_STEPS.find((step) => cells * step * GOAL_FILL_LIMIT >= goalHours) ??
    CELL_STEPS[CELL_STEPS.length - 1]
  );
}

export function formatHours(hours: number): string {
  if (hours > 0 && hours < 1) return `${Math.round(hours * 60)} min`;
  const rounded = Math.round(hours * 10) / 10;
  return `${rounded} h`;
}
