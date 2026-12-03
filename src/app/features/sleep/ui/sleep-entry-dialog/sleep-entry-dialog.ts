import { Component, computed, model, output, signal } from '@angular/core';
import {
  NewSleepEntry,
  SleepKind,
  SleepQuality,
} from '@features/sleep/models/sleep.models';
import { formatDuration } from '@features/sleep/utils/sleep-time';
import {
  FIELD_CLASS,
  PRIMARY_BUTTON,
  SECONDARY_BUTTON,
} from '@features/settings/utils/settings.styles';
import {
  addDays,
  parseIsoDate,
  toLocalDateString,
} from '@shared/utils/date.utils';
import { DialogModule } from 'primeng/dialog';

function combine(date: string, time: string): Date {
  const [hours, minutes] = time.split(':').map(Number);
  const result = parseIsoDate(date);
  result.setHours(hours, minutes);
  return result;
}

@Component({
  selector: 'app-sleep-entry-dialog',
  imports: [DialogModule],
  templateUrl: './sleep-entry-dialog.html',
  styleUrl: './sleep-entry-dialog.css',
})
export class SleepEntryDialog {
  public readonly open = model(false);
  public readonly saved = output<NewSleepEntry>();

  protected readonly fieldClass = FIELD_CLASS;
  protected readonly primaryButton = PRIMARY_BUTTON;
  protected readonly secondaryButton = SECONDARY_BUTTON;

  protected readonly kinds: {
    value: SleepKind;
    label: string;
    icon: string;
  }[] = [
    { value: 'night', label: 'Night sleep', icon: 'pi-moon' },
    { value: 'day', label: 'Daytime sleep', icon: 'pi-sun' },
  ];
  protected readonly qualities: SleepQuality[] = [1, 2, 3, 4, 5];

  protected readonly kind = signal<SleepKind>('night');
  protected readonly date = signal('');
  protected readonly bedtime = signal('23:00');
  protected readonly wake = signal('07:00');
  protected readonly quality = signal<SleepQuality>(4);
  protected readonly note = signal('');

  // The wake-up is the next day when it is not later than the bedtime
  private readonly range = computed(() => {
    if (!this.date() || !this.bedtime() || !this.wake()) return null;

    const start = combine(this.date(), this.bedtime());
    const end = combine(this.date(), this.wake());
    if (end <= start) end.setDate(end.getDate() + 1);

    return { start, end, minutes: (end.getTime() - start.getTime()) / 60_000 };
  });

  protected readonly durationLabel = computed(() => {
    const range = this.range();
    return range ? formatDuration(range.minutes) : '—';
  });

  protected readonly isValid = computed(() => {
    const range = this.range();
    return range !== null && range.minutes >= 10 && range.minutes <= 16 * 60;
  });

  protected reset(): void {
    this.setKind('night');
    this.quality.set(4);
    this.note.set('');
  }

  protected setKind(kind: SleepKind): void {
    this.kind.set(kind);
    if (kind === 'night') {
      this.date.set(toLocalDateString(addDays(new Date(), -1))); // last night
      this.bedtime.set('23:00');
      this.wake.set('07:00');
    } else {
      this.date.set(toLocalDateString());
      this.bedtime.set('14:00');
      this.wake.set('14:30');
    }
  }

  protected submit(event: Event): void {
    event.preventDefault();

    const range = this.range();
    if (!range || !this.isValid()) return;

    this.saved.emit({
      start: range.start,
      end: range.end,
      kind: this.kind(),
      quality: this.quality(),
      note: this.note().trim(),
    });
    this.open.set(false);
  }
}
