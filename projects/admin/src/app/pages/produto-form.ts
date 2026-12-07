import { Component, inject, input as entrada, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CIDADES_COMPRA, Product, ProductService, TAMANHOS, totalEstoque } from 'produtos';
import { comprimirImagem } from 'shared';
import { AdminStore } from '../admin-store';
import { MultiSelect } from '../multi-select';

/** Data local no formato do <input type="date">. */
const hoje = () => new Date().toLocaleDateString('sv-SE');

const vazio = () => ({
  id: '', nome: '', categoria: '', tamanhos: [] as string[], descricao: '',
  fotoUrl: '', ativo: true, destaque: false, emPromocao: false, fotosRev: 0,
});

/** Campos do formulário que não são gravados com esses nomes no produto público. */
const vazioValores = () => ({
  dataCompra: hoje(),
  valorCompra: null as number | null,
  valorVenda: null as number | null,
  valorPromocao: null as number | null,
  cidadeCompra: '',
});

@Component({
  selector: 'app-produto-form',
  imports: [FormsModule, RouterLink, MultiSelect],
  template: `
    <a class="voltar" routerLink="/produtos">← Produtos</a>
    @if (store.erro()) { <p class="erro">{{ store.erro() }}</p> }
    @if (naoEncontrado()) { <p class="erro">Produto não encontrado.</p> }

    <form class="card form" (ngSubmit)="salvar()">
      <h2>{{ id() ? 'Editar produto' : 'Novo produto' }}</h2>
      <div class="campo">
        <span class="cab-fotos">Fotos do produto <b>{{ fotos().length }}/{{ maxFotos }}</b></span>
        <div class="envio" [class.vazio]="!fotos().length" [class.arrastando]="arrastando()"
             (dragover)="arrastar($event)" (dragleave)="arrastando.set(false)" (drop)="soltar($event)">
          @for (ft of fotos(); track $index) {
            <figure>
              <img [src]="ft" [alt]="'Foto ' + ($index + 1)" />
              <button class="remover" type="button" (click)="tirarFoto($index)" aria-label="Remover foto">✕</button>
              @if ($index === 0) {
                <span class="etiqueta">★ Capa</span>
              } @else {
                <button class="etiqueta acao" type="button" (click)="capa($index)">Usar como capa</button>
              }
            </figure>
          }
          @if (fotos().length < maxFotos) {
            <label class="adicionar">
              <input type="file" accept="image/*" multiple (change)="escolherFotos($event)" />
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M14.5 4h-5L7.5 6.5H5a2 2 0 0 0-2 2V18a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8.5a2 2 0 0 0-2-2h-2.5z" />
                <circle cx="12" cy="13" r="3.5" />
              </svg>
              <strong>{{ fotos().length ? 'Adicionar' : 'Adicionar fotos' }}</strong>
              @if (!fotos().length) { <small>Toque para escolher ou arraste as imagens aqui</small> }
            </label>
          }
        </div>
        <small>{{ info() || 'Até ' + maxFotos + ' fotos. A primeira é a capa que aparece no catálogo.' }}</small>
      </div>

      <label>Nome <input name="nome" [(ngModel)]="f.nome" required /></label>
      <label>Categoria
        <select name="categoria" [(ngModel)]="f.categoria" required>
          <option value="" disabled>Selecione</option>
          @for (c of store.categorias(); track c) { <option [value]="c">{{ c }}</option> }
        </select>
      </label>
      @if (!store.categorias().length) { <small>Nenhuma categoria. <a routerLink="/categorias">Cadastrar categoria</a></small> }
      <div class="campo">
        <span>Tamanho</span>
        <app-multi-select [opcoes]="opcoesTamanho()" [(valor)]="f.tamanhos" placeholder="Selecione um ou mais" />
      </div>

      <h3>Compra</h3>
      <div class="dupla">
        <label>Data da compra <input name="dataCompra" type="date" [(ngModel)]="v.dataCompra" /></label>
        <label>Cidade da compra
          <select name="cidadeCompra" [(ngModel)]="v.cidadeCompra">
            <option value="">Selecione</option>
            @for (c of cidades; track c) { <option [value]="c">{{ c }}</option> }
          </select>
        </label>
        <label>Valor de compra (R$)
          <input name="valorCompra" type="number" inputmode="decimal" step="0.01" min="0" [(ngModel)]="v.valorCompra" />
        </label>
      </div>

      <div class="campo">
        <span>Estoque por tamanho (total: {{ total() }})</span>
        @if (anterior !== null) { <small>Antes havia {{ anterior }} no total. Distribua entre os tamanhos.</small> }
        <div class="estoques">
          @for (t of chaves(); track t) {
            <label>{{ t }}
              <input [name]="'estoque-' + t" type="number" inputmode="numeric" step="1" min="0" [(ngModel)]="estoques[t]" placeholder="0" />
            </label>
          }
        </div>
      </div>

      <h3>Venda</h3>
      <label>Valor de venda (R$)
        <input name="valorVenda" type="number" inputmode="decimal" step="0.01" min="0" [(ngModel)]="v.valorVenda" required />
      </label>
      <label class="chk"><input type="checkbox" name="emPromocao" [(ngModel)]="f.emPromocao" /> Em promoção</label>
      @if (f.emPromocao) {
        <label>Valor promoção (R$)
          <input name="valorPromocao" type="number" inputmode="decimal" step="0.01" min="0" [(ngModel)]="v.valorPromocao" required />
        </label>
      }
      <label class="chk"><input type="checkbox" name="destaque" [(ngModel)]="f.destaque" /> Mostrar no carrossel de destaques</label>
      <label>Descrição <textarea name="descricao" rows="3" [(ngModel)]="f.descricao"></textarea></label>

      @if (erro()) { <p class="erro">{{ erro() }}</p> }
      <div class="linha barra">
        <button class="btn" type="submit" [disabled]="ocupado() || naoEncontrado()">{{ ocupado() ? 'Aguarde…' : 'Salvar' }}</button>
        <a class="btn ghost" routerLink="/produtos">Cancelar</a>
        @if (f.id) {
          <button class="btn ghost" type="button" [disabled]="ocupado()" (click)="alternar()">{{ f.ativo ? 'Inativar' : 'Ativar' }}</button>
          <button class="btn ghost perigo" type="button" [disabled]="ocupado()" (click)="excluir()">Excluir</button>
        }
      </div>
      @if (f.id && !f.ativo) { <small>Produto inativo: não aparece no catálogo.</small> }
    </form>
  `,
  styles: `
    .cab-fotos { display: flex; justify-content: space-between; }
    .envio { display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: .6rem; border-radius: 16px; transition: box-shadow .15s, background .15s; }
    .envio.vazio { grid-template-columns: minmax(0, 1fr); }
    .envio.arrastando { box-shadow: 0 0 0 3px var(--gold); background: color-mix(in srgb, var(--gold) 12%, transparent); }
    figure { position: relative; margin: 0; aspect-ratio: 3/4; border-radius: 14px; overflow: hidden; border: 1px solid var(--border); background: var(--surface-2); }
    figure img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .remover { position: absolute; top: 6px; right: 6px; width: 32px; height: 32px; border: 0; border-radius: 50%; background: #000a; color: #fff; cursor: pointer; }
    .etiqueta { position: absolute; left: 6px; right: 6px; bottom: 6px; padding: .35rem .3rem; border: 0; border-radius: 999px; background: var(--gold); color: var(--on-gold); font-size: .74rem; font-weight: 600; text-align: center; }
    .etiqueta.acao { background: #000a; color: #fff; cursor: pointer; }
    .adicionar { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: .4rem; aspect-ratio: 3/4; padding: .8rem; text-align: center; border: 2px dashed color-mix(in srgb, var(--gold) 55%, var(--border)); border-radius: 14px; background: color-mix(in srgb, var(--gold) 6%, var(--surface)); color: var(--text); cursor: pointer; transition: background .15s, border-color .15s; }
    .adicionar:hover { background: color-mix(in srgb, var(--gold) 14%, var(--surface)); border-color: var(--gold); }
    .adicionar:focus-within { outline: 2px solid var(--gold); outline-offset: 2px; }
    .vazio .adicionar { aspect-ratio: auto; min-height: 180px; }
    /* O campo nativo fica invisível, mas continua acessível por teclado. */
    .adicionar input { position: absolute; opacity: 0; width: 1px; height: 1px; min-height: 0; }
    .adicionar svg { width: 38px; height: 38px; fill: none; stroke: var(--gold); stroke-width: 1.6; stroke-linejoin: round; }
    .adicionar strong { font-size: .95rem; }
    .campo { display: grid; gap: .35rem; color: var(--muted); font-size: .86rem; }
    .dupla { display: grid; grid-template-columns: 1fr 1fr; gap: .7rem; align-items: end; }
    .dupla > * { min-width: 0; }
    .estoques { display: grid; grid-template-columns: repeat(auto-fill, minmax(80px, 1fr)); gap: .5rem; }
    /* Celular: botão Salvar sempre visível, acima do menu inferior. */
    @media (max-width: 760px) {
      .dupla { grid-template-columns: minmax(0, 1fr); }
      .barra { position: sticky; bottom: calc(4.2rem + env(safe-area-inset-bottom)); background: var(--surface); padding: .6rem 0; z-index: 10; }
      .barra > * { flex: 1; }
    }
  `,
})
export class ProdutoForm implements OnInit {
  /** Vem da rota `produtos/:id`; vazio em `produtos/novo`. */
  readonly id = entrada<string>();

  private readonly service = inject(ProductService);
  private readonly router = inject(Router);
  protected readonly store = inject(AdminStore);

  protected f = vazio();
  protected v = vazioValores();
  protected estoques: Record<string, number | null> = {};
  /** Estoque antigo (sem divisão por tamanho), só para orientar a distribuição. */
  protected anterior: number | null = null;
  protected readonly cidades = CIDADES_COMPRA;
  protected readonly erro = signal('');
  protected readonly info = signal('');
  protected readonly ocupado = signal(false);
  protected readonly naoEncontrado = signal(false);
  protected readonly maxFotos = 4;
  protected readonly fotos = signal<string[]>([]);
  private fotosAlteradas = false;
  protected readonly arrastando = signal(false);

  protected arrastar(e: DragEvent): void {
    e.preventDefault();
    this.arrastando.set(true);
  }

  protected soltar(e: DragEvent): void {
    e.preventDefault();
    this.arrastando.set(false);
    this.adicionarArquivos(Array.from(e.dataTransfer?.files ?? []));
  }

  async ngOnInit(): Promise<void> {
    await this.store.carregar();
    const id = this.id();
    if (!id) return;
    const p = this.store.produtos().find((x) => x.id === id);
    if (p) await this.editar(p);
    else this.naoEncontrado.set(true);
  }

  /** Tamanhos padrão + algum tamanho antigo que o produto em edição já tenha. */
  protected opcoesTamanho(): string[] {
    return [...new Set([...TAMANHOS, ...this.f.tamanhos])];
  }

  protected chaves(): string[] {
    return this.f.tamanhos.length ? this.f.tamanhos : ['Único'];
  }

  private quantidades(): Record<string, number> {
    return Object.fromEntries(this.chaves().map((t) => [t, Number(this.estoques[t] ?? 0)]));
  }

  protected total(): number {
    return totalEstoque(this.quantidades());
  }

  protected async escolherFotos(ev: Event): Promise<void> {
    const input = ev.target as HTMLInputElement;
    await this.adicionarArquivos(Array.from(input.files ?? []));
    input.value = '';
  }

  private async adicionarArquivos(todos: File[]): Promise<void> {
    const arquivos = todos.slice(0, this.maxFotos - this.fotos().length);
    if (!arquivos.length) return;
    this.info.set('Comprimindo…');
    try {
      const novas: string[] = [];
      let antes = 0, depois = 0;
      for (const file of arquivos) {
        // Fotos completas: até 1400 px, WebP qualidade 0.92 (desce só se passar de 200 KB).
        const r = await comprimirImagem(file, { ladoMaximo: 1400, bytesMaximos: 200 * 1024 });
        novas.push(r.dataUrl);
        antes += file.size; depois += r.bytes;
      }
      this.fotos.update((l) => [...l, ...novas]);
      this.fotosAlteradas = true;
      this.info.set(`Fotos otimizadas: ${(antes / 1024).toFixed(0)} KB → ${(depois / 1024).toFixed(0)} KB`);
      this.erro.set('');
    } catch (e) { this.erro.set((e as Error).message); this.info.set(''); }
  }

  protected tirarFoto(i: number): void {
    this.fotos.update((l) => l.filter((_, k) => k !== i));
    this.fotosAlteradas = true;
  }

  protected capa(i: number): void {
    this.fotos.update((l) => [l[i], ...l.filter((_, k) => k !== i)]);
    this.fotosAlteradas = true;
  }

  protected async salvar(): Promise<void> {
    if (!this.fotos().length) { this.erro.set('Escolha ao menos uma foto.'); return; }
    if (!this.f.categoria) { this.erro.set('Escolha uma categoria.'); return; }
    if (!this.f.nome.trim()) { this.erro.set('Informe o nome.'); return; }
    const venda = Number(this.v.valorVenda);
    const promo = Number(this.v.valorPromocao);
    if (!(venda > 0)) { this.erro.set('Informe o valor de venda.'); return; }
    if (this.f.emPromocao && !(promo > 0 && promo < venda)) {
      this.erro.set('O valor promoção precisa ser maior que zero e menor que o valor de venda.');
      return;
    }
    const estoques = this.quantidades();
    if (Object.values(estoques).some((n) => !Number.isInteger(n) || n < 0)) {
      this.erro.set('O estoque precisa ser um número inteiro.');
      return;
    }
    await this.executar(async () => {
      const { id, ...resto } = this.f;
      let fotoUrl = resto.fotoUrl;
      if (this.fotosAlteradas) {
        // Miniatura leve (640 px) para cards e carrossel; as fotos completas ficam em doc separado.
        const blob = await (await fetch(this.fotos()[0])).blob();
        fotoUrl = (await comprimirImagem(blob, { ladoMaximo: 640, bytesMaximos: 70 * 1024 })).dataUrl;
      }
      await this.store.salvarProduto(
        {
          ...resto,
          fotoUrl,
          id: id || undefined,
          // No catálogo: `preco` é o que se paga; `precoAntigo` aparece riscado.
          preco: resto.emPromocao ? promo : venda,
          precoAntigo: resto.emPromocao ? venda : 0,
        },
        this.fotosAlteradas ? this.fotos() : undefined,
        {
          dataCompra: this.v.dataCompra,
          estoque: totalEstoque(estoques),
          estoques,
          valorCompra: Number(this.v.valorCompra ?? 0),
          cidadeCompra: this.v.cidadeCompra,
        },
      );
      await this.router.navigate(['/produtos']);
    });
  }

  protected async alternar(): Promise<void> {
    const ativo = !this.f.ativo;
    await this.executar(async () => {
      await this.store.definirAtivo(this.f.id, ativo);
      this.f.ativo = ativo;
    });
  }

  protected async excluir(): Promise<void> {
    if (!confirm(`Excluir "${this.f.nome}"? Essa ação não pode ser desfeita.`)) return;
    await this.executar(async () => {
      await this.store.excluirProduto(this.f.id);
      await this.router.navigate(['/produtos']);
    });
  }

  private async editar(p: Product): Promise<void> {
    const { preco, precoAntigo, ...dados } = p;
    this.f = { ...vazio(), ...dados, tamanhos: [...p.tamanhos] };
    // Lê o estoque atual do banco: uma venda em outro aparelho pode tê-lo mudado.
    this.ocupado.set(true);
    let g;
    try {
      g = await this.service.lerGestao(p.id);
    } catch (e) {
      console.error(e);
      this.erro.set('Não foi possível ler o estoque atual. Recarregue antes de salvar.');
      return;
    }
    this.estoques = { ...g?.estoques };
    this.anterior = g && !g.estoques && g.estoque ? g.estoque : null;
    this.ocupado.set(false);
    const comAntigo = !!p.emPromocao && !!precoAntigo;
    this.v = {
      dataCompra: g?.dataCompra ?? '',
      valorCompra: g?.valorCompra || null,
      cidadeCompra: g?.cidadeCompra ?? '',
      valorVenda: comAntigo ? precoAntigo! : preco,
      valorPromocao: comAntigo ? preco : null,
    };
    this.fotos.set(p.fotoUrl ? [p.fotoUrl] : []);
    if (!p.fotosRev) return;
    // Evita salvar só a miniatura se o usuário mexer nas fotos antes de elas chegarem.
    this.ocupado.set(true);
    try {
      const todas = await this.service.fotosDoAdmin(p.id);
      if (todas.length) this.fotos.set(todas);
    } catch (e) {
      console.error(e);
      this.erro.set('Não foi possível carregar as fotos. Recarregue antes de alterá-las.');
    }
    this.ocupado.set(false);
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
