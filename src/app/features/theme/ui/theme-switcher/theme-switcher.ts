import { Component, computed, inject } from '@angular/core';
import { AppThemeService } from '@core/services/theme.service';
import { ThemeMode } from '@features/theme/models/theme.model';
import { ButtonModule } from 'primeng/button';

@Component({
  selector: 'app-theme-switcher',
  imports: [ButtonModule],
  templateUrl: './theme-switcher.html',
  styleUrl: './theme-switcher.css',
})
export class ThemeSwitcher {
  private store = inject(AppThemeService);

  public modeIcon = computed(() => (this.store.isDark() ? 'moon' : 'sun'));

  public toggleDarkMode() {
    this.store.setMode(this.store.isDark() ? ThemeMode.Light : ThemeMode.Dark);
  }
}
