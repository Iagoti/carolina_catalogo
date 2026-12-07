import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { CartDrawer, CartService } from 'carrinho';
import { Logo, ThemeToggle } from 'shared';
import { CartUi } from './cart-ui';
import { MenuCategorias } from './efeitos/menu-categorias';
import { VoltarTopo } from './efeitos/voltar-topo';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, CartDrawer, Logo, ThemeToggle, MenuCategorias, VoltarTopo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:scroll)': 'aoRolar()' },
  template: `
    <header class="topo-fixo" [class.rolado]="rolado()">
      <div class="container barra">
        <a routerLink="/" class="marca">
          <car-logo />
        </a>
        <div class="acoes">
          <app-menu-categorias />
          <car-theme-toggle />
          <button class="carrinho" type="button" (click)="ui.aberto.set(true)" aria-label="Abrir carrinho">
            <svg class="sacola" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8h12l1 12H5L6 8ZM9 8V6.5a3 3 0 0 1 6 0V8" /></svg>
            @if (cart.quantidade()) { <b>{{ cart.quantidade() }}</b> }
          </button>
        </div>
      </div>
    </header>
    <router-outlet />
    <app-voltar-topo />
    @if (ui.aberto()) { <car-cart-drawer (fechar)="ui.aberto.set(false)" /> }
  `,
  styles: `
    header { border-bottom: 1px solid var(--border); position: sticky; top: 0; background: var(--bg); z-index: 10; }
    .barra { display: flex; justify-content: space-between; align-items: center; padding-block: .7rem; }
    .marca { text-decoration: none; display: flex; flex-direction: column; align-items: flex-start; color: var(--gold); }
    .acoes { display: flex; gap: .5rem; align-items: center; }
    .carrinho { display: grid; place-items: center; position: relative; width: 44px; height: 44px; padding: 0; border-radius: 50%; border: 1px solid var(--border); background: var(--surface); cursor: pointer; }
    .sacola { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linejoin: round; stroke-linecap: round; }
    .carrinho b { position: absolute; top: -4px; right: -4px; background: var(--gold); color: var(--on-gold); border-radius: 10px; font-size: .7rem; min-width: 18px; padding: 1px 4px; }
  `,
})
export class App {
  protected readonly cart = inject(CartService);
  protected readonly ui = inject(CartUi);
  protected readonly rolado = signal(false);

  /** Duas marcas diferentes evitam o cabeçalho "piscar" no limite. */
  protected aoRolar(): void {
    const y = window.scrollY;
    if (y > 90) this.rolado.set(true);
    else if (y < 10) this.rolado.set(false);
  }
}
