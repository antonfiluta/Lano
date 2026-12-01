import {
  HttpErrorResponse,
  HttpInterceptorFn,
  HttpRequest,
} from '@angular/common/http';
import { inject, Injector } from '@angular/core';
import { AuthSessionService } from '@core/services/auth-session.service';
import { AuthStore } from '@core/stores/auth.store';
import { environment } from '@env/environment';
import { catchError, from, switchMap, throwError } from 'rxjs';

const PUBLIC_AUTH_URLS = [
  '/auth/login',
  '/auth/register',
  '/auth/refresh',
  '/auth/logout',
].map((path) => `${environment.apiUrl}${path}`);

const withToken = (req: HttpRequest<unknown>, token: string | null) =>
  token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

export const apiInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiUrl)) return next(req);

  // The refresh cookie is sent and received only with credentials
  const apiReq = req.clone({ withCredentials: true });

  if (PUBLIC_AUTH_URLS.some((url) => req.url.startsWith(url))) {
    return next(apiReq);
  }

  const session = inject(AuthSessionService);
  const injector = inject(Injector); // AuthStore is taken lazily, to avoid a circular dependency
  const usedToken = session.accessToken;

  return next(withToken(apiReq, usedToken)).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401) {
        return throwError(() => error);
      }

      return from(session.refreshIfStale(usedToken)).pipe(
        catchError((refreshError: unknown) => {
          injector.get(AuthStore).expireSession(); // refresh failed: the session is over
          return throwError(() => refreshError);
        }),
        // Only a failed REFRESH ends the session. A failed retry goes to the caller.
        switchMap((token) => next(withToken(apiReq, token))),
      );
    }),
  );
};
