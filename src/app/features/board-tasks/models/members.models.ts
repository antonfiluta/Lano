import { BoardRole } from '@features/boards-overview/models/board.models';

export type AssignableRole = Exclude<BoardRole, 'owner'>;

export interface BoardMember {
  userId: string;
  role: BoardRole;
  joinedAt: string;
  name: string;
  email: string;
  occupation: string | null;
}

export interface MembersState {
  boardId: string | null;
  loadedFor: string | null;
  members: BoardMember[];
  isLoading: boolean;
  isSaving: boolean;
  error: boolean;
}
