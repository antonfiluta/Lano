import { SleepEntry, SleepQuality } from '@features/sleep/models/sleep.models';
import { createRandom } from '@shared/utils/seeded-random';

const NOTES = [
  'Felt rested',
  'Woke up twice',
  'Late coffee',
  'Read before bed',
  'Noisy neighbors',
  'Fell asleep fast',
  'Vivid dreams',
];

function qualityFor(
  durationMinutes: number,
  random: () => number,
): SleepQuality {
  const base =
    durationMinutes >= 480
      ? 5
      : durationMinutes >= 420
        ? 4
        : durationMinutes >= 360
          ? 3
          : 2;
  const adjust = random() < 0.25 ? -1 : 0;
  return Math.max(1, Math.min(5, base + adjust)) as SleepQuality;
}

// About 5 months of nights and naps, always ending "now"
export function createSleepTestData(
  now: Date = new Date(),
  days = 150,
): SleepEntry[] {
  const random = createRandom(20261203);
  const entries: SleepEntry[] = [];

  for (let ago = days; ago >= 0; ago--) {
    const day = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - ago,
    );
    const weekend = day.getDay() === 5 || day.getDay() === 6; // Friday and Saturday nights are later
    const badNight = random() < 0.07;

    // minutes after 00:00 of the day (more than 1440 = after midnight)
    const bed = badNight
      ? 26 * 60 + Math.round(random() * 50)
      : (weekend ? 24 * 60 + 20 : 22 * 60 + 50) +
        Math.round((random() - 0.5) * 70);
    const duration = badNight
      ? 6 * 60 + Math.round((random() - 0.5) * 60)
      : (weekend ? 8.6 : 7.5) * 60 + Math.round((random() - 0.5) * 90);

    const start = new Date(
      day.getFullYear(),
      day.getMonth(),
      day.getDate(),
      0,
      bed,
    );
    const end = new Date(
      day.getFullYear(),
      day.getMonth(),
      day.getDate(),
      0,
      bed + duration,
    );
    const note =
      random() < 0.35 ? NOTES[Math.floor(random() * NOTES.length)] : '';
    const quality = qualityFor(duration, random);

    if (end.getTime() <= now.getTime()) {
      entries.push({
        id: `night-${ago}`,
        start,
        end,
        kind: 'night',
        quality,
        note: badNight ? 'Could not fall asleep' : note,
      });
    }

    // A short nap in the afternoon
    const hasNap = random() < 0.3;
    const napBed = 13 * 60 + Math.round(random() * 150);
    const napLength = 20 + Math.round(random() * 40);
    const napStart = new Date(
      day.getFullYear(),
      day.getMonth(),
      day.getDate(),
      0,
      napBed,
    );
    const napEnd = new Date(
      day.getFullYear(),
      day.getMonth(),
      day.getDate(),
      0,
      napBed + napLength,
    );

    if (hasNap && napEnd.getTime() <= now.getTime()) {
      entries.push({
        id: `nap-${ago}`,
        start: napStart,
        end: napEnd,
        kind: 'day',
        quality: 3,
        note: 'Short nap',
      });
    }
  }

  return entries;
}
