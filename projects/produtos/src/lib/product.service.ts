import { Injectable, computed, inject, signal } from '@angular/core';
import { cacheStore } from 'shared';
import { CONFIG_PADRAO, LojaConfig, Product, ProductInput, ProdutoGestao } from './product.model';
import { ProductRepository } from './product.repository';

interface Snapshot { versao: number; itens: Product[]; config?: LojaConfig; }

const CACHE_KEY = 'catalogo:ativos';
const CHECK_KEY = 'catalogo:ultima-checagem';
/** Dentro desta janela nem a leitura do "meta" é feita: 0 requisições ao Firebase. */
const TTL_MS = 60 * 1000;

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly repo = inject(ProductRepository);

  readonly produtos = signal<Product[]>([]);
  readonly config = signal<LojaConfig>(CONFIG_PADRAO);
  readonly carregando = signal(true);
  readonly erro = signal<string | null>(null);
  readonly categorias = computed(() => [...new Set(this.produtos().map((p) => p.categoria))].sort());

  /**
   * Estratégia stale-while-revalidate:
   * 1. mostra imediatamente o cache local (IndexedDB, inclui imagens);
   * 2. se sincronizou há < 1 min, para aqui (0 leituras);
   * 3. senão lê só 1 doc (`meta/catalogo`); a lista inteira só é baixada se a versão mudou.
   */
  async carregar(forcar = false): Promise<void> {
    const cache = await cacheStore.get<Snapshot>(CACHE_KEY);
    if (cache) {
      this.produtos.set(cache.itens);
      this.config.set(cache.config ?? CONFIG_PADRAO);
      this.carregando.set(false);
    }
    const ultima = Number(localStorage.getItem(CHECK_KEY) ?? 0);
    if (cache && !forcar && Date.now() - ultima < TTL_MS) return;

    try {
      const versao = await this.repo.getVersion();
      if (cache && cache.versao === versao) {
        localStorage.setItem(CHECK_KEY, String(Date.now()));
        return;
      }
      const [itens, config] = await Promise.all([this.repo.listActive(), this.repo.getConfig()]);
      this.produtos.set(itens);
      this.config.set(config);
      await cacheStore.set(CACHE_KEY, { versao, itens, config } satisfies Snapshot);
      this.erro.set(null);
      // Só marca como sincronizado depois do download dar certo; falhas são tentadas de novo.
      localStorage.setItem(CHECK_KEY, String(Date.now()));
    } catch (e) {
      if (!cache) this.erro.set('Não foi possível carregar o catálogo.');
      console.error(e);
    } finally {
      this.carregando.set(false);
    }
  }

  /** Fotos completas: 1 leitura na primeira vez; depois vêm do cache (chave inclui a revisão). */
  async fotos(p: Product): Promise<string[]> {
    if (!p.fotosRev) return p.fotoUrl ? [p.fotoUrl] : [];
    const key = `fotos:${p.id}:${p.fotosRev}`;
    const cache = await cacheStore.get<string[]>(key);
    if (cache) return cache;
    try {
      const fotos = await this.repo.getFotos(p.id);
      if (fotos.length) { await cacheStore.set(key, fotos); return fotos; }
    } catch (e) { console.error(e); }
    return p.fotoUrl ? [p.fotoUrl] : [];
  }

  /** Busca um produto na lista em cache (carrega o catálogo se necessário). */
  async porId(id: string): Promise<Product | undefined> {
    if (!this.produtos().length) await this.carregar();
    return this.produtos().find((p) => p.id === id);
  }

  // ---- Admin (sem cache: precisa ver também os ocultos e sempre o dado atual) ----
  listarTodos = () => this.repo.listAll();
  listarGestao = () => this.repo.listGestao();
  lerGestao = (id: string) => this.repo.getGestao(id);
  lerConfig = () => this.repo.getConfig();
  salvarConfig = async (c: Partial<LojaConfig>) => this.invalidar(await this.repo.saveConfig(c));
  renomearCategoria = async (de: string, para: string, categorias: string[]) =>
    this.invalidar(await this.repo.renameCategory(de, para, categorias));
  /** Devolve o produto como ficou salvo, para atualizar a tela sem reler o banco. */
  salvar = async (p: ProductInput, fotos?: string[], gestao?: ProdutoGestao): Promise<Product> => {
    const dados = fotos ? { ...p, fotosRev: Date.now() } : p;
    const id = this.invalidar(await this.repo.save(dados, fotos, gestao));
    return { ...dados, id };
  };
  fotosDoAdmin = (id: string) => this.repo.getFotos(id);
  definirAtivo = async (id: string, ativo: boolean) => this.invalidar(await this.repo.setActive(id, ativo));
  excluir = async (id: string) => this.invalidar(await this.repo.remove(id));

  private invalidar<T>(r: T): T {
    localStorage.removeItem(CHECK_KEY);
    return r;
  }
}
