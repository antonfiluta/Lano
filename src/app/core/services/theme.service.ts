import {
  computed,
  DestroyRef,
  DOCUMENT,
  effect,
  inject,
  Service,
  signal,
  untracked,
} from '@angular/core';
import {
  PrimaryColor,
  SurfaceColor,
  ThemeMode,
  ThemeState,
} from '@features/theme/models/theme.model';
import { AppErrorHandler } from './error-handler';
import {
  DARK_MEDIA_QUERY,
  DEFAULT_THEME,
  PRIMARY_COLOR_SCHEME,
  SURFACE_PALETTES,
  THEME_STORAGE_KEY,
} from '@features/theme/utils/theme.constants';
import { updatePreset, updateSurfacePalette } from '@primeuix/themes';
import { createPalette } from '@features/theme/utils/palette.builder';
import { isThemeState } from '@features/theme/utils/type.guards';

@Service()
export class AppThemeService {
  private readonly errorHandler = inject(AppErrorHandler);
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);

  private readonly systemDark = signal(false);

  public readonly mode = signal<ThemeMode>(DEFAULT_THEME.mode);
  public readonly primary = signal<PrimaryColor>(DEFAULT_THEME.primary);
  public readonly surface = signal<SurfaceColor>(DEFAULT_THEME.surface);

  public readonly isDark = computed(() => {
    const mode = this.mode();
    if (mode === 'dark') return true;
    if (mode === 'light') return false;
    return this.systemDark();
  });

  constructor() {
    this.watchSystemTheme();
    this.restore();

    effect(() =>
      this.document.documentElement.classList.toggle('dark', this.isDark()),
    );

    effect(() => {
      const primary = this.primary();
      const surface = this.surface();

      untracked(() => {
        updatePreset({
          semantic: {
            primary: createPalette(primary),
            colorScheme: PRIMARY_COLOR_SCHEME,
          },
        });
        updateSurfacePalette(SURFACE_PALETTES[surface]);
      });
    });

    effect(() =>
      this.persist({
        mode: this.mode(),
        primary: this.primary(),
        surface: this.surface(),
      }),
    );
  }

  public setMode(mode: ThemeMode) {
    this.mode.set(mode);
  }

  public setPrimary(primary: PrimaryColor): void {
    this.primary.set(primary);
  }

  public setSurface(surface: SurfaceColor): void {
    this.surface.set(surface);
  }

  private watchSystemTheme() {
    const query = this.document.defaultView?.matchMedia(DARK_MEDIA_QUERY);
    if (!query) return;

    this.systemDark.set(query.matches);

    const handler = (e: MediaQueryListEvent) => this.systemDark.set(e.matches);
    query.addEventListener('change', handler);

    this.destroyRef.onDestroy(() =>
      query.removeEventListener('change', handler),
    );
  }

  private restore() {
    let raw: string | null;

    try {
      raw = localStorage.getItem(THEME_STORAGE_KEY);
    } catch {
      const error = new Error('Incorrect Theme Settings Data');
      this.errorHandler.handle(error);
      return;
    }

    if (!raw) return;

    try {
      const saved: unknown = JSON.parse(raw);

      if (!isThemeState(saved)) {
        throw new Error('Incorrect Theme Settings Data');
      }

      this.setMode(saved.mode);
      this.setPrimary(saved.primary);
      this.setSurface(saved.surface);
    } catch (error) {
      this.errorHandler.handle(error);
      localStorage.removeItem(THEME_STORAGE_KEY);
    }
  }

  private persist(state: ThemeState) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      this.errorHandler.handle(error);
    }
  }
}
