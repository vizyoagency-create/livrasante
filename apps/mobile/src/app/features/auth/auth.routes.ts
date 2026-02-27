import { Routes } from '@angular/router';

export const AUTH_ROUTES: Routes = [
  // ─── Client auth ──────────────────────────────────────────
  {
    path: 'client/login',
    loadComponent: () =>
      import('./login/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'client/register',
    loadComponent: () =>
      import('./register/register.page').then((m) => m.RegisterPage),
  },

  // ─── Driver auth ──────────────────────────────────────────
  {
    path: 'driver/login',
    loadComponent: () =>
      import('./driver-login/driver-login.page').then(
        (m) => m.DriverLoginPage,
      ),
  },
  {
    path: 'driver/register',
    loadComponent: () =>
      import('./driver-register/driver-register.page').then(
        (m) => m.DriverRegisterPage,
      ),
  },

  // ─── Shared ───────────────────────────────────────────────
  {
    path: 'forgot-password',
    loadComponent: () =>
      import('./forgot-password/forgot-password.page').then(
        (m) => m.ForgotPasswordPage,
      ),
  },
];
