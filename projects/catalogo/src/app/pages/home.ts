import { ChangeDetectionStrategy, Component, computed, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Product, ProductCard, ProductService } from 'produtos';
import { CardEfeito } from '../efeitos/card-efeito';
import { Revelar } from '../efeitos/revelar';
import { Filtros } from '../filtros';
import { HeroCarousel } from '../hero-carousel';

@Component({
  selector: 'app-home',
  imports: [ProductCard, HeroCarousel, CardEfeito, Revelar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="container">
      @if (destaques().length) { <app-hero-carousel [itens]="destaques()" /> }

      @if (promocoes().length) {
        <section class="promo" appRevelar>
          <h2>Promoções</h2>
          <div class="trilho">
            @for (p of promocoes(); track p.id) {
              <car-product-card appCardEfeito appRevelar [produto]="p" (abrir)="abrir(p)" />
            }
          </div>
        </section>
      }

      <div class="controles" id="produtos">
        <div class="abas" role="tablist">
          <button type="button" [class.on]="!f.categoria()" (click)="f.categoria.set('')">Todos</button>
          @for (c of service.categorias(); track c) {
            <button type="button" [class.on]="f.categoria() === c" (click)="f.categoria.set(c)">{{ c }}</button>
          }
        </div>
        <input type="search" placeholder="Buscar produto" aria-label="Buscar produto" [value]="f.busca()" (input)="f.busca.set($any($event.target).value)" />
      </div>

      <div class="titulo">
        <div>
          <h2>{{ f.categoria() || 'Todos os produtos' }}</h2>
          <p>{{ visiveis().length }} {{ visiveis().length === 1 ? 'produto' : 'produtos' }}</p>
        </div>
        <select aria-label="Ordenar por" [value]="f.ordem()" (change)="f.ordem.set($any($event.target).value)">
          <option value="catalogo">Ordem do catálogo</option>
          <option value="nome">Nome de A a Z</option>
          <option value="menor">Menor preço</option>
          <option value="maior">Maior preço</option>
        </select>
      </div>

      @if (service.carregando()) {
        <p class="msg">Carregando…</p>
      } @else if (service.erro()) {
        <p class="msg">{{ service.erro() }}</p>
      } @else if (!visiveis().length) {
        <p class="msg">Nenhum produto encontrado.</p>
      } @else {
        <div class="grade">
          @for (p of visiveis(); track p.id) {
            <car-product-card appCardEfeito appRevelar [produto]="p" (abrir)="abrir(p)" />
          }
        </div>
      }
    </main>
  `,
  styles: `
    .promo h2 { margin: .5rem 0 .8rem; }
    .trilho { display: grid; grid-auto-flow: column; grid-auto-columns: min(230px, 62%); gap: 1rem; overflow-x: auto; padding: 4px 0 1rem; margin-bottom: 1rem; scroll-snap-type: x mandatory; }
    .trilho > * { scroll-snap-align: start; }
    .controles { display: flex; gap: .8rem; flex-wrap: wrap; align-items: center; margin-bottom: 1.5rem; }
    .abas { display: flex; gap: .3rem; background: var(--surface); border: 1px solid var(--border); border-radius: 14px; padding: .3rem; overflow-x: auto; max-width: 100%; }
    .abas button { background: none; border: 0; border-radius: 10px; min-height: 40px; padding: 0 1rem; cursor: pointer; color: var(--muted); white-space: nowrap; }
    .abas button.on { background: var(--gold); color: var(--on-gold); font-weight: 600; }
    .controles input { flex: 1; min-width: 220px; min-height: 48px; border-radius: 14px; }
    .titulo { display: flex; justify-content: space-between; align-items: flex-end; gap: .8rem; margin-bottom: 1rem; }
    .titulo h2 { margin: 0; font-size: 1.6rem; } .titulo p { color: var(--muted); margin: .2rem 0 0; font-size: .9rem; }
    /* O Safari ignora a altura do select nativo; por isso a seta é desenhada aqui. */
    .titulo select { -webkit-appearance: none; appearance: none; width: auto; height: 44px; border-radius: 12px; font-size: .9rem; padding: 0 2.2rem 0 .9rem;
      background: var(--surface) linear-gradient(45deg, transparent 50%, var(--muted) 50%) right 1.05rem center / 5px 5px no-repeat; }
    .titulo select { background-image: linear-gradient(45deg, transparent 50%, var(--muted) 50%), linear-gradient(135deg, var(--muted) 50%, transparent 50%);
      background-position: right 1.25rem center, right .95rem center; background-size: 5px 5px; background-repeat: no-repeat; }
    .grade { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 1rem; padding-bottom: 3rem; }
    .msg { color: var(--muted); text-align: center; padding: 3rem 0; }
    @media (max-width: 640px) { .grade { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .6rem; } }
  `,
})
export class Home implements OnInit {
  protected readonly service = inject(ProductService);
  protected readonly f = inject(Filtros);
  private readonly router = inject(Router);

  /** Marcados como destaque; se nenhum, os 10 primeiros do catálogo. */
  protected readonly destaques = computed(() => {
    const todos = this.service.produtos();
    const d = todos.filter((p) => p.destaque);
    return (d.length ? d : todos).slice(0, 10);
  });

  /** Seção some se desligada no admin ou enquanto o cliente busca/filtra. */
  protected readonly promocoes = computed(() =>
    this.service.config().mostrarPromocoes && !this.f.busca().trim() && !this.f.categoria()
      ? this.service.produtos().filter((p) => p.emPromocao)
      : [],
  );

  protected readonly visiveis = computed<Product[]>(() => {
    const q = this.f.busca().trim().toLowerCase();
    const cat = this.f.categoria();
    const lista = this.service.produtos().filter(
      (p) => (!cat || p.categoria === cat) && (!q || `${p.nome} ${p.categoria} ${p.descricao}`.toLowerCase().includes(q)),
    );
    switch (this.f.ordem()) {
      case 'nome': return [...lista].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
      case 'menor': return [...lista].sort((a, b) => a.preco - b.preco);
      case 'maior': return [...lista].sort((a, b) => b.preco - a.preco);
      default: return lista;
    }
  });

  ngOnInit(): void {
    this.service.carregar();
  }
  protected abrir(p: Product): void {
    this.router.navigate(['/produto', p.id]);
  }
}
