import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { BrlPipe, SeloPromo } from 'shared';
import { Product, precoRiscado } from './product.model';

@Component({
  selector: 'car-product-card',
  imports: [BrlPipe, SeloPromo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article tabindex="0" role="link" (click)="abrir.emit()" (keydown.enter)="abrir.emit()">
      <div class="foto">
        @if (produto().emPromocao) { <car-selo-promo /> }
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
        </div>
      </div>
    </article>
  `,
  styles: `
    article { background: var(--surface); border: 1px solid var(--border); border-radius: 16px; padding: .5rem; display: flex; flex-direction: column; height: 100%; cursor: pointer; transition: transform .15s, border-color .15s; }
    article:hover { transform: translateY(-2px); border-color: var(--gold); }
    article:focus-visible { border-color: var(--gold); outline: 2px solid var(--gold); outline-offset: 2px; }
    car-selo-promo { position: absolute; top: 0; right: 0; z-index: 1; width: clamp(90px, 56%, 130px); }
    .foto { position: relative; aspect-ratio: 3/4; background: var(--surface-2); border-radius: 12px; overflow: hidden; }
    img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 12%; display: block; }
    .info { padding: .8rem .5rem .4rem; display: flex; flex-direction: column; gap: .3rem; flex: 1; }
    h3 { margin: 0; font-family: Inter, system-ui, sans-serif; font-size: .95rem; line-height: 1.3; overflow-wrap: anywhere; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    small { color: var(--muted); }
    strong { font-size: 1.05rem; font-variant-numeric: tabular-nums; }
    .rodape { margin-top: auto; padding-top: .8rem; display: flex; justify-content: space-between; align-items: center; }
    .valores { display: flex; flex-direction: column; }
    s { color: var(--muted); font-size: .8rem; }
  `,
})
export class ProductCard {
  readonly produto = input.required<Product>();
  readonly abrir = output<void>();
  protected readonly riscado = precoRiscado;
}
