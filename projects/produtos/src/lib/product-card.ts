import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { BrlPipe } from 'shared';
import { Product, precoRiscado } from './product.model';

@Component({
  selector: 'car-product-card',
  imports: [BrlPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article tabindex="0" role="link" (click)="abrir.emit()" (keydown.enter)="abrir.emit()">
      <div class="foto">
        @if (produto().emPromocao) { <span class="selo">Promoção</span> }
        @if (produto().fotoUrl) {
          <img [src]="produto().fotoUrl" [alt]="produto().nome" loading="lazy" decoding="async" />
        }
      </div>
      <div class="info">
        <h3>{{ produto().nome }}</h3>
        <small>{{ produto().categoria }}</small>
        <div class="rodape">
          <div class="valores">
            @if (riscado(produto()); as antigo) { <s>{{ antigo | brl }}</s> }
            <strong>{{ produto().preco | brl }}</strong>
          </div>
          <span class="seta" aria-hidden="true">↗</span>
        </div>
      </div>
    </article>
  `,
  styles: `
    article { background: var(--surface); border: 1px solid var(--border); border-radius: 16px; padding: .5rem; display: flex; flex-direction: column; height: 100%; cursor: pointer; transition: transform .15s, border-color .15s; }
    article:hover, article:focus-visible { transform: translateY(-2px); border-color: var(--gold); outline: none; }
    .selo { position: absolute; top: .5rem; right: .5rem; background: var(--danger); color: #fff; border-radius: 999px; padding: .25rem .7rem; font-size: .75rem; font-weight: 700; }
    .foto { position: relative; aspect-ratio: 1; background: var(--surface-2); border-radius: 12px; overflow: hidden; }
    img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .info { padding: .8rem .5rem .4rem; display: flex; flex-direction: column; gap: .3rem; flex: 1; }
    h3 { margin: 0; font-family: Inter, sans-serif; font-size: .95rem; text-transform: uppercase; letter-spacing: .02em; }
    small { color: var(--muted); }
    .rodape { margin-top: auto; padding-top: .8rem; display: flex; justify-content: space-between; align-items: center; }
    .valores { display: flex; flex-direction: column; }
    s { color: var(--muted); font-size: .8rem; }
    .seta { border: 1px solid var(--border); border-radius: 50%; width: 30px; height: 30px; display: grid; place-items: center; }
  `,
})
export class ProductCard {
  readonly produto = input.required<Product>();
  readonly abrir = output<void>();
  protected readonly riscado = precoRiscado;
}
