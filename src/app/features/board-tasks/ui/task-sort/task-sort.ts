import { Component, inject } from '@angular/core';
import { TaskStore } from '@core/stores/task.store';
import {
  SortOptions,
  SortType,
} from '@features/board-tasks/models/tasks.models';
import { PrimeButton } from '@shared/ui/prime-button/prime-button';
import { PopoverModule } from 'primeng/popover';

@Component({
  selector: 'app-task-sort',
  imports: [PrimeButton, PopoverModule],
  templateUrl: './task-sort.html',
  styleUrl: './task-sort.css',
  host: { class: 'flex' },
})
export class TaskSort {
  private readonly store = inject(TaskStore);

  protected readonly sortOption = this.store.sortBy;
  protected readonly sortType = this.store.sortType;
  protected readonly isSorted = this.store.isSorted;

  protected readonly sortOptions: {
    value: SortOptions;
    label: string;
    icon: string;
  }[] = [
    { value: 'position', label: 'Manual order', icon: 'pi-hashtag' },
    { value: 'dueDate', label: 'Due date', icon: 'pi-calendar' },
    { value: 'priority', label: 'Priority', icon: 'pi-flag' },
    { value: 'status', label: 'Status', icon: 'pi-tag' },
    { value: 'title', label: 'Title', icon: 'pi-align-left' },
    { value: 'createdAt', label: 'Created', icon: 'pi-clock' },
  ];

  protected readonly sortTypes: {
    value: SortType;
    label: string;
    icon: string;
  }[] = [
    { value: 'asc', label: 'Asc', icon: 'pi-sort-amount-up' },
    { value: 'desc', label: 'Desc', icon: 'pi-sort-amount-down' },
  ];

  protected setSort(option: SortOptions): void {
    this.store.setSortOption(option);
  }

  protected setType(type: SortType): void {
    this.store.setSortType(type);
  }

  protected reset(): void {
    this.store.resetSort();
  }
}
