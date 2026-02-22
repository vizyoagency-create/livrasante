import { CanActivateFn } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

export const guestGuard: CanActivateFn = async () => {
  const authService = inject(AuthService);

  if (authService.isLoggedIn()) {
    authService.redirectByRole();
    return false;
  }

  const restored = await authService.initAuth();
  if (restored) {
    authService.redirectByRole();
    return false;
  }

  return true;
};
