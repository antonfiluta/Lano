import { Component, computed, inject } from '@angular/core';
import { DashboardStore } from '@core/stores/dashboard.store';
import { SkeletonModule } from 'primeng/skeleton';

interface Delta {
  label: string;
  icon: string;
  color: string;
}

@Component({
  selector: 'app-progress-tiles',
  imports: [SkeletonModule],
  templateUrl: './progress-tiles.html',
  styleUrl: './progress-tiles.css',
  host: { class: 'grid content-start gap-4' },
})
export class ProgressTiles {
  protected readonly insights = inject(DashboardStore).insights;

  protected readonly delta = computed<Delta | null>(() => {
    const week = this.insights()?.week;
    if (!week) return null;

    if (week.previous === 0) {
      return week.current === 0
        ? { label: 'No change', icon: 'pi-minus', color: 'text-surface-400' }
        : {
            label: 'New activity',
            icon: 'pi-arrow-up-right',
            color: 'text-emerald-500',
          };
    }

    const percent = Math.round(
      ((week.current - week.previous) / week.previous) * 100,
    );
    if (percent === 0)
      return {
        label: 'No change',
        icon: 'pi-minus',
        color: 'text-surface-400',
      };
    return percent > 0
      ? {
          label: `+${percent}%`,
          icon: 'pi-arrow-up-right',
          color: 'text-emerald-500',
        }
      : {
          label: `${percent}%`,
          icon: 'pi-arrow-down-right',
          color: 'text-rose-500',
        };
  });
}
