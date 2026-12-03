import { Component, computed, inject, signal } from '@angular/core';
import { NotificationsService } from '@core/services/notifications.service';
import { BoardStore } from '@core/stores/board.store';
import { DashboardStore } from '@core/stores/dashboard.store';
import { TaskStore } from '@core/stores/task.store';

@Component({
  selector: 'app-quick-add',
  templateUrl: './quick-add.html',
  styleUrl: './quick-add.css',
  host: {
    class:
      'border-surface-200/50 dark:border-surface-700/50 dark:bg-surface-900/70 block rounded-xl border bg-white/70 p-3 shadow-sm backdrop-blur-sm',
  },
})
export class QuickAdd {
  private readonly boardStore = inject(BoardStore);
  private readonly taskStore = inject(TaskStore);
  private readonly dashboardStore = inject(DashboardStore);
  private readonly notify = inject(NotificationsService);

  protected readonly boards = this.boardStore.orderedBoards;
  protected readonly title = signal('');
  protected readonly isSaving = signal(false);

  private readonly chosenBoardId = signal<string | null>(null);
  protected readonly selectedBoardId = computed(() => {
    const boards = this.boards();
    const chosen = this.chosenBoardId();
    return boards.some((board) => board.id === chosen)
      ? chosen
      : (boards[0]?.id ?? null);
  });

  protected selectBoard(boardId: string): void {
    this.chosenBoardId.set(boardId);
  }

  protected async addTask(event: Event): Promise<void> {
    event.preventDefault();

    const title = this.title().trim();
    const boardId = this.selectedBoardId();
    if (!title || !boardId || this.isSaving()) return;

    this.isSaving.set(true);
    const task = await this.taskStore.addTask(boardId, { title }); // shows its own error toast
    this.isSaving.set(false);

    if (!task) return;

    const board = this.boards().find((item) => item.id === boardId);
    this.title.set('');
    this.notify.success({
      detail: `Task added to "${board?.title ?? 'the board'}".`,
    });

    // the numbers and the charts change, so we load them again
    void this.boardStore.load();
    void this.dashboardStore.load();
  }

  protected async addBoard(): Promise<void> {
    if (await this.boardStore.addBoard()) {
      this.notify.success({ detail: 'Board created.' });
    }
  }
}
