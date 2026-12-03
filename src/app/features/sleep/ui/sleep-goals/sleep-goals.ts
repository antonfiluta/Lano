import { Component, computed, input, signal } from '@angular/core';
import {
  SleepAverages,
  SleepGoalValues,
} from '@features/sleep/models/sleep.models';
import {
  clockFromRowMinutes,
  formatDuration,
  rowMinutesFromClock,
} from '@features/sleep/utils/sleep-time';
import { FIELD_CLASS } from '@features/settings/utils/settings.styles';

type GoalKey = 'bedtime' | 'wake' | 'duration';
type GoalStatus = 'ok' | 'off' | 'none';

interface GoalItem {
  key: GoalKey;
  label: string;
  icon: string;
  inputType: 'time' | 'number';
  goalValue: string;
  step: string | null;
  actual: string | null;
  diff: string;
  status: GoalStatus;
}

const TOLERANCE_MINUTES = 30;

const STATUS_CHIP: Record<GoalStatus, string> = {
  ok: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  off: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  none: 'bg-surface-100 dark:bg-surface-800 text-surface-500 dark:text-surface-400',
};

function compare(
  actual: number | null,
  goal: number,
  words: [string, string],
): { diff: string; status: GoalStatus } {
  if (actual === null) return { diff: 'No data', status: 'none' };

  const delta = Math.round(actual - goal);
  if (Math.abs(delta) < 5) return { diff: 'On target', status: 'ok' };

  return {
    diff: `${formatDuration(Math.abs(delta))} ${delta > 0 ? words[0] : words[1]}`,
    status: Math.abs(delta) <= TOLERANCE_MINUTES ? 'ok' : 'off',
  };
}

@Component({
  selector: 'app-sleep-goals',
  templateUrl: './sleep-goals.html',
  styleUrl: './sleep-goals.css',
  host: {
    class:
      'border-surface-200/50 dark:border-surface-700/50 dark:bg-surface-900/70 block rounded-xl border bg-white/70 p-4 shadow-sm backdrop-blur-sm',
  },
})
export class SleepGoals {
  public readonly averages = input<SleepAverages | null>(null);

  protected readonly fieldClass = FIELD_CLASS;
  protected readonly statusChip = STATUS_CHIP;

  // Test values only: nothing is saved yet
  protected readonly goals = signal<SleepGoalValues>({
    bedtime: '23:00',
    wake: '07:00',
    durationHours: 8,
  });

  protected readonly items = computed<GoalItem[]>(() => {
    const goals = this.goals();
    const averages = this.averages();

    const bed = compare(
      averages?.bedtime ?? null,
      rowMinutesFromClock(goals.bedtime),
      ['later', 'earlier'],
    );
    const wake = compare(
      averages?.wake ?? null,
      rowMinutesFromClock(goals.wake),
      ['later', 'earlier'],
    );
    const duration = compare(
      averages?.duration ?? null,
      goals.durationHours * 60,
      ['more', 'less'],
    );

    return [
      {
        key: 'bedtime',
        label: 'Bedtime',
        icon: 'pi-moon',
        inputType: 'time',
        goalValue: goals.bedtime,
        step: null,
        actual: averages ? clockFromRowMinutes(averages.bedtime) : null,
        ...bed,
      },
      {
        key: 'wake',
        label: 'Wake up',
        icon: 'pi-sun',
        inputType: 'time',
        goalValue: goals.wake,
        step: null,
        actual: averages ? clockFromRowMinutes(averages.wake) : null,
        ...wake,
      },
      {
        key: 'duration',
        label: 'Sleep, hours',
        icon: 'pi-clock',
        inputType: 'number',
        goalValue: String(goals.durationHours),
        step: '0.25',
        actual: averages ? formatDuration(averages.duration) : null,
        ...duration,
      },
    ];
  });

  protected setGoal(key: GoalKey, value: string): void {
    if (!value) return;

    this.goals.update((goals) => {
      switch (key) {
        case 'bedtime':
          return { ...goals, bedtime: value };
        case 'wake':
          return { ...goals, wake: value };
        case 'duration':
          return {
            ...goals,
            durationHours: Math.min(14, Math.max(3, Number(value))),
          };
      }
    });
  }
}
