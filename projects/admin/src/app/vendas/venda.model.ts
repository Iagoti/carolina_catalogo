// Regras de venda e parcelamento. Funções puras; todo dinheiro em CENTAVOS (inteiros).

export type TipoPagamento = 'pix' | 'dinheiro' | 'cartao';
export const TIPOS: Record<TipoPagamento, string> = { pix: 'Pix', dinheiro: 'Dinheiro', cartao: 'Cartão' };

/** Como um valor avulso mexe nas parcelas. */
export type ModoAvulso = 'abater' | 'recalcular';

export type Condicao = 'avista' | 'parcelado';

export type Situacao = 'pendente' | 'pago' | 'atraso';

export interface ItemVenda {
  produtoId: string;
  nome: string;
  tamanho: string;
  quantidade: number;
  precoUnit: number;
  /** Valor de compra no momento da venda, para o lucro não mudar se o custo mudar. */
  custoUnit?: number;
  /** Se descontou do estoque (para devolver caso a venda seja excluída). */
  baixouEstoque: boolean;
}

export interface Parcela {
  numero: number;
  /** AAAA-MM-DD */
  vencimento: string;
  valor: number;
  pago: number;
}

export interface Recebimento {
  data: string;
  valor: number;
  tipo: TipoPagamento;
  /** 'devolucao' tem valor negativo. */
  origem: 'entrada' | 'parcela' | 'avulso' | 'devolucao';
  /** Número da parcela quando origem = 'parcela'; senão 0. */
  parcela: number;
  /** Saldo logo depois deste pagamento, para reenviar o comprovante depois. */
  saldoApos?: number;
}

export interface Venda {
  id: string;
  cliente: string;
  telefone: string;
  data: string;
  pagamento: TipoPagamento;
  /** Vendas antigas não têm; use `condicaoDe`. */
  condicao?: Condicao;
  numParcelas: number;
  entrada: number;
  /** Desconto sobre o total (vendas antigas não têm). */
  desconto?: number;
  itens: ItemVenda[];
  parcelas: Parcela[];
  recebimentos: Recebimento[];
}

export type NovaVenda = Omit<Venda, 'id' | 'parcelas' | 'recebimentos'>;

export const hojeISO = () => new Date().toLocaleDateString('sv-SE');

export function somarDias(iso: string, dias: number): string {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d + dias)).toISOString().slice(0, 10);
}

/** Divide em n partes inteiras; os centavos que sobram vão para as primeiras. */
export function dividir(valor: number, n: number): number[] {
  const base = Math.floor(valor / n);
  const sobra = valor - base * n;
  return Array.from({ length: n }, (_, i) => base + (i < sobra ? 1 : 0));
}

export const totalItens = (itens: ItemVenda[]) => itens.reduce((s, i) => s + i.precoUnit * i.quantidade, 0);
export const totalVenda = (v: Pick<Venda, 'itens' | 'desconto'>) => totalItens(v.itens) - (v.desconto ?? 0);
export const totalRecebido = (v: Pick<Venda, 'recebimentos'>) => v.recebimentos.reduce((s, r) => s + r.valor, 0);
export const saldo = (v: Venda) => totalVenda(v) - totalRecebido(v);
export const aberta = (p: Parcela) => p.valor > p.pago;

/** Uma parcela a cada 30 dias a partir da data da compra. */
export function gerarParcelas(valor: number, n: number, dataCompra: string): Parcela[] {
  if (valor <= 0) return [];
  return dividir(valor, n)
    .map((v, i) => ({ numero: i + 1, vencimento: somarDias(dataCompra, 30 * (i + 1)), valor: v, pago: 0 }))
    .filter((p) => p.valor > 0);
}

export const condicaoDe = (v: Pick<Venda, 'condicao' | 'parcelas'>): Condicao =>
  v.condicao ?? (v.parcelas.length ? 'parcelado' : 'avista');

export function criarVenda(n: NovaVenda): Omit<Venda, 'id'> {
  const total = totalVenda(n);
  if (!n.itens.length) throw new Error('Adicione ao menos um produto.');
  if ((n.desconto ?? 0) < 0 || total < 0) throw new Error('O desconto não pode ser maior que o valor dos produtos.');
  // À vista: o total é recebido na hora e não há parcelas.
  const entrada = n.condicao === 'avista' ? total : n.entrada;
  if (entrada < 0 || entrada > total) throw new Error('A entrada não pode ser maior que o total.');
  return {
    ...n,
    entrada,
    parcelas: gerarParcelas(total - entrada, n.numParcelas, n.data),
    recebimentos: entrada
      ? [{ data: n.data, valor: entrada, tipo: n.pagamento, origem: 'entrada', parcela: 0, saldoApos: total - entrada }]
      : [],
  };
}

/** Reparte o que falta entre as parcelas em aberto, preservando o que já foi pago em cada uma. */
export function redistribuir(parcelas: Parcela[], restante: number, hoje: string): Parcela[] {
  let lista = parcelas.map((p) => ({ ...p }));
  if (restante > 0 && !lista.some(aberta)) {
    const numero = Math.max(0, ...lista.map((p) => p.numero)) + 1;
    lista = [...lista, { numero, vencimento: somarDias(hoje, 30), valor: 1, pago: 0 }];
  }
  const abertas = lista.filter(aberta);
  const partes = abertas.length ? dividir(restante, abertas.length) : [];
  abertas.forEach((p, i) => (p.valor = p.pago + partes[i]));
  return lista.filter((p) => p.valor > 0);
}

export function pagarParcela(v: Venda, numero: number, tipo: TipoPagamento, data: string): Venda {
  const alvo = v.parcelas.find((p) => p.numero === numero);
  if (!alvo || !aberta(alvo)) throw new Error('Esta parcela já está paga.');
  return {
    ...v,
    parcelas: v.parcelas.map((p) => (p === alvo ? { ...p, pago: p.valor } : p)),
    recebimentos: [
      ...v.recebimentos,
      { data, valor: alvo.valor - alvo.pago, tipo, origem: 'parcela', parcela: numero, saldoApos: saldo(v) - (alvo.valor - alvo.pago) },
    ],
  };
}

export function receberAvulso(v: Venda, valor: number, tipo: TipoPagamento, modo: ModoAvulso, data: string): Venda {
  const falta = saldo(v);
  if (!(valor > 0)) throw new Error('Informe o valor recebido.');
  if (valor > falta) throw new Error('O valor é maior que o saldo em aberto.');

  let parcelas: Parcela[];
  if (modo === 'recalcular') {
    parcelas = redistribuir(v.parcelas, falta - valor, data);
  } else {
    // Abate da mais antiga para a mais nova: quita parcelas inteiras e reduz a seguinte.
    let sobra = valor;
    parcelas = [...v.parcelas]
      .sort((a, b) => a.vencimento.localeCompare(b.vencimento))
      .map((p) => {
        const usa = Math.min(sobra, p.valor - p.pago);
        sobra -= usa;
        return { ...p, pago: p.pago + usa };
      });
  }
  return {
    ...v,
    parcelas,
    recebimentos: [...v.recebimentos, { data, valor, tipo, origem: 'avulso', parcela: 0, saldoApos: falta - valor }],
  };
}

export function adicionarItens(v: Venda, itens: ItemVenda[], hoje: string): Venda {
  const nova = { ...v, itens: [...v.itens, ...itens] };
  return { ...nova, parcelas: redistribuir(v.parcelas, saldo(nova), hoje) };
}

/**
 * Retira `quantidade` unidades de um item. O que falta é redividido entre as parcelas em
 * aberto; se o cliente já pagou mais que o novo total, registra a devolução da diferença.
 */
export function removerItem(v: Venda, indice: number, quantidade: number, tipoDevolucao: TipoPagamento, hoje: string): Venda {
  const item = v.itens[indice];
  if (!item || quantidade < 1 || quantidade > item.quantidade) throw new Error('Produto não encontrado na venda.');
  const itens = v.itens
    .map((i, k) => (k === indice ? { ...i, quantidade: i.quantidade - quantidade } : i))
    .filter((i) => i.quantidade > 0);
  if (!itens.length) throw new Error('A venda precisa ter ao menos um produto. Para cancelar tudo, use "Excluir venda".');

  const nova = { ...v, itens, desconto: Math.min(v.desconto ?? 0, totalItens(itens)) };
  let falta = saldo(nova);
  let recebimentos = v.recebimentos;
  if (falta < 0) {
    recebimentos = [...recebimentos, { data: hoje, valor: falta, tipo: tipoDevolucao, origem: 'devolucao', parcela: 0, saldoApos: 0 }];
    falta = 0;
  }
  return { ...nova, recebimentos, parcelas: redistribuir(v.parcelas, falta, hoje) };
}

export function situacaoParcela(p: Parcela, hoje: string): Situacao {
  if (!aberta(p)) return 'pago';
  return p.vencimento < hoje ? 'atraso' : 'pendente';
}

export function situacao(v: Venda, hoje: string): Situacao {
  if (saldo(v) <= 0) return 'pago';
  return v.parcelas.some((p) => situacaoParcela(p, hoje) === 'atraso') ? 'atraso' : 'pendente';
}
