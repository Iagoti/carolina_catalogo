import { LOJA_NOME, WHATSAPP_NUMERO, formatarBRL } from 'shared';
import { CartItem } from './cart.service';

export function montarMensagem(itens: CartItem[], total: number): string {
  const linhas = itens.map(
    (i) =>
      `• ${i.nome}${i.tamanho ? ` (Tam. ${i.tamanho})` : ''} — ${i.quantidade}x ${formatarBRL(i.preco)} = ${formatarBRL(i.preco * i.quantidade)}`,
  );
  return [`Olá, ${LOJA_NOME}! Gostaria de finalizar este pedido:`, '', ...linhas, '', `*Total: ${formatarBRL(total)}*`].join('\n');
}

export const linkWhatsApp = (itens: CartItem[], total: number) =>
  `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(montarMensagem(itens, total))}`;
