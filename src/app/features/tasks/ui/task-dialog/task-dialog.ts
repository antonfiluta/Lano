import { DatePipe } from '@angular/common';
import {
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { BoardStore } from '@core/stores/board.store';
import { MembersStore } from '@core/stores/members.store';
import { TaskStore } from '@core/stores/task.store';
import {
  Task,
  TaskPriority,
  TaskStatus,
  UpdateTaskPayload,
} from '@features/tasks/models/tasks.models';
import { TaskComments } from '@features/tasks/ui/task-comments/task-comments';
import { PRIORITY_CHIP, STATUS_DOT } from '@features/tasks/utils/task-styles';
import { getInitials } from '@shared/utils/text.utils';
import { DrawerModule } from 'primeng/drawer';
import { concatMap, debounceTime, distinctUntilChanged, filter } from 'rxjs';

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

@Component({
  selector: 'app-task-dialog',
  imports: [DrawerModule, ReactiveFormsModule, DatePipe, TaskComments],
  templateUrl: './task-dialog.html',
  styleUrl: './task-dialog.css',
})
export class TaskDialog {
  public readonly task = input.required<Task>();
  public readonly boardId = input.required<string>();
  public readonly closed = output<void>();

  private readonly taskStore = inject(TaskStore);
  private readonly boardStore = inject(BoardStore);
  private readonly membersStore = inject(MembersStore);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder);

  private readonly titleInput =
    viewChild.required<ElementRef<HTMLInputElement>>('titleInput');

  protected readonly members = this.membersStore.members;
  protected readonly statuses: TaskStatus[] = [
    'to-do',
    'in-progress',
    'completed',
  ];
  protected readonly priorities: TaskPriority[] = ['low', 'medium', 'high'];
  protected readonly statusDot = STATUS_DOT;
  protected readonly priorityChip = PRIORITY_CHIP;

  protected readonly chipOff =
    'border-surface-200 dark:border-surface-700 text-surface-500 hover:bg-surface-100/80 dark:hover:bg-surface-800/60';
  protected readonly controlClass =
    'border-surface-200/70 bg-surface-100/40 focus:border-primary-400 focus:ring-primary-400/20 dark:border-surface-700/60 dark:bg-surface-800/50 dark:focus:border-primary-500 text-surface-700 dark:text-surface-200 dark:scheme-dark min-w-0 rounded-lg border px-2.5 py-1.5 text-sm transition-all focus:ring-2 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60';

  protected readonly open = signal(true);
  protected readonly saveState = signal<SaveState>('idle');

  protected readonly myRole = computed(
    () =>
      this.boardStore.boards().find((board) => board.id === this.boardId())
        ?.role ?? null,
  );

  // Only the text fields are in the form. The other fields save at once.
  protected readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(255)]],
    description: ['', Validators.maxLength(10000)],
  });

  constructor() {
    this.syncFormWithTask();
    this.setupTextAutosave();
    // Do not lose a change that is still waiting for the debounce
    this.destroyRef.onDestroy(() => {
      if (this.form.dirty) void this.persistText();
    });
  }

  protected focusTitle(): void {
    const input = this.titleInput().nativeElement;
    input.focus();
    input.select(); // a new "New Task" can be replaced just by typing
  }

  // A cleared title is not saved. When the user leaves the field, the old title comes back.
  protected restoreEmptyTitle(): void {
    const control = this.form.controls.title;
    if (control.value.trim() === '') {
      control.setValue(this.latest().title, { emitEvent: false });
    }
  }

  protected setPriority(priority: TaskPriority): void {
    if (priority === this.latest().priority) return;
    void this.save({ priority });
  }

  protected async changeAssignee(select: HTMLSelectElement): Promise<void> {
    const assigneeId = select.value === '' ? null : select.value;
    if (assigneeId === this.latest().assigneeId) return;

    if (!(await this.save({ assigneeId })))
      select.value = this.latest().assigneeId ?? '';
  }

  protected async changeDueDate(input: HTMLInputElement): Promise<void> {
    const dueDate = input.value === '' ? null : input.value;
    if (dueDate === this.latest().dueDate) return;

    if (!(await this.save({ dueDate })))
      input.value = this.latest().dueDate ?? '';
  }

  protected clearDueDate(input: HTMLInputElement): void {
    input.value = '';
    void this.changeDueDate(input);
  }

  // The status goes through the move endpoint: the task lands at the end of that column
  protected async changeStatus(select: HTMLSelectElement): Promise<void> {
    const status = this.statuses.find((item) => item === select.value);
    const task = this.latest();

    if (!status || status === task.status || task.hiddenAt !== null) {
      select.value = task.status;
      return;
    }

    this.saveState.set('saving');
    await this.taskStore.moveTask(task.id, {
      status,
      afterTaskId: null,
      beforeTaskId: null,
    });

    // moveTask rolls back and shows the error itself, so we only show what the store has now
    const current = this.latest().status;
    select.value = current;
    this.saveState.set(current === status ? 'saved' : 'error');
  }

  protected initialsOf(userId: string | null): string {
    const member = userId
      ? this.membersStore.byUserId().get(userId)
      : undefined;
    return member ? getInitials(member.name) : '?';
  }

  // The `task` input is updated only when Angular runs change detection. Right after an
  // "await" it can still be the old value, so after saves we read from the store.
  private latest(): Task {
    return this.taskStore.selectedTask() ?? this.task();
  }

  private async save(updates: UpdateTaskPayload): Promise<boolean> {
    this.saveState.set('saving');
    const ok = await this.taskStore.updateTask(this.task().id, updates);
    this.saveState.set(ok ? 'saved' : 'error');
    return ok;
  }

  // Sends only the text fields that really changed
  private async persistText(): Promise<void> {
    if (!this.form.valid) return;

    const task = this.latest();
    const { title, description } = this.form.getRawValue();
    const updates: UpdateTaskPayload = {};

    if (title.trim() !== task.title) updates.title = title.trim();

    const nextDescription = description.trim() || null; // an empty text is saved as null
    if (nextDescription !== task.description)
      updates.description = nextDescription;

    if (Object.keys(updates).length > 0) await this.save(updates);
  }

  private syncFormWithTask(): void {
    toObservable(this.task)
      .pipe(
        distinctUntilChanged((a, b) => a.id === b.id),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((task) => {
        // reset() also makes the form pristine, so loading never triggers a save
        this.form.reset({
          title: task.title,
          description: task.description ?? '',
        });
      });
  }

  private setupTextAutosave(): void {
    this.form.valueChanges
      .pipe(
        debounceTime(800),
        filter(() => this.form.valid && this.form.dirty),
        concatMap(() => this.persistText()), // one save at a time, in order
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe();
  }
}
