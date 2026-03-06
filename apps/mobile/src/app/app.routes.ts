import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
import { guestGuard } from './core/guards/guest.guard';
import { UserRole } from './core/models/auth.models';

export const appRoutes: Routes = [
  {
    path: '',
    redirectTo: 'splash',
    pathMatch: 'full',
  },
  {
    path: 'splash',
    loadComponent: () =>
      import('./features/splash/splash.page').then((m) => m.SplashPage),
  },
  {
    path: 'welcome',
    loadComponent: () =>
      import('./features/welcome/welcome.page').then((m) => m.WelcomePage),
  },

  // ─── Design System (dev only — page temporaire) ───────────────
  {
    path: 'design-system',
    loadComponent: () =>
      import('./features/design-system/design-system.page').then(
        (m) => m.DesignSystemPage
      ),
  },

  // ─── Auth (guest only) ──────────────────────────────────────
  {
    path: 'auth',
    canActivate: [guestGuard],
    loadChildren: () =>
      import('./features/auth/auth.routes').then((m) => m.AUTH_ROUTES),
  },

  // ─── Client (authenticated + role CLIENT) ───────────────────
  {
    path: 'client',
    canActivate: [authGuard, roleGuard([UserRole.CLIENT])],
    loadChildren: () =>
      import('./features/client/client.routes').then((m) => m.CLIENT_ROUTES),
  },

  // ─── Driver (authenticated + role DRIVER) ──────────────────
  {
    path: 'driver',
    canActivate: [authGuard, roleGuard([UserRole.DRIVER])],
    loadChildren: () =>
      import('./features/driver/driver.routes').then((m) => m.DRIVER_ROUTES),
  },

  // ─── Fallback ───────────────────────────────────────────────
  {
    path: '**',
    redirectTo: 'welcome',
  },
];
