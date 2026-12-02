import {
  DueFilter,
  SortOptions,
  Task,
  TaskFilters,
} from '../models/tasks.models';

export const UNASSIGNED = 'unassigned';

export const EMPTY_FILTERS: TaskFilters = {
  search: '',
  statuses: [],
  priorities: [],
  assignee: null,
  due: 'any',
};

export const DUE_OPTIONS: { value: DueFilter; label: string }[] = [
  { value: 'any', label: 'Any due date' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'today', label: 'Due today' },
  { value: 'week', label: 'Next 7 days' },
  { value: 'none', label: 'No due date' },
];

export const SORT_OPTIONS: { value: SortOptions; label: string }[] = [
  { value: 'position', label: 'Manual order' },
  { value: 'title', label: 'Title' },
  { value: 'priority', label: 'Priority' },
  { value: 'dueDate', label: 'Due date' },
  { value: 'status', label: 'Status' },
  { value: 'createdAt', label: 'Created' },
];

export function hasActiveFilters(filters: TaskFilters): boolean {
  return (
    filters.search.trim() !== '' ||
    filters.statuses.length > 0 ||
    filters.priorities.length > 0 ||
    filters.assignee !== null ||
    filters.due !== 'any'
  );
}

// today / weekEnd are 'YYYY-MM-DD' strings of the user's local date.
// Date-only strings in this format compare correctly as text.
export function matchesFilters(
  task: Task,
  filters: TaskFilters,
  today: string,
  weekEnd: string,
): boolean {
  const query = filters.search.trim().toLowerCase();
  if (
    query &&
    !task.title.toLowerCase().includes(query) &&
    !(task.description ?? '').toLowerCase().includes(query)
  ) {
    return false;
  }

  if (filters.statuses.length > 0 && !filters.statuses.includes(task.status))
    return false;
  if (
    filters.priorities.length > 0 &&
    !filters.priorities.includes(task.priority)
  )
    return false;

  if (filters.assignee === UNASSIGNED) {
    if (task.assigneeId !== null) return false;
  } else if (
    filters.assignee !== null &&
    task.assigneeId !== filters.assignee
  ) {
    return false;
  }

  switch (filters.due) {
    case 'any':
      return true;
    case 'none':
      return task.dueDate === null;
    case 'today':
      return task.dueDate === today;
    case 'week':
      return (
        task.dueDate !== null &&
        task.dueDate >= today &&
        task.dueDate <= weekEnd
      );
    case 'overdue':
      return (
        task.dueDate !== null &&
        task.dueDate < today &&
        task.status !== 'completed'
      );
  }
}
