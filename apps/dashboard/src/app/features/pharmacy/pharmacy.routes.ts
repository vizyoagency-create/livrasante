import { Routes } from '@angular/router';

export const pharmacyRoutes: Routes = [
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./dashboard/pharmacy-dashboard.page').then(
        (m) => m.PharmacyDashboardPage
      ),
  },
  {
    path: 'orders',
    loadComponent: () =>
      import('./orders/orders-list.page').then((m) => m.OrdersListPage),
  },
  {
    path: 'orders/:id',
    loadComponent: () =>
      import('./orders/order-detail.page').then((m) => m.OrderDetailPage),
  },
  {
    path: 'catalog',
    loadComponent: () =>
      import('./catalog/catalog-list.page').then((m) => m.CatalogListPage),
  },
  {
    path: 'catalog/new',
    loadComponent: () =>
      import('./catalog/catalog-form.page').then((m) => m.CatalogFormPage),
  },
  {
    path: 'catalog/:id',
    loadComponent: () =>
      import('./catalog/catalog-form.page').then((m) => m.CatalogFormPage),
  },
  {
    path: 'stats',
    loadComponent: () =>
      import('./stats/stats.page').then((m) => m.StatsPage),
  },
  {
    path: 'settings',
    loadComponent: () =>
      import('./settings/settings.page').then((m) => m.SettingsPage),
  },
  {
    path: 'chat/:orderId',
    loadComponent: () =>
      import('./chat/pharmacy-chat.page').then((m) => m.PharmacyChatPage),
  },
  {
    path: '',
    redirectTo: 'dashboard',
    pathMatch: 'full',
  },
];
