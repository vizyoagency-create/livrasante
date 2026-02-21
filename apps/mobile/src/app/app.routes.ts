import { Routes } from '@angular/router';

export const appRoutes: Routes = [
  // Les routes seront ajoutées dans la Phase 2 (client) et Phase 4 (livreur)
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
];
