// Comprovantes em texto para o WhatsApp.
import { formatarBRL, LOJA_NOME } from 'shared';
import {
  aberta, condicaoDe, hojeISO, type Recebimento, saldo, situacaoParcela, TIPOS, totalItens, totalRecebido,
  totalVenda, type Venda,
} from './venda.model';

const rs = (centavos: number) => formatarBRL(centavos / 100);
const data = (iso: string) => iso.split('-').reverse().join('/');
const numero = (v: Venda) => v.id.slice(0, 6).toUpperCase();
const RODAPE = ['', 'Este comprovante não é um documento fiscal.', `Obrigado pela preferência! — ${LOJA_NOME}`];

export function descricaoRecebimento(v: Venda, r: Recebimento): string {
  if (r.origem === 'parcela') return `${r.parcela}ª parcela`;
  if (r.origem === 'avulso') return 'Valor avulso';
  if (r.origem === 'devolucao') return 'Devolução ao cliente';
  return condicaoDe(v) === 'avista' ? 'Pagamento à vista' : 'Entrada';
}

export function comprovanteVenda(v: Venda, hoje = hojeISO()): string {
  const linhas = [
    `*${LOJA_NOME.toUpperCase()} — COMPROVANTE DE COMPRA*`,
    `Nº ${numero(v)}`,
    `Cliente: ${v.cliente}`,
    `Data da compra: ${data(v.data)}`,
    '',
    '*Produtos*',
    ...v.itens.map((i) => `• ${i.quantidade}x ${i.nome} (Tam. ${i.tamanho}) — ${rs(i.quantidade * i.precoUnit)}`),
    '',
  ];
  if (v.desconto) linhas.push(`Subtotal: ${rs(totalItens(v.itens))}`, `Desconto: - ${rs(v.desconto)}`);
  linhas.push(
    `*Total: ${rs(totalVenda(v))}*`,
    `Condição: ${condicaoDe(v) === 'avista' ? 'À vista' : 'Parcelado'}`,
    `Forma de pagamento: ${TIPOS[v.pagamento]}`,
    `Valor pago: ${rs(totalRecebido(v))}`,
    `Em aberto: ${rs(saldo(v))}`,
  );
  if (v.parcelas.length) {
    linhas.push('', '*Parcelas*');
    for (const p of v.parcelas) {
      const st = situacaoParcela(p, hoje);
      const status = st === 'pago' ? 'paga' : st === 'atraso' ? 'em atraso' : 'a vencer';
      const falta = p.pago > 0 && aberta(p) ? ` (falta ${rs(p.valor - p.pago)})` : '';
      linhas.push(`${p.numero}ª — ${data(p.vencimento)} — ${rs(p.valor)} — ${status}${falta}`);
    }
  }
  return [...linhas, ...RODAPE].join('\n');
}

export function comprovantePagamento(v: Venda, indice: number): string {
  const r = v.recebimentos[indice];
  if (r.origem === 'devolucao') {
    return [
      `*${LOJA_NOME.toUpperCase()} — COMPROVANTE DE DEVOLUÇÃO*`,
      `Nº ${numero(v)}-${indice + 1}`,
      `Cliente: ${v.cliente}`,
      '',
      `*Valor devolvido: ${rs(-r.valor)}*`,
      `Data: ${data(r.data)}`,
      `Forma: ${TIPOS[r.tipo]}`,
      `Referente a: produto retirado da compra de ${data(v.data)}`,
      ...RODAPE,
    ].join('\n');
  }
  const ultimo = indice === v.recebimentos.length - 1;
  // `saldoApos` é a foto do momento; vendas antigas só têm o saldo atual (válido para o último).
  const restante = r.saldoApos ?? (ultimo ? saldo(v) : undefined);
  const linhas = [
    `*${LOJA_NOME.toUpperCase()} — COMPROVANTE DE PAGAMENTO*`,
    `Nº ${numero(v)}-${indice + 1}`,
    `Cliente: ${v.cliente}`,
    '',
    `*Valor recebido: ${rs(r.valor)}*`,
    `Data do pagamento: ${data(r.data)}`,
    `Forma de pagamento: ${TIPOS[r.tipo]}`,
    `Referente a: ${descricaoRecebimento(v, r)} da compra de ${data(v.data)}`,
  ];
  if (restante !== undefined) {
    linhas.push(restante > 0 ? `Saldo restante após este pagamento: ${rs(restante)}` : 'Compra quitada.');
  }
  const proximas = v.parcelas.filter(aberta);
  if (ultimo && proximas.length) {
    linhas.push('', '*Próximos vencimentos*');
    linhas.push(...proximas.map((p) => `${p.numero}ª — ${data(p.vencimento)} — ${rs(p.valor - p.pago)}`));
  }
  return [...linhas, ...RODAPE].join('\n');
}

/** Sem telefone, o WhatsApp abre para escolher o contato. */
export function linkWhats(telefone: string, texto: string): string {
  let n = telefone.replace(/\D/g, '');
  if (n.length === 10 || n.length === 11) n = '55' + n;
  return `https://wa.me/${n}?text=${encodeURIComponent(texto)}`;
}
