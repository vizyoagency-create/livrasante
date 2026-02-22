import { Injectable } from '@angular/core';

const STORAGE_PREFIX = 'livrasante_dash_';

const KEYS = {
  ACCESS_TOKEN: `${STORAGE_PREFIX}access_token`,
  REFRESH_TOKEN: `${STORAGE_PREFIX}refresh_token`,
  USER_DATA: `${STORAGE_PREFIX}user_data`,
  REMEMBERED_EMAIL: `${STORAGE_PREFIX}remembered_email`,
  REDIRECT_URL: `${STORAGE_PREFIX}redirect_url`,
} as const;

@Injectable({ providedIn: 'root' })
export class StorageService {
  /* ── Tokens ── */

  getAccessToken(): string | null {
    return localStorage.getItem(KEYS.ACCESS_TOKEN);
  }

  setAccessToken(token: string): void {
    localStorage.setItem(KEYS.ACCESS_TOKEN, token);
  }

  getRefreshToken(): string | null {
    return localStorage.getItem(KEYS.REFRESH_TOKEN);
  }

  setRefreshToken(token: string): void {
    localStorage.setItem(KEYS.REFRESH_TOKEN, token);
  }

  setTokens(access: string, refresh: string): void {
    this.setAccessToken(access);
    this.setRefreshToken(refresh);
  }

  clearTokens(): void {
    localStorage.removeItem(KEYS.ACCESS_TOKEN);
    localStorage.removeItem(KEYS.REFRESH_TOKEN);
  }

  /* ── User data ── */

  getUserData<T>(): T | null {
    const raw = localStorage.getItem(KEYS.USER_DATA);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  setUserData<T>(data: T): void {
    localStorage.setItem(KEYS.USER_DATA, JSON.stringify(data));
  }

  removeUserData(): void {
    localStorage.removeItem(KEYS.USER_DATA);
  }

  /* ── Remember email ── */

  getRememberedEmail(): string | null {
    return localStorage.getItem(KEYS.REMEMBERED_EMAIL);
  }

  setRememberedEmail(email: string): void {
    localStorage.setItem(KEYS.REMEMBERED_EMAIL, email);
  }

  removeRememberedEmail(): void {
    localStorage.removeItem(KEYS.REMEMBERED_EMAIL);
  }

  /* ── Redirect URL ── */

  getRedirectUrl(): string | null {
    return localStorage.getItem(KEYS.REDIRECT_URL);
  }

  setRedirectUrl(url: string): void {
    localStorage.setItem(KEYS.REDIRECT_URL, url);
  }

  getAndClearRedirectUrl(): string | null {
    const url = this.getRedirectUrl();
    localStorage.removeItem(KEYS.REDIRECT_URL);
    return url;
  }

  /* ── Batch clear ── */

  clearAuth(): void {
    this.clearTokens();
    this.removeUserData();
  }
}
