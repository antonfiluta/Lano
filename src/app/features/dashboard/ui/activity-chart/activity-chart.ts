import { Component, computed, inject } from '@angular/core';
import { DashboardStore } from '@core/stores/dashboard.store';
import { ChartTheme } from '@features/dashboard/services/chart-theme';
import { barOptions } from '@features/dashboard/utils/chart-options';
import { formatShortDate } from '@shared/utils/date.utils';
import type { ChartData } from 'chart.js';
import { ChartModule } from 'primeng/chart';
import { SkeletonModule } from 'primeng/skeleton';

@Component({
  selector: 'app-activity-chart',
  imports: [ChartModule, SkeletonModule],
  templateUrl: './activity-chart.html',
  styleUrl: './activity-chart.css',
  host: {
    class:
      'border-surface-200/50 dark:border-surface-700/50 dark:bg-surface-900/70 block rounded-xl border bg-white/70 p-4 shadow-sm backdrop-blur-sm',
  },
})
export class ActivityChart {
  private readonly palette = inject(ChartTheme).palette;

  protected readonly insights = inject(DashboardStore).insights;

  protected readonly total = computed(() =>
    (this.insights()?.days ?? []).reduce((sum, day) => sum + day.completed, 0),
  );

  protected readonly data = computed<ChartData<'bar'>>(() => {
    const days = this.insights()?.days ?? [];
    return {
      labels: days.map((day) => formatShortDate(day.date)),
      datasets: [
        {
          label: 'Completed',
          data: days.map((day) => day.completed),
          backgroundColor: this.palette().primary,
          borderRadius: 4,
          maxBarThickness: 18,
        },
      ],
    };
  });

  protected readonly options = computed(() => barOptions(this.palette()));
}
