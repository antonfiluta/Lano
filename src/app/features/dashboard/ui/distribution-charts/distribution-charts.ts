import { Component, computed, inject } from '@angular/core';
import { DashboardStore } from '@core/stores/dashboard.store';
import { ChartTheme } from '@features/dashboard/services/chart-theme';
import { barOptions } from '@features/dashboard/utils/chart-options';
import type { ChartData, ChartOptions } from 'chart.js';
import { ChartModule } from 'primeng/chart';
import { SkeletonModule } from 'primeng/skeleton';

@Component({
  selector: 'app-distribution-charts',
  imports: [ChartModule, SkeletonModule],
  templateUrl: './distribution-charts.html',
  styleUrl: './distribution-charts.css',
  host: {
    class:
      'border-surface-200/50 dark:border-surface-700/50 dark:bg-surface-900/70 block rounded-xl border bg-white/70 p-4 shadow-sm backdrop-blur-sm',
  },
})
export class DistributionCharts {
  private readonly palette = inject(ChartTheme).palette;

  protected readonly insights = inject(DashboardStore).insights;

  protected readonly statusTotal = computed(() => {
    const byStatus = this.insights()?.byStatus;
    return byStatus
      ? byStatus['to-do'] + byStatus['in-progress'] + byStatus.completed
      : 0;
  });

  protected readonly priorityTotal = computed(() => {
    const byPriority = this.insights()?.byPriority;
    return byPriority
      ? byPriority.low + byPriority.medium + byPriority.high
      : 0;
  });

  protected readonly statusData = computed<ChartData<'doughnut'>>(() => {
    const byStatus = this.insights()?.byStatus;
    const palette = this.palette();
    return {
      labels: ['To-do', 'In progress', 'Completed'],
      datasets: [
        {
          data: byStatus
            ? [byStatus['to-do'], byStatus['in-progress'], byStatus.completed]
            : [],
          backgroundColor: [
            palette.todo,
            palette.inProgress,
            palette.completed,
          ],
          borderColor: palette.surface,
          borderWidth: 2,
        },
      ],
    };
  });

  protected readonly statusOptions = computed<ChartOptions<'doughnut'>>(() => ({
    responsive: true,
    maintainAspectRatio: false,
    cutout: '68%',
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          color: this.palette().text,
          usePointStyle: true,
          boxWidth: 8,
        },
      },
    },
  }));

  protected readonly priorityData = computed<ChartData<'bar'>>(() => {
    const byPriority = this.insights()?.byPriority;
    const palette = this.palette();
    return {
      labels: ['Low', 'Medium', 'High'],
      datasets: [
        {
          label: 'Open tasks',
          data: byPriority
            ? [byPriority.low, byPriority.medium, byPriority.high]
            : [],
          backgroundColor: [palette.low, palette.medium, palette.high],
          borderRadius: 6,
          maxBarThickness: 44,
        },
      ],
    };
  });

  protected readonly priorityOptions = computed(() =>
    barOptions(this.palette()),
  );
}
