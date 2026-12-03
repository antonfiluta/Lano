import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { BoardStore } from '@core/stores/board.store';
import { DashboardStore } from '@core/stores/dashboard.store';
import { ChartTheme } from '@features/dashboard/services/chart-theme';
import { barOptions } from '@features/dashboard/utils/chart-options';
import type { ChartData } from 'chart.js';
import { ChartModule } from 'primeng/chart';
import { SkeletonModule } from 'primeng/skeleton';
import { distinctUntilChanged, filter } from 'rxjs';

@Component({
  selector: 'app-workload-chart',
  imports: [ChartModule, SkeletonModule],
  templateUrl: './workload-chart.html',
  styleUrl: './workload-chart.css',
  host: {
    class:
      'border-surface-200/50 dark:border-surface-700/50 dark:bg-surface-900/70 block rounded-xl border bg-white/70 p-4 shadow-sm backdrop-blur-sm',
  },
})
export class WorkloadChart {
  private readonly store = inject(DashboardStore);
  private readonly palette = inject(ChartTheme).palette;
  private readonly destroyRef = inject(DestroyRef);

  protected readonly boards = inject(BoardStore).orderedBoards; // favorites first
  protected readonly workload = this.store.workload;

  private readonly chosenBoardId = signal<string | null>(null);

  // The chosen board, or the first one. A deleted board falls back to the first one.
  protected readonly selectedBoardId = computed(() => {
    const boards = this.boards();
    const chosen = this.chosenBoardId();
    return boards.some((board) => board.id === chosen)
      ? chosen
      : (boards[0]?.id ?? null);
  });

  protected readonly chartHeight = computed(() =>
    Math.max(10, (this.workload()?.length ?? 0) * 3 + 5),
  );

  protected readonly data = computed<ChartData<'bar'>>(() => {
    const rows = this.workload() ?? [];
    const palette = this.palette();
    return {
      labels: rows.map((row) => row.name),
      datasets: [
        {
          label: 'Open',
          data: rows.map((row) => row.open - row.overdue), // overdue tasks are shown separately
          backgroundColor: palette.inProgress,
        },
        {
          label: 'Overdue',
          data: rows.map((row) => row.overdue),
          backgroundColor: palette.overdue,
        },
        {
          label: 'Completed',
          data: rows.map((row) => row.completed),
          backgroundColor: palette.completed,
          borderRadius: 4,
        },
      ],
    };
  });

  protected readonly options = computed(() =>
    barOptions(this.palette(), {
      horizontal: true,
      stacked: true,
      legend: true,
    }),
  );

  constructor() {
    // Load the numbers when the selected board changes (also when the boards arrive late)
    toObservable(this.selectedBoardId)
      .pipe(
        filter((id): id is string => id !== null),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((id) => {
        void this.store.loadWorkload(id);
      });
  }

  protected selectBoard(boardId: string): void {
    this.chosenBoardId.set(boardId);
  }
}
