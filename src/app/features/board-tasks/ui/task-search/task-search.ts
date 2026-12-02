import { Component, inject } from '@angular/core';
import { TaskStore } from '@core/stores/task.store';
import { PrimeButton } from '@shared/ui/prime-button/prime-button';
import { PopoverModule } from 'primeng/popover';

@Component({
  selector: 'app-task-search',
  imports: [PrimeButton, PopoverModule],
  templateUrl: './task-search.html',
  styleUrl: './task-search.css',
  host: { class: 'flex' },
})
export class TaskSearch {
  private readonly store = inject(TaskStore);

  protected readonly filters = this.store.filters;
  protected readonly isActive = this.store.isSearching;
  protected readonly matches = this.store.filteredCount;
  protected readonly total = this.store.totalCount;

  protected setQuery(search: string): void {
    this.store.setFilters({ search });
  }

  protected clear(): void {
    this.store.setFilters({ search: '' });
  }
}
