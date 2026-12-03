export type BoardRole = 'owner' | 'moderator' | 'member';

// Exactly what lano-api returns for one board (no `background` any more)
export interface Board {
  id: string;
  title: string;
  icon: string;
  description: string;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BoardViewModel {
  id: string;
  title: string;
  icon: string;
  description: string;
  createdAt: string;
  archivedAt: string | null;
  role: BoardRole;
  isFavorite: boolean;
  taskCount: number;
  completedCount: number;
  overdueCount: number;
  progress: number;
}

export interface TotalStats {
  total: number;
  active: number;
  completed: number;
  overdue: number;
}

export interface DashboardResponse {
  stats: TotalStats;
  boards: BoardViewModel[];
}

export interface BoardState {
  boards: BoardViewModel[];
  stats: TotalStats | null;
  boardSearchQuery: string;
  loadedFor: string | null;
  isLoading: boolean;
  error: boolean;
}

export interface StatCards {
  label: string;
  valueName: keyof TotalStats;
  icon: string;
  color: string;
}

export interface CreateBoardPayload {
  title?: string;
  description?: string;
}

export type BoardUpdates = Partial<
  Pick<Board, 'title' | 'icon' | 'description'>
>;
