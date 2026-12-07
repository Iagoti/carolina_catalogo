// Cálculos do dashboard. Funções puras; dinheiro em centavos.
import { aberta, saldo, somarDias, totalVenda, type ItemVenda, type Parcela, type Venda } from './venda.model';

export type Periodo = 'mes' | 'anterior' | 'ano' | 'tudo';

/** Intervalo [de, até] em AAAA-MM-DD (comparável como texto). */
export function intervalo(p: Periodo, hoje: string): [string, string] {
  const [ano, mes] = hoje.split('-').map(Number);
  const doMes = (a: number, m: number): [string, string] => {
    const prefixo = new Date(Date.UTC(a, m - 1, 1)).toISOString().slice(0, 7);
    return [`${prefixo}-01`, `${prefixo}-31`];
  };
  if (p === 'mes') return doMes(ano, mes);
  if (p === 'anterior') return doMes(ano, mes - 1);
  if (p === 'ano') return [`${ano}-01-01`, `${ano}-12-31`];
  return ['0000-01-01', '9999-12-31'];
}

/**
 * Faturamento e lucro pelas vendas feitas no período; "recebido" pelo dinheiro que
 * entrou no período. `custoAtual` cobre vendas antigas, sem o custo gravado no item.
 */
export function resultado(vendas: Venda[], [de, ate]: [string, string], custoAtual: (i: ItemVenda) => number) {
  const dentro = (d: string) => d >= de && d <= ate;
  const doPeriodo = vendas.filter((v) => dentro(v.data));
  let custo = 0;
  let semCusto = 0;
  for (const i of doPeriodo.flatMap((v) => v.itens)) {
    const unit = i.custoUnit || custoAtual(i);
    if (unit) custo += unit * i.quantidade;
    else semCusto += i.quantidade;
  }
  const faturamento = doPeriodo.reduce((s, v) => s + totalVenda(v), 0);
  const recebido = vendas
    .flatMap((v) => v.recebimentos)
    .filter((r) => dentro(r.data))
    .reduce((s, r) => s + r.valor, 0);
  return { vendas: doPeriodo.length, faturamento, custo, lucro: faturamento - custo, recebido, semCusto };
}

export interface Cobranca {
  venda: Venda;
  parcela: Parcela;
  falta: number;
  dias: number;
}

const diasEntre = (de: string, ate: string) => Math.round((Date.parse(ate) - Date.parse(de)) / 86_400_000);

/** Situação atual da carteira (não depende do período). */
export function carteira(vendas: Venda[], hoje: string) {
  const abertas = vendas.flatMap((venda) =>
    venda.parcelas.filter(aberta).map((parcela) => ({
      venda,
      parcela,
      falta: parcela.valor - parcela.pago,
      dias: diasEntre(parcela.vencimento, hoje),
    })),
  );
  const soma = (l: Cobranca[]) => l.reduce((s, c) => s + c.falta, 0);
  const porData = (a: Cobranca, b: Cobranca) => a.parcela.vencimento.localeCompare(b.parcela.vencimento);
  const atrasadas = abertas.filter((c) => c.parcela.vencimento < hoje).sort(porData);
  const limite = somarDias(hoje, 7);
  const proximas = abertas.filter((c) => c.parcela.vencimento >= hoje && c.parcela.vencimento <= limite).sort(porData);
  return {
    aReceber: vendas.reduce((s, v) => s + Math.max(0, saldo(v)), 0),
    atrasado: soma(atrasadas),
    atrasadas,
    proximas,
  };
}
