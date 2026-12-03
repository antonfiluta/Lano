import { DatePipe } from '@angular/common';
import {
  Component,
  computed,
  inject,
  input,
  OnInit,
  signal,
} from '@angular/core';
import { NotificationsService } from '@core/services/notifications.service';
import { MembersStore } from '@core/stores/members.store';
import { TaskStore } from '@core/stores/task.store';
import { Task, TaskStatus } from '@features/tasks/models/tasks.models';
import { TaskDetails } from '@features/tasks/ui/task-details/task-details';
import { getInitials } from '@shared/utils/text.utils';
import { ConfirmationService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';

// The server allows hiding only these two statuses
type HiddenTab = Extract<TaskStatus, 'to-do' | 'completed'>;

@Component({
  selector: 'app-hidden-view',
  imports: [DatePipe, ConfirmDialogModule, TaskDetails],
  providers: [ConfirmationService],
  templateUrl: './hidden-view.html',
  styleUrl: './hidden-view.css',
})
export class HiddenView implements OnInit {
  public readonly boardId = input.required<string>();

  private readonly taskStore = inject(TaskStore);
  private readonly membersStore = inject(MembersStore);
  private readonly notify = inject(NotificationsService);
  private readonly confirmation = inject(ConfirmationService);

  protected readonly tasks = this.taskStore.hiddenTasks;
  protected readonly isFiltered = this.taskStore.isFiltered;

  protected readonly tabs: { value: HiddenTab; label: string }[] = [
    { value: 'to-do', label: 'To-do' },
    { value: 'completed', label: 'Completed' },
  ];
  protected readonly tab = signal<HiddenTab>('to-do');

  protected readonly counts = computed<Record<HiddenTab, number>>(() => {
    const all = this.tasks();
    return {
      'to-do': all.filter((task) => task.status === 'to-do').length,
      completed: all.filter((task) => task.status === 'completed').length,
    };
  });

  protected readonly shownTasks = computed(() =>
    this.tasks().filter((task) => task.status === this.tab()),
  );

  ngOnInit(): void {
    void this.membersStore.load(this.boardId()); // names for the assignee initials
  }

  protected initialsOf(userId: string | null): string {
    const member = userId
      ? this.membersStore.byUserId().get(userId)
      : undefined;
    return member ? getInitials(member.name) : '?';
  }

  protected openTask(task: Task): void {
    this.taskStore.selectTask(task.id);
  }

  // The task goes back to its column (the server clears hiddenAt)
  protected async unhide(task: Task): Promise<void> {
    if (await this.taskStore.setHidden(task.id, false)) {
      this.notify.success({ detail: `"${task.title}" is back on the board.` });
    }
  }

  protected confirmDelete(task: Task): void {
    this.confirmation.confirm({
      header: 'Delete task',
      message: `Delete "${task.title}"? It will also disappear from the statistics.`,
      icon: 'pi pi-exclamation-triangle',
      rejectButtonProps: { label: 'Cancel', severity: 'secondary' },
      acceptButtonProps: { label: 'Delete', severity: 'danger' },
      accept: () => {
        void this.taskStore.deleteTask(task.id);
      },
    });
  }
}
