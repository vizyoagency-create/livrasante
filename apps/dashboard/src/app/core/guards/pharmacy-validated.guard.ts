import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

/**
 * Allows access only if the pharmacy is validated.
 * Redirects to /pharmacy/pending otherwise.
 */
export const pharmacyValidatedGuard: CanActivateFn = async () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const user = authService.getCurrentUser();

  if (user?.isValidated) {
    return true;
  }

  return router.createUrlTree(['/pharmacy/pending']);
};

/**
 * Allows access only if the pharmacy is NOT yet validated (pending page).
 * Redirects to /pharmacy/dashboard if already validated.
 */
export const pharmacyPendingGuard: CanActivateFn = async () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const user = authService.getCurrentUser();

  if (user?.isValidated) {
    return router.createUrlTree(['/pharmacy/dashboard']);
  }

  return true;
};
