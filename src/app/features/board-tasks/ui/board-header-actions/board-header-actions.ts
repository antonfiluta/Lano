import { Component, inject, input, signal } from '@angular/core';
import { TaskStore } from '@core/stores/task.store';
import { TaskFilter } from '@features/board-tasks/ui/task-filter/task-filter';
import { TaskSearch } from '@features/board-tasks/ui/task-search/task-search';
import { TaskSort } from '@features/board-tasks/ui/task-sort/task-sort';

@Component({
  selector: 'app-board-header-actions',
  imports: [TaskSearch, TaskFilter, TaskSort],
  templateUrl: './board-header-actions.html',
  styleUrl: './board-header-actions.css',
  host: { class: 'flex items-center gap-1' },
})
export class BoardHeaderActions {
  public readonly boardId = input.required<string>();

  private readonly taskStore = inject(TaskStore);

  protected readonly isCreating = signal(false);

  protected async createTask(): Promise<void> {
    if (this.isCreating()) return;

    this.isCreating.set(true);
    const task = await this.taskStore.addTask(this.boardId(), {
      title: 'New Task',
    });
    this.isCreating.set(false);

    if (task) this.taskStore.selectTask(task.id);
  }
}
