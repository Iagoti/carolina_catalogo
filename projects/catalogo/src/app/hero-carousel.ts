import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Product, ProductService, precoRiscado } from 'produtos';
import { BrlPipe, SeloPromo } from 'shared';
import { reduzirMovimento } from './efeitos/midia';

@Component({
  selector: 'app-hero-carousel',
  imports: [BrlPipe, SeloPromo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (atual(); as p) {
      <section class="hero" aria-roledescription="carrossel" aria-label="Destaques"
               (pointerenter)="pausar($event, true)" (pointerleave)="pausar($event, false)"
               (focusin)="pausado.set(true)" (focusout)="pausado.set(false)"
               (touchstart)="inicioToque($event)" (touchend)="fimToque($event)" (touchcancel)="pausado.set(false)">
        <button class="foto" type="button" (click)="ver(p)" [attr.aria-label]="'Ver ' + p.nome">
          @if (p.emPromocao) { <car-selo-promo /> }
          @if (imagem(p); as src) {
            <!-- A cópia desfocada cobre a sobra; a foto da frente aparece inteira. -->
            <img class="fundo" [src]="src" alt="" aria-hidden="true" />
            <img class="frente" [src]="src" [alt]="p.nome" />
          }
        </button>
        <div class="texto">
          <h2>Destaques</h2>
          <h3>{{ p.nome }}</h3>
          @if (p.tamanhos.length) { <p class="tam">Tamanhos {{ p.tamanhos.join(', ') }}</p> }
          <p class="preco">
            @if (riscado(p); as antigo) { <s>{{ antigo | brl }}</s> }
            {{ p.preco | brl }}
          </p>
          <button class="btn" type="button" (click)="ver(p)">Ver produto</button>
          @if (itens().length > 1) {
            <div class="rodape">
              <span class="contador">{{ i() + 1 }} de {{ itens().length }}</span>
              <button class="seta" type="button" (click)="ir(-1)" aria-label="Anterior">‹</button>
              <button class="seta" type="button" (click)="ir(1)" aria-label="Próximo">›</button>
            </div>
          }
        </div>
      </section>
    }
  `,
  styles: `
    .hero { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); align-items: center; background: var(--surface); border: 1px solid var(--border); border-radius: 20px; overflow: hidden; margin: 1rem 0 1.5rem; }
    .foto { position: relative; display: block; width: 100%; height: 560px; padding: 0; border: 0; background: var(--surface-2); overflow: hidden; isolation: isolate; cursor: pointer; }
    .texto { position: relative; isolation: isolate; align-self: stretch; display: flex; flex-direction: column; justify-content: center; align-items: flex-start; padding: 0 2.5rem; }
    /* Marca d'água: a logo recortada pela máscara, na cor do texto (serve aos dois temas). */
    .texto::before { content: ''; position: absolute; inset: 0; z-index: -1; pointer-events: none; background: var(--text); opacity: .07;
      -webkit-mask: url('/logo-marca.png') center / min(82%, 440px) no-repeat; mask: url('/logo-marca.png') center / min(82%, 440px) no-repeat; }
    img { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
    .fundo { object-fit: cover; filter: blur(22px) brightness(.85); transform: scale(1.15); }
    .frente { object-fit: contain; }
    car-selo-promo { position: absolute; top: .3rem; right: .3rem; z-index: 1; width: clamp(100px, 34%, 150px); }
    h2 { margin: 0 0 1.5rem; font-family: Inter, system-ui, sans-serif; font-size: .95rem; font-weight: 600; color: var(--gold); }
    h3 { font-size: 2.2rem; margin: 0 0 .5rem; line-height: 1.1; overflow-wrap: anywhere; }
    .tam { color: var(--muted); margin: 0; }
    .preco { font-size: 1.6rem; font-weight: 700; margin: 1rem 0; font-variant-numeric: tabular-nums; }
    .preco s { color: var(--muted); font-size: 1rem; font-weight: 400; margin-right: .5rem; }
    .texto .btn { min-height: 48px; padding-inline: 1.6rem; }
    .rodape { display: flex; align-items: center; gap: .5rem; margin-top: 2rem; align-self: stretch; }
    .contador { color: var(--muted); font-size: .9rem; margin-right: auto; font-variant-numeric: tabular-nums; }
    .seta { width: 44px; height: 44px; border-radius: 50%; border: 1px solid var(--border); background: var(--surface); cursor: pointer; font-size: 1.3rem; }
    @media (max-width: 720px) {
      .hero { grid-template-columns: minmax(0, 1fr); gap: .8rem; padding-bottom: 1rem; }
      /* 2:3 é a proporção comum das fotos de moda: nelas não sobra nada nas laterais. */
      .foto { height: auto; aspect-ratio: 2/3; }
      .texto { padding: 0 1rem; }
      .texto::before { -webkit-mask-position: right 1rem top .4rem; mask-position: right 1rem top .4rem; -webkit-mask-size: 52% auto; mask-size: 52% auto; }
      h2 { margin-bottom: .3rem; }
      h3 { font-size: 1.5rem; margin-bottom: .2rem; }
      .preco { margin: .5rem 0 .8rem; font-size: 1.4rem; }
      .texto .btn { width: 100%; }
      .rodape { margin-top: .8rem; }
    }
  `,
})
export class HeroCarousel {
  readonly itens = input.required<Product[]>();
  protected readonly i = signal(0);
  protected readonly atual = computed(() => this.itens()[this.i()] ?? null);
  private readonly router = inject(Router);
  private readonly service = inject(ProductService);
  /** Fotos em tamanho grande já carregadas, por produto e revisão. */
  private readonly grandes = signal<Record<string, string>>({});
  private readonly pedidas = new Set<string>();
  protected readonly pausado = signal(false);
  private toqueX = 0;

  constructor() {
    // Só o destaque que está na tela baixa a foto grande (depois vem do cache).
    effect(() => {
      const p = this.atual();
      if (!p || this.pedidas.has(this.chave(p))) return;
      this.pedidas.add(this.chave(p));
      this.service.fotos(p).then(([foto]) => {
        if (foto) this.grandes.update((g) => ({ ...g, [this.chave(p)]: foto }));
      });
    });

    // Passa sozinho a cada 2 s; reinicia o tempo quando o usuário navega manualmente.
    effect((onCleanup) => {
      this.i();
      // Não passa sozinho enquanto o cliente mexe nele, nem para quem pediu menos movimento.
      if (this.itens().length < 2 || this.pausado() || reduzirMovimento()) return;
      const t = setTimeout(() => this.ir(1), 2000);
      onCleanup(() => clearTimeout(t));
    });
  }

  private chave = (p: Product) => `${p.id}:${p.fotosRev ?? 0}`;

  /** A miniatura aparece na hora e é trocada pela foto grande quando ela chega. */
  protected imagem(p: Product): string {
    return this.grandes()[this.chave(p)] ?? p.fotoUrl;
  }

  /** Só o mouse pausa ao passar por cima; no toque quem pausa é o touchstart. */
  protected pausar(e: PointerEvent, sim: boolean): void {
    if (e.pointerType === 'mouse') this.pausado.set(sim);
  }

  protected inicioToque(e: TouchEvent): void {
    this.toqueX = e.touches[0].clientX;
    this.pausado.set(true);
  }

  protected fimToque(e: TouchEvent): void {
    this.pausado.set(false);
    const dx = e.changedTouches[0].clientX - this.toqueX;
    if (Math.abs(dx) > 50 && this.itens().length > 1) this.ir(dx < 0 ? 1 : -1);
  }

  protected ir(d: number): void {
    const n = this.itens().length;
    this.i.update((v) => (v + d + n) % n);
  }
  protected ver(p: Product): void {
    this.router.navigate(['/produto', p.id]);
  }
  protected readonly riscado = precoRiscado;
}
