import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * Guard for validated drivers only.
 * Redirects to /driver/pending if the driver's KYC is not yet validated.
 */
export const driverValidatedGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const user = authService.getCurrentUser();

  if (!user) {
    return router.createUrlTree(['/auth/driver/login']);
  }

  // If isDriverValidated is undefined (backend not yet returning it), allow access
  if (user.isDriverValidated === false) {
    return router.createUrlTree(['/driver/pending']);
  }

  return true;
};
