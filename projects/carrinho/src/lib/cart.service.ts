import { Injectable, computed, signal } from '@angular/core';
import { Product } from 'produtos';

export interface CartItem {
  produtoId: string;
  nome: string;
  preco: number;
  tamanho: string | null;
  quantidade: number;
}

const KEY = 'carrinho';

@Injectable({ providedIn: 'root' })
export class CartService {
  readonly itens = signal<CartItem[]>(this.ler());
  readonly total = computed(() => this.itens().reduce((s, i) => s + i.preco * i.quantidade, 0));
  readonly quantidade = computed(() => this.itens().reduce((s, i) => s + i.quantidade, 0));

  adicionar(p: Product, tamanho: string | null): void {
    this.atualizar((lista) => {
      const i = lista.find((x) => x.produtoId === p.id && x.tamanho === tamanho);
      if (i) return lista.map((x) => (x === i ? { ...x, quantidade: x.quantidade + 1 } : x));
      return [...lista, { produtoId: p.id, nome: p.nome, preco: p.preco, tamanho, quantidade: 1 }];
    });
  }

  alterarQuantidade(item: CartItem, delta: number): void {
    this.atualizar((l) =>
      l.map((x) => (x === item ? { ...x, quantidade: x.quantidade + delta } : x)).filter((x) => x.quantidade > 0),
    );
  }

  remover(item: CartItem): void {
    this.atualizar((l) => l.filter((x) => x !== item));
  }

  limpar(): void {
    this.atualizar(() => []);
  }

  private atualizar(fn: (l: CartItem[]) => CartItem[]): void {
    this.itens.update(fn);
    localStorage.setItem(KEY, JSON.stringify(this.itens()));
  }

  private ler(): CartItem[] {
    try { return JSON.parse(localStorage.getItem(KEY) ?? '[]'); } catch { return []; }
  }
}
