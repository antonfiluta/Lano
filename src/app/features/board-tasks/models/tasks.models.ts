export type TaskStatus = 'to-do' | 'in-progress' | 'completed';
export type TaskPriority = 'low' | 'medium' | 'high';
export type BoardView = 'kanban' | 'list' | 'calendar' | 'chart' | 'statistics';

export type SortOptions =
  | 'title'
  | 'status'
  | 'position'
  | 'priority'
  | 'dueDate';
export type SortType = 'asc' | 'desc';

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
  filters: string[];
  sortBy: SortOptions;
  sortType: SortType;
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
