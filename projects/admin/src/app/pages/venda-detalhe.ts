import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AdminStore } from '../admin-store';
import { comprovantePagamento, comprovanteVenda, descricaoRecebimento, linkWhats } from '../vendas/comprovante';
import { Modal } from '../vendas/modal';
import { ReaisPipe } from '../vendas/reais.pipe';
import { SeletorProduto } from '../vendas/seletor-produto';
import { VendaStore } from '../vendas/venda-store';
import {
  adicionarItens, condicaoDe, hojeISO, ItemVenda, ModoAvulso, Parcela, receberAvulso, pagarParcela, removerItem, saldo,
  situacao, situacaoParcela, TipoPagamento, TIPOS, totalRecebido, totalVenda, Venda,
} from '../vendas/venda.model';

@Component({
  selector: 'app-venda-detalhe',
  imports: [FormsModule, RouterLink, DatePipe, ReaisPipe, Modal, SeletorProduto],
  template: `
    <a class="voltar" routerLink="/vendas">← Vendas</a>
    @if (store.erro() || admin.erro()) { <p class="erro">{{ store.erro() || admin.erro() }}</p> }

    @if (venda(); as v) {
      <section class="card">
        <div class="topo">
          <h2>{{ v.cliente }}</h2>
          <em [class]="'selo ' + situacao(v, hoje)">{{ situacao(v, hoje) }}</em>
        </div>
        @if (v.telefone) { <p><a [href]="whats(v.telefone)" target="_blank" rel="noopener">{{ v.telefone }} (WhatsApp)</a></p> }
        <p class="muted">
          Compra em {{ v.data | date: 'dd/MM/yyyy' }} · {{ tipos[v.pagamento] }} ·
          @if (condicaoDe(v) === 'avista') { À vista } @else { Parcelado em {{ v.numParcelas }}x · Entrada {{ v.entrada | reais }} }
        </p>
        <div class="resumo-escuro">
          <span>Total</span>
          <strong class="grande">{{ total(v) | reais }}</strong>
          @if (v.desconto) { <small>Desconto de {{ v.desconto | reais }}</small> }
          <div class="sub">
            <div><span>Recebido</span><strong>{{ recebido(v) | reais }}</strong></div>
            <div><span>Em aberto</span><strong>{{ falta(v) | reais }}</strong></div>
          </div>
        </div>
        @if (falta(v) > 0) { <button class="btn largo" type="button" (click)="abrirRecebimento()">Receber valor</button> }
        <a class="btn ghost largo" [href]="linkVenda(v)" target="_blank" rel="noopener">Enviar comprovante da compra</a>
      </section>

      <section class="card">
        <h3>Parcelas</h3>
        @for (p of v.parcelas; track p.numero) {
          <div class="parcela">
            <span>
              <b>{{ p.numero }}ª</b> · {{ p.vencimento | date: 'dd/MM/yyyy' }}<br />
              {{ p.valor | reais }}
              @if (p.pago > 0 && p.pago < p.valor) { <small>(falta {{ p.valor - p.pago | reais }})</small> }
            </span>
            <span class="linha">
              <em [class]="'selo ' + situacaoParcela(p, hoje)">{{ situacaoParcela(p, hoje) }}</em>
              @if (p.pago < p.valor) { <button class="btn ghost sm" type="button" (click)="abrirParcela(p)">Marcar paga</button> }
            </span>
          </div>
        } @empty {
          <p class="muted">Sem parcelas.</p>
        }
      </section>

      <section class="card">
        <h3>Pagamentos recebidos</h3>
        @for (r of v.recebimentos; track $index) {
          <div class="parcela">
            <span>
              {{ r.data | date: 'dd/MM/yyyy' }} · {{ tipos[r.tipo] }}<br />
              <small class="muted">{{ descricao(v, r) }}</small>
            </span>
            <span class="linha">
              <b>{{ r.valor | reais }}</b>
              <a class="btn ghost sm" [href]="linkPagamento(v, $index)" target="_blank" rel="noopener">Comprovante</a>
            </span>
          </div>
        } @empty {
          <p class="muted">Nenhum pagamento ainda.</p>
        }
      </section>

      <section class="card">
        <h3>Produtos</h3>
        @for (i of v.itens; track $index) {
          <div class="item">
            @if (foto(i); as f) { <img [src]="f" alt="" /> }
            <div class="info">
              <b>{{ i.nome }}</b>
              <span class="muted">Tam. {{ i.tamanho }} · {{ i.quantidade }} × {{ i.precoUnit | reais }}</span>
            </div>
            @if (v.itens.length > 1 || i.quantidade > 1) {
              <button class="btn ghost sm perigo" type="button" [disabled]="ocupado()" (click)="abrirRemocao($index)">Remover</button>
            }
          </div>
        }
        <button class="btn ghost largo" type="button" (click)="selecionando.set(true)">+ Adicionar produto</button>
      </section>

      <button class="btn ghost perigo largo" type="button" [disabled]="ocupado()" (click)="excluir(v)">Excluir venda</button>
      @if (erro() && !aberto()) { <p class="erro">{{ erro() }}</p> }

      @if (selecionando()) {
        <app-seletor-produto (selecionado)="escolherNovo($event)" (fechar)="selecionando.set(false)" />
      }

      @if (novoItem(); as item) {
        <app-modal titulo="Adicionar à venda?" (fechar)="fecharModais()">
          <p><b>{{ item.nome }}</b> · Tam. {{ item.tamanho }} · {{ item.quantidade }} × {{ item.precoUnit | reais }}</p>
          <p class="muted">As parcelas em aberto ficarão assim:</p>
          @for (p of previaItem(v, item); track p.numero) {
            <div class="parcela"><span>{{ p.numero }}ª · {{ p.vencimento | date: 'dd/MM/yyyy' }}</span><b>{{ p.valor - p.pago | reais }}</b></div>
          }
          @if (erro()) { <p class="erro">{{ erro() }}</p> }
          <button class="btn" type="button" [disabled]="ocupado()" (click)="confirmarItem(item)">Confirmar</button>
        </app-modal>
      }

      @if (remocao(); as rem) {
        <app-modal titulo="Remover produto" (fechar)="fecharModais()">
          <p><b>{{ rem.item.nome }}</b> · Tam. {{ rem.item.tamanho }}</p>
          @if (rem.item.quantidade > 1) {
            <div class="qtd">
              <span>Quantas unidades?</span>
              <button class="btn ghost" type="button" [disabled]="rem.quantidade <= 1" (click)="mudarRemocao(-1)" aria-label="Diminuir">−</button>
              <b>{{ rem.quantidade }}</b>
              <button class="btn ghost" type="button" [disabled]="rem.quantidade >= maximoRemocao(v, rem.item)" (click)="mudarRemocao(1)" aria-label="Aumentar">+</button>
            </div>
          }
          @if (previaRemocao(v); as nova) {
            <div class="resumo">
              <span>Novo total</span><b>{{ total(nova) | reais }}</b>
              <span>Em aberto</span><b>{{ falta(nova) | reais }}</b>
            </div>
            @if (devolver(v, nova); as valorDevolver) {
              <p class="erro">O cliente já pagou a mais: devolver {{ valorDevolver | reais }}.</p>
              <label>Forma da devolução
                <select [(ngModel)]="tipo">
                  <option value="pix">Pix</option>
                  <option value="dinheiro">Dinheiro</option>
                  <option value="cartao">Cartão</option>
                </select>
              </label>
            }
            @for (p of nova.parcelas; track p.numero) {
              <div class="parcela"><span>{{ p.numero }}ª · {{ p.vencimento | date: 'dd/MM/yyyy' }}</span><b>{{ p.pago >= p.valor ? 'paga' : (p.valor - p.pago | reais) }}</b></div>
            }
          }
          <small class="muted">O produto volta ao estoque.</small>
          @if (erro()) { <p class="erro">{{ erro() }}</p> }
          <button class="btn" type="button" [disabled]="ocupado()" (click)="confirmarRemocao()">Confirmar remoção</button>
        </app-modal>
      }

      @if (parcela(); as p) {
        <app-modal titulo="Confirmar pagamento" (fechar)="fecharModais()">
          <p>Marcar a <b>{{ p.numero }}ª parcela</b> ({{ p.valor - p.pago | reais }}) como paga?</p>
          <label>Forma de pagamento
            <select [(ngModel)]="tipo">
              <option value="pix">Pix</option>
              <option value="dinheiro">Dinheiro</option>
              <option value="cartao">Cartão</option>
            </select>
          </label>
          @if (erro()) { <p class="erro">{{ erro() }}</p> }
          <button class="btn" type="button" [disabled]="ocupado()" (click)="confirmarParcela(p)">Sim, foi paga</button>
        </app-modal>
      }

      @if (enviar() !== null) {
        <app-modal [titulo]="v.recebimentos[enviar()!].valor < 0 ? 'Devolução registrada' : 'Pagamento registrado'" (fechar)="enviar.set(null)">
          <p>Enviar o comprovante pelo WhatsApp?</p>
          <a class="btn" [href]="linkPagamento(v, enviar()!)" target="_blank" rel="noopener" (click)="enviar.set(null)">Enviar pelo WhatsApp</a>
          <button class="btn ghost" type="button" (click)="enviar.set(null)">Agora não</button>
          <small class="muted">Você pode enviar depois, em "Pagamentos recebidos".</small>
        </app-modal>
      }

      @if (recebendo()) {
        <app-modal titulo="Receber valor" (fechar)="fecharModais()">
          <p class="muted">Em aberto: {{ falta(v) | reais }}</p>
          <label>Valor recebido (R$) <input type="number" inputmode="decimal" step="0.01" min="0" [(ngModel)]="valor" /></label>
          <label>Forma de pagamento
            <select [(ngModel)]="tipo">
              <option value="pix">Pix</option>
              <option value="dinheiro">Dinheiro</option>
            </select>
          </label>
          <label class="chk"><input type="radio" name="modo" value="abater" [(ngModel)]="modo" /> Quitar as próximas parcelas</label>
          <label class="chk"><input type="radio" name="modo" value="recalcular" [(ngModel)]="modo" /> Diminuir o valor das parcelas</label>
          @if (previaAvulso(v); as lista) {
            <p class="muted">Como vai ficar:</p>
            @for (p of lista; track p.numero) {
              <div class="parcela"><span>{{ p.numero }}ª · {{ p.vencimento | date: 'dd/MM/yyyy' }}</span><b>{{ p.pago >= p.valor ? 'quitada' : (p.valor - p.pago | reais) }}</b></div>
            } @empty {
              <p>Venda quitada.</p>
            }
          }
          @if (erro()) { <p class="erro">{{ erro() }}</p> }
          <button class="btn" type="button" [disabled]="ocupado()" (click)="confirmarRecebimento()">Confirmar recebimento</button>
        </app-modal>
      }
    } @else if (!store.carregando()) {
      <p class="erro">Venda não encontrada.</p>
    }
  `,
  styles: `
    :host { max-width: 640px !important; }
    .topo { margin-bottom: .4rem; }
    .resumo-escuro { margin-top: .9rem; box-shadow: none; }
    .resumo-escuro small { color: #ffffff99; }
    .largo { width: 100%; margin-top: .6rem; }
    .qtd { display: flex; align-items: center; justify-content: space-between; gap: .8rem; }
    .qtd span { flex: 1; }
  `,
})
export class VendaDetalhe implements OnInit {
  readonly id = input.required<string>();

  protected readonly store = inject(VendaStore);
  protected readonly admin = inject(AdminStore);
  private readonly router = inject(Router);

  protected readonly venda = computed(() => this.store.vendas().find((v) => v.id === this.id()));
  protected readonly selecionando = signal(false);
  protected readonly novoItem = signal<ItemVenda | null>(null);
  protected readonly parcela = signal<Parcela | null>(null);
  protected readonly recebendo = signal(false);
  protected readonly remocao = signal<{ indice: number; item: ItemVenda; quantidade: number } | null>(null);
  /** Índice do pagamento recém-registrado, para oferecer o comprovante. */
  protected readonly enviar = signal<number | null>(null);
  protected readonly ocupado = signal(false);
  protected readonly erro = signal('');

  protected valor: number | null = null;
  protected tipo: TipoPagamento = 'pix';
  protected modo: ModoAvulso = 'abater';

  protected readonly hoje = hojeISO();
  protected readonly tipos = TIPOS;
  protected readonly situacao = situacao;
  protected readonly situacaoParcela = situacaoParcela;
  protected readonly total = totalVenda;
  protected readonly recebido = totalRecebido;
  protected readonly falta = saldo;
  protected readonly condicaoDe = condicaoDe;
  protected readonly descricao = descricaoRecebimento;
  protected linkVenda = (v: Venda) => linkWhats(v.telefone, comprovanteVenda(v));
  protected linkPagamento = (v: Venda, i: number) => linkWhats(v.telefone, comprovantePagamento(v, i));
  protected readonly aberto = () => !!(this.novoItem() || this.parcela() || this.recebendo() || this.remocao());

  ngOnInit(): void {
    this.admin.carregar();
    this.store.carregar();
  }

  protected foto = (i: ItemVenda) => this.admin.produtos().find((p) => p.id === i.produtoId)?.fotoUrl;
  protected whats = (tel: string) => linkWhats(tel, '');

  protected fecharModais(): void {
    this.novoItem.set(null);
    this.parcela.set(null);
    this.recebendo.set(false);
    this.remocao.set(null);
    this.erro.set('');
  }

  protected escolherNovo(item: ItemVenda): void {
    this.selecionando.set(false);
    this.erro.set('');
    this.novoItem.set(item);
  }

  protected abrirParcela(p: Parcela): void {
    this.erro.set('');
    this.tipo = this.venda()!.pagamento;
    this.parcela.set(p);
  }

  protected abrirRemocao(indice: number): void {
    this.erro.set('');
    this.tipo = 'pix';
    const item = this.venda()!.itens[indice];
    // Com um só produto na venda, ao menos uma unidade precisa ficar.
    const quantidade = this.venda()!.itens.length > 1 ? item.quantidade : 1;
    this.remocao.set({ indice, item, quantidade });
  }

  protected maximoRemocao = (v: Venda, item: ItemVenda) => (v.itens.length > 1 ? item.quantidade : item.quantidade - 1);

  protected mudarRemocao(delta: number): void {
    this.remocao.update((r) => r && { ...r, quantidade: r.quantidade + delta });
  }

  protected previaRemocao(v: Venda): Venda | null {
    const r = this.remocao()!;
    // Depois de gravar, a venda já mudou e a prévia deixa de fazer sentido.
    if (v.itens[r.indice] !== r.item) return null;
    return removerItem(v, r.indice, r.quantidade, this.tipo, this.hoje);
  }

  protected devolver = (antes: Venda, depois: Venda) => totalRecebido(antes) - totalRecebido(depois);

  protected confirmarRemocao(): Promise<void> {
    const { indice, item, quantidade } = this.remocao()!;
    const tipo = this.tipo;
    const pagamentos = this.venda()!.recebimentos.length;
    return this.executar(async () => {
      await this.store.removerItem(this.id(), item, indice, quantidade, (v) => removerItem(v, indice, quantidade, tipo, this.hoje));
      if (this.venda()!.recebimentos.length > pagamentos) this.enviar.set(pagamentos);
    });
  }

  protected abrirRecebimento(): void {
    this.erro.set('');
    this.valor = null;
    this.tipo = 'pix';
    this.modo = 'abater';
    this.recebendo.set(true);
  }

  protected previaItem = (v: Venda, item: ItemVenda) => adicionarItens(v, [item], this.hoje).parcelas.filter((p) => p.valor > p.pago);

  protected previaAvulso(v: Venda): Parcela[] | null {
    const c = Math.round((this.valor ?? 0) * 100);
    return c > 0 && c <= saldo(v) ? receberAvulso(v, c, this.tipo, this.modo, this.hoje).parcelas : null;
  }

  protected confirmarItem(item: ItemVenda): Promise<void> {
    return this.executar(() => this.store.alterar(this.id(), (v, novos) => adicionarItens(v, novos, this.hoje), [item]));
  }

  protected confirmarParcela(p: Parcela): Promise<void> {
    return this.registrar((v) => pagarParcela(v, p.numero, this.tipo, this.hoje));
  }

  protected confirmarRecebimento(): Promise<void> {
    const centavos = Math.round((this.valor ?? 0) * 100);
    return this.registrar((v) => receberAvulso(v, centavos, this.tipo, this.modo, this.hoje));
  }

  /** Grava um pagamento e, dando certo, oferece o comprovante. */
  private registrar(mudar: (v: Venda) => Venda): Promise<void> {
    return this.executar(async () => {
      await this.store.alterar(this.id(), mudar);
      this.enviar.set(this.venda()!.recebimentos.length - 1);
    });
  }

  protected async excluir(v: Venda): Promise<void> {
    if (!confirm(`Excluir a venda de ${v.cliente}? Os produtos voltam ao estoque e os pagamentos registrados são apagados.`)) return;
    await this.executar(async () => {
      await this.store.excluir(v.id);
      await this.router.navigate(['/vendas']);
    });
  }

  private async executar(acao: () => Promise<void>): Promise<void> {
    this.ocupado.set(true);
    this.erro.set('');
    try {
      await acao();
      this.fecharModais();
    } catch (e) {
      console.error(e);
      this.erro.set((e as Error).message);
    }
    this.ocupado.set(false);
  }
}
