import { computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { MemberRepository } from '@core/repositories/member.repository';
import { ErrorHandler } from '@core/services/error-handler';
import { NotificationsService } from '@core/services/notifications.service';
import {
  AssignableRole,
  MembersState,
} from '@features/board-tasks/models/members.models';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withState,
} from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { AuthStore } from './auth.store';
import { BoardStore } from './board.store';

const initialMembersState: MembersState = {
  boardId: null,
  loadedFor: null,
  members: [],
  isLoading: false,
  isSaving: false,
  error: false,
};

export const MembersStore = signalStore(
  { providedIn: 'root' },
  withState(initialMembersState),
  withComputed((store) => ({
    count: computed(() => store.members().length),
    byUserId: computed(
      () =>
        new Map(
          store.members().map((member) => [member.userId, member] as const),
        ),
    ),
  })),
  withMethods(
    (
      store,
      repo = inject(MemberRepository),
      authStore = inject(AuthStore),
      boardStore = inject(BoardStore),
      errorHandler = inject(ErrorHandler),
      notify = inject(NotificationsService),
      router = inject(Router),
    ) => {
      // Called by several components. The same request is not sent twice at the same time.
      const load = async (boardId: string): Promise<void> => {
        const userId = authStore.user()?.id ?? null;
        const isOtherData =
          store.boardId() !== boardId || store.loadedFor() !== userId;

        if (!isOtherData && store.isLoading()) return;
        if (isOtherData)
          patchState(store, { boardId, loadedFor: userId, members: [] });

        patchState(store, { isLoading: true, error: false });
        try {
          const members = await firstValueFrom(repo.getMembers(boardId));
          if (store.boardId() === boardId) patchState(store, { members });
        } catch (error) {
          errorHandler.handle(error, 'MembersStore.load');
          if (store.boardId() === boardId) patchState(store, { error: true });
        } finally {
          if (store.boardId() === boardId)
            patchState(store, { isLoading: false });
        }
      };

      const attempt = async (
        action: () => Promise<void>,
        context: string,
      ): Promise<boolean> => {
        patchState(store, { isSaving: true });
        try {
          await action();
          return true;
        } catch (error) {
          errorHandler.handle(error, context);
          return false;
        } finally {
          patchState(store, { isSaving: false });
        }
      };

      const invite = (boardId: string, email: string) =>
        attempt(async () => {
          const member = await firstValueFrom(repo.invite(boardId, email));
          if (store.boardId() === boardId) {
            patchState(store, (state) => ({
              members: [...state.members, member],
            }));
          }
          notify.success({ detail: `${member.name} was added to the board.` });
        }, 'MembersStore.invite');

      const changeRole = (
        boardId: string,
        userId: string,
        role: AssignableRole,
      ) =>
        attempt(async () => {
          await firstValueFrom(repo.changeRole(boardId, userId, role));
          patchState(store, (state) => ({
            members: state.members.map((member) =>
              member.userId === userId ? { ...member, role } : member,
            ),
          }));
        }, 'MembersStore.changeRole');

      const removeMember = (boardId: string, userId: string) =>
        attempt(async () => {
          await firstValueFrom(repo.remove(boardId, userId));
          patchState(store, (state) => ({
            members: state.members.filter((member) => member.userId !== userId),
          }));
          notify.info({
            detail: 'Member removed. Their tasks are unassigned now.',
          });
        }, 'MembersStore.removeMember');

      const leave = async (boardId: string): Promise<boolean> => {
        const userId = authStore.user()?.id;
        if (!userId) return false;

        const ok = await attempt(async () => {
          await firstValueFrom(repo.remove(boardId, userId));
        }, 'MembersStore.leave');
        if (!ok) return false;

        patchState(store, { boardId: null, members: [] });
        notify.info({ detail: 'You left the board.' });
        await router.navigateByUrl('/boards');
        await boardStore.load(); // the board is not in my list any more
        return true;
      };

      const transferOwnership = async (
        boardId: string,
        userId: string,
      ): Promise<boolean> => {
        const ok = await attempt(async () => {
          await firstValueFrom(repo.transferOwnership(boardId, userId));
        }, 'MembersStore.transferOwnership');
        if (!ok) return false;

        notify.success({ detail: 'Ownership transferred.' });
        // My own role changed too, and it comes from the dashboard data
        await Promise.all([load(boardId), boardStore.load()]);
        return true;
      };

      return {
        load,
        invite,
        changeRole,
        removeMember,
        leave,
        transferOwnership,
      };
    },
  ),
);
