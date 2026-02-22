import { Route } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';
import { roleGuard } from './core/guards/role.guard';
import { UserRole } from './core/models/auth.models';
import { LayoutComponent } from './features/layout/layout.component';

export const appRoutes: Route[] = [
  /* ── Auth (guest only) ── */
  {
    path: 'auth',
    canActivate: [guestGuard],
    loadChildren: () =>
      import('./features/auth/auth.routes').then((m) => m.authRoutes),
  },

  /* ── Pharmacy (authenticated + PHARMACY role) ── */
  {
    path: 'pharmacy',
    component: LayoutComponent,
    canActivate: [authGuard, roleGuard([UserRole.PHARMACY])],
    loadChildren: () =>
      import('./features/pharmacy/pharmacy.routes').then(
        (m) => m.pharmacyRoutes
      ),
  },

  /* ── Admin (authenticated + ADMIN role) — Phase 5 ── */
  {
    path: 'admin',
    component: LayoutComponent,
    canActivate: [authGuard, roleGuard([UserRole.ADMIN])],
    loadChildren: () =>
      import('./features/pharmacy/pharmacy.routes').then(
        (m) => m.pharmacyRoutes
      ),
    // TODO Phase 5: replace with admin routes
  },

  /* ── Default redirect ── */
  { path: '', redirectTo: 'auth/login', pathMatch: 'full' },
  { path: '**', redirectTo: 'auth/login' },
];
