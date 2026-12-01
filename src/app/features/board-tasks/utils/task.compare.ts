import {
  SortOptions,
  Task,
  TaskPriority,
  TaskStatus,
} from '../models/tasks.models';

const PRIORITY_RANK: Record<TaskPriority, number> = {
  low: 0,
  medium: 1,
  high: 2,
};
const STATUS_RANK: Record<TaskStatus, number> = {
  'to-do': 0,
  'in-progress': 1,
  completed: 2,
};

function compareNullable(a: string | null, b: string | null): number {
  if (a === b) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return a.localeCompare(b);
}

export function compareValues(a: Task, b: Task, sortBy: SortOptions): number {
  switch (sortBy) {
    case 'title':
      return a.title.localeCompare(b.title);
    case 'status':
      return STATUS_RANK[a.status] - STATUS_RANK[b.status];
    case 'priority':
      return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    case 'dueDate':
      return compareNullable(a.dueDate, b.dueDate);
    case 'position':
      return a.kanbanPosition - b.kanbanPosition; // the list view will use listPosition
  }
}
