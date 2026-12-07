import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { AdminStore } from '../admin-store';

@Component({
  selector: 'app-configuracoes',
  template: `
    <h2>Ajustes</h2>
    <div class="card form">
      <h3 class="semlinha">Catálogo</h3>
      <label class="chk">
        <input type="checkbox" [checked]="store.config().mostrarPromocoes" [disabled]="ocupado()" (change)="alternar($event)" />
        Mostrar a seção "Promoções" no catálogo
      </label>
      <small>{{ emPromocao() }} produto(s) visível(is) em promoção. Com a seção desligada, o selo continua nos cards.</small>
      @if (erro() || store.erro()) { <p class="erro">{{ erro() || store.erro() }}</p> }
    </div>
  `,
  styles: `
    h2 { max-width: 600px; margin-inline: auto; }
    .semlinha { margin: 0; padding: 0; border: 0; }
  `,
})
export class Configuracoes implements OnInit {
  protected readonly store = inject(AdminStore);
  protected readonly ocupado = signal(false);
  protected readonly erro = signal('');
  protected readonly emPromocao = computed(() => this.store.produtos().filter((p) => p.ativo && p.emPromocao).length);

  ngOnInit(): void {
    this.store.carregar();
  }

  protected async alternar(ev: Event): Promise<void> {
    const caixa = ev.target as HTMLInputElement;
    this.ocupado.set(true);
    this.erro.set('');
    try {
      await this.store.salvarConfig({ mostrarPromocoes: caixa.checked });
    } catch (e) {
      console.error(e);
      caixa.checked = !caixa.checked;
      this.erro.set('Não foi possível salvar (verifique as regras do Firestore).');
    }
    this.ocupado.set(false);
  }
}
