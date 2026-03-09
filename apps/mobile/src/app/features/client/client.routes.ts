import { Routes } from '@angular/router';

export const CLIENT_ROUTES: Routes = [
  // ─── Tab routes (with bottom tab bar) ──────────────────────
  {
    path: '',
    loadComponent: () =>
      import('./client-tabs.page').then((m) => m.ClientTabsPage),
    children: [
      {
        path: 'home',
        loadComponent: () =>
          import('./home/home.page').then((m) => m.HomePage),
      },
      {
        path: 'orders',
        loadComponent: () =>
          import('./orders/orders.page').then((m) => m.OrdersPage),
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./profile/profile.page').then((m) => m.ProfilePage),
      },
      {
        path: '',
        redirectTo: 'home',
        pathMatch: 'full',
      },
    ],
  },

  // ─── Full-screen routes (no tab bar) ───────────────────────
  {
    path: 'pharmacies',
    loadComponent: () =>
      import('./pharmacies/pharmacies.page').then((m) => m.PharmaciesPage),
  },
  {
    path: 'pharmacies/map',
    loadComponent: () =>
      import('./pharmacies/pharmacy-map.page').then(
        (m) => m.PharmacyMapPage,
      ),
  },
  {
    path: 'teleconsultation',
    loadComponent: () =>
      import('./teleconsultation/teleconsultation.page').then(
        (m) => m.TeleconsultationPage,
      ),
  },
  {
    path: 'services',
    loadComponent: () =>
      import('./services/services.page').then((m) => m.ServicesPage),
  },
  {
    path: 'services/chat',
    loadComponent: () =>
      import('./services/support-chat.page').then(
        (m) => m.SupportChatPage,
      ),
  },
  {
    path: 'services/chat/:threadId',
    loadComponent: () =>
      import('./services/support-chat.page').then(
        (m) => m.SupportChatPage,
      ),
  },
  {
    path: 'pharmacy/:id',
    loadComponent: () =>
      import('./pharmacy/pharmacy-detail.page').then(
        (m) => m.PharmacyDetailPage,
      ),
  },
  {
    path: 'order/new',
    loadComponent: () =>
      import('./order-new/order-new.page').then((m) => m.OrderNewPage),
  },
  {
    path: 'order/:id',
    loadComponent: () =>
      import('./order-detail/order-detail.page').then(
        (m) => m.OrderDetailPage,
      ),
  },
  {
    path: 'chat/:orderId',
    loadComponent: () =>
      import('./chat/chat.page').then((m) => m.ChatPage),
  },
];
