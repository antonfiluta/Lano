import { BoardRole } from '@features/boards-overview/models/board.models';

const RANK: Record<BoardRole, number> = { member: 1, moderator: 2, owner: 3 };

const MIN_ROLE = {
  'member:invite': 'moderator',
  'member:remove': 'moderator',
  'member:changeRole': 'owner',

  'board:transferOwnership': 'owner',
  'board:update': 'moderator',
  'board:delete': 'owner',

  'comment:deleteAny': 'moderator',
} as const satisfies Record<string, BoardRole>;

export type BoardAction = keyof typeof MIN_ROLE;

export function can(
  role: BoardRole | null,
  action: BoardAction,
  context: { targetRole?: BoardRole } = {},
): boolean {
  if (!role || RANK[role] < RANK[MIN_ROLE[action]]) return false;
  if (action === 'member:remove') {
    return role === 'owner' || context.targetRole === 'member';
  }
  return true;
}
