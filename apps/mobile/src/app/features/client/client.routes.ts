import { Routes } from '@angular/router';

export const CLIENT_ROUTES: Routes = [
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
  {
    path: '',
    redirectTo: 'home',
    pathMatch: 'full',
  },
];
