import { inject, Injectable, signal, computed } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap, from, switchMap, catchError, of, throwError } from 'rxjs';
import { ApiService } from './api.service';
import { StorageService } from './storage.service';
import { PushNotificationService } from './push-notification.service';
import {
  AuthTokens,
  CompleteProfileData,
  LoginCredentials,
  MeResponse,
  RegisterData,
  SendOtpResponse,
  UserRole,
  VerifyOtpResponse,
} from '../models/auth.models';

const ROLE_REDIRECT_ROUTES: Record<string, string> = {
  [UserRole.CLIENT]: '/client/home',
  [UserRole.DRIVER]: '/driver/home',
};

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);
  private readonly storage = inject(StorageService);
  private readonly router = inject(Router);
  private readonly pushService = inject(PushNotificationService);

  private readonly _currentUser = signal<MeResponse | null>(null);
  private readonly _isLoading = signal(false);

  readonly currentUser = this._currentUser.asReadonly();
  readonly isLoading = this._isLoading.asReadonly();
  readonly isAuthenticated = computed(() => this._currentUser() !== null);

  // ─── Auth Actions ───────────────────────────────────────────

  login(credentials: LoginCredentials): Observable<AuthTokens> {
    this._isLoading.set(true);
    return this.api.post<AuthTokens>('/auth/login', credentials).pipe(
      switchMap((tokens) =>
        from(this.storage.setTokens(tokens.accessToken, tokens.refreshToken)).pipe(
          switchMap(() => this.getMe()),
          tap(() => {
            this._isLoading.set(false);
            this.pushService.initialize();
          }),
          switchMap(() => of(tokens)),
        ),
      ),
      catchError((err) => {
        this._isLoading.set(false);
        return throwError(() => err);
      }),
    );
  }

  register(data: RegisterData): Observable<AuthTokens> {
    this._isLoading.set(true);
    return this.api.post<AuthTokens>('/auth/register', data).pipe(
      tap(() => this._isLoading.set(false)),
      catchError((err) => {
        this._isLoading.set(false);
        return throwError(() => err);
      }),
    );
  }

  logout(): Observable<void> {
    return from(this.storage.getRefreshToken()).pipe(
      switchMap((refreshToken) => {
        if (refreshToken) {
          return this.api.post<void>('/auth/logout', { refreshToken }).pipe(
            catchError(() => of(undefined)),
          );
        }
        return of(undefined);
      }),
      switchMap(() => from(this.storage.clearAuth())),
      tap(() => {
        this._currentUser.set(null);
        this.router.navigate(['/welcome']);
      }),
    );
  }

  refresh(): Observable<AuthTokens> {
    return from(this.storage.getRefreshToken()).pipe(
      switchMap((refreshToken) => {
        if (!refreshToken) {
          return throwError(() => new Error('No refresh token'));
        }
        return this.api.post<AuthTokens>('/auth/refresh', { refreshToken });
      }),
      switchMap((tokens) =>
        from(this.storage.setTokens(tokens.accessToken, tokens.refreshToken)).pipe(
          switchMap(() => of(tokens)),
        ),
      ),
    );
  }

  getMe(): Observable<MeResponse> {
    return this.api.get<MeResponse>('/auth/me').pipe(
      tap((user) => {
        this._currentUser.set(user);
        this.storage.setUserData(user);
      }),
    );
  }

  // ─── Phone OTP Auth ────────────────────────────────────────

  sendOtp(phone: string): Observable<SendOtpResponse> {
    return this.api.post<SendOtpResponse>('/auth/phone/send-otp', { phone });
  }

  verifyOtp(phone: string, code: string): Observable<VerifyOtpResponse> {
    this._isLoading.set(true);
    return this.api
      .post<VerifyOtpResponse>('/auth/phone/verify-otp', { phone, code })
      .pipe(
        switchMap((response) =>
          from(
            this.storage.setTokens(response.accessToken, response.refreshToken),
          ).pipe(
            switchMap(() => this.getMe()),
            switchMap(() => of(response)),
          ),
        ),
        tap(() => {
          this._isLoading.set(false);
          this.pushService.initialize();
        }),
        catchError((err) => {
          this._isLoading.set(false);
          return throwError(() => err);
        }),
      );
  }

  completeProfile(data: CompleteProfileData): Observable<void> {
    return this.api
      .post<{ success: boolean }>('/auth/complete-profile', data)
      .pipe(
        switchMap(() => this.getMe()),
        switchMap(() => of(undefined)),
      );
  }

  // ─── Init (app startup) ─────────────────────────────────────

  initAuth(): Observable<MeResponse | null> {
    return from(this.storage.getAccessToken()).pipe(
      switchMap((token) => {
        if (!token) return of(null);
        return this.getMe().pipe(catchError(() => of(null)));
      }),
      tap((user) => {
        if (!user) {
          this._currentUser.set(null);
        } else {
          this.pushService.initialize();
        }
      }),
    );
  }

  // ─── Helpers ────────────────────────────────────────────────

  isLoggedIn(): boolean {
    return this._currentUser() !== null;
  }

  getCurrentUser(): MeResponse | null {
    return this._currentUser();
  }

  redirectByRole(): void {
    const user = this._currentUser();
    if (!user) return;

    // Driver who hasn't submitted KYC → redirect to registration wizard (step 2)
    if (
      user.role === UserRole.DRIVER &&
      user.isDriverValidated === false &&
      !user.hasSubmittedKyc
    ) {
      this.router.navigate(['/auth/driver/register'], { replaceUrl: true });
      return;
    }

    const route = ROLE_REDIRECT_ROUTES[user.role] ?? '/welcome';
    this.router.navigate([route], { replaceUrl: true });
  }

  async getAccessTokenSync(): Promise<string | null> {
    return this.storage.getAccessToken();
  }
}
