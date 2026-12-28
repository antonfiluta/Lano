import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { PrimaryColor, SurfaceColor } from '@features/theme/models/theme.model';
import {
  PRIMARY_COLORS,
  SURFACE_COLORS,
  SURFACE_PALETTES,
} from '@features/theme/utils/theme.constants';
import { ButtonModule } from 'primeng/button';
import { PopoverModule } from 'primeng/popover';
import { ColorButton } from '@shared/ui/color-button/color-button';
import { AppThemeService } from '@core/services/theme.service';

@Component({
  selector: 'app-color-switcher',
  imports: [CommonModule, ButtonModule, PopoverModule, ColorButton],
  templateUrl: './color-switcher.html',
  styleUrl: './color-switcher.css',
})
export class ColorSwitcher {
  protected store = inject(AppThemeService);

  protected primaryColors = PRIMARY_COLORS;
  protected surfaceColors = SURFACE_COLORS;
  protected surfacePalettes = SURFACE_PALETTES;

  public setPrimary(color: PrimaryColor) {
    this.store.setPrimary(color);
  }

  public setSurface(color: SurfaceColor) {
    this.store.setSurface(color);
  }
}
