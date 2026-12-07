import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AdminStore } from '../admin-store';
import { comprovanteVenda, linkWhats } from '../vendas/comprovante';
import { Modal } from '../vendas/modal';
import { ReaisPipe } from '../vendas/reais.pipe';
import { SeletorProduto } from '../vendas/seletor-produto';
import { VendaStore } from '../vendas/venda-store';
import { Condicao, criarVenda, gerarParcelas, hojeISO, ItemVenda, TipoPagamento, TIPOS, totalItens } from '../vendas/venda.model';

@Component({
  selector: 'app-venda-nova',
  imports: [FormsModule, RouterLink, DatePipe, ReaisPipe, SeletorProduto, Modal],
  template: `
    <a class="voltar" routerLink="/vendas">← Vendas</a>
    @if (admin.erro()) { <p class="erro">{{ admin.erro() }}</p> }

    <form class="card form" (ngSubmit)="salvar()">
      <h2>Nova venda</h2>
      <label>Cliente <input name="cliente" [(ngModel)]="cliente" required autocomplete="off" /></label>
      <label>Telefone <input name="telefone" type="tel" inputmode="tel" [(ngModel)]="telefone" placeholder="(31) 99999-9999" autocomplete="off" /></label>
      <label>Data da compra <input name="data" type="date" [(ngModel)]="data" required /></label>

      <h3>Produtos</h3>
      @for (i of itens(); track $index) {
        <div class="item">
          @if (foto(i); as f) { <img [src]="f" alt="" /> }
          <div class="info">
            <b>{{ i.nome }}</b>
            <span class="muted">Tam. {{ i.tamanho }} · {{ i.quantidade }} × {{ i.precoUnit | reais }}</span>
            <b>{{ i.quantidade * i.precoUnit | reais }}</b>
          </div>
          <button class="btn ghost sm perigo" type="button" (click)="remover($index)" aria-label="Remover">✕</button>
        </div>
      }
      <button class="btn ghost" type="button" (click)="selecionando.set(true)">+ Adicionar produto</button>

      <h3>Pagamento</h3>
      <label>Forma de pagamento
        <select name="forma" [(ngModel)]="forma">
          @for (c of condicoes; track c[0]) {
            @for (t of tipos; track t[0]) { <option [value]="c[0] + ':' + t[0]">{{ c[1] }} · {{ t[1] }}</option> }
          }
        </select>
      </label>
      <label>Parcelas
        <select name="parcelas" [(ngModel)]="numParcelas" [disabled]="condicao === 'avista'">
          @for (n of opcoesParcelas; track n) { <option [ngValue]="n">{{ n }}x</option> }
        </select>
      </label>
      <label>Desconto (R$)
        <input name="desconto" type="number" inputmode="decimal" step="0.01" min="0" [(ngModel)]="desconto" />
      </label>
      @if (condicao === 'parcelado') {
        <label>Valor de entrada (R$)
          <input name="entrada" type="number" inputmode="decimal" step="0.01" min="0" [(ngModel)]="entrada" />
        </label>
      }

      <div class="resumo">
        @if (descontoCentavos()) {
          <span>Produtos</span><b>{{ subtotal() | reais }}</b>
          <span>Desconto</span><b>− {{ descontoCentavos() | reais }}</b>
        }
        <span>Total</span><b>{{ total() | reais }}</b>
        @if (condicao === 'parcelado') { <span>A parcelar</span><b>{{ aParcelar() | reais }}</b> }
      </div>

      @if (previa().length) {
        <h3>Datas de pagamento</h3>
        @for (p of previa(); track p.numero) {
          <div class="parcela"><span>{{ p.numero }}ª · {{ p.vencimento | date: 'dd/MM/yyyy' }}</span><b>{{ p.valor | reais }}</b></div>
        }
      }

      @if (erro()) { <p class="erro">{{ erro() }}</p> }
      <button class="btn" type="submit" [disabled]="ocupado()">{{ ocupado() ? 'Salvando…' : 'Salvar venda' }}</button>
    </form>

    @if (comprovante(); as c) {
      <app-modal titulo="Venda salva" (fechar)="irParaVenda(c.id)">
        <p>Enviar o comprovante para o cliente pelo WhatsApp?</p>
        <a class="btn" [href]="c.link" target="_blank" rel="noopener" (click)="irParaVenda(c.id)">Enviar pelo WhatsApp</a>
        <button class="btn ghost" type="button" (click)="irParaVenda(c.id)">Agora não</button>
        <small class="muted">Você pode enviar depois, na tela da venda.</small>
      </app-modal>
    }

    @if (selecionando()) {
      <app-seletor-produto [jaEscolhidos]="itens()" (selecionado)="adicionar($event)" (fechar)="selecionando.set(false)" />
    }
  `,
})
export class VendaNova implements OnInit {
  protected readonly admin = inject(AdminStore);
  private readonly store = inject(VendaStore);
  private readonly router = inject(Router);

  protected cliente = '';
  protected telefone = '';
  protected data = hojeISO();
  /** "condição:tipo", ex.: "parcelado:pix". */
  protected forma = 'avista:pix';
  protected readonly condicoes = [['avista', 'À vista'], ['parcelado', 'Parcelado']];
  protected get condicao() { return this.forma.split(':')[0] as Condicao; }
  private get pagamento() { return this.forma.split(':')[1] as TipoPagamento; }
  protected numParcelas = 1;
  protected readonly comprovante = signal<{ id: string; link: string } | null>(null);
  protected entrada: number | null = null;
  protected desconto: number | null = null;
  protected readonly itens = signal<ItemVenda[]>([]);
  protected readonly selecionando = signal(false);
  protected readonly ocupado = signal(false);
  protected readonly erro = signal('');
  protected readonly tipos = Object.entries(TIPOS);
  protected readonly opcoesParcelas = Array.from({ length: 10 }, (_, i) => i + 1);

  ngOnInit(): void {
    this.admin.carregar();
    this.store.carregar();
  }

  protected subtotal = () => totalItens(this.itens());
  protected descontoCentavos = () => Math.round((this.desconto ?? 0) * 100);
  protected total = () => Math.max(0, this.subtotal() - this.descontoCentavos());
  private entradaCentavos = () => (this.condicao === 'avista' ? this.total() : Math.round((this.entrada ?? 0) * 100));
  protected aParcelar = () => Math.max(0, this.total() - this.entradaCentavos());
  protected previa = () => (this.data ? gerarParcelas(this.aParcelar(), this.numParcelas, this.data) : []);
  protected foto = (i: ItemVenda) => this.admin.produtos().find((p) => p.id === i.produtoId)?.fotoUrl;

  protected adicionar(item: ItemVenda): void {
    // Mesmo produto e tamanho: soma na linha existente.
    const igual = (x: ItemVenda) => x.produtoId === item.produtoId && x.tamanho === item.tamanho;
    this.itens.update((l) =>
      l.some(igual) ? l.map((x) => (igual(x) ? { ...x, quantidade: x.quantidade + item.quantidade } : x)) : [...l, item],
    );
    this.selecionando.set(false);
  }

  protected remover(indice: number): void {
    this.itens.update((l) => l.filter((_, k) => k !== indice));
  }

  protected irParaVenda(id: string): void {
    this.router.navigate(['/vendas', id]);
  }

  protected async salvar(): Promise<void> {
    if (!this.cliente.trim()) { this.erro.set('Informe o nome do cliente.'); return; }
    if (!this.data) { this.erro.set('Informe a data da compra.'); return; }
    this.ocupado.set(true);
    this.erro.set('');
    try {
      const id = await this.store.criar(
        criarVenda({
          cliente: this.cliente.trim(),
          telefone: this.telefone.trim(),
          data: this.data,
          pagamento: this.pagamento,
          condicao: this.condicao,
          numParcelas: this.condicao === 'avista' ? 1 : this.numParcelas,
          entrada: this.entradaCentavos(),
          desconto: this.descontoCentavos(),
          itens: this.itens(),
        }),
      );
      const venda = this.store.vendas().find((v) => v.id === id)!;
      this.comprovante.set({ id, link: linkWhats(venda.telefone, comprovanteVenda(venda)) });
      return; // o botão Salvar continua travado: a venda já foi gravada
    } catch (e) {
      console.error(e);
      this.erro.set((e as Error).message);
    }
    this.ocupado.set(false);
  }
}
