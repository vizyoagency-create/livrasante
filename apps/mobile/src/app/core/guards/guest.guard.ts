import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { UserRole } from '../models/auth.models';

/** Protects auth pages (login/register) — redirects authenticated users to their home. */
export const guestGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isLoggedIn()) {
    return true;
  }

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
};
