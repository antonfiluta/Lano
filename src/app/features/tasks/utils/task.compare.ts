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

// kanban uses kanbanPosition, list uses listPosition
export type ManualPositionKey = 'kanbanPosition' | 'listPosition';

// direction: 1 = ascending, -1 = descending. The id is the last tie-breaker,
// so the order never "jumps" between two renders.
export function compareTasks(
  a: Task,
  b: Task,
  sortBy: SortOptions,
  manualKey: ManualPositionKey,
  direction: 1 | -1,
): number {
  if (sortBy === 'dueDate') {
    // tasks without a date are ALWAYS last, in both directions
    if (a.dueDate !== b.dueDate) {
      if (a.dueDate === null) return 1;
      if (b.dueDate === null) return -1;
      return a.dueDate.localeCompare(b.dueDate) * direction;
    }
    return a.id.localeCompare(b.id);
  }

  let result: number;
  switch (sortBy) {
    case 'title':
      result = a.title.localeCompare(b.title);
      break;
    case 'status':
      result = STATUS_RANK[a.status] - STATUS_RANK[b.status];
      break;
    case 'priority':
      result = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
      break;
    case 'createdAt':
      result = a.createdAt.localeCompare(b.createdAt);
      break;
    case 'position':
      result = a[manualKey] - b[manualKey];
      break;
  }

  return result * direction || a.id.localeCompare(b.id);
}
