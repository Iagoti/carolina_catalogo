export interface Product {
  id: string;
  nome: string;
  categoria: string;
  /** Preço atual (o que vai para o carrinho). */
  preco: number;
  /** Preço antes da promoção; exibido riscado quando `emPromocao`. */
  precoAntigo?: number;
  tamanhos: string[];
  descricao: string;
  /** Miniatura leve (WebP, data URL) usada em cards e carrossel. */
  fotoUrl: string;
  /** Muda a cada troca de fotos; serve de chave do cache das fotos completas. */
  fotosRev?: number;
  ativo: boolean;
  /** Aparece no carrossel da página inicial. */
  destaque?: boolean;
  emPromocao?: boolean;
}

export interface LojaConfig {
  categorias: string[];
  /** Exibe a seção "Promoções" no catálogo. */
  mostrarPromocoes: boolean;
}

/** Preço a exibir riscado, ou null se não houver desconto real. */
export const precoRiscado = (p: Product): number | null =>
  p.emPromocao && p.precoAntigo && p.precoAntigo > p.preco ? p.precoAntigo : null;

export const CONFIG_PADRAO: LojaConfig = { categorias: [], mostrarPromocoes: true };

export const TAMANHOS = ['P', 'M', 'G', 'GG', 'G1', 'G2', ...Array.from({ length: 9 }, (_, i) => String(34 + i * 2)), 'Único'];

export const totalEstoque = (e: Record<string, number>) => Object.values(e).reduce((s, n) => s + n, 0);

export const CIDADES_COMPRA = ['SP', 'MG'];

/**
 * Dados internos da loja. Ficam na coleção `gestao`, que só o admin lê:
 * nunca coloque estes campos em `Product`, que é público.
 */
export interface ProdutoGestao {
  /** AAAA-MM-DD */
  dataCompra: string;
  /** Total (soma de `estoques`). */
  estoque: number;
  /** Quantidade por tamanho ("Único" quando o produto não tem tamanhos). */
  estoques?: Record<string, number>;
  valorCompra: number;
  cidadeCompra: string;
}

export type ProductInput = Omit<Product, 'id'> & { id?: string };
