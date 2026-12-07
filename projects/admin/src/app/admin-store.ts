import { Injectable, computed, inject, signal } from '@angular/core';
import { CONFIG_PADRAO, LojaConfig, Product, ProductInput, ProductService, ProdutoGestao } from 'produtos';

const ordenar = (l: string[]) => [...new Set(l)].sort((a, b) => a.localeCompare(b, 'pt-BR'));

/** Mantém os dados em memória para não reler o Firestore a cada troca de tela. */
@Injectable({ providedIn: 'root' })
export class AdminStore {
  private readonly service = inject(ProductService);
  private carga?: Promise<void>;

  readonly produtos = signal<Product[]>([]);
  readonly config = signal<LojaConfig>(CONFIG_PADRAO);
  readonly gestao = signal<Record<string, ProdutoGestao>>({});
  readonly erro = signal('');
  /** Categorias cadastradas + as já usadas em produtos antigos. */
  readonly categorias = computed(() =>
    ordenar([...this.config().categorias, ...this.produtos().map((p) => p.categoria)].filter(Boolean)),
  );

  /** Filtros da listagem, preservados ao voltar do formulário. */
  readonly busca = signal('');
  readonly filtroCategoria = signal('');
  readonly filtroStatus = signal<'' | 'ativos' | 'inativos' | 'promocao'>('');
  readonly pagina = signal(1);

  async salvarProduto(p: ProductInput, fotos: string[] | undefined, gestao: ProdutoGestao): Promise<void> {
    const salvo = await this.service.salvar(p, fotos, gestao);
    this.gestao.update((g) => ({ ...g, [salvo.id]: gestao }));
    this.produtos.update((l) =>
      l.some((x) => x.id === salvo.id) ? l.map((x) => (x.id === salvo.id ? salvo : x)) : [salvo, ...l],
    );
  }

  async definirAtivo(id: string, ativo: boolean): Promise<void> {
    await this.service.definirAtivo(id, ativo);
    this.produtos.update((l) => l.map((x) => (x.id === id ? { ...x, ativo } : x)));
  }

  async excluirProduto(id: string): Promise<void> {
    await this.service.excluir(id);
    this.produtos.update((l) => l.filter((x) => x.id !== id));
  }

  carregar(): Promise<void> {
    return (this.carga ??= this.recarregar());
  }

  async recarregar(): Promise<void> {
    try {
      const [produtos, config, gestao] = await Promise.all([
        this.service.listarTodos(),
        this.service.lerConfig(),
        this.service.listarGestao(),
      ]);
      this.gestao.set(gestao);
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
