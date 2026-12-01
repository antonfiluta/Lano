import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import {
  provideRouter,
  TitleStrategy,
  withComponentInputBinding,
} from '@angular/router';
import { providePrimeNG } from 'primeng/config';
import { routes } from './app.routes';
import { AuthStore } from '@core/stores/auth.store';
import Aura from '@primeuix/themes/aura';
import { ThemeStore } from '@core/stores/theme.store';
import { MessageService } from 'primeng/api';
import { SupabaseService } from '@core/services/supabase.service';
import { AppTitleStrategy } from '@core/services/title.strategy';
import {
  provideHttpClient,
  withFetch,
  withInterceptors,
} from '@angular/common/http';
import { apiInterceptor } from '@core/interceptors/api.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    { provide: TitleStrategy, useClass: AppTitleStrategy },
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withFetch(), withInterceptors([apiInterceptor])),
    providePrimeNG({
      theme: {
        preset: Aura,
        options: {
          darkModeSelector: '.dark',
        },
      },
    }),
    MessageService,
    provideAppInitializer(() => {
      inject(ThemeStore);
      inject(AuthStore);
      inject(SupabaseService);
    }),
  ],
};
