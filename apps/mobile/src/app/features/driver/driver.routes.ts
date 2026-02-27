import { Routes } from '@angular/router';
import { driverValidatedGuard } from '../../core/guards/driver-validated.guard';

export const DRIVER_ROUTES: Routes = [
  // ─── Pending validation (no validation guard) ─────────────
  {
    path: 'pending',
    loadComponent: () =>
      import('./pending/pending.page').then((m) => m.PendingPage),
  },

  // ─── Tab routes (validated drivers only) ──────────────────
  {
    path: '',
    canActivate: [driverValidatedGuard],
    loadComponent: () =>
      import('./driver-tabs.page').then((m) => m.DriverTabsPage),
    children: [
      {
        path: 'home',
        loadComponent: () =>
          import('./home/home.page').then((m) => m.DriverHomePage),
      },
      {
        path: 'history',
        loadComponent: () =>
          import('./history/history.page').then((m) => m.DriverHistoryPage),
      },
      {
        path: 'earnings',
        loadComponent: () =>
          import('./earnings/earnings.page').then((m) => m.DriverEarningsPage),
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./profile/profile.page').then((m) => m.DriverProfilePage),
      },
      {
        path: '',
        redirectTo: 'home',
        pathMatch: 'full',
      },
    ],
  },

  // ─── Full-screen routes (validated drivers only) ──────────
  {
    path: 'mission/:id',
    canActivate: [driverValidatedGuard],
    loadComponent: () =>
      import('./mission-detail/mission-detail.page').then(
        (m) => m.MissionDetailPage,
      ),
  },
  {
    path: 'mission/:id/navigate',
    canActivate: [driverValidatedGuard],
    loadComponent: () =>
      import('./mission-navigate/mission-navigate.page').then(
        (m) => m.MissionNavigatePage,
      ),
  },
  {
    path: 'chat/:orderId',
    canActivate: [driverValidatedGuard],
    loadComponent: () =>
      import('./chat/chat.page').then((m) => m.DriverChatPage),
  },
];
