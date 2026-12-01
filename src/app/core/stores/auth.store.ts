import { HttpErrorResponse } from '@angular/common/http';
import { computed, inject } from '@angular/core';
import { AuthRepository } from '@core/repositories/auth.repository';
import { AuthSessionService } from '@core/services/auth-session.service';
import { ErrorHandler } from '@core/services/error-handler';
import { NotificationsService } from '@core/services/notifications.service';
import {
  AuthResponse,
  LoginData,
  RegisterData,
  User,
} from '@features/auth/models/user.model';
import { RedirectService } from '@features/auth/services/redirect';
import {
  patchState,
  signalStore,
  withComputed,
  withHooks,
  withMethods,
  withState,
} from '@ngrx/signals';
import { firstValueFrom, Observable } from 'rxjs';

export interface AuthState {
  user: User | null;
  isLoading: boolean;
  initialized: boolean;
}

const initialAuthState: AuthState = {
  user: null,
  isLoading: false,
  initialized: false,
};

export const AuthStore = signalStore(
  { providedIn: 'root' },
  withState(initialAuthState),
  withComputed((store) => ({
    isAuthenticated: computed(() => store.user() !== null),
    displayName: computed(() => store.user()?.name ?? 'User'),
  })),
  withMethods(
    (
      store,
      authRepo = inject(AuthRepository),
      session = inject(AuthSessionService),
      errorHandler = inject(ErrorHandler),
      notify = inject(NotificationsService),
      redirectService = inject(RedirectService),
    ) => {
      const authenticate = async (
        request: () => Observable<AuthResponse>,
        message: string,
      ): Promise<boolean> => {
        if (store.isLoading()) return false;
        patchState(store, { isLoading: true });

        try {
          const { user, accessToken } = await firstValueFrom(request());
          session.setAccessToken(accessToken);
          patchState(store, { user });
          notify.success({ detail: message });
          await redirectService.redirectUser(false);
          return true;
        } catch (error) {
          errorHandler.handle(error, 'AuthStore.authenticate');
          return false;
        } finally {
          patchState(store, { isLoading: false });
        }
      };

      const login = (credentials: LoginData) =>
        authenticate(
          () => authRepo.login(credentials),
          'You have successfully signed in.',
        );

      const register = (credentials: RegisterData) =>
        authenticate(
          () => authRepo.register(credentials),
          'Your account has been created.',
        );

      const logout = async (): Promise<void> => {
        if (store.isLoading()) return;
        patchState(store, { isLoading: true });

        try {
          await firstValueFrom(authRepo.logout());
          notify.info({ detail: 'You have been signed out.' });
        } catch (error) {
          errorHandler.handle(error, 'AuthStore.logout');
        } finally {
          // Always clear the local state, even if the server was not reachable
          session.setAccessToken(null);
          patchState(store, { user: null, isLoading: false });
          await redirectService.redirectUser(true);
        }
      };

      // Called by the interceptor when the refresh token is not valid any more
      const expireSession = (): void => {
        if (!store.user()) return; // several failed requests call this: react only once
        session.setAccessToken(null);
        patchState(store, { user: null });
        notify.info({
          detail: 'Your session has expired. Please sign in again.',
        });
        void redirectService.redirectUser(true);
      };

      // Replaces getSession() / INITIAL_SESSION: the cookie tells us if we are signed in
      const initialize = async (): Promise<void> => {
        try {
          const { user } = await session.refresh();
          patchState(store, { user });
        } catch (error) {
          // 401 here is normal: the user is just not signed in. No toast.
          const notSignedIn =
            error instanceof HttpErrorResponse && error.status === 401;
          if (!notSignedIn) errorHandler.handle(error, 'AuthStore.initialize');
        } finally {
          patchState(store, { initialized: true });
        }
      };

      return {
        login,
        register,
        logout,
        expireSession,
        _initialize: initialize,
      };
    },
  ),
  withHooks({
    onInit(store) {
      void store._initialize();
    },
  }),
);
