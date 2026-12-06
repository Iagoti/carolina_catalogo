import { ChangeDetectionStrategy, Component, signal } from '@angular/core';

/** Logo da loja (`projects/shared/assets/logo.jpg`). Sem o arquivo, mostra o nome. */
@Component({
  selector: 'car-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (falhou()) {
      <span class="serif">Carolina</span>
    } @else {
      <img src="logo.jpg" alt="Carolina" (error)="falhou.set(true)" />
    }
  `,
  styles: `
    :host { display: inline-block; }
    span { color: var(--gold); font-size: 1.5rem; line-height: 1; }
    /* A logo tem fundo preto: a faixa preta a integra também no tema claro. */
    img { display: block; width: 180px; height: 66px; object-fit: contain; background: #000; border-radius: 10px; padding: 2px 8px; }
  `,
})
export class Logo {
  protected readonly falhou = signal(false);
}
