import { TaskPriority, TaskStatus } from '@features/tasks/models/tasks.models';

// Exactly what lano-api returns. No mappers.
export interface DayCount {
  date: string; // 'YYYY-MM-DD'
  completed: number;
}

export interface Insights {
  days: DayCount[]; // the last 30 days, zero-filled
  byStatus: Record<TaskStatus, number>;
  byPriority: Record<TaskPriority, number>; // open tasks only
  week: { current: number; previous: number };
  streak: { current: number; best: number };
}

export interface FocusTask {
  id: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string;
  boardId: string;
  boardTitle: string;
  boardIcon: string;
}

export interface Focus {
  overdue: FocusTask[];
  today: FocusTask[];
  upcoming: FocusTask[];
}

export interface WorkloadRow {
  userId: string;
  name: string;
  open: number;
  overdue: number;
  completed: number;
}

export interface DashboardState {
  loadedFor: string | null; // user id: the data of another user is never shown
  insights: Insights | null;
  focus: Focus | null;
  workloadBoardId: string | null;
  workload: WorkloadRow[] | null;
  isLoading: boolean;
  error: boolean;
}
