export interface TaskComment {
  id: string;
  content: string;
  taskId: string;
  authorId: string;
  authorName: string;
  authorEmail: string;
  createdAt: string;
  updatedAt: string;
}

export interface CommentsState {
  boardId: string | null;
  taskId: string | null;
  comments: TaskComment[];
  isLoading: boolean;
  isSaving: boolean;
  error: boolean;
}
