export type SleepKind = 'night' | 'day';
export type SleepQuality = 1 | 2 | 3 | 4 | 5;

export interface SleepEntry {
  id: string;
  start: Date;
  end: Date;
  kind: SleepKind;
  quality: SleepQuality;
  note: string;
}

export type NewSleepEntry = Omit<SleepEntry, 'id'>;

// One bar on the timeline. A sleep that crosses 12:00 is split into two bars (two rows).
export interface SleepSegment {
  id: string;
  kind: SleepKind;
  leftPct: number;
  widthPct: number;
  title: string; // tooltip text
}

export interface SleepRow {
  key: string; // 'YYYY-MM-DD'
  day: number;
  weekday: string;
  isWeekend: boolean;
  isToday: boolean; // the row that contains the current moment
  nowPct: number | null;
  segments: SleepSegment[];
}

// Minutes counted from the start of the row (12:00 noon)
export interface SleepAverages {
  bedtime: number;
  wake: number;
  duration: number;
  count: number;
}

export interface SleepGoalValues {
  bedtime: string; // 'HH:MM'
  wake: string; // 'HH:MM'
  durationHours: number;
}
