import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminStore } from '../admin-store';

@Component({
  selector: 'app-categorias',
  imports: [FormsModule],
  template: `
    <h2>Categorias</h2>
    <form class="card form" (ngSubmit)="salvar()">
      <h3 class="semlinha">{{ editando() ? 'Renomear categoria' : 'Nova categoria' }}</h3>
      <label>Nome <input name="nome" [(ngModel)]="nome" required maxlength="40" /></label>
      @if (erro() || store.erro()) { <p class="erro">{{ erro() || store.erro() }}</p> }
      <div class="linha">
        <button class="btn" type="submit" [disabled]="ocupado()">{{ ocupado() ? 'Salvando…' : 'Salvar' }}</button>
        @if (editando()) { <button class="btn ghost" type="button" (click)="cancelar()">Cancelar</button> }
      </div>
    </form>

    <div class="card tabela">
      <table>
        <thead><tr><th>Categoria</th><th>Produtos</th><th></th></tr></thead>
        <tbody>
          @for (c of store.categorias(); track c) {
            <tr>
              <td>{{ c }}</td>
              <td>{{ usos(c) }}</td>
              <td><div class="linha acoes">
                <button class="btn ghost sm" type="button" (click)="editar(c)">Renomear</button>
                <button class="btn ghost sm" type="button" [disabled]="usos(c) > 0 || ocupado()"
                        [title]="usos(c) ? 'Há produtos nesta categoria' : ''" (click)="excluir(c)">Excluir</button>
              </div></td>
            </tr>
          } @empty {
            <tr><td colspan="3" class="muted">Nenhuma categoria cadastrada.</td></tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styles: `
    .form, .tabela { max-width: 600px; margin-inline: auto; }
    h2 { max-width: 600px; margin-inline: auto; }
    .semlinha { margin: 0; padding: 0; border: 0; }
    .acoes { justify-content: flex-end; flex-wrap: nowrap; }
  `,
})
export class Categorias implements OnInit {
  protected readonly store = inject(AdminStore);
  protected nome = '';
  protected readonly editando = signal('');
  protected readonly erro = signal('');
  protected readonly ocupado = signal(false);

  ngOnInit(): void {
    this.store.carregar();
  }

  protected usos(c: string): number {
    return this.store.produtos().filter((p) => p.categoria === c).length;
  }

  protected editar(c: string): void {
    this.editando.set(c);
    this.nome = c;
    this.erro.set('');
  }

  protected cancelar(): void {
    this.editando.set('');
    this.nome = '';
    this.erro.set('');
  }

  protected async salvar(): Promise<void> {
    const nome = this.nome.trim();
    const antigo = this.editando();
    if (!nome) { this.erro.set('Informe o nome.'); return; }
    if (this.store.categorias().some((c) => c !== antigo && c.toLowerCase() === nome.toLowerCase())) {
      this.erro.set('Essa categoria já existe.');
      return;
    }
    await this.executar(async () => {
      if (antigo) await this.store.renomearCategoria(antigo, nome);
      else await this.store.criarCategoria(nome);
      this.cancelar();
    });
  }

  protected async excluir(c: string): Promise<void> {
    if (!confirm(`Excluir a categoria "${c}"?`)) return;
    await this.executar(() => this.store.excluirCategoria(c));
  }

  private async executar(acao: () => Promise<void>): Promise<void> {
    this.ocupado.set(true);
    this.erro.set('');
    try { await acao(); } catch (e) {
      console.error(e);
      this.erro.set('Não foi possível salvar (verifique as regras do Firestore).');
    }
    this.ocupado.set(false);
  }
}
