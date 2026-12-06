import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Product, precoRiscado } from 'produtos';
import { BrlPipe } from 'shared';
import { AdminStore } from '../admin-store';

const POR_PAGINA = 20;
const semAcento = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

@Component({
  selector: 'app-produtos',
  imports: [BrlPipe, RouterLink],
  template: `
    <div class="topo">
      <h2>Produtos</h2>
      <a class="btn" routerLink="/produtos/novo">+ Novo produto</a>
    </div>

    <div class="filtros">
      <input type="search" placeholder="Buscar por nome…" [value]="store.busca()" (input)="filtrar(store.busca, $event)" />
      <select (change)="filtrar(store.filtroCategoria, $event)">
        <option value="">Todas as categorias</option>
        @for (c of store.categorias(); track c) { <option [value]="c" [selected]="c === store.filtroCategoria()">{{ c }}</option> }
      </select>
      <select [value]="store.filtroStatus()" (change)="filtrar(store.filtroStatus, $event)">
        <option value="">Todos os status</option>
        <option value="ativos">Ativos</option>
        <option value="inativos">Inativos</option>
        <option value="promocao">Em promoção</option>
      </select>
    </div>

    @if (erro() || store.erro()) { <p class="erro">{{ erro() || store.erro() }}</p> }

    <div class="card tabela">
      <table>
        <thead><tr><th></th><th>Nome</th><th>Categoria</th><th>Preço</th><th>Status</th><th></th></tr></thead>
        <tbody>
          @for (p of daPagina(); track p.id) {
            <tr [class.inativo]="!p.ativo">
              <td>@if (p.fotoUrl) { <img [src]="p.fotoUrl" alt="" loading="lazy" /> }</td>
              <td><a [routerLink]="['/produtos', p.id]">{{ p.nome }}</a>@if (p.emPromocao) { <small> · Promoção</small> }</td>
              <td>{{ p.categoria }}</td>
              <td class="preco">@if (riscado(p); as antigo) { <s class="muted">{{ antigo | brl }}</s> } {{ p.preco | brl }}</td>
              <td>{{ p.ativo ? 'Ativo' : 'Inativo' }}</td>
              <td>
                <div class="linha">
                  <a class="btn ghost sm" [routerLink]="['/produtos', p.id]">Editar</a>
                  <button class="btn ghost sm" type="button" [disabled]="ocupado()" (click)="alternar(p)">{{ p.ativo ? 'Inativar' : 'Ativar' }}</button>
                  <button class="btn ghost sm perigo" type="button" [disabled]="ocupado()" (click)="excluir(p)">Excluir</button>
                </div>
              </td>
            </tr>
          } @empty {
            <tr><td colspan="6" class="muted">Nenhum produto encontrado.</td></tr>
          }
        </tbody>
      </table>
    </div>

    <div class="linha paginas">
      <span class="muted">{{ filtrados().length }} produto(s)</span>
      @if (totalPaginas() > 1) {
        <button class="btn ghost sm" type="button" [disabled]="pagina() === 1" (click)="store.pagina.set(pagina() - 1)">‹ Anterior</button>
        <span>{{ pagina() }} / {{ totalPaginas() }}</span>
        <button class="btn ghost sm" type="button" [disabled]="pagina() === totalPaginas()" (click)="store.pagina.set(pagina() + 1)">Próxima ›</button>
      }
    </div>
  `,
  styles: `
    .topo { display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap; }
    a { color: var(--gold); text-decoration: none; }
    a.btn { color: var(--on-gold); }
    a.btn.ghost { color: var(--text); }
    .filtros { display: grid; grid-template-columns: 2fr 1fr 1fr; gap: .6rem; margin-bottom: 1rem; }
    img { width: 44px; height: 56px; object-fit: cover; border-radius: 6px; display: block; }
    .preco { white-space: nowrap; }
    s { margin-right: .5rem; }
    tr.inativo td:not(:last-child) { opacity: .5; }
    .linha { flex-wrap: nowrap; }
    .paginas { justify-content: flex-end; }
    @media (max-width: 760px) { .filtros { grid-template-columns: 1fr; } }
  `,
})
export class Produtos implements OnInit {
  protected readonly store = inject(AdminStore);
  protected readonly erro = signal('');
  protected readonly ocupado = signal(false);
  protected readonly riscado = precoRiscado;

  protected readonly filtrados = computed(() => {
    const q = semAcento(this.store.busca().trim());
    const cat = this.store.filtroCategoria();
    const st = this.store.filtroStatus();
    return this.store
      .produtos()
      .filter(
        (p) =>
          (!q || semAcento(p.nome).includes(q)) &&
          (!cat || p.categoria === cat) &&
          (!st || (st === 'promocao' ? !!p.emPromocao : p.ativo === (st === 'ativos'))),
      )
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  });
  protected readonly totalPaginas = computed(() => Math.max(1, Math.ceil(this.filtrados().length / POR_PAGINA)));
  protected readonly pagina = computed(() => Math.min(this.store.pagina(), this.totalPaginas()));
  protected readonly daPagina = computed(() =>
    this.filtrados().slice((this.pagina() - 1) * POR_PAGINA, this.pagina() * POR_PAGINA),
  );

  ngOnInit(): void {
    this.store.carregar();
  }

  protected filtrar(alvo: { set(v: any): void }, ev: Event): void {
    alvo.set((ev.target as HTMLInputElement).value);
    this.store.pagina.set(1);
  }

  protected alternar(p: Product): Promise<void> {
    return this.executar(() => this.store.definirAtivo(p.id, !p.ativo));
  }

  protected async excluir(p: Product): Promise<void> {
    if (!confirm(`Excluir "${p.nome}"? Essa ação não pode ser desfeita.`)) return;
    await this.executar(() => this.store.excluirProduto(p.id));
  }

  private async executar(acao: () => Promise<void>): Promise<void> {
    this.ocupado.set(true);
    this.erro.set('');
    try { await acao(); } catch (e) {
      console.error(e);
      this.erro.set('Não foi possível concluir (verifique o login e as regras do Firestore).');
    }
    this.ocupado.set(false);
  }
}
