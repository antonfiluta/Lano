import { computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { BoardRepository } from '@core/repositories/board.repository';
import { DashboardRepository } from '@core/repositories/dashboard.repository';
import { ErrorHandler } from '@core/services/error-handler';
import { NotificationsService } from '@core/services/notifications.service';
import {
  BoardState,
  BoardUpdates,
} from '@features/boards-overview/models/board.models';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withState,
} from '@ngrx/signals';
import { toLocalDateString } from '@shared/utils/date.utils';
import { firstValueFrom } from 'rxjs';
import { AuthStore } from './auth.store';

const initialBoardState: BoardState = {
  boards: [],
  stats: null,
  boardSearchQuery: '',
  loadedFor: null,
  isLoading: false,
  error: false,
};

export const BoardStore = signalStore(
  { providedIn: 'root' },
  withState(initialBoardState),
  withComputed((store) => ({
    filteredBoards: computed(() => {
      const query = store.boardSearchQuery().toLowerCase().trim();
      const boards = store.boards();

      return query
        ? boards.filter((board) => board.title.toLowerCase().includes(query))
        : boards;
    }),
  })),
  withMethods(
    (
      store,
      boardRepo = inject(BoardRepository),
      dashboardRepo = inject(DashboardRepository),
      authStore = inject(AuthStore),
      errorHandler = inject(ErrorHandler),
      notify = inject(NotificationsService),
      router = inject(Router),
    ) => {
      const withLoading = async (fn: () => Promise<void>): Promise<boolean> => {
        patchState(store, { isLoading: true, error: false });

        try {
          await fn();
          patchState(store, { isLoading: false });
          return true;
        } catch (error) {
          errorHandler.handle(error, 'BoardStore');
          patchState(store, { error: true, isLoading: false });
          return false;
        }
      };

      // One request gives the board list and the statistics.
      const fetchDashboard = async (): Promise<void> => {
        const { stats, boards } = await firstValueFrom(
          dashboardRepo.getStats(toLocalDateString()),
        );
        patchState(store, { stats, boards });
      };

      const load = () =>
        withLoading(async () => {
          const userId = authStore.user()?.id ?? null;
          if (store.loadedFor() !== userId) {
            // another user signed in: never show the data of the previous one
            patchState(store, { boards: [], stats: null, loadedFor: userId });
          }
          await fetchDashboard();
        });

      const addBoard = () =>
        withLoading(async () => {
          await firstValueFrom(boardRepo.addBoard({}));
          await fetchDashboard(); // the new board and the new numbers come from the server
        });

      const deleteBoard = (boardId: string) =>
        withLoading(async () => {
          await firstValueFrom(boardRepo.deleteBoard(boardId));

          notify.success({
            summary: 'Deleted',
            detail: 'Board deleted successfully',
          });
          patchState(store, {
            boards: store.boards().filter((board) => board.id !== boardId),
          });
          void router.navigateByUrl('/boards');

          await fetchDashboard();
        });

      const updateBoard = (boardId: string, updates: BoardUpdates) =>
        withLoading(async () => {
          const saved = await firstValueFrom(
            boardRepo.updateBoard(boardId, updates),
          );

          notify.success({
            summary: 'Updated',
            detail: 'Board updated successfully',
          });
          patchState(store, {
            boards: store.boards().map((board) =>
              board.id === boardId
                ? {
                    ...board,
                    title: saved.title,
                    icon: saved.icon,
                    description: saved.description,
                  }
                : board,
            ),
          });
        });

      const searchBoard = (boardSearchQuery: string) => {
        patchState(store, { boardSearchQuery });
      };

      return { load, addBoard, deleteBoard, updateBoard, searchBoard };
    },
  ),
);
