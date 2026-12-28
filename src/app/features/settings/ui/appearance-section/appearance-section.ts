import { Component, inject } from '@angular/core';
import { ThemeMode } from '@features/theme/models/theme.model';
import {
  PRIMARY_COLORS,
  SURFACE_COLORS,
  SURFACE_PALETTES,
} from '@features/theme/utils/theme.constants';
import { SECONDARY_BUTTON } from '@features/settings/utils/settings.styles';
import { ColorButton } from '@shared/ui/color-button/color-button';
import { AppThemeService } from '@core/services/theme.service';

@Component({
  selector: 'app-appearance-section',
  imports: [ColorButton],
  templateUrl: './appearance-section.html',
  styleUrl: './appearance-section.css',
  host: {
    class:
      'border-surface-200/50 dark:border-surface-700/50 dark:bg-surface-900/70 block rounded-xl border bg-white/70 p-5 shadow-sm backdrop-blur-sm',
  },
})
export class AppearanceSection {
  protected readonly store = inject(AppThemeService);

  protected readonly primaryColors = PRIMARY_COLORS;
  protected readonly surfaceColors = SURFACE_COLORS;
  protected readonly surfacePalettes = SURFACE_PALETTES;
  protected readonly secondaryButton = SECONDARY_BUTTON;

  protected readonly modes: {
    value: ThemeMode;
    label: string;
    icon: string;
  }[] = [
    { value: ThemeMode.Light, label: 'Light', icon: 'pi-sun' },
    { value: ThemeMode.Dark, label: 'Dark', icon: 'pi-moon' },
    { value: ThemeMode.System, label: 'System', icon: 'pi-desktop' },
  ];

  protected reset(): void {
    this.store.setMode(ThemeMode.System);
    this.store.setPrimary('emerald');
    this.store.setSurface('gray');
  }
}
