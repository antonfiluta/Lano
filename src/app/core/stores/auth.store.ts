import { HttpErrorResponse } from '@angular/common/http';
import { computed, inject } from '@angular/core';
import { AuthRepository } from '@core/repositories/auth.repository';
import { UserRepository } from '@core/repositories/user.repository';
import { AuthSessionService } from '@core/services/auth-session.service';
import { AppErrorHandler } from '@core/services/error-handler';
import { NotificationsService } from '@core/services/notifications.service';
import {
  AuthResponse,
  ChangePasswordData,
  DeleteAccountResult,
  LoginData,
  RegisterData,
  UpdateProfileData,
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

// The server answers OWNS_SHARED_BOARDS with the titles of the boards in `details.boards`
function sharedBoardsFrom(error: unknown): string[] | null {
  if (!(error instanceof HttpErrorResponse)) return null;

  const body: unknown = error.error;
  if (typeof body !== 'object' || body === null || !('code' in body))
    return null;
  if (body.code !== 'OWNS_SHARED_BOARDS') return null;

  const details = 'details' in body ? body.details : null;
  if (
    typeof details === 'object' &&
    details !== null &&
    'boards' in details &&
    Array.isArray(details.boards)
  ) {
    return details.boards.filter(
      (item): item is string => typeof item === 'string',
    );
  }
  return [];
}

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
      userRepo = inject(UserRepository),
      session = inject(AuthSessionService),
      errorHandler = inject(AppErrorHandler),
      notify = inject(NotificationsService),
      redirectService = inject(RedirectService),
    ) => {
      // Clears everything on this device and goes to the sign-in page
      const endSession = async (): Promise<void> => {
        session.setAccessToken(null);
        patchState(store, { user: null, isLoading: false });
        await redirectService.redirectUser(true);
      };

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
          await endSession();
        }
      };

      // Signs out every device. If the server cannot be reached we stay signed in,
      // because the user expects ALL devices to be signed out.
      const logoutAll = async (): Promise<void> => {
        if (store.isLoading()) return;
        patchState(store, { isLoading: true });

        try {
          await firstValueFrom(authRepo.logoutAll());
        } catch (error) {
          errorHandler.handle(error, 'AuthStore.logoutAll');
          patchState(store, { isLoading: false });
          return;
        }
        notify.info({ detail: 'You have been signed out on all devices.' });
        await endSession();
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

      const updateProfile = async (
        payload: UpdateProfileData,
      ): Promise<boolean> => {
        try {
          const user = await firstValueFrom(userRepo.updateProfile(payload));
          patchState(store, { user }); // the header and the sidebar update at once
          notify.success({ detail: 'Profile updated.' });
          return true;
        } catch (error) {
          errorHandler.handle(error, 'AuthStore.updateProfile');
          return false;
        }
      };

      // The server ends all other sessions and gives this device a new token
      const changePassword = async (
        data: ChangePasswordData,
      ): Promise<boolean> => {
        try {
          const { user, accessToken } = await firstValueFrom(
            authRepo.changePassword(data),
          );
          session.setAccessToken(accessToken);
          patchState(store, { user });
          notify.success({
            detail:
              'Password changed. Your other devices will be signed out soon.',
          });
          return true;
        } catch (error) {
          errorHandler.handle(error, 'AuthStore.changePassword');
          return false;
        }
      };

      const deleteAccount = async (
        password: string,
      ): Promise<DeleteAccountResult> => {
        if (store.isLoading()) return { ok: false, boards: [] };
        patchState(store, { isLoading: true });

        try {
          await firstValueFrom(userRepo.deleteAccount(password));
        } catch (error) {
          patchState(store, { isLoading: false });

          const boards = sharedBoardsFrom(error);
          if (boards) return { ok: false, boards }; // the dialog explains it, no toast

          errorHandler.handle(error, 'AuthStore.deleteAccount');
          return { ok: false, boards: [] };
        }

        notify.info({ detail: 'Your account has been deleted.' });
        await endSession();
        return { ok: true };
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
        logoutAll,
        expireSession,
        updateProfile,
        changePassword,
        deleteAccount,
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
