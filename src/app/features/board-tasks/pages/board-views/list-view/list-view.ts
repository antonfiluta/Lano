import { CdkDragDrop, DragDropModule } from '@angular/cdk/drag-drop';
import { DatePipe } from '@angular/common';
import { Component, inject, input, OnInit } from '@angular/core';
import { NotificationsService } from '@core/services/notifications.service';
import { MembersStore } from '@core/stores/members.store';
import { TaskStore } from '@core/stores/task.store';
import {
  SortOptions,
  Task,
  TaskStatus,
} from '@features/board-tasks/models/tasks.models';
import { TaskDetails } from '@features/board-tasks/ui/task-details/task-details';
import { TaskToolbar } from '@features/board-tasks/ui/task-toolbar/task-toolbar';
import {
  PRIORITY_TEXT,
  STATUS_DOT,
} from '@features/board-tasks/utils/task-styles';
import { toLocalDateString } from '@shared/utils/date.utils';
import { getInitials } from '@shared/utils/text.utils';

@Component({
  selector: 'app-list-view',
  imports: [DatePipe, DragDropModule, TaskToolbar, TaskDetails],
  templateUrl: './list-view.html',
  styleUrl: './list-view.css',
})
export class ListView implements OnInit {
  public readonly boardId = input.required<string>();

  private readonly taskStore = inject(TaskStore);
  private readonly membersStore = inject(MembersStore);
  private readonly notify = inject(NotificationsService);

  protected readonly tasks = this.taskStore.listTasks;
  protected readonly canReorder = this.taskStore.canReorder;
  protected readonly sortBy = this.taskStore.sortBy;
  protected readonly sortType = this.taskStore.sortType;

  protected readonly statuses: TaskStatus[] = [
    'to-do',
    'in-progress',
    'completed',
  ];
  protected readonly priorityText = PRIORITY_TEXT;
  protected readonly statusDot = STATUS_DOT;
  protected readonly today = toLocalDateString();

  // The same grid for the header and for every row, so the columns line up
  protected readonly rowGrid =
    'grid grid-cols-[1.5rem_minmax(0,1fr)_7.5rem_5rem_2.5rem_5rem_2rem] items-center gap-3 px-3';

  ngOnInit(): void {
    void this.membersStore.load(this.boardId()); // names for the assignee initials
  }

  protected onDrop(event: CdkDragDrop<Task[]>): void {
    if (!this.canReorder()) {
      this.notify.warning({
        summary: 'Sorting is on',
        detail: 'Use manual order and clear the filters to move tasks.',
      });
      return; // we change nothing, so the row goes back
    }
    if (event.previousIndex === event.currentIndex) return;

    const task: Task = event.item.data;

    // The list without the moved task. currentIndex is the place in the FINAL list.
    const others = event.container.data.filter((item) => item.id !== task.id);
    const prev: Task | undefined = others[event.currentIndex - 1];
    const next: Task | undefined = others[event.currentIndex];

    void this.taskStore.moveInList(task.id, {
      afterTaskId: prev?.id ?? null,
      beforeTaskId: next?.id ?? null,
    });
  }

  // From the list, a status change = "move to the end of that column"
  protected changeStatus(task: Task, value: string): void {
    const status = this.statuses.find((item) => item === value);
    if (!status || status === task.status) return;

    void this.taskStore.moveTask(task.id, {
      status,
      afterTaskId: null,
      beforeTaskId: null,
    });
  }

  protected toggleSort(sortBy: SortOptions): void {
    this.taskStore.toggleSort(sortBy);
  }

  protected sortIcon(column: SortOptions): string {
    if (this.sortBy() !== column) return '';
    return this.sortType() === 'asc' ? 'pi-arrow-up' : 'pi-arrow-down';
  }

  protected ariaSort(column: SortOptions): 'ascending' | 'descending' | 'none' {
    if (this.sortBy() !== column) return 'none';
    return this.sortType() === 'asc' ? 'ascending' : 'descending';
  }

  protected initialsOf(userId: string | null): string {
    const member = userId
      ? this.membersStore.byUserId().get(userId)
      : undefined;
    return member ? getInitials(member.name) : '?';
  }

  protected isOverdue(task: Task): boolean {
    return (
      task.dueDate !== null &&
      task.dueDate < this.today &&
      task.status !== 'completed'
    );
  }

  protected formatStatus(status: TaskStatus): string {
    return status.replace(/-/g, ' ');
  }

  protected addTask(): void {
    void this.taskStore.addTask(this.boardId(), { title: 'New Task' });
  }

  protected deleteTask(taskId: string): void {
    void this.taskStore.deleteTask(taskId);
  }

  protected openTask(task: Task): void {
    this.taskStore.selectTask(task.id);
  }
}
