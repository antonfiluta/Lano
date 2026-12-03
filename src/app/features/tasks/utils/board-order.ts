import { BoardViewModel } from '@features/boards/models/board.models';

export function compareBoards(a: BoardViewModel, b: BoardViewModel): number {
  if (a.isFavorite !== b.isFavorite) return a.isFavorite ? -1 : 1;
  return a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id);
}
