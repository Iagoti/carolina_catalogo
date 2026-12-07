import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { BrlPipe } from 'shared';
import { CartService } from './cart.service';
import { linkWhatsApp } from './whatsapp';

@Component({
  selector: 'car-cart-drawer',
  imports: [BrlPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'fechar.emit()' },
  template: `
    <div class="fundo" (click)="fechar.emit()"></div>
    <aside role="dialog" aria-modal="true" aria-label="Carrinho">
      <header>
        <h2>Carrinho</h2>
        <button class="btn ghost sm" type="button" (click)="fechar.emit()">Fechar</button>
      </header>
      @if (cart.itens().length === 0) {
        <p class="vazio">Seu carrinho está vazio.</p>
      } @else {
        <ul>
          @for (i of cart.itens(); track i) {
            <li>
              <div>
                <strong>{{ i.nome }}</strong>
                @if (i.tamanho) { <small>Tamanho {{ i.tamanho }}</small> }
                <span class="valor">{{ i.preco | brl }}</span>
              </div>
              <div class="qtd">
                <button type="button" (click)="cart.alterarQuantidade(i, -1)" aria-label="Diminuir">−</button>
                {{ i.quantidade }}
                <button type="button" (click)="cart.alterarQuantidade(i, 1)" aria-label="Aumentar">+</button>
                <button type="button" class="rm" (click)="cart.remover(i)">Remover</button>
              </div>
            </li>
          }
        </ul>
        <footer>
          <p class="total"><span>Total</span><strong>{{ cart.total() | brl }}</strong></p>
          <a class="btn" [href]="link()" target="_blank" rel="noopener">Finalizar pelo WhatsApp</a>
        </footer>
      }
    </aside>
  `,
  styles: `
    :host { position: fixed; inset: 0; z-index: 50; display: flex; justify-content: flex-end; }
    .fundo { position: absolute; inset: 0; background: #0009; }
    aside { position: relative; width: min(420px, 100%); background: var(--surface); border-left: 1px solid var(--border); display: flex; flex-direction: column; padding: 1rem; }
    header { display: flex; justify-content: space-between; align-items: center; }
    h2 { margin: 0; }
    ul { list-style: none; padding: 0; margin: 1rem 0; overflow: auto; flex: 1; }
    li { display: flex; justify-content: space-between; gap: .8rem; padding: .8rem 0; border-bottom: 1px solid var(--border); }
    li div:first-child { display: flex; flex-direction: column; gap: .2rem; }
    small { color: var(--muted); }
    .valor { color: var(--gold); }
    .qtd { display: flex; align-items: center; gap: .5rem; }
    .qtd button { background: var(--surface-2); border: 1px solid var(--border); border-radius: 6px; width: 40px; height: 40px; cursor: pointer; }
    .qtd .rm { width: auto; padding: 0 .5rem; color: var(--danger); font-size: .8rem; }
    .total { display: flex; justify-content: space-between; font-size: 1.2rem; }
    footer { padding-bottom: env(safe-area-inset-bottom); }
    footer .btn { min-height: 52px; align-content: center; display: block; text-align: center; text-decoration: none; }
    .vazio { color: var(--muted); }
  `,
})
export class CartDrawer {
  protected readonly cart = inject(CartService);
  readonly fechar = output<void>();
  protected readonly link = computed(() => linkWhatsApp(this.cart.itens(), this.cart.total()));
}
