import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DashboardStore } from '@core/stores/dashboard.store';
import { FocusTask } from '@features/dashboard/models/dashboard.models';
import { PRIORITY_STRIPE } from '@features/tasks/utils/task-styles';
import { SkeletonModule } from 'primeng/skeleton';

const SHOWN_PER_GROUP = 5;

@Component({
  selector: 'app-focus-list',
  imports: [DatePipe, RouterLink, SkeletonModule],
  templateUrl: './focus-list.html',
  styleUrl: './focus-list.css',
  host: {
    class:
      'border-surface-200/50 dark:border-surface-700/50 dark:bg-surface-900/70 block rounded-xl border bg-white/70 p-4 shadow-sm backdrop-blur-sm',
  },
})
export class FocusList {
  private readonly store = inject(DashboardStore);

  protected readonly focus = this.store.focus;
  protected readonly count = this.store.focusCount;
  protected readonly priorityStripe = PRIORITY_STRIPE;

  protected readonly groups = computed(() => {
    const focus = this.focus();
    if (!focus) return [];

    const make = (
      key: string,
      label: string,
      color: string,
      tasks: FocusTask[],
    ) => ({
      key,
      label,
      color,
      total: tasks.length,
      shown: tasks.slice(0, SHOWN_PER_GROUP),
    });

    return [
      make('overdue', 'Overdue', 'text-rose-500', focus.overdue),
      make('today', 'Due today', 'text-primary-500', focus.today),
      make(
        'upcoming',
        'Next 7 days',
        'text-surface-500 dark:text-surface-400',
        focus.upcoming,
      ),
    ].filter((group) => group.total > 0);
  });
}
