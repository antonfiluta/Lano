import { Component, inject } from '@angular/core';
import { MembersStore } from '@core/stores/members.store';
import { TaskStore } from '@core/stores/task.store';
import {
  TaskPriority,
  TaskStatus,
} from '@features/board-tasks/models/tasks.models';
import {
  DUE_OPTIONS,
  SORT_OPTIONS,
  UNASSIGNED,
} from '@features/board-tasks/utils/task-filters';

const CHIP_BASE =
  'rounded-md border px-2 py-1 text-xs font-medium capitalize transition-colors';
const CHIP_ON =
  'border-primary-400 bg-primary-500/10 text-primary-600 dark:text-primary-300';
const CHIP_OFF =
  'border-surface-200 dark:border-surface-700 text-surface-500 hover:bg-surface-100/80 dark:hover:bg-surface-800/60';

@Component({
  selector: 'app-task-toolbar',
  templateUrl: './task-toolbar.html',
  styleUrl: './task-toolbar.css',
})
export class TaskToolbar {
  protected readonly store = inject(TaskStore);
  protected readonly members = inject(MembersStore).members;

  protected readonly filters = this.store.filters;
  protected readonly statuses: TaskStatus[] = [
    'to-do',
    'in-progress',
    'completed',
  ];
  protected readonly priorities: TaskPriority[] = ['low', 'medium', 'high'];
  protected readonly dueOptions = DUE_OPTIONS;
  protected readonly sortOptions = SORT_OPTIONS;
  protected readonly unassigned = UNASSIGNED;

  protected chipClass(active: boolean): string {
    return `${CHIP_BASE} ${active ? CHIP_ON : CHIP_OFF}`;
  }

  protected setSearch(search: string): void {
    this.store.setFilters({ search });
  }

  protected toggleStatus(status: TaskStatus): void {
    const current = this.filters().statuses;
    this.store.setFilters({
      statuses: current.includes(status)
        ? current.filter((item) => item !== status)
        : [...current, status],
    });
  }

  protected togglePriority(priority: TaskPriority): void {
    const current = this.filters().priorities;
    this.store.setFilters({
      priorities: current.includes(priority)
        ? current.filter((item) => item !== priority)
        : [...current, priority],
    });
  }

  protected setAssignee(value: string): void {
    this.store.setFilters({ assignee: value === '' ? null : value });
  }

  // For the next two methods we search in the allowed list instead of using "as",
  // so a wrong string can never become a wrong type.
  protected setDue(value: string): void {
    const option = this.dueOptions.find((item) => item.value === value);
    if (option) this.store.setFilters({ due: option.value });
  }

  protected setSort(value: string): void {
    const option = this.sortOptions.find((item) => item.value === value);
    if (option) this.store.setSortOption(option.value);
  }

  protected toggleDirection(): void {
    this.store.setSortType(this.store.sortType() === 'asc' ? 'desc' : 'asc');
  }

  protected clear(): void {
    this.store.resetFilters();
  }
}
