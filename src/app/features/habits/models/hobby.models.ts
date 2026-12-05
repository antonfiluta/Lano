export type HobbyTerm = 'week' | 'month' | 'quarter';

export interface HobbyLog {
  date: string; // 'YYYY-MM-DD'
  hours: number;
}

export interface Hobby {
  id: string;
  name: string;
  icon: string; // a primeicons name without "pi-"
  fill: string; // a static Tailwind class, for example 'bg-emerald-500'
  weeklyGoalHours: number;
  logs: HobbyLog[];
}

export interface HobbyPeriod {
  term: HobbyTerm;
  start: string; // 'YYYY-MM-DD'
  end: string; // 'YYYY-MM-DD', included
  label: string;
  days: number;
  elapsed: number; // 0 = the period did not start, 1 = it is over
}
