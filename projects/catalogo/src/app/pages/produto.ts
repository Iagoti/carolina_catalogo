import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService, linkWhatsApp } from 'carrinho';
import { Product, ProductService, precoRiscado } from 'produtos';
import { BrlPipe, LOJA_NOME } from 'shared';
import { CartUi } from '../cart-ui';

@Component({
  selector: 'app-produto',
  imports: [RouterLink, BrlPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container topo">
      <a class="btn ghost sm" routerLink="/">← Catálogo</a>
      <button class="btn ghost sm" type="button" (click)="compartilhar()">{{ aviso() || 'Compartilhar' }}</button>
    </div>

    @if (carregado() && !p()) {
      <p class="msg">Produto não encontrado.</p>
    } @else if (p(); as prod) {
      <main class="container grid">
        <section>
          <div class="galeria">
            @if (fotos()[idx()]; as foto) {
              <img [src]="foto" [alt]="prod.nome" (click)="zoom.set(true)" />
            }
            @if (fotos().length > 1) {
              <div class="nav">
                <button type="button" (click)="mover(-1)" aria-label="Anterior">‹</button>
                <span>{{ idx() + 1 }} / {{ fotos().length }}</span>
                <button type="button" (click)="mover(1)" aria-label="Próxima">›</button>
              </div>
            }
          </div>
          @if (fotos().length > 1) {
            <div class="mini">
              @for (f of fotos(); track $index) {
                <button type="button" [class.on]="$index === idx()" (click)="idx.set($index)"><img [src]="f" alt="" /></button>
              }
            </div>
          }
          <p class="dica">Toque na foto para ver de perto.</p>
        </section>

        <section class="dados">
          <small class="cat">{{ prod.categoria }}</small>
          @if (prod.emPromocao) { <span class="selo">Promoção</span> }
          <h1>{{ prod.nome }}</h1>

          @if (riscado(prod); as antigo) {
            <p class="rot">De <s>{{ antigo | brl }}</s></p>
          } @else {
            <p class="rot">Preço no catálogo</p>
          }
          <p class="preco">
            @if (riscado(prod)) { <span class="por">por</span> }
            {{ prod.preco | brl }}
          </p>
          <hr />

          @if (prod.tamanhos.length) {
            <p class="rot">Tamanho</p>
            <div class="tamanhos">
              @for (t of prod.tamanhos; track t) {
                <button type="button" [class.on]="t === tamanho()" (click)="tamanho.set(t)">{{ t }}</button>
              }
            </div>
            @if (faltaTamanho()) { <p class="erro">Escolha um tamanho.</p> }
          }

          <div class="tiles">
            <div><span>Categoria</span><b>{{ prod.categoria }}</b></div>
            <div><span>Tamanhos</span><b>{{ prod.tamanhos.join(', ') || '—' }}</b></div>
            <div><span>Disponibilidade</span><b>Consulte a loja</b></div>
          </div>
          <hr />
          @if (prod.descricao) {
            <h3>Sobre este produto</h3>
            <p class="desc">{{ prod.descricao }}</p>
          }
        </section>
      </main>

      <div class="barra">
        <div class="container linha">
          <div class="resumo">
            <span>{{ prod.nome }}</span>
            <div class="valores">@if (riscado(prod); as antigo) { <s>{{ antigo | brl }}</s> } <b>{{ prod.preco | brl }}</b></div>
          </div>
          <button class="btn ghost" type="button" (click)="colocar(prod)">🛍 Adicionar no carrinho</button>
          <a class="btn quero" [href]="linkDireto(prod)" target="_blank" rel="noopener" (click)="validar($event, prod)">
            Eu quero esse <i>|</i> {{ prod.preco | brl }}
          </a>
        </div>
      </div>

      @if (zoom()) {
        <div class="zoom" (click)="zoom.set(false)"><img [src]="fotos()[idx()]" [alt]="prod.nome" /></div>
      }
    }
  `,
  styles: `
    .topo { display: flex; justify-content: space-between; padding-block: 1rem; }
    .topo a { text-decoration: none; display: inline-block; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 2.5rem; padding-bottom: 8rem; }
    .galeria { background: var(--surface); border: 1px solid var(--border); border-radius: 24px; padding: 1rem; position: relative; }
    .galeria > img { width: 100%; aspect-ratio: 1; object-fit: contain; border-radius: 12px; cursor: zoom-in; display: block; background: var(--surface-2); }
    .nav { display: flex; justify-content: center; align-items: center; gap: 1rem; margin-top: .8rem; }
    .nav button { background: var(--surface-2); border: 1px solid var(--border); border-radius: 50%; width: 34px; height: 34px; cursor: pointer; }
    .mini { display: flex; gap: .6rem; justify-content: center; margin-top: 1rem; }
    .mini button { width: 68px; height: 68px; padding: 3px; border-radius: 12px; border: 2px solid var(--border); background: var(--surface); cursor: pointer; }
    .mini button.on { border-color: var(--gold); }
    .mini img { width: 100%; height: 100%; object-fit: cover; border-radius: 8px; }
    .dica { text-align: center; color: var(--muted); }
    .selo { margin-left: .6rem; background: var(--danger); color: #fff; border-radius: 999px; padding: .2rem .7rem; font-size: .75rem; font-weight: 700; }
    .cat { color: var(--gold); font-weight: 600; text-transform: uppercase; letter-spacing: .05em; }
    h1 { font-size: 2.4rem; margin: .3rem 0 1rem; line-height: 1.1; }
    .rot { color: var(--muted); margin: 0; }
    .preco { font-size: 2rem; font-weight: 700; margin: .2rem 0 1rem; }
    .por { color: var(--muted); font-size: 1rem; font-weight: 400; margin-right: .3rem; }
    hr { border: 0; border-top: 1px solid var(--border); margin: 1.2rem 0; }
    .tamanhos { display: flex; gap: .5rem; flex-wrap: wrap; margin: .5rem 0; }
    .tamanhos button { min-width: 46px; padding: .5rem .8rem; border-radius: 10px; border: 1px solid var(--border); background: var(--surface); cursor: pointer; }
    .tamanhos button.on { border-color: var(--gold); color: var(--gold); font-weight: 700; }
    .erro { color: var(--danger); margin: .2rem 0; }
    .tiles { display: grid; grid-template-columns: 1fr 1fr; gap: .7rem; margin-top: 1rem; }
    .tiles div { background: var(--surface); border: 1px solid var(--border); border-radius: 14px; padding: .9rem 1rem; display: grid; gap: .3rem; }
    .tiles span { color: var(--muted); font-size: .9rem; }
    h3 { font-family: Inter, sans-serif; font-size: 1rem; }
    .desc { color: var(--muted); white-space: pre-line; line-height: 1.7; }
    .barra { position: fixed; bottom: 0; left: 0; right: 0; background: var(--bg); border-top: 1px solid var(--border); padding: .8rem 0; z-index: 20; }
    .linha { display: flex; align-items: center; gap: .8rem; }
    .resumo { flex: 1; display: grid; min-width: 0; }
    .resumo span { color: var(--muted); text-transform: uppercase; font-size: .85rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .resumo b { font-size: 1.2rem; }
    s { color: var(--muted); }
    .valores { display: flex; align-items: baseline; gap: .6rem; }
    .quero { background: #2f7a41; color: #fff; text-decoration: none; padding: .9rem 1.6rem; border-radius: 999px; white-space: nowrap; }
    .quero i { opacity: .4; font-style: normal; margin: 0 .4rem; }
    .zoom { position: fixed; inset: 0; background: #000d; z-index: 60; display: grid; place-items: center; cursor: zoom-out; }
    .zoom img { max-width: 95vw; max-height: 95vh; object-fit: contain; }
    .msg { text-align: center; color: var(--muted); padding: 4rem 0; }
    @media (max-width: 820px) {
      .grid { grid-template-columns: 1fr; gap: 1rem; }
      h1 { font-size: 1.7rem; }
      .resumo { display: none; }
      .linha > * { flex: 1; text-align: center; }
    }
  `,
})
export class ProdutoPage {
  /** Vem da rota `produto/:id` (withComponentInputBinding). */
  readonly id = input.required<string>();

  private readonly service = inject(ProductService);
  private readonly cart = inject(CartService);
  private readonly ui = inject(CartUi);

  protected readonly p = signal<Product | undefined>(undefined);
  protected readonly carregado = signal(false);
  protected readonly fotos = signal<string[]>([]);
  protected readonly idx = signal(0);
  protected readonly zoom = signal(false);
  protected readonly tamanho = signal<string | null>(null);
  protected readonly faltaTamanho = signal(false);
  protected readonly aviso = signal('');
  protected readonly riscado = precoRiscado;

  constructor() {
    effect(() => {
      const id = this.id();
      this.p.set(undefined);
      this.carregado.set(false);
      this.idx.set(0);
      this.tamanho.set(null);
      this.service.porId(id).then(async (prod) => {
        this.p.set(prod);
        this.carregado.set(true);
        if (!prod) return;
        this.fotos.set(prod.fotoUrl ? [prod.fotoUrl] : []); // miniatura aparece já
        this.fotos.set(await this.service.fotos(prod)); // fotos completas (cache ou 1 leitura)
      });
    });
  }

  protected mover(d: number): void {
    const n = this.fotos().length;
    this.idx.update((v) => (v + d + n) % n);
  }

  private escolhaValida(prod: Product): boolean {
    const ok = !prod.tamanhos.length || !!this.tamanho();
    this.faltaTamanho.set(!ok);
    return ok;
  }

  protected colocar(prod: Product): void {
    if (!this.escolhaValida(prod)) return;
    this.cart.adicionar(prod, this.tamanho());
    this.ui.aberto.set(true);
  }

  protected linkDireto(prod: Product): string {
    return linkWhatsApp(
      [{ produtoId: prod.id, nome: prod.nome, preco: prod.preco, tamanho: this.tamanho(), quantidade: 1 }],
      prod.preco,
    );
  }

  protected validar(ev: Event, prod: Product): void {
    if (!this.escolhaValida(prod)) ev.preventDefault();
  }

  protected async compartilhar(): Promise<void> {
    const url = location.href;
    const title = `${this.p()?.nome ?? ''} – ${LOJA_NOME}`;
    if (navigator.share) {
      try { await navigator.share({ title, url }); } catch { /* cancelado */ }
      return;
    }
    await navigator.clipboard.writeText(url);
    this.aviso.set('Link copiado!');
    setTimeout(() => this.aviso.set(''), 2000);
  }
}
