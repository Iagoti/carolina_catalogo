import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Product, precoRiscado } from 'produtos';
import { BrlPipe, SeloPromo } from 'shared';

@Component({
  selector: 'app-hero-carousel',
  imports: [BrlPipe, SeloPromo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (atual(); as p) {
      <section class="hero">
        <div class="topo">
          <h2>Destaques<span>.</span></h2>
        </div>
        <div class="corpo">
          <div class="foto" (click)="ver(p)">
            @if (p.emPromocao) { <car-selo-promo /> }
            @if (p.fotoUrl) { <img [src]="p.fotoUrl" [alt]="p.nome" /> }
          </div>
          <div class="texto">
            <small>{{ p.categoria }}</small>
            <h3>{{ p.nome }}</h3>
            @if (p.tamanhos.length) { <p class="tam">{{ p.tamanhos.join(' · ') }}</p> }
            <p class="preco">
              @if (riscado(p); as antigo) { <s>{{ antigo | brl }}</s> }
              {{ p.preco | brl }}
            </p>
            <button class="btn" type="button" (click)="ver(p)">Ver produto →</button>
          </div>
        </div>
        <div class="rodape">
          <div class="contador">
            <b>{{ pad(i() + 1) }}</b>
            <span class="barra"><i [style.width.%]="((i() + 1) / itens().length) * 100"></i></span>
            <span>{{ pad(itens().length) }}</span>
          </div>
          <div class="setas">
            <button type="button" (click)="ir(-1)" aria-label="Anterior">‹</button>
            <button type="button" (click)="ir(1)" aria-label="Próximo">›</button>
          </div>
        </div>
      </section>
    }
  `,
  styles: `
    .hero { background: var(--surface); border: 1px solid var(--border); border-radius: 24px; padding: 1.5rem; margin: 1.2rem 0; }
    h2 { margin: 0 0 1rem; font-size: 2rem; } h2 span { color: var(--gold); }
    .corpo { display: grid; grid-template-columns: 1.2fr 1fr; gap: 2rem; align-items: center; }
    .foto car-selo-promo { position: absolute; top: .3rem; right: .3rem; z-index: 1; width: clamp(100px, 32%, 160px); }
    .foto { position: relative; aspect-ratio: 16/10; border-radius: 16px; background: var(--surface-2); overflow: hidden; cursor: pointer; }
    img { width: 100%; height: 100%; object-fit: cover; display: block; }
    small { color: var(--gold); font-weight: 600; letter-spacing: .05em; text-transform: uppercase; }
    h3 { font-size: 2.2rem; margin: .3rem 0; line-height: 1.1; }
    .tam { color: var(--muted); margin: 0; }
    .preco { font-size: 1.8rem; font-weight: 700; margin: 1rem 0; }
    .preco s { color: var(--muted); font-size: 1.1rem; font-weight: 400; margin-right: .5rem; }
    .rodape { display: flex; justify-content: space-between; align-items: center; margin-top: 1.5rem; }
    .contador { display: flex; align-items: center; gap: .8rem; color: var(--muted); }
    .contador b { color: var(--text); }
    .barra { width: 70px; height: 2px; background: var(--border); display: block; }
    .barra i { display: block; height: 100%; background: var(--gold); transition: width .3s; }
    .setas { display: flex; gap: .5rem; }
    .setas button { width: 42px; height: 42px; border-radius: 50%; border: 1px solid var(--border); background: var(--surface-2); cursor: pointer; font-size: 1.3rem; }
    @media (max-width: 720px) { .corpo { grid-template-columns: 1fr; gap: 1rem; } h3 { font-size: 1.6rem; } .hero { padding: 1rem; } }
  `,
})
export class HeroCarousel {
  readonly itens = input.required<Product[]>();
  protected readonly i = signal(0);
  protected readonly atual = computed(() => this.itens()[this.i()] ?? null);
  private readonly router = inject(Router);

  constructor() {
    // Passa sozinho a cada 6 s; reinicia o tempo quando o usuário navega manualmente.
    effect((onCleanup) => {
      this.i();
      if (this.itens().length < 2) return;
      const t = setTimeout(() => this.ir(1), 6000);
      onCleanup(() => clearTimeout(t));
    });
  }

  protected ir(d: number): void {
    const n = this.itens().length;
    this.i.update((v) => (v + d + n) % n);
  }
  protected ver(p: Product): void {
    this.router.navigate(['/produto', p.id]);
  }
  protected readonly riscado = precoRiscado;
  protected pad = (n: number) => String(n).padStart(2, '0');
}
