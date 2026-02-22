import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
import { guestGuard } from './core/guards/guest.guard';
import { UserRole } from './core/models/auth.models';

export const appRoutes: Routes = [
  {
    path: '',
    redirectTo: 'welcome',
    pathMatch: 'full',
  },
  {
    path: 'welcome',
    loadComponent: () =>
      import('./features/welcome/welcome.page').then((m) => m.WelcomePage),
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

  // ─── Fallback ───────────────────────────────────────────────
  {
    path: '**',
    redirectTo: 'welcome',
  },
];
