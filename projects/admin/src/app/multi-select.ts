import { ChangeDetectionStrategy, Component, ElementRef, inject, input, model, signal } from '@angular/core';

/** Dropdown com seleção múltipla por caixas de marcação. */
@Component({
  selector: 'app-multi-select',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'fora($event)',
    '(keydown.escape)': 'aberto.set(false)',
  },
  template: `
    <button type="button" class="campo" [attr.aria-expanded]="aberto()" (click)="aberto.set(!aberto())">
      <span [class.vazio]="!valor().length">{{ valor().join(', ') || placeholder() }}</span>
      <span aria-hidden="true">▾</span>
    </button>
    @if (aberto()) {
      <div class="lista">
        @for (o of opcoes(); track o) {
          <label class="chk">
            <input type="checkbox" [checked]="valor().includes(o)" (change)="alternar(o)" /> {{ o }}
          </label>
        }
      </div>
    }
  `,
  styles: `
    :host { display: block; position: relative; }
    .campo { width: 100%; display: flex; justify-content: space-between; background: var(--surface); border: 1px solid var(--border); border-radius: var(--raio-campo); min-height: 46px; padding: .6rem .8rem; cursor: pointer; text-align: left; color: var(--text); }
    .vazio { color: var(--muted); }
    .lista { position: absolute; z-index: 20; left: 0; right: 0; top: calc(100% + 4px); background: var(--surface-2); border: 1px solid var(--border); border-radius: 8px; padding: .4rem; box-shadow: 0 8px 24px #0006; display: grid; grid-template-columns: repeat(auto-fill, minmax(72px, 1fr)); }
    label { padding: .7rem .5rem; color: var(--text); font-size: 1rem; }
  `,
})
export class MultiSelect {
  readonly opcoes = input.required<string[]>();
  readonly placeholder = input('Selecione');
  readonly valor = model<string[]>([]);
  protected readonly aberto = signal(false);
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);

  protected alternar(o: string): void {
    const sel = this.valor().includes(o) ? this.valor().filter((v) => v !== o) : [...this.valor(), o];
    // Mantém a ordem das opções (P, M, G…), não a ordem do clique.
    this.valor.set(this.opcoes().filter((x) => sel.includes(x)));
  }

  protected fora(ev: Event): void {
    if (!this.el.nativeElement.contains(ev.target as Node)) this.aberto.set(false);
  }
}
