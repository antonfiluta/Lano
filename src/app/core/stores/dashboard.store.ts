import { computed, inject } from '@angular/core';
import { DashboardRepository } from '@core/repositories/dashboard.repository';
import { AppErrorHandler } from '@core/services/error-handler';
import { DashboardState } from '@features/dashboard/models/dashboard.models';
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

const initialDashboardState: DashboardState = {
  loadedFor: null,
  insights: null,
  focus: null,
  workloadBoardId: null,
  workload: null,
  isLoading: false,
  error: false,
};

export const DashboardStore = signalStore(
  { providedIn: 'root' },
  withState(initialDashboardState),
  withComputed((store) => ({
    focusCount: computed(() => {
      const focus = store.focus();
      return focus
        ? focus.overdue.length + focus.today.length + focus.upcoming.length
        : 0;
    }),
  })),
  withMethods(
    (
      store,
      repo = inject(DashboardRepository),
      authStore = inject(AuthStore),
      errorHandler = inject(AppErrorHandler),
    ) => {
      const timeZone = (): string =>
        Intl.DateTimeFormat().resolvedOptions().timeZone;

      const load = async (): Promise<void> => {
        const userId = authStore.user()?.id ?? null;
        if (store.loadedFor() !== userId) {
          patchState(store, { ...initialDashboardState, loadedFor: userId });
        }

        patchState(store, { isLoading: true, error: false });
        const today = toLocalDateString();

        try {
          const [insights, focus] = await Promise.all([
            firstValueFrom(repo.getInsights(today, timeZone())),
            firstValueFrom(repo.getFocus(today)),
          ]);
          if (store.loadedFor() === userId)
            patchState(store, { insights, focus });
        } catch (error) {
          errorHandler.handle(error, 'DashboardStore.load');
          patchState(store, { error: true });
        } finally {
          patchState(store, { isLoading: false });
        }
      };

      const loadWorkload = async (boardId: string): Promise<void> => {
        patchState(store, { workloadBoardId: boardId, workload: null });

        try {
          const workload = await firstValueFrom(
            repo.getWorkload(boardId, toLocalDateString()),
          );
          if (store.workloadBoardId() === boardId)
            patchState(store, { workload });
        } catch (error) {
          errorHandler.handle(error, 'DashboardStore.loadWorkload');
        }
      };

      return { load, loadWorkload };
    },
  ),
);
