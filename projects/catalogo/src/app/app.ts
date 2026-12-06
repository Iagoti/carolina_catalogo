import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { CartDrawer, CartService } from 'carrinho';
import { Logo, ThemeToggle } from 'shared';
import { CartUi } from './cart-ui';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, CartDrawer, Logo, ThemeToggle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header>
      <div class="container barra">
        <a routerLink="/" class="marca">
          <car-logo />
          <small>Catálogo</small>
        </a>
        <div class="acoes">
          <car-theme-toggle />
          <button class="carrinho" type="button" (click)="ui.aberto.set(true)" aria-label="Abrir carrinho">
            🛍@if (cart.quantidade()) { <b>{{ cart.quantidade() }}</b> }
          </button>
        </div>
      </div>
    </header>
    <router-outlet />
    @if (ui.aberto()) { <car-cart-drawer (fechar)="ui.aberto.set(false)" /> }
  `,
  styles: `
    header { border-bottom: 1px solid var(--border); position: sticky; top: 0; background: var(--bg); z-index: 10; }
    .barra { display: flex; justify-content: space-between; align-items: center; padding-block: .7rem; }
    .marca { text-decoration: none; display: flex; flex-direction: column; align-items: flex-start; color: var(--gold); }
    .marca small { color: var(--muted); font-size: .65rem; letter-spacing: .15em; text-transform: uppercase; margin-top: .2rem; }
    .acoes { display: flex; gap: .5rem; align-items: center; }
    .carrinho { position: relative; width: 40px; height: 40px; border-radius: 50%; border: 1px solid var(--border); background: var(--surface); cursor: pointer; font-size: 1.1rem; }
    .carrinho b { position: absolute; top: -4px; right: -4px; background: var(--gold); color: var(--on-gold); border-radius: 10px; font-size: .7rem; min-width: 18px; padding: 1px 4px; }
  `,
})
export class App {
  protected readonly cart = inject(CartService);
  protected readonly ui = inject(CartUi);
}
