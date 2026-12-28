import { computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { BoardRepository } from '@core/repositories/board.repository';
import { DashboardRepository } from '@core/repositories/dashboard.repository';
import { AppErrorHandler } from '@core/services/error-handler';
import { NotificationsService } from '@core/services/notifications.service';
import { BoardState, BoardUpdates } from '@features/boards/models/board.models';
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
import { compareBoards } from '@features/tasks/utils/board-order';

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
  withComputed((store) => {
    const orderedBoards = computed(() =>
      [...store.boards()].sort(compareBoards),
    );

    const filteredBoards = computed(() => {
      const query = store.boardSearchQuery().toLowerCase().trim();
      const boards = orderedBoards();

      return query
        ? boards.filter((board) => board.title.toLowerCase().includes(query))
        : boards;
    });

    return { orderedBoards, filteredBoards };
  }),
  withMethods(
    (
      store,
      boardRepo = inject(BoardRepository),
      dashboardRepo = inject(DashboardRepository),
      authStore = inject(AuthStore),
      errorHandler = inject(AppErrorHandler),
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

      const fetchDashboard = async (): Promise<void> => {
        const { stats, boards } = await firstValueFrom(
          dashboardRepo.getStats(toLocalDateString()),
        );
        patchState(store, { stats, boards: boards });
      };

      const load = () =>
        withLoading(async () => {
          const userId = authStore.user()?.id ?? null;
          if (store.loadedFor() !== userId) {
            patchState(store, { boards: [], stats: null, loadedFor: userId });
          }
          await fetchDashboard();
        });

      const addBoard = () =>
        withLoading(async () => {
          await firstValueFrom(boardRepo.addBoard({}));
          await fetchDashboard();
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

      const setFavorite = async (
        boardId: string,
        isFavorite: boolean,
      ): Promise<void> => {
        const previous = store
          .boards()
          .find((board) => board.id === boardId)?.isFavorite;
        if (previous === undefined) return;

        const apply = (value: boolean) =>
          patchState(store, (state) => ({
            boards: state.boards.map((board) =>
              board.id === boardId ? { ...board, isFavorite: value } : board,
            ),
          }));

        apply(isFavorite);
        try {
          await firstValueFrom(boardRepo.setFavorite(boardId, isFavorite));
        } catch (error) {
          apply(previous);
          errorHandler.handle(error, 'BoardStore.setFavorite');
        }
      };

      return {
        fetchDashboard,
        load,
        addBoard,
        deleteBoard,
        updateBoard,
        searchBoard,
        setFavorite,
      };
    },
  ),
);
