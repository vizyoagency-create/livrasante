import {
  HttpInterceptorFn,
  HttpRequest,
  HttpHandlerFn,
  HttpEvent,
  HttpErrorResponse,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { BehaviorSubject, Observable, throwError } from 'rxjs';
import { catchError, filter, switchMap, take } from 'rxjs/operators';
import { StorageService } from '../services/storage.service';
import { AuthService } from '../services/auth.service';
import { VizgoAuthErrorCode } from '../models/auth.models';

const PUBLIC_ROUTES = ['/auth/login', '/auth/register', '/auth/refresh'];

let isRefreshing = false;
const refreshTokenSubject = new BehaviorSubject<string | null>(null);

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const storage = inject(StorageService);
  const authService = inject(AuthService);

  if (PUBLIC_ROUTES.some((route) => req.url.includes(route))) {
    return next(req);
  }

  const token = storage.getAccessToken();
  const authedReq = token ? addToken(req, token) : req;

  return next(authedReq).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status !== 401) {
        return throwError(() => error);
      }

      const errorCode = error.error?.code as VizgoAuthErrorCode | undefined;

      if (
        errorCode === VizgoAuthErrorCode.TOKEN_INVALID ||
        errorCode === VizgoAuthErrorCode.INVALID_CREDENTIALS
      ) {
        authService.logout();
        return throwError(() => error);
      }

      return handleTokenRefresh(req, next, authService);
    })
  );
};

function addToken(
  req: HttpRequest<unknown>,
  token: string
): HttpRequest<unknown> {
  return req.clone({
    setHeaders: { Authorization: `Bearer ${token}` },
  });
}

function handleTokenRefresh(
  req: HttpRequest<unknown>,
  next: HttpHandlerFn,
  authService: AuthService
): Observable<HttpEvent<unknown>> {
  if (!isRefreshing) {
    isRefreshing = true;
    refreshTokenSubject.next(null);

    return new Observable<HttpEvent<unknown>>((subscriber) => {
      authService
        .refresh()
        .then((newToken) => {
          isRefreshing = false;
          refreshTokenSubject.next(newToken);
          next(addToken(req, newToken)).subscribe(subscriber);
        })
        .catch((err) => {
          isRefreshing = false;
          refreshTokenSubject.next(null);
          authService.logout();
          subscriber.error(err);
        });
    });
  }

  return refreshTokenSubject.pipe(
    filter((token): token is string => token !== null),
    take(1),
    switchMap((token) => next(addToken(req, token)))
  );
}
