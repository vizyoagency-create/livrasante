import { inject } from '@angular/core';
import {
  HttpInterceptorFn,
  HttpRequest,
  HttpHandlerFn,
  HttpErrorResponse,
  HttpEvent,
} from '@angular/common/http';
import { BehaviorSubject, throwError, from, Observable } from 'rxjs';
import { catchError, filter, switchMap, take } from 'rxjs/operators';
import { AuthService } from '../services/auth.service';
import { StorageService } from '../services/storage.service';
import { VizgoAuthErrorCode } from '../models/auth.models';

const PUBLIC_ROUTES = ['/auth/login', '/auth/register', '/auth/refresh'];

let isRefreshing = false;
const refreshTokenSubject = new BehaviorSubject<string | null>(null);

function isPublicRoute(url: string): boolean {
  return PUBLIC_ROUTES.some((route) => url.includes(route));
}

function addToken(req: HttpRequest<unknown>, token: string): HttpRequest<unknown> {
  return req.clone({
    setHeaders: { Authorization: `Bearer ${token}` },
  });
}

export const authInterceptor: HttpInterceptorFn = (
  req: HttpRequest<unknown>,
  next: HttpHandlerFn,
) => {
  if (isPublicRoute(req.url)) {
    return next(req);
  }

  const storage = inject(StorageService);
  const authService = inject(AuthService);

  return from(storage.getAccessToken()).pipe(
    switchMap((token) => {
      const request = token ? addToken(req, token) : req;
      return next(request).pipe(
        catchError((error: HttpErrorResponse) => {
          if (error.status !== 401) {
            return throwError(() => error);
          }
          return handle401(req, next, error, authService);
        }),
      );
    }),
  );
};

function handle401(
  req: HttpRequest<unknown>,
  next: HttpHandlerFn,
  error: HttpErrorResponse,
  authService: AuthService,
): Observable<HttpEvent<unknown>> {
  const errorCode = error.error?.code as VizgoAuthErrorCode | undefined;

  // Token invalid or not expired → logout immediately
  if (errorCode === VizgoAuthErrorCode.TOKEN_INVALID || errorCode === VizgoAuthErrorCode.INVALID_CREDENTIALS) {
    authService.logout().subscribe();
    return throwError(() => error);
  }

  // Token expired → try refresh
  if (!isRefreshing) {
    isRefreshing = true;
    refreshTokenSubject.next(null);

    return authService.refresh().pipe(
      switchMap((tokens) => {
        isRefreshing = false;
        refreshTokenSubject.next(tokens.accessToken);
        return next(addToken(req, tokens.accessToken));
      }),
      catchError((refreshError) => {
        isRefreshing = false;
        refreshTokenSubject.next(null);
        authService.logout().subscribe();
        return throwError(() => refreshError);
      }),
    );
  }

  // Another refresh is already in progress → wait for it
  return refreshTokenSubject.pipe(
    filter((token): token is string => token !== null),
    take(1),
    switchMap((token) => next(addToken(req, token))),
  );
}
