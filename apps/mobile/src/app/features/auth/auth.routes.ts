import { Routes } from '@angular/router';

export const AUTH_ROUTES: Routes = [
  // ─── Client auth (phone OTP) ────────────────────────────────
  {
    path: 'client/login',
    loadComponent: () =>
      import('./phone-login/phone-login.page').then((m) => m.PhoneLoginPage),
  },
  {
    path: 'client/verify-otp',
    loadComponent: () =>
      import('./verify-otp/verify-otp.page').then((m) => m.VerifyOtpPage),
  },
  {
    path: 'client/onboarding',
    loadComponent: () =>
      import('./onboarding/onboarding.page').then((m) => m.OnboardingPage),
  },

  // ─── Client legacy (redirect to phone login) ───────────────
  {
    path: 'client/register',
    redirectTo: 'client/login',
    pathMatch: 'full',
  },

  // ─── Driver auth ────────────────────────────────────────────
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

  // ─── Shared ─────────────────────────────────────────────────
  {
    path: 'forgot-password',
    loadComponent: () =>
      import('./forgot-password/forgot-password.page').then(
        (m) => m.ForgotPasswordPage,
      ),
  },
];
