import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { Product } from 'produtos';
import { BrlPipe } from 'shared';
import { AdminStore } from '../admin-store';
import { Modal } from './modal';
import { ItemVenda } from './venda.model';

const semAcento = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/** Busca com foto; escolhe o produto e depois o tamanho. */
@Component({
  selector: 'app-seletor-produto',
  imports: [Modal, BrlPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal [titulo]="escolhido() ? 'Tamanho e quantidade' : 'Selecionar produto'" (fechar)="fechar.emit()">
      @if (escolhido(); as p) {
        <div class="linha-produto">
          @if (p.fotoUrl) { <img [src]="p.fotoUrl" alt="" /> }
          <div><b>{{ p.nome }}</b><span>{{ p.preco | brl }}</span></div>
        </div>
        <div class="tamanhos">
          @for (t of tamanhos(p); track t.nome) {
            <button class="btn ghost" type="button" [class.on]="t.nome === tamanho()" [disabled]="t.livre === 0" (click)="escolherTamanho(t.nome)">
              {{ t.nome }}
              <small>{{ t.livre === null ? 'sem controle' : t.livre + ' disp.' }}</small>
            </button>
          }
        </div>
        <div class="qtd">
          <span>Quantidade</span>
          <button class="btn ghost" type="button" [disabled]="quantidade() <= 1" (click)="mudar(-1, p)" aria-label="Diminuir">−</button>
          <b>{{ quantidade() }}</b>
          <button class="btn ghost" type="button" [disabled]="!tamanho() || quantidade() >= maximo(p)" (click)="mudar(1, p)" aria-label="Aumentar">+</button>
        </div>
        <button class="btn" type="button" [disabled]="!tamanho()" (click)="confirmar(p)">
          {{ tamanho() ? 'Adicionar · ' + (p.preco * quantidade() | brl) : 'Escolha um tamanho' }}
        </button>
        <button class="btn ghost" type="button" (click)="escolhido.set(null)">← Voltar à busca</button>
      } @else {
        <input class="busca" type="search" placeholder="Buscar produto…" [value]="busca()" (input)="busca.set($any($event.target).value)" />
        @for (p of lista(); track p.id) {
          <button class="linha-produto" type="button" (click)="abrir(p)">
            @if (p.fotoUrl) { <img [src]="p.fotoUrl" alt="" loading="lazy" /> } @else { <span class="semfoto"></span> }
            <div>
              <b>{{ p.nome }}</b>
              <span>{{ p.preco | brl }}</span>
              <small>{{ store.gestao()[p.id]?.estoque ?? '—' }} em estoque</small>
            </div>
          </button>
        } @empty {
          <p class="muted">Nenhum produto encontrado.</p>
        }
      }
    </app-modal>
  `,
  styles: `
    .linha-produto { display: flex; gap: .8rem; align-items: center; text-align: left; background: var(--surface); border: 1px solid var(--border); border-radius: 14px; padding: .6rem; color: var(--text); width: 100%; }
    button.linha-produto { cursor: pointer; }
    img, .semfoto { width: 56px; height: 70px; object-fit: cover; border-radius: 8px; background: var(--surface-2); flex: none; }
    .linha-produto div { display: grid; }
    .tamanhos { display: grid; grid-template-columns: repeat(auto-fill, minmax(90px, 1fr)); gap: .5rem; }
    .tamanhos button { display: grid; padding: .5rem; }
    small { color: var(--muted); font-weight: 400; }
    .busca { position: sticky; top: 0; z-index: 1; }
    .tamanhos button.on { border-color: var(--gold); box-shadow: inset 0 0 0 2px var(--gold); }
    .qtd { display: flex; align-items: center; justify-content: space-between; gap: .8rem; }
    .qtd span { flex: 1; }
    .qtd b { min-width: 2ch; text-align: center; font-size: 1.2rem; }
  `,
})
export class SeletorProduto {
  /** Itens já na venda, para descontar do disponível. */
  readonly jaEscolhidos = input<ItemVenda[]>([]);
  readonly selecionado = output<ItemVenda>();
  readonly fechar = output<void>();

  protected readonly store = inject(AdminStore);
  protected readonly busca = signal('');
  protected readonly escolhido = signal<Product | null>(null);
  protected readonly tamanho = signal('');
  protected readonly quantidade = signal(1);
  protected readonly lista = computed(() => {
    const q = semAcento(this.busca().trim());
    return this.store
      .produtos()
      .filter((p) => p.ativo && (!q || semAcento(`${p.nome} ${p.categoria}`).includes(q)))
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  });

  protected tamanhos(p: Product) {
    const estoques = this.store.gestao()[p.id]?.estoques;
    return (p.tamanhos.length ? p.tamanhos : ['Único']).map((nome) => {
      const usados = this.jaEscolhidos()
        .filter((i) => i.produtoId === p.id && i.tamanho === nome)
        .reduce((s, i) => s + i.quantidade, 0);
      return { nome, livre: estoques ? Math.max(0, (estoques[nome] ?? 0) - usados) : null };
    });
  }

  protected abrir(p: Product): void {
    const livres = this.tamanhos(p).filter((t) => t.livre !== 0);
    this.tamanho.set(livres.length === 1 ? livres[0].nome : '');
    this.quantidade.set(1);
    this.escolhido.set(p);
  }

  protected escolherTamanho(nome: string): void {
    this.tamanho.set(nome);
    this.quantidade.set(1);
  }

  protected maximo(p: Product): number {
    return this.tamanhos(p).find((t) => t.nome === this.tamanho())?.livre ?? 999;
  }

  protected mudar(delta: number, p: Product): void {
    this.quantidade.update((q) => Math.min(this.maximo(p), Math.max(1, q + delta)));
  }

  protected confirmar(p: Product): void {
    this.selecionado.emit({
      produtoId: p.id,
      nome: p.nome,
      tamanho: this.tamanho(),
      quantidade: this.quantidade(),
      precoUnit: Math.round(p.preco * 100),
      custoUnit: Math.round((this.store.gestao()[p.id]?.valorCompra ?? 0) * 100),
      baixouEstoque: false,
    });
  }
}
