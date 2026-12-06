import { Routes } from '@angular/router';
import { Categorias } from './pages/categorias';
import { Configuracoes } from './pages/configuracoes';
import { Produtos } from './pages/produtos';

export const routes: Routes = [
  { path: 'produtos', component: Produtos },
  { path: 'categorias', component: Categorias },
  { path: 'configuracoes', component: Configuracoes },
  { path: '**', redirectTo: 'produtos' },
];
