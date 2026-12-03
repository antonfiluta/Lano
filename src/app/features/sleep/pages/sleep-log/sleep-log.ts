import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { NewSleepEntry } from '@features/sleep/models/sleep.models';
import { SleepEntryDialog } from '@features/sleep/ui/sleep-entry-dialog/sleep-entry-dialog';
import { SleepGoals } from '@features/sleep/ui/sleep-goals/sleep-goals';
import { SleepTimeline } from '@features/sleep/ui/sleep-timeline/sleep-timeline';
import {
  buildRows,
  clockFromRowMinutes,
  computeAverages,
  formatDuration,
} from '@features/sleep/utils/sleep-time';
import { createSleepTestData } from '@features/sleep/utils/sleep-test-data';
import { PRIMARY_BUTTON } from '@features/settings/utils/settings.styles';

const startOfMonth = (date: Date): Date =>
  new Date(date.getFullYear(), date.getMonth(), 1);

@Component({
  selector: 'app-sleep-log',
  imports: [SleepTimeline, SleepGoals, SleepEntryDialog],
  templateUrl: './sleep-log.html',
  styleUrl: './sleep-log.css',
})
export class SleepLog {
  private readonly destroyRef = inject(DestroyRef);

  protected readonly primaryButton = PRIMARY_BUTTON;
  protected readonly hours = Array.from({ length: 24 }, (_, hour) => ({
    value: hour,
    label: `${String(hour).padStart(2, '0')}:00`,
  }));

  // TEST DATA: it will be replaced by the store and the API
  private readonly entries = signal(createSleepTestData());

  // The "now" line moves once per minute
  private readonly clock = signal(new Date());

  protected readonly month = signal(startOfMonth(new Date()));
  protected readonly dialogOpen = signal(false);

  // Which sleeps are used for the average lines: the ones that START in this range
  protected readonly rangeFrom = signal(20);
  protected readonly rangeTo = signal(4);

  protected readonly monthLabel = computed(() =>
    this.month().toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    }),
  );
  protected readonly canGoNext = computed(
    () => this.month().getTime() < startOfMonth(this.clock()).getTime(),
  );
  protected readonly isCurrentMonth = computed(
    () => this.month().getTime() === startOfMonth(this.clock()).getTime(),
  );

  protected readonly rows = computed(() =>
    buildRows(this.entries(), this.month(), this.clock()),
  );
  protected readonly averages = computed(() =>
    computeAverages(
      this.entries(),
      this.month(),
      this.rangeFrom(),
      this.rangeTo(),
    ),
  );

  protected readonly summary = computed(() => {
    const averages = this.averages();
    return averages
      ? {
          bedtime: clockFromRowMinutes(averages.bedtime),
          wake: clockFromRowMinutes(averages.wake),
          duration: formatDuration(averages.duration),
          count: averages.count,
        }
      : null;
  });

  constructor() {
    const timer = setInterval(() => this.clock.set(new Date()), 60_000);
    this.destroyRef.onDestroy(() => clearInterval(timer));
  }

  protected shiftMonth(delta: number): void {
    this.month.update(
      (date) => new Date(date.getFullYear(), date.getMonth() + delta, 1),
    );
  }

  protected goToday(): void {
    this.month.set(startOfMonth(new Date()));
  }

  protected addEntry(entry: NewSleepEntry): void {
    this.entries.update((list) => [
      ...list,
      { ...entry, id: crypto.randomUUID() },
    ]);
    this.month.set(startOfMonth(entry.start)); // show the month of the new note
  }
}
