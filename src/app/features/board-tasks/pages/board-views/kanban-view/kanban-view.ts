import { CdkDragDrop, DragDropModule } from '@angular/cdk/drag-drop';
import { DatePipe } from '@angular/common';
import {
  Component,
  computed,
  inject,
  input,
  signal,
  OnInit,
} from '@angular/core';
import { NotificationsService } from '@core/services/notifications.service';
import { MembersStore } from '@core/stores/members.store';
import { TaskStore } from '@core/stores/task.store';
import {
  Task,
  TaskPriority,
  TaskStatus,
} from '@features/board-tasks/models/tasks.models';
import { TaskDialog } from '@features/board-tasks/ui/task-dialog/task-dialog';
import { KANBAN_COLS } from '@features/board-tasks/utils/board-layout.constants';
import { getInitials } from '@shared/utils/text.utils';

@Component({
  selector: 'app-kanban-view',
  imports: [DatePipe, DragDropModule, TaskDialog],
  templateUrl: './kanban-view.html',
  styleUrl: './kanban-view.css',
})
export class KanbanView implements OnInit {
  public readonly boardId = input.required<string>();

  private taskStore = inject(TaskStore);
  private notify = inject(NotificationsService);
  private membersStore = inject(MembersStore);

  private readonly selectedId = signal<string | null>(null);
  // Read from the store: after "Save" the dialog gets the new data automatically
  protected readonly selectedTask = computed(
    () =>
      this.taskStore.tasks().find((task) => task.id === this.selectedId()) ??
      null,
  );

  ngOnInit(): void {
    void this.membersStore.load(this.boardId()); // names for the avatars and the assignee list
  }

  protected initialsOf(userId: string | null): string {
    const member = userId
      ? this.membersStore.byUserId().get(userId)
      : undefined;
    return member ? getInitials(member.name) : '?';
  }

  protected closeTask(): void {
    this.selectedId.set(null);
  }

  protected tasks = this.taskStore.kanbanTasks;
  protected canReorder = this.taskStore.canReorder;
  protected cols = KANBAN_COLS;
  protected dropListIds = KANBAN_COLS.map((col) => col.type);

  protected onDrop(event: CdkDragDrop<Task[]>): void {
    if (!this.canReorder()) {
      this.notify.warning({
        summary: 'Sorting is on',
        detail: 'Use manual order and clear the filters to move tasks.',
      });
      return; // we change nothing, so the card goes back
    }

    const task: Task = event.item.data;
    const status = event.container.id as TaskStatus;

    if (
      event.previousContainer === event.container &&
      event.previousIndex === event.currentIndex
    ) {
      return; // dropped on the same place
    }

    // The column without the moved task. currentIndex is the place in the FINAL list,
    // so it is also the right index here. We never change the store arrays.
    const others = event.container.data.filter((item) => item.id !== task.id);
    const prev: Task | undefined = others[event.currentIndex - 1];
    const next: Task | undefined = others[event.currentIndex];

    void this.taskStore.moveTask(task.id, {
      status,
      afterTaskId: prev?.id ?? null,
      beforeTaskId: next?.id ?? null,
    });
  }

  protected formatStatus(status: TaskStatus): string {
    return status.replace(/-/g, ' ');
  }

  protected getColBg(status: TaskStatus): string {
    const map: Record<TaskStatus, string> = {
      'to-do':
        'bg-surface-0/60 dark:bg-surface-900/65 border-surface-200 dark:border-surface-800',
      'in-progress': 'bg-blue-400/5 border-blue-500/20',
      completed:
        'bg-surface-0/60 dark:bg-emerald-500/5 border-emerald-500 dark:border-emerald-800/20',
    };
    return map[status];
  }

  protected getStatusDot(status: TaskStatus): string {
    const map: Record<TaskStatus, string> = {
      'to-do': 'bg-surface-400 dark:bg-surface-500',
      'in-progress': 'bg-blue-500',
      completed: 'bg-emerald-500',
    };
    return map[status];
  }

  protected getPriorityStripe(priority: TaskPriority): string {
    const map: Record<TaskPriority, string> = {
      low: 'bg-surface-300 dark:bg-surface-600',
      medium: 'bg-amber-400',
      high: 'bg-rose-400',
    };
    return map[priority];
  }

  protected getPriorityText(priority: TaskPriority): string {
    const map: Record<TaskPriority, string> = {
      low: 'text-surface-400 dark:text-surface-500',
      medium: 'text-amber-600 dark:text-amber-400',
      high: 'text-rose-600 dark:text-rose-400',
    };
    return map[priority];
  }

  protected addTask(status: TaskStatus): void {
    // The server puts the new task at the end of the column
    void this.taskStore.addTask(this.boardId(), { title: 'New Task', status });
  }

  protected deleteTask(taskId: string): void {
    void this.taskStore.deleteTask(taskId);
  }

  protected openTask(task: Task): void {
    this.selectedId.set(task.id);
  }
}
