import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { StorageService } from '../services/storage.service';

const REDIRECT_URL_KEY = 'livrasante_redirect_url';

/** Protects routes that require authentication. Redirects to login if not logged in. */
export const authGuard: CanActivateFn = async (_route, state) => {
  const authService = inject(AuthService);
  const storage = inject(StorageService);
  const router = inject(Router);

  if (authService.isLoggedIn()) {
    return true;
  }

  await storage.set(REDIRECT_URL_KEY, state.url);
  return router.createUrlTree(['/auth/client/login']);
};

/** Gets and clears the stored redirect URL (used after login). */
export async function getAndClearRedirectUrl(storage: StorageService): Promise<string | null> {
  const url = await storage.get(REDIRECT_URL_KEY);
  if (url) await storage.remove(REDIRECT_URL_KEY);
  return url;
}
