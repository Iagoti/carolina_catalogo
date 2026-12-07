import { ChangeDetectionStrategy, Component, signal } from '@angular/core';

@Component({
  selector: 'app-voltar-topo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:scroll)': 'visivel.set(rolagem() > 400)' },
  template: `
    <button type="button" [class.on]="visivel()" [attr.tabindex]="visivel() ? 0 : -1" (click)="subir()" aria-label="Voltar ao topo">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6" /></svg>
    </button>
  `,
  styles: `
    button { position: fixed; right: 1rem; bottom: calc(1.2rem + env(safe-area-inset-bottom)); z-index: 30; width: 48px; height: 48px; display: grid; place-items: center; border: 0; border-radius: 50%; background: var(--gold); color: var(--on-gold); box-shadow: 0 8px 22px #00000040; cursor: pointer; opacity: 0; visibility: hidden; transform: translateY(12px); transition: opacity .25s, transform .25s, visibility .25s; }
    button.on { opacity: 1; visibility: visible; transform: none; }
    button.on:hover { transform: translateY(-3px); }
    svg { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
  `,
})
export class VoltarTopo {
  protected readonly visivel = signal(false);
  protected rolagem = () => window.scrollY;
  /** A suavidade vem do `scroll-behavior` do CSS. */
  protected subir = () => window.scrollTo({ top: 0 });
}
