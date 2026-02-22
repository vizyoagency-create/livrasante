import { Injectable, inject, signal, computed } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiService } from './api.service';
import { StorageService } from './storage.service';
import {
  AuthTokens,
  LoginCredentials,
  MeResponse,
  RegisterData,
  UserRole,
} from '../models/auth.models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);
  private readonly storage = inject(StorageService);
  private readonly router = inject(Router);

  /* ── State ── */
  private readonly _currentUser = signal<MeResponse | null>(null);
  private readonly _isLoading = signal(false);

  readonly currentUser = this._currentUser.asReadonly();
  readonly isLoading = this._isLoading.asReadonly();
  readonly isAuthenticated = computed(() => this._currentUser() !== null);

  /* ── Public API ── */

  isLoggedIn(): boolean {
    return this._currentUser() !== null;
  }

  getCurrentUser(): MeResponse | null {
    return this._currentUser();
  }

  async login(credentials: LoginCredentials): Promise<void> {
    this._isLoading.set(true);
    try {
      const tokens = await firstValueFrom(
        this.api.post<AuthTokens>('/auth/login', credentials)
      );
      this.storage.setTokens(tokens.accessToken, tokens.refreshToken);
      await this.getMe();
    } finally {
      this._isLoading.set(false);
    }
  }

  async register(data: RegisterData): Promise<AuthTokens> {
    this._isLoading.set(true);
    try {
      return await firstValueFrom(
        this.api.post<AuthTokens>('/auth/register', data)
      );
    } finally {
      this._isLoading.set(false);
    }
  }

  async logout(): Promise<void> {
    const refreshToken = this.storage.getRefreshToken();
    if (refreshToken) {
      try {
        await firstValueFrom(
          this.api.post('/auth/logout', { refreshToken })
        );
      } catch {
        // Silently fail — we clear local state anyway
      }
    }
    this.storage.clearAuth();
    this._currentUser.set(null);
    this.router.navigate(['/auth/login']);
  }

  async refresh(): Promise<string> {
    const refreshToken = this.storage.getRefreshToken();
    if (!refreshToken) {
      throw new Error('No refresh token');
    }
    const tokens = await firstValueFrom(
      this.api.post<AuthTokens>('/auth/refresh', { refreshToken })
    );
    this.storage.setTokens(tokens.accessToken, tokens.refreshToken);
    return tokens.accessToken;
  }

  async getMe(): Promise<MeResponse> {
    const user = await firstValueFrom(
      this.api.get<MeResponse>('/auth/me')
    );
    this._currentUser.set(user);
    this.storage.setUserData(user);
    return user;
  }

  async initAuth(): Promise<boolean> {
    const token = this.storage.getAccessToken();
    if (!token) return false;
    try {
      await this.getMe();
      return true;
    } catch {
      this.storage.clearAuth();
      this._currentUser.set(null);
      return false;
    }
  }

  redirectByRole(): void {
    const user = this._currentUser();
    if (!user) {
      this.router.navigate(['/auth/login']);
      return;
    }
    switch (user.role) {
      case UserRole.PHARMACY:
        if (user.isValidated) {
          this.router.navigate(['/pharmacy/dashboard']);
        } else {
          this.router.navigate(['/pharmacy/pending']);
        }
        break;
      case UserRole.ADMIN:
        this.router.navigate(['/admin/dashboard']);
        break;
      default:
        this.router.navigate(['/auth/login']);
    }
  }
}
