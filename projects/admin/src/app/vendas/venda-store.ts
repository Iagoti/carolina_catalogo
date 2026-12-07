import { Injectable, inject, signal } from '@angular/core';
import { AdminStore } from '../admin-store';
import { ItemVenda, Venda } from './venda.model';
import { Gestoes, VendaRepository } from './venda.repository';

/** Vendas em memória: o Firestore é lido uma vez por sessão. */
@Injectable({ providedIn: 'root' })
export class VendaStore {
  private readonly repo = inject(VendaRepository);
  private readonly admin = inject(AdminStore);
  private carga?: Promise<void>;

  readonly vendas = signal<Venda[]>([]);
  readonly carregando = signal(true);
  readonly erro = signal('');

  carregar(): Promise<void> {
    return (this.carga ??= this.recarregar());
  }

  async recarregar(): Promise<void> {
    try {
      this.vendas.set(await this.repo.listar());
      this.erro.set('');
    } catch (e) {
      console.error(e);
      this.carga = undefined;
      this.erro.set('Não foi possível ler as vendas. Confira se as regras do Firestore foram publicadas.');
    }
    this.carregando.set(false);
  }

  async criar(v: Omit<Venda, 'id'>): Promise<string> {
    const r = await this.repo.criar(v);
    this.vendas.update((l) => [r.venda, ...l]);
    this.atualizarEstoque(r.gestoes);
    return r.venda.id;
  }

  async alterar(id: string, mudar: (v: Venda, novos: ItemVenda[]) => Venda, novos: ItemVenda[] = []): Promise<void> {
    const r = await this.repo.alterar(id, mudar, novos);
    this.vendas.update((l) => l.map((v) => (v.id === id ? r.venda : v)));
    this.atualizarEstoque(r.gestoes);
  }

  async removerItem(id: string, item: ItemVenda, indice: number, quantidade: number, mudar: (v: Venda) => Venda): Promise<void> {
    const r = await this.repo.removerItem(id, item, indice, quantidade, mudar);
    this.vendas.update((l) => l.map((v) => (v.id === id ? r.venda : v)));
    this.atualizarEstoque(r.gestoes);
  }

  async excluir(id: string): Promise<void> {
    this.atualizarEstoque(await this.repo.excluir(id));
    this.vendas.update((l) => l.filter((v) => v.id !== id));
  }

  private atualizarEstoque(g: Gestoes): void {
    this.admin.gestao.update((atual) => ({ ...atual, ...g }));
  }
}
