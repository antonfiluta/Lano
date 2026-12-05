import { Hobby } from '@features/habits/models/hobby.models';
import { addDays, toLocalDateString } from '@shared/utils/date.utils';
import { createRandom } from '@shared/utils/seeded-random';

interface HobbySeed {
  id: string;
  name: string;
  icon: string;
  fill: string;
  weeklyGoalHours: number;
  chance: number; // chance to do it on a day
  average: number; // average hours on such a day
  weekendBoost: number;
}

const SEEDS: HobbySeed[] = [
  {
    id: 'guitar',
    name: 'Guitar',
    icon: 'headphones',
    fill: 'bg-emerald-500',
    weeklyGoalHours: 5,
    chance: 0.65,
    average: 0.9,
    weekendBoost: 1.2,
  },
  {
    id: 'photo',
    name: 'Photography',
    icon: 'camera',
    fill: 'bg-sky-500',
    weeklyGoalHours: 4,
    chance: 0.2,
    average: 1.6,
    weekendBoost: 2.5,
  },
  {
    id: 'reading',
    name: 'Reading',
    icon: 'book',
    fill: 'bg-violet-500',
    weeklyGoalHours: 7,
    chance: 0.8,
    average: 1,
    weekendBoost: 1.1,
  },
  {
    id: 'painting',
    name: 'Painting',
    icon: 'palette',
    fill: 'bg-amber-500',
    weeklyGoalHours: 2,
    chance: 0.2,
    average: 1.3,
    weekendBoost: 2,
  },
  {
    id: 'running',
    name: 'Running',
    icon: 'bolt',
    fill: 'bg-rose-500',
    weeklyGoalHours: 3,
    chance: 0.4,
    average: 0.75,
    weekendBoost: 1.4,
  },
];

export function createHobbyTestData(
  today: Date = new Date(),
  days = 200,
): Hobby[] {
  return SEEDS.map((seed, index) => {
    const random = createRandom(1000 + index * 77);
    const logs: Hobby['logs'] = [];

    for (let ago = days; ago >= 0; ago--) {
      const date = addDays(today, -ago);
      const weekend = date.getDay() === 0 || date.getDay() === 6;

      const happened =
        random() < seed.chance * (weekend ? seed.weekendBoost : 1);
      const hours = Math.max(
        0.25,
        Math.round(seed.average * (0.5 + random()) * 4) / 4,
      ); // quarters of an hour

      if (happened) logs.push({ date: toLocalDateString(date), hours });
    }

    const { chance, average, weekendBoost, ...hobby } = seed;
    console.log(chance, average, weekendBoost); //To avoid linter error
    return { ...hobby, logs };
  });
}
