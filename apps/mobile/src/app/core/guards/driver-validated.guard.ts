import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * Guard for validated drivers only.
 * - No KYC submitted → redirect to registration wizard
 * - KYC submitted but not validated → redirect to pending page
 */
export const driverValidatedGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const user = authService.getCurrentUser();

  if (!user) {
    return router.createUrlTree(['/auth/driver/login']);
  }

  if (user.isDriverValidated === false) {
    // Driver hasn't submitted KYC docs → go to registration wizard
    if (!user.hasSubmittedKyc) {
      return router.createUrlTree(['/auth/driver/register']);
    }
    // KYC submitted but not yet validated by admin
    return router.createUrlTree(['/driver/pending']);
  }

  return true;
};
