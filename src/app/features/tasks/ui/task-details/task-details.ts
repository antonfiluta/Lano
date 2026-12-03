import { Component, inject, input } from '@angular/core';
import { TaskStore } from '@core/stores/task.store';
import { TaskDialog } from '@features/tasks/ui/task-dialog/task-dialog';

@Component({
  selector: 'app-task-details',
  imports: [TaskDialog],
  template: `
    @if (task(); as task) {
      <app-task-dialog [task]="task" [boardId]="boardId()" (closed)="close()" />
    }
  `,
})
export class TaskDetails {
  public readonly boardId = input.required<string>();

  private readonly store = inject(TaskStore);
  protected readonly task = this.store.selectedTask;

  protected close(): void {
    this.store.selectTask(null);
  }
}
