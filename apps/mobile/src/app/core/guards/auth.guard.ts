import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { StorageService } from '../services/storage.service';

const REDIRECT_URL_KEY = 'livrasante_redirect_url';

/** Protects routes that require authentication. Redirects to login if not logged in. */
export const authGuard: CanActivateFn = async (_route, state) => {
  const authService = inject(AuthService);
  const storage = inject(StorageService);
  const router = inject(Router);

  // Already authenticated in memory
  if (authService.isLoggedIn()) {
    return true;
  }

  // Try to restore session from stored tokens (e.g. after page refresh)
  const token = await storage.getAccessToken();
  if (token) {
    try {
      const user = await firstValueFrom(authService.initAuth());
      if (user) {
        return true;
      }
    } catch {
      // Token invalid or refresh failed — fall through to redirect
    }
  }

  await storage.set(REDIRECT_URL_KEY, state.url);
  const loginRoute = state.url.startsWith('/driver')
    ? '/auth/driver/login'
    : '/auth/client/login';
  return router.createUrlTree([loginRoute]);
};

/** Gets and clears the stored redirect URL (used after login). */
export async function getAndClearRedirectUrl(storage: StorageService): Promise<string | null> {
  const url = await storage.get(REDIRECT_URL_KEY);
  if (url) await storage.remove(REDIRECT_URL_KEY);
  return url;
}
