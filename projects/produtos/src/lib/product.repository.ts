import { LojaConfig, Product, ProductInput, ProdutoGestao } from './product.model';

/** Contrato de acesso a dados. Trocar de banco = nova implementação + novo provider. */
export abstract class ProductRepository {
  /** Número que muda a cada escrita; permite validar o cache com 1 única leitura. */
  abstract getVersion(): Promise<number>;
  abstract listActive(): Promise<Product[]>;
  abstract listAll(): Promise<Product[]>;
  /** `fotos`: se informado, substitui as fotos completas do produto. */
  abstract save(p: ProductInput, fotos?: string[], gestao?: ProdutoGestao): Promise<string>;
  /** Dados internos, indexados pelo id do produto (somente admin). */
  abstract listGestao(): Promise<Record<string, ProdutoGestao>>;
  abstract getGestao(id: string): Promise<ProdutoGestao | undefined>;
  abstract getFotos(id: string): Promise<string[]>;
  abstract setActive(id: string, ativo: boolean): Promise<void>;
  abstract remove(id: string): Promise<void>;
  abstract getConfig(): Promise<LojaConfig>;
  abstract saveConfig(parcial: Partial<LojaConfig>): Promise<void>;
  /** Renomeia a categoria na lista e em todos os produtos que a usam. */
  abstract renameCategory(de: string, para: string, categorias: string[]): Promise<void>;
}
