import { Routes } from '@angular/router';
import { Categorias } from './pages/categorias';
import { Configuracoes } from './pages/configuracoes';
import { ProdutoForm } from './pages/produto-form';
import { Produtos } from './pages/produtos';

export const routes: Routes = [
  { path: 'produtos', component: Produtos },
  { path: 'produtos/novo', component: ProdutoForm },
  { path: 'produtos/:id', component: ProdutoForm },
  { path: 'categorias', component: Categorias },
  { path: 'configuracoes', component: Configuracoes },
  { path: '**', redirectTo: 'produtos' },
];
