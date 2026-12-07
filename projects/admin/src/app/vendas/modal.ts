import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, output, signal } from '@angular/core';

/** Janela sobreposta; no celular ocupa o topo, para o teclado não cobrir o conteúdo. */
@Component({
  selector: 'app-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'fechar.emit()',
    '[style.top.px]': 'area()?.topo',
    '[style.height.px]': 'area()?.altura',
    '[style.bottom]': "area() ? 'auto' : null",
  },
  template: `
    <div class="fundo" (click)="fechar.emit()"></div>
    <div class="caixa" role="dialog" aria-modal="true" [attr.aria-label]="titulo()">
      <header>
        <h3>{{ titulo() }}</h3>
        <button class="btn ghost sm" type="button" (click)="fechar.emit()">Fechar</button>
      </header>
      <div class="corpo"><ng-content /></div>
    </div>
  `,
  styles: `
    :host { position: fixed; inset: 0; z-index: 50; display: grid; place-items: center; }
    .fundo { position: absolute; inset: 0; background: #0009; }
    .caixa { position: relative; width: min(480px, 94vw); max-height: 90%; min-height: 0; display: flex; flex-direction: column; background: var(--surface); border: 1px solid var(--border); border-radius: 22px; box-shadow: 0 20px 50px #0000004d; }
    header { flex: none; display: flex; justify-content: space-between; align-items: center; gap: .5rem; padding: .8rem 1rem; border-bottom: 1px solid var(--border); }
    h3 { margin: 0; }
    .corpo { overflow: auto; overscroll-behavior: contain; min-height: 0; padding: 0 1rem calc(1rem + env(safe-area-inset-bottom)); display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: .8rem; }
    .corpo::before { content: ''; height: .2rem; }
    @media (max-width: 760px) {
      :host { place-items: start stretch; }
      .caixa { width: 100%; height: 100%; max-height: 100%; border: 0; border-radius: 0; padding-top: env(safe-area-inset-top); }
    }
  `,
})
export class Modal {
  readonly titulo = input.required<string>();
  readonly fechar = output<void>();

  /** Parte da tela não coberta pelo teclado (o iPhone não redimensiona a página). */
  protected readonly area = signal<{ topo: number; altura: number } | null>(null);

  constructor() {
    const vv = window.visualViewport;
    if (!vv) return;
    const medir = () => this.area.set({ topo: vv.offsetTop, altura: vv.height });
    medir();
    vv.addEventListener('resize', medir);
    vv.addEventListener('scroll', medir);
    inject(DestroyRef).onDestroy(() => {
      vv.removeEventListener('resize', medir);
      vv.removeEventListener('scroll', medir);
    });
  }
}
