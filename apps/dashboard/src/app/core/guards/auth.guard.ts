import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { StorageService } from '../services/storage.service';

export const authGuard: CanActivateFn = async (route, state) => {
  const authService = inject(AuthService);
  const storage = inject(StorageService);
  const router = inject(Router);

  if (authService.isLoggedIn()) {
    return true;
  }

  const restored = await authService.initAuth();
  if (restored) {
    return true;
  }

  storage.setRedirectUrl(state.url);
  return router.createUrlTree(['/auth/login']);
};
