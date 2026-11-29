import { Routes } from '@angular/router';

export const appRoutes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'shop',
  },
  {
    path: 'shop',
    title: 'Catalogo · Clean Shop',
    loadComponent: () =>
      import('./product/presentation/catalog-page.component').then(
        (m) => m.CatalogPageComponent,
      ),
  },
  {
    path: 'manage/orders',
    title: 'Ordini · Clean Shop',
    loadComponent: () =>
      import('./order/presentation/orders-page.component').then(
        (m) => m.OrdersPageComponent,
      ),
  },
  {
    path: 'manage/customers',
    title: 'Clienti · Clean Shop',
    loadComponent: () =>
      import('./customer/presentation/customers-page.component').then(
        (m) => m.CustomersPageComponent,
      ),
  },
  {
    path: 'manage/events',
    title: 'Eventi · Clean Shop',
    loadComponent: () =>
      import('./payment/presentation/events-page.component').then(
        (m) => m.EventsPageComponent,
      ),
  },
  {
    path: 'learn',
    title: 'Guida & C4 · Clean Shop',
    loadComponent: () =>
      import('./learning/presentation/learn-page.component').then(
        (m) => m.LearnPageComponent,
      ),
  },
  {
    path: '**',
    redirectTo: 'shop',
  },
];
