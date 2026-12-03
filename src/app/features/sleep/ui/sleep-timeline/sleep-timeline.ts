import { Component, computed, input } from '@angular/core';
import {
  SleepAverages,
  SleepKind,
  SleepRow,
} from '@features/sleep/models/sleep.models';
import {
  clockFromRowMinutes,
  DAY_MINUTES,
} from '@features/sleep/utils/sleep-time';

// 9 labels: 12:00, 15:00, ... 00:00 (center) ... 12:00. The first and the last stay inside the card.
const TICKS = Array.from({ length: 9 }, (_, index) => ({
  label: clockFromRowMinutes(index * 180),
  left: index * 12.5,
  isMidnight: index === 4,
  shift:
    index === 0 ? '' : index === 8 ? '-translate-x-full' : '-translate-x-1/2',
}));

@Component({
  selector: 'app-sleep-timeline',
  templateUrl: './sleep-timeline.html',
  styleUrl: './sleep-timeline.css',
  host: {
    class:
      'border-surface-200/50 dark:border-surface-700/50 dark:bg-surface-900/70 block rounded-xl border bg-white/70 p-4 shadow-sm backdrop-blur-sm',
  },
})
export class SleepTimeline {
  public readonly rows = input.required<SleepRow[]>();
  public readonly averages = input<SleepAverages | null>(null);

  protected readonly ticks = TICKS;

  protected readonly kindClass: Record<SleepKind, string> = {
    night: 'bg-indigo-500 dark:bg-indigo-400',
    day: 'bg-amber-400 dark:bg-amber-300',
  };

  protected readonly hasData = computed(() =>
    this.rows().some((row) => row.segments.length > 0),
  );

  protected readonly bedLeft = computed(() => {
    const averages = this.averages();
    return averages ? (averages.bedtime / DAY_MINUTES) * 100 : null;
  });

  protected readonly wakeLeft = computed(() => {
    const averages = this.averages();
    return averages ? Math.min(100, (averages.wake / DAY_MINUTES) * 100) : null;
  });

  protected readonly bedLabel = computed(() => {
    const averages = this.averages();
    return averages ? clockFromRowMinutes(averages.bedtime) : '';
  });

  protected readonly wakeLabel = computed(() => {
    const averages = this.averages();
    return averages ? clockFromRowMinutes(averages.wake) : '';
  });
}
