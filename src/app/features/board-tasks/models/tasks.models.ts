export type TaskStatus = 'to-do' | 'in-progress' | 'completed';
export type TaskPriority = 'low' | 'medium' | 'high';
export type BoardView = 'kanban' | 'list' | 'calendar' | 'chart' | 'statistics';

// 'position' means: the manual order of the current view (kanban or list)
export type SortOptions =
  | 'title'
  | 'status'
  | 'position'
  | 'priority'
  | 'dueDate'
  | 'createdAt';
export type SortType = 'asc' | 'desc';

export type DueFilter = 'any' | 'overdue' | 'today' | 'week' | 'none';

export interface TaskFilters {
  search: string;
  statuses: TaskStatus[]; // empty = all
  priorities: TaskPriority[]; // empty = all
  assignee: string | null; // null = everyone, 'unassigned', or a user id
  due: DueFilter;
}

// Exactly what lano-api returns. Dates are ISO strings, dueDate is 'YYYY-MM-DD'.
export interface Task {
  id: string;
  boardId: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  kanbanPosition: number;
  listPosition: number;
  assigneeId: string | null;
  createdById: string;
  creditedUserId: string;
  dueDate: string | null;
  completedAt: string | null;
  hiddenAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TasksState {
  boardId: string | null;
  tasks: Task[];
  filters: TaskFilters;
  sortBy: SortOptions;
  sortType: SortType;
  selectedTaskId: string | null;
  isLoading: boolean;
  error: boolean;
}

export interface CreateTaskPayload {
  title: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  assigneeId?: string | null;
  dueDate?: string | null;
}

export type UpdateTaskPayload = Partial<Omit<CreateTaskPayload, 'status'>>;

export interface MoveTaskPayload {
  status: TaskStatus;
  afterTaskId: string | null;
  beforeTaskId: string | null;
}

export interface MoveInListPayload {
  afterTaskId: string | null;
  beforeTaskId: string | null;
}

export interface SafeAction {
  action: () => void;
  icon: string;
  title: string;
  kbd: string;
}

export interface KanbanCol {
  type: TaskStatus;
  color: string;
}
