import { Routes } from '@angular/router';
import { Categorias } from './pages/categorias';
import { Configuracoes } from './pages/configuracoes';
import { Inicio } from './pages/inicio';
import { ProdutoForm } from './pages/produto-form';
import { Produtos } from './pages/produtos';
import { VendaDetalhe } from './pages/venda-detalhe';
import { VendaNova } from './pages/venda-nova';
import { Vendas } from './pages/vendas';

export const routes: Routes = [
  { path: 'inicio', component: Inicio },
  { path: 'vendas', component: Vendas },
  { path: 'vendas/nova', component: VendaNova },
  { path: 'vendas/:id', component: VendaDetalhe },
  { path: 'produtos', component: Produtos },
  { path: 'produtos/novo', component: ProdutoForm },
  { path: 'produtos/:id', component: ProdutoForm },
  { path: 'categorias', component: Categorias },
  { path: 'configuracoes', component: Configuracoes },
  { path: '**', redirectTo: 'inicio' },
];
