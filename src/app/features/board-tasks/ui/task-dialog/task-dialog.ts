import {
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { NotificationsService } from '@core/services/notifications.service';
import { BoardStore } from '@core/stores/board.store';
import { MembersStore } from '@core/stores/members.store';
import { TaskStore } from '@core/stores/task.store';
import { Task, TaskPriority } from '@features/board-tasks/models/tasks.models';
import { TaskComments } from '@features/board-tasks/ui/task-comments/task-comments';
import { DrawerModule } from 'primeng/drawer';

@Component({
  selector: 'app-task-dialog',
  imports: [TaskComments, DrawerModule],
  templateUrl: './task-dialog.html',
  styleUrl: './task-dialog.css',
})
export class TaskDialog {
  public readonly task = input.required<Task>();
  public readonly boardId = input.required<string>();
  public readonly closed = output<void>();

  private readonly taskStore = inject(TaskStore);
  private readonly boardStore = inject(BoardStore);
  private readonly notify = inject(NotificationsService);

  protected readonly members = inject(MembersStore).members;
  protected readonly priorities: TaskPriority[] = ['low', 'medium', 'high'];

  protected readonly open = signal(true);
  protected readonly isSaving = signal(false);

  // linkedSignal: starts from the task and resets when the task changes (after Save)
  protected readonly title = linkedSignal(() => this.task().title);
  protected readonly description = linkedSignal(
    () => this.task().description ?? '',
  );
  protected readonly priority = linkedSignal(() => this.task().priority);
  protected readonly assigneeId = linkedSignal(
    () => this.task().assigneeId ?? '',
  );
  protected readonly dueDate = linkedSignal(() => this.task().dueDate ?? '');

  protected readonly myRole = computed(
    () =>
      this.boardStore.boards().find((board) => board.id === this.boardId())
        ?.role ?? null,
  );

  protected readonly canSave = computed(() => {
    const task = this.task();
    const changed =
      this.title().trim() !== task.title ||
      this.description().trim() !== (task.description ?? '') ||
      this.priority() !== task.priority ||
      this.assigneeId() !== (task.assigneeId ?? '') ||
      this.dueDate() !== (task.dueDate ?? '');

    return changed && this.title().trim().length > 0 && !this.isSaving();
  });

  protected onPriorityChange(value: string): void {
    const priority = this.priorities.find((item) => item === value);
    if (priority) this.priority.set(priority);
  }

  protected async save(): Promise<void> {
    this.isSaving.set(true);

    const ok = await this.taskStore.updateTask(this.task().id, {
      title: this.title().trim(),
      description: this.description().trim() || null, // empty text is saved as null
      priority: this.priority(),
      assigneeId: this.assigneeId() || null,
      dueDate: this.dueDate() || null,
    });

    this.isSaving.set(false);
    if (ok) this.notify.success({ detail: 'Task saved.' });
  }
}
