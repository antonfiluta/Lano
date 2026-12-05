import { Component, computed, input, output } from '@angular/core';
import { Hobby, HobbyPeriod } from '@features/habits/models/hobby.models';
import {
  formatHours,
  goalForPeriod,
  GRID_COLUMNS,
  pickCellHours,
  sumHours,
} from '@features/habits/utils/hobby-math';
import { FIELD_CLASS } from '@features/settings/utils/settings.styles';

type PaceStatus = 'done' | 'on-pace' | 'behind' | 'missed' | 'upcoming';

const PACE: Record<PaceStatus, { label: string; chip: string }> = {
  done: {
    label: 'Goal reached',
    chip: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  },
  'on-pace': {
    label: 'On pace',
    chip: 'bg-primary-500/10 text-primary-600 dark:text-primary-300',
  },
  behind: {
    label: 'Behind',
    chip: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  },
  missed: {
    label: 'Missed',
    chip: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
  },
  upcoming: {
    label: 'Upcoming',
    chip: 'bg-surface-100 dark:bg-surface-800 text-surface-500 dark:text-surface-400',
  },
};

@Component({
  selector: 'app-hobby-block',
  templateUrl: './hobby-block.html',
  styleUrl: './hobby-block.css',
})
export class HobbyBlock {
  public readonly hobby = input.required<Hobby>();
  public readonly period = input.required<HobbyPeriod>();
  public readonly rows = input.required<number>();
  public readonly weeklyGoalChange = output<number>();

  protected readonly fieldClass = FIELD_CLASS;
  protected readonly columns = GRID_COLUMNS;

  protected readonly hours = computed(() =>
    sumHours(this.hobby().logs, this.period()),
  );
  protected readonly goal = computed(() =>
    goalForPeriod(this.hobby(), this.period()),
  );
  protected readonly cellHours = computed(() =>
    pickCellHours(this.goal(), this.rows()),
  );
  protected readonly capacity = computed(
    () => this.rows() * GRID_COLUMNS * this.cellHours(),
  );

  // The part of every cell that is filled (0..1). Cells are filled column after column,
  // so the whole block fills from left to right.
  protected readonly cells = computed(() => {
    const step = this.cellHours();
    const hours = this.hours();
    return Array.from({ length: this.rows() * GRID_COLUMNS }, (_, index) =>
      Math.min(1, Math.max(0, (hours - index * step) / step)),
    );
  });

  protected readonly goalLeft = computed(() =>
    Math.min(100, (this.goal() / this.capacity()) * 100),
  );
  protected readonly overflow = computed(() =>
    Math.max(0, this.hours() - this.capacity()),
  );
  protected readonly reached = computed(() => this.hours() >= this.goal());

  protected readonly hoursLabel = computed(() => formatHours(this.hours()));
  protected readonly goalLabel = computed(() => formatHours(this.goal()));
  protected readonly cellLabel = computed(() => formatHours(this.cellHours()));
  protected readonly percent = computed(() =>
    this.goal() > 0 ? Math.round((this.hours() / this.goal()) * 100) : 0,
  );

  protected readonly pace = computed(() => {
    const elapsed = this.period().elapsed;
    let status: PaceStatus;

    if (this.reached()) status = 'done';
    else if (elapsed >= 1) status = 'missed';
    else if (elapsed <= 0) status = 'upcoming';
    else status = this.hours() >= this.goal() * elapsed ? 'on-pace' : 'behind';

    return PACE[status];
  });

  protected changeGoal(input: HTMLInputElement): void {
    const value = Number(input.value);
    if (!Number.isFinite(value) || value < 0.5 || value > 80) {
      input.value = String(this.hobby().weeklyGoalHours); // an invalid value: show the old one again
      return;
    }
    this.weeklyGoalChange.emit(value);
  }
}
