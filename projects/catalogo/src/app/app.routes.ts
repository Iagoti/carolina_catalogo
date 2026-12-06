import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./pages/home').then((m) => m.Home), title: 'Carolina – Para todos os estilos' },
  { path: 'produto/:id', loadComponent: () => import('./pages/produto').then((m) => m.ProdutoPage) },
  { path: '**', redirectTo: '' },
];
