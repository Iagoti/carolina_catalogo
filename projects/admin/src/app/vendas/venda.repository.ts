import { Injectable } from '@angular/core';
import { collection, doc, getDocs, getFirestore, runTransaction, Transaction } from 'firebase/firestore';
import { firebaseApp, ProdutoGestao, totalEstoque } from 'produtos';
import { ItemVenda, Venda } from './venda.model';

export type Gestoes = Record<string, ProdutoGestao>;

@Injectable({ providedIn: 'root' })
export class VendaRepository {
  private readonly db = getFirestore(firebaseApp());
  private readonly col = collection(this.db, 'vendas');

  async listar(): Promise<Venda[]> {
    const s = await getDocs(this.col);
    return s.docs.map((d) => ({ ...(d.data() as Omit<Venda, 'id'>), id: d.id }));
  }

  /** Grava a venda e baixa o estoque na mesma transação. */
  criar(venda: Omit<Venda, 'id'>): Promise<{ venda: Venda; gestoes: Gestoes }> {
    const ref = doc(this.col);
    return runTransaction(this.db, async (tx) => {
      const { itens, gestoes, gravar } = await this.estoque(tx, venda.itens, -1);
      gravar();
      const dados = { ...venda, itens };
      tx.set(ref, dados);
      return { venda: { ...dados, id: ref.id }, gestoes };
    });
  }

  /**
   * Relê a venda dentro da transação antes de alterar, para dois aparelhos
   * (ou um toque duplo) não sobrescreverem pagamentos um do outro.
   */
  alterar(id: string, mudar: (v: Venda, novos: ItemVenda[]) => Venda, novosItens: ItemVenda[] = []): Promise<{ venda: Venda; gestoes: Gestoes }> {
    const ref = doc(this.col, id);
    return runTransaction(this.db, async (tx) => {
      const atual = await tx.get(ref);
      if (!atual.exists()) throw new Error('Venda não encontrada.');
      const { itens, gestoes, gravar } = await this.estoque(tx, novosItens, -1);
      const venda = mudar({ ...(atual.data() as Omit<Venda, 'id'>), id }, itens);
      gravar();
      const { id: _id, ...dados } = venda;
      tx.set(ref, dados);
      return { venda, gestoes };
    });
  }

  /** Retira unidades de um item da venda e devolve ao estoque, na mesma transação. */
  removerItem(
    id: string,
    esperado: ItemVenda,
    indice: number,
    quantidade: number,
    mudar: (v: Venda) => Venda,
  ): Promise<{ venda: Venda; gestoes: Gestoes }> {
    const ref = doc(this.col, id);
    return runTransaction(this.db, async (tx) => {
      const atual = await tx.get(ref);
      if (!atual.exists()) throw new Error('Venda não encontrada.');
      const antes = { ...(atual.data() as Omit<Venda, 'id'>), id };
      const item = antes.itens[indice];
      if (!item || item.produtoId !== esperado.produtoId || item.tamanho !== esperado.tamanho) {
        throw new Error('A venda mudou em outro aparelho. Recarregue a página.');
      }
      const volta = item.baixouEstoque ? [{ ...item, quantidade }] : [];
      const { gestoes, gravar } = await this.estoque(tx, volta, 1);
      const venda = mudar(antes);
      gravar();
      const { id: _id, ...dados } = venda;
      tx.set(ref, dados);
      return { venda, gestoes };
    });
  }

  /** Exclui a venda e devolve os itens ao estoque. */
  excluir(id: string): Promise<Gestoes> {
    const ref = doc(this.col, id);
    return runTransaction(this.db, async (tx) => {
      const atual = await tx.get(ref);
      if (!atual.exists()) return {};
      const itens = (atual.data()['itens'] as ItemVenda[]).filter((i) => i.baixouEstoque);
      const { gestoes, gravar } = await this.estoque(tx, itens, 1);
      gravar();
      tx.delete(ref);
      return gestoes;
    });
  }

  /**
   * Calcula o novo estoque (sinal -1 baixa, +1 devolve). Faz todas as leituras aqui
   * e adia as escritas para `gravar`, como a transação do Firestore exige.
   * Produtos sem estoque por tamanho cadastrado são vendidos sem controle.
   */
  private async estoque(tx: Transaction, itens: ItemVenda[], sinal: 1 | -1) {
    const gestoes: Gestoes = {};
    for (const id of new Set(itens.map((i) => i.produtoId))) {
      const s = await tx.get(doc(this.db, 'gestao', id));
      const g = s.data() as ProdutoGestao | undefined;
      if (g?.estoques) gestoes[id] = { ...g, estoques: { ...g.estoques } };
    }
    const marcados = itens.map((i) => {
      const estoques = gestoes[i.produtoId]?.estoques;
      if (!estoques) return { ...i, baixouEstoque: false };
      const novo = (estoques[i.tamanho] ?? 0) + sinal * i.quantidade;
      if (novo < 0) throw new Error(`Estoque insuficiente: ${i.nome} (${i.tamanho}).`);
      estoques[i.tamanho] = novo;
      return { ...i, baixouEstoque: true };
    });
    Object.values(gestoes).forEach((g) => (g.estoque = totalEstoque(g.estoques!)));
    const gravar = () => Object.entries(gestoes).forEach(([id, g]) => tx.set(doc(this.db, 'gestao', id), g));
    return { itens: marcados, gestoes, gravar };
  }
}
