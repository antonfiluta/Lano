import {
  Component,
  computed,
  inject,
  input,
  OnInit,
  signal,
} from '@angular/core';
import { MembersStore } from '@core/stores/members.store';
import { TaskStore } from '@core/stores/task.store';
import { Task } from '@features/board-tasks/models/tasks.models';
import { TaskDetails } from '@features/board-tasks/ui/task-details/task-details';
import { TaskToolbar } from '@features/board-tasks/ui/task-toolbar/task-toolbar';
import { PRIORITY_STRIPE } from '@features/board-tasks/utils/task-styles';
import { toLocalDateString } from '@shared/utils/date.utils';
import { getInitials } from '@shared/utils/text.utils';

interface CalendarDay {
  date: string; // 'YYYY-MM-DD'
  day: number;
  inMonth: boolean;
  isToday: boolean;
  tasks: Task[];
}

const startOfMonth = (date: Date): Date =>
  new Date(date.getFullYear(), date.getMonth(), 1);

@Component({
  selector: 'app-calendar-view',
  imports: [TaskToolbar, TaskDetails],
  templateUrl: './calendar-view.html',
  styleUrl: './calendar-view.css',
})
export class CalendarView implements OnInit {
  public readonly boardId = input.required<string>();

  private readonly taskStore = inject(TaskStore);
  private readonly membersStore = inject(MembersStore);

  protected readonly weekdays = [
    'Mon',
    'Tue',
    'Wed',
    'Thu',
    'Fri',
    'Sat',
    'Sun',
  ];
  protected readonly priorityStripe = PRIORITY_STRIPE;

  // The first day of the shown month
  protected readonly cursor = signal(startOfMonth(new Date()));

  protected readonly monthLabel = computed(() =>
    this.cursor().toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    }),
  );

  // The tasks come already filtered and sorted from the store
  private readonly byDate = computed(() => {
    const map = new Map<string, Task[]>();
    for (const task of this.taskStore.listTasks()) {
      if (!task.dueDate) continue;
      const list = map.get(task.dueDate);
      if (list) list.push(task);
      else map.set(task.dueDate, [task]);
    }
    return map;
  });

  protected readonly unscheduled = computed(() =>
    this.taskStore.listTasks().filter((task) => task.dueDate === null),
  );

  protected readonly days = computed<CalendarDay[]>(() => {
    const cursor = this.cursor();
    const year = cursor.getFullYear();
    const month = cursor.getMonth();

    const offset = (new Date(year, month, 1).getDay() + 6) % 7; // Monday is the first column
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const weeks = Math.ceil((offset + daysInMonth) / 7);
    const today = toLocalDateString();
    const byDate = this.byDate();

    return Array.from({ length: weeks * 7 }, (_, index) => {
      const date = new Date(year, month, 1 - offset + index); // overflow days are handled by Date
      const key = toLocalDateString(date);
      return {
        date: key,
        day: date.getDate(),
        inMonth: date.getMonth() === month,
        isToday: key === today,
        tasks: byDate.get(key) ?? [],
      };
    });
  });

  ngOnInit(): void {
    void this.membersStore.load(this.boardId());
  }

  protected shiftMonth(delta: number): void {
    this.cursor.update(
      (date) => new Date(date.getFullYear(), date.getMonth() + delta, 1),
    );
  }

  protected goToday(): void {
    this.cursor.set(startOfMonth(new Date()));
  }

  protected addTask(date: string): void {
    void this.taskStore.addTask(this.boardId(), {
      title: 'New Task',
      dueDate: date,
    });
  }

  protected openTask(task: Task): void {
    this.taskStore.selectTask(task.id);
  }

  protected initialsOf(userId: string | null): string {
    const member = userId
      ? this.membersStore.byUserId().get(userId)
      : undefined;
    return member ? getInitials(member.name) : '';
  }
}
