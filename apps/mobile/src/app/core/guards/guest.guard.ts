import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { StorageService } from '../services/storage.service';
import { UserRole } from '../models/auth.models';

/** Protects auth pages (login/register) — redirects authenticated users to their home. */
export const guestGuard: CanActivateFn = async () => {
  const authService = inject(AuthService);
  const storage = inject(StorageService);
  const router = inject(Router);

  // If already authenticated in memory, redirect to home
  if (authService.isLoggedIn()) {
    return redirectByRole(authService, router);
  }

  // Try to restore session from stored tokens (e.g. after page refresh)
  const token = await storage.getAccessToken();
  if (token) {
    try {
      const user = await firstValueFrom(authService.initAuth());
      if (user) {
        return redirectByRole(authService, router);
      }
    } catch {
      // Token invalid — allow access to guest pages
    }
  }

  return true;
};

function redirectByRole(authService: AuthService, router: Router) {
  const user = authService.getCurrentUser();
  if (user) {
    const route =
      user.role === UserRole.CLIENT
        ? '/client/home'
        : user.role === UserRole.DRIVER
          ? '/driver/home'
          : '/welcome';
    return router.createUrlTree([route]);
  }
  return true;
}
