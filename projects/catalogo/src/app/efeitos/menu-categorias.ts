import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ProductService } from 'produtos';
import { Filtros } from '../filtros';

/** Menu suspenso de categorias no cabeçalho. */
@Component({
  selector: 'app-menu-categorias',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'fora($event)',
    '(keydown.escape)': 'aberto.set(false)',
  },
  template: `
    <button class="gatilho" type="button" aria-haspopup="true" [attr.aria-expanded]="aberto()" (click)="aberto.set(!aberto())">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
      <span>Categorias</span>
    </button>
    @if (aberto()) {
      <div class="menu">
        <button type="button" [class.on]="!filtros.categoria()" (click)="escolher('')">Todos os produtos</button>
        @for (c of service.categorias(); track c) {
          <button type="button" [class.on]="filtros.categoria() === c" (click)="escolher(c)">{{ c }}</button>
        }
      </div>
    }
  `,
  styles: `
    :host { position: relative; display: block; }
    .gatilho { display: flex; align-items: center; gap: .4rem; height: 44px; padding: 0 .9rem; border-radius: 999px; border: 1px solid var(--border); background: var(--surface); cursor: pointer; }
    svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; }
    .menu { position: absolute; right: 0; top: calc(100% + 8px); min-width: 220px; max-height: 60vh; overflow: auto; display: grid; gap: 2px; padding: .4rem; background: var(--surface); border: 1px solid var(--border); border-radius: 16px; box-shadow: 0 14px 34px #0000002b; animation: abrir .16s ease-out; z-index: 20; }
    .menu button { text-align: left; padding: .65rem .8rem; border: 0; border-radius: 10px; background: none; cursor: pointer; transition: background .15s, padding .15s; }
    .menu button:hover, .menu button:focus-visible { background: var(--surface-2); padding-left: 1.1rem; }
    .menu button.on { color: var(--gold); font-weight: 600; }
    @keyframes abrir { from { opacity: 0; transform: translateY(-6px); } }
    @media (max-width: 640px) { .gatilho { width: 44px; padding: 0; justify-content: center; } .gatilho span { display: none; } }
  `,
})
export class MenuCategorias {
  protected readonly service = inject(ProductService);
  protected readonly filtros = inject(Filtros);
  protected readonly aberto = signal(false);
  private readonly router = inject(Router);
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);

  protected async escolher(categoria: string): Promise<void> {
    this.aberto.set(false);
    this.filtros.categoria.set(categoria);
    this.filtros.busca.set('');
    await this.router.navigate(['/']);
    // Espera a página inicial desenhar antes de rolar até a lista.
    setTimeout(() => document.getElementById('produtos')?.scrollIntoView(), 80);
  }

  protected fora(e: Event): void {
    if (!this.el.nativeElement.contains(e.target as Node)) this.aberto.set(false);
  }
}
