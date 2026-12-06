import { Injectable, computed, inject, signal } from '@angular/core';
import { CONFIG_PADRAO, LojaConfig, Product, ProductService } from 'produtos';

const ordenar = (l: string[]) => [...new Set(l)].sort((a, b) => a.localeCompare(b, 'pt-BR'));

/** Mantém os dados em memória para não reler o Firestore a cada troca de tela. */
@Injectable({ providedIn: 'root' })
export class AdminStore {
  private readonly service = inject(ProductService);
  private carga?: Promise<void>;

  readonly produtos = signal<Product[]>([]);
  readonly config = signal<LojaConfig>(CONFIG_PADRAO);
  readonly erro = signal('');
  /** Categorias cadastradas + as já usadas em produtos antigos. */
  readonly categorias = computed(() =>
    ordenar([...this.config().categorias, ...this.produtos().map((p) => p.categoria)].filter(Boolean)),
  );

  carregar(): Promise<void> {
    return (this.carga ??= this.recarregar());
  }

  async recarregar(): Promise<void> {
    try {
      const [produtos, config] = await Promise.all([this.service.listarTodos(), this.service.lerConfig()]);
      this.produtos.set(produtos);
      this.config.set(config);
      this.erro.set('');
    } catch (e) {
      console.error(e);
      this.carga = undefined;
      this.erro.set('Não foi possível ler os dados. Confira se as regras do Firestore foram publicadas.');
    }
  }

  async salvarConfig(parcial: Partial<LojaConfig>): Promise<void> {
    await this.service.salvarConfig(parcial);
    this.config.update((c) => ({ ...c, ...parcial }));
  }

  async criarCategoria(nome: string): Promise<void> {
    await this.salvarConfig({ categorias: ordenar([...this.categorias(), nome]) });
  }

  async renomearCategoria(de: string, para: string): Promise<void> {
    const categorias = ordenar(this.categorias().map((c) => (c === de ? para : c)));
    await this.service.renomearCategoria(de, para, categorias);
    this.config.update((c) => ({ ...c, categorias }));
    this.produtos.update((l) => l.map((p) => (p.categoria === de ? { ...p, categoria: para } : p)));
  }

  async excluirCategoria(nome: string): Promise<void> {
    await this.salvarConfig({ categorias: this.categorias().filter((c) => c !== nome) });
  }
}
