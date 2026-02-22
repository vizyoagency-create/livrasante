import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { UserRole } from '../models/auth.models';

/** Factory: returns a guard that checks if the user has one of the allowed roles. */
export const roleGuard = (allowedRoles: UserRole[]): CanActivateFn => {
  return () => {
    const authService = inject(AuthService);
    const router = inject(Router);
    const user = authService.getCurrentUser();

    if (!user) {
      return router.createUrlTree(['/auth/client/login']);
    }

    if (allowedRoles.includes(user.role)) {
      return true;
    }

    // Redirect to user's own default route
    return router.createUrlTree([getDefaultRouteForRole(user.role)]);
  };
};

function getDefaultRouteForRole(role: UserRole): string {
  switch (role) {
    case UserRole.CLIENT:
      return '/client/home';
    case UserRole.DRIVER:
      return '/driver/home';
    default:
      return '/welcome';
  }
}
