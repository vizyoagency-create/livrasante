import { Routes } from '@angular/router';

export const adminRoutes: Routes = [
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./dashboard/admin-dashboard.page').then(
        (m) => m.AdminDashboardPage
      ),
  },
  {
    path: 'pharmacies',
    loadComponent: () =>
      import('./pharmacies/pharmacies-list.page').then(
        (m) => m.PharmaciesListPage
      ),
  },
  {
    path: 'pharmacies/:id',
    loadComponent: () =>
      import('./pharmacies/pharmacy-detail.page').then(
        (m) => m.PharmacyDetailPage
      ),
  },
  {
    path: 'drivers',
    loadComponent: () =>
      import('./drivers/drivers-list.page').then((m) => m.DriversListPage),
  },
  {
    path: 'drivers/:id',
    loadComponent: () =>
      import('./drivers/driver-detail.page').then((m) => m.DriverDetailPage),
  },
  {
    path: 'clients',
    loadComponent: () =>
      import('./clients/clients-list.page').then((m) => m.ClientsListPage),
  },
  {
    path: 'clients/:id',
    loadComponent: () =>
      import('./clients/client-detail.page').then((m) => m.ClientDetailPage),
  },
  {
    path: 'orders',
    loadComponent: () =>
      import('./orders/admin-orders-list.page').then(
        (m) => m.AdminOrdersListPage
      ),
  },
  {
    path: 'orders/:id',
    loadComponent: () =>
      import('./orders/admin-order-detail.page').then(
        (m) => m.AdminOrderDetailPage
      ),
  },
  {
    path: 'payments',
    loadComponent: () =>
      import('./payments/payments.page').then((m) => m.PaymentsPage),
  },
  {
    path: 'support',
    loadComponent: () =>
      import('./support/support-list.page').then(
        (m) => m.SupportListPage
      ),
  },
  {
    path: 'support/:id',
    loadComponent: () =>
      import('./support/support-detail.page').then(
        (m) => m.SupportDetailPage
      ),
  },
  {
    path: 'settings',
    loadComponent: () =>
      import('./settings/admin-settings.page').then(
        (m) => m.AdminSettingsPage
      ),
  },
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
];
