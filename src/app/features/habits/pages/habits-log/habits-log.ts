import { Component, computed, signal } from '@angular/core';
import { Hobby, HobbyTerm } from '@features/habits/models/hobby.models';
import { HobbyBlock } from '@features/habits/ui/hobby-block/hobby-block';
import { createHobbyTestData } from '@features/habits/utils/hobby-test-data';
import {
  formatHours,
  getPeriod,
  goalForPeriod,
  ROW_OPTIONS,
  sumHours,
} from '@features/habits/utils/hobby-math';

@Component({
  selector: 'app-habits-log',
  imports: [HobbyBlock],
  templateUrl: './habits-log.html',
  styleUrl: './habits-log.css',
})
export class HabitsLog {
  private readonly today = new Date();

  protected readonly terms: { value: HobbyTerm; label: string }[] = [
    { value: 'week', label: 'Week' },
    { value: 'month', label: 'Month' },
    { value: 'quarter', label: 'Quarter' },
  ];
  protected readonly rowOptions = ROW_OPTIONS;

  // TEST DATA: it will be replaced by the store and the API
  protected readonly hobbies = signal<Hobby[]>(createHobbyTestData(this.today));

  protected readonly term = signal<HobbyTerm>('month');
  protected readonly offset = signal(0); // 0 = the current period, -1 = the previous one
  protected readonly rows = signal(5);

  protected readonly period = computed(() =>
    getPeriod(this.term(), this.offset(), this.today),
  );

  protected readonly summary = computed(() => {
    const period = this.period();
    const stats = this.hobbies().map((hobby) => ({
      name: hobby.name,
      hours: sumHours(hobby.logs, period),
      reached: sumHours(hobby.logs, period) >= goalForPeriod(hobby, period),
    }));

    const total = stats.reduce((sum, item) => sum + item.hours, 0);
    const top = stats.reduce(
      (best, item) => (item.hours > best.hours ? item : best),
      stats[0],
    );

    return {
      total: formatHours(total),
      reached: `${stats.filter((item) => item.reached).length} / ${stats.length}`,
      top: top && top.hours > 0 ? top.name : '—',
    };
  });

  protected setTerm(term: HobbyTerm): void {
    this.term.set(term);
    this.offset.set(0);
  }

  protected shift(delta: number): void {
    this.offset.update((value) => value + delta);
  }

  protected setWeeklyGoal(hobbyId: string, weeklyGoalHours: number): void {
    this.hobbies.update((list) =>
      list.map((hobby) =>
        hobby.id === hobbyId ? { ...hobby, weeklyGoalHours } : hobby,
      ),
    );
  }
}
