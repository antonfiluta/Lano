import {
  computed,
  DOCUMENT,
  effect,
  inject,
  Injectable,
  signal,
} from '@angular/core';
import { AppThemeService } from '@core/services/theme.service';

export interface ChartPalette {
  text: string;
  muted: string;
  grid: string;
  surface: string;
  primary: string;
  todo: string;
  inProgress: string;
  completed: string;
  low: string;
  medium: string;
  high: string;
  overdue: string;
}

// Canvas cannot use CSS variables, so we read their real values from the page.
@Injectable({ providedIn: 'root' })
export class ChartTheme {
  private readonly theme = inject(AppThemeService);
  private readonly document = inject(DOCUMENT);
  private readonly version = signal(0);

  constructor() {
    // The theme changes the CSS variables a moment AFTER the state changes,
    // so we read them again one frame later.
    effect((onCleanup) => {
      this.theme.isDark();
      this.theme.primary();
      this.theme.surface();
      const frame = requestAnimationFrame(() =>
        this.version.update((value) => value + 1),
      );
      onCleanup(() => cancelAnimationFrame(frame));
    });
  }

  public readonly palette = computed<ChartPalette>(() => {
    this.version();
    const style = getComputedStyle(this.document.documentElement);
    const read = (name: string, fallback: string) =>
      style.getPropertyValue(name).trim() || fallback;

    return {
      text: read('--p-text-color', '#334155'),
      muted: read('--p-text-muted-color', '#64748b'),
      grid: read('--p-content-border-color', '#e2e8f0'),
      surface: read('--p-content-background', '#ffffff'),
      primary: read('--p-primary-500', '#10b981'),
      todo: read('--p-surface-400', '#94a3b8'),
      inProgress: read('--p-blue-500', '#3b82f6'),
      completed: read('--p-emerald-500', '#10b981'),
      low: read('--p-surface-300', '#cbd5e1'),
      medium: read('--p-amber-400', '#fbbf24'),
      high: read('--p-rose-400', '#fb7185'),
      overdue: read('--p-rose-500', '#f43f5e'),
    };
  });
}
