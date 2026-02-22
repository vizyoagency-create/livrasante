import { Injectable } from '@angular/core';
import { Preferences } from '@capacitor/preferences';

const KEYS = {
  ACCESS_TOKEN: 'livrasante_access_token',
  REFRESH_TOKEN: 'livrasante_refresh_token',
  USER_DATA: 'livrasante_user_data',
  REMEMBERED_EMAIL: 'livrasante_remembered_email',
} as const;

@Injectable({ providedIn: 'root' })
export class StorageService {
  // ─── Tokens ─────────────────────────────────────────────────

  async getAccessToken(): Promise<string | null> {
    return this.get(KEYS.ACCESS_TOKEN);
  }

  async setAccessToken(token: string): Promise<void> {
    await this.set(KEYS.ACCESS_TOKEN, token);
  }

  async getRefreshToken(): Promise<string | null> {
    return this.get(KEYS.REFRESH_TOKEN);
  }

  async setRefreshToken(token: string): Promise<void> {
    await this.set(KEYS.REFRESH_TOKEN, token);
  }

  async setTokens(access: string, refresh: string): Promise<void> {
    await Promise.all([
      this.setAccessToken(access),
      this.setRefreshToken(refresh),
    ]);
  }

  async clearTokens(): Promise<void> {
    await Promise.all([
      this.remove(KEYS.ACCESS_TOKEN),
      this.remove(KEYS.REFRESH_TOKEN),
    ]);
  }

  // ─── User Data ──────────────────────────────────────────────

  async getUserData<T>(): Promise<T | null> {
    return this.getJson<T>(KEYS.USER_DATA);
  }

  async setUserData<T>(data: T): Promise<void> {
    await this.setJson(KEYS.USER_DATA, data);
  }

  async removeUserData(): Promise<void> {
    await this.remove(KEYS.USER_DATA);
  }

  // ─── Remember Email ─────────────────────────────────────────

  async getRememberedEmail(): Promise<string | null> {
    return this.get(KEYS.REMEMBERED_EMAIL);
  }

  async setRememberedEmail(email: string): Promise<void> {
    await this.set(KEYS.REMEMBERED_EMAIL, email);
  }

  async removeRememberedEmail(): Promise<void> {
    await this.remove(KEYS.REMEMBERED_EMAIL);
  }

  // ─── Clear All Auth ─────────────────────────────────────────

  async clearAuth(): Promise<void> {
    await Promise.all([this.clearTokens(), this.removeUserData()]);
  }

  // ─── Generic Helpers ────────────────────────────────────────

  async get(key: string): Promise<string | null> {
    const { value } = await Preferences.get({ key });
    return value;
  }

  async set(key: string, value: string): Promise<void> {
    await Preferences.set({ key, value });
  }

  async remove(key: string): Promise<void> {
    await Preferences.remove({ key });
  }

  async getJson<T>(key: string): Promise<T | null> {
    const raw = await this.get(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  async setJson<T>(key: string, value: T): Promise<void> {
    await this.set(key, JSON.stringify(value));
  }
}
