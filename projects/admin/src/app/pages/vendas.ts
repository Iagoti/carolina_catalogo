import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ReaisPipe } from '../vendas/reais.pipe';
import { VendaStore } from '../vendas/venda-store';
import { hojeISO, saldo, Situacao, situacao, totalVenda } from '../vendas/venda.model';

const semAcento = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

@Component({
  selector: 'app-vendas',
  imports: [RouterLink, DatePipe, ReaisPipe],
  template: `
    <div class="topo">
      <h2>Vendas</h2>
      <a class="btn" routerLink="/vendas/nova">+ Nova venda</a>
    </div>

    <input class="busca" type="search" placeholder="Buscar cliente ou telefone…" [value]="busca()" (input)="busca.set($any($event.target).value)" />
    <div class="segmentos" role="group" aria-label="Situação">
      @for (o of [['', 'Todas'], ['pendente', 'Pendentes'], ['atraso', 'Em atraso'], ['pago', 'Pagas']]; track o[0]) {
        <button type="button" [class.on]="filtro() === o[0]" [attr.aria-pressed]="filtro() === o[0]" (click)="filtro.set($any(o[0]))">{{ o[1] }}</button>
      }
    </div>

    @if (store.erro()) { <p class="erro">{{ store.erro() }}</p> }

    @if (store.carregando()) {
      <p class="muted">Carregando…</p>
    } @else {
      @for (v of lista(); track v.id) {
        <a class="venda" [routerLink]="['/vendas', v.id]">
          <span class="avatar">{{ v.cliente.charAt(0) }}</span>
          <span class="quem">
            <b>{{ v.cliente }}</b>
            <small>{{ v.data | date: 'dd/MM/yyyy' }}</small>
            <em [class]="'selo ' + v.situacao">{{ v.situacao }}</em>
          </span>
          <span class="valores">
            <b>{{ v.total | reais }}</b>
            @if (v.saldo > 0) { <small>Falta {{ v.saldo | reais }}</small> }
          </span>
        </a>
      } @empty {
        <p class="muted">Nenhuma venda encontrada.</p>
      }
    }
  `,
  styles: `
    .busca { margin-bottom: .6rem; }
    .venda { display: flex; align-items: center; gap: .8rem; padding: .9rem 1rem; margin-bottom: .6rem; background: var(--surface); border: 1px solid var(--border); border-radius: var(--raio); box-shadow: var(--sombra); color: var(--text); text-decoration: none; }
    .quem { display: grid; justify-items: start; gap: .15rem; flex: 1; min-width: 0; }
    .quem b { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .valores { display: grid; justify-items: end; gap: .2rem; white-space: nowrap; font-variant-numeric: tabular-nums; }
  `,
})
export class Vendas implements OnInit {
  protected readonly store = inject(VendaStore);
  protected readonly busca = signal('');
  protected readonly filtro = signal<Situacao | ''>('');

  protected readonly lista = computed(() => {
    const hoje = hojeISO();
    const q = semAcento(this.busca().trim());
    return this.store
      .vendas()
      .map((v) => ({ ...v, total: totalVenda(v), saldo: saldo(v), situacao: situacao(v, hoje) }))
      .filter((v) => (!q || semAcento(`${v.cliente} ${v.telefone}`).includes(q)) && (!this.filtro() || v.situacao === this.filtro()))
      .sort((a, b) => b.data.localeCompare(a.data));
  });

  ngOnInit(): void {
    this.store.carregar();
  }
}
