import { Component, inject, input as entrada, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Product, ProductService, TAMANHOS } from 'produtos';
import { comprimirImagem } from 'shared';
import { AdminStore } from '../admin-store';
import { MultiSelect } from '../multi-select';

const vazio = () => ({
  id: '', nome: '', categoria: '', preco: 0, precoAntigo: 0, tamanhos: [] as string[], descricao: '',
  fotoUrl: '', ativo: true, destaque: false, emPromocao: false, fotosRev: 0,
});

@Component({
  selector: 'app-produto-form',
  imports: [FormsModule, RouterLink, MultiSelect],
  template: `
    <p><a routerLink="/produtos">← Voltar para a lista</a></p>
    @if (store.erro()) { <p class="erro">{{ store.erro() }}</p> }
    @if (naoEncontrado()) { <p class="erro">Produto não encontrado.</p> }

    <form class="card form" (ngSubmit)="salvar()">
      <h2>{{ id() ? 'Editar produto' : 'Novo produto' }}</h2>
      <label>Fotos (até {{ maxFotos }}; a primeira é a capa)
        <input type="file" accept="image/*" multiple (change)="escolherFotos($event)" />
      </label>
      @if (info()) { <small>{{ info() }}</small> }
      <div class="fotos">
        @for (ft of fotos(); track $index) {
          <figure>
            <img [src]="ft" alt="Foto" />
            <div class="linha">
              @if ($index > 0) { <button class="btn ghost sm" type="button" (click)="capa($index)">Capa</button> }
              <button class="btn ghost sm" type="button" (click)="tirarFoto($index)">Remover</button>
            </div>
          </figure>
        }
      </div>
      <label>Nome <input name="nome" [(ngModel)]="f.nome" required /></label>
      <label>Categoria
        <select name="categoria" [(ngModel)]="f.categoria" required>
          <option value="" disabled>Selecione</option>
          @for (c of store.categorias(); track c) { <option [value]="c">{{ c }}</option> }
        </select>
      </label>
      @if (!store.categorias().length) { <small>Nenhuma categoria. <a routerLink="/categorias">Cadastrar categoria</a></small> }
      <label class="chk">
        <input type="checkbox" name="emPromocao" [ngModel]="f.emPromocao" (ngModelChange)="marcarPromocao($event)" /> Em promoção
      </label>
      @if (f.emPromocao) {
        <label>Preço antigo (R$) <input name="precoAntigo" type="number" step="0.01" min="0" [(ngModel)]="f.precoAntigo" required /></label>
      }
      <label>{{ f.emPromocao ? 'Preço atual (R$)' : 'Preço (R$)' }} <input name="preco" type="number" step="0.01" min="0" [(ngModel)]="f.preco" required /></label>
      <div>
        <small>Tamanhos</small>
        <app-multi-select [opcoes]="opcoesTamanho()" [(valor)]="f.tamanhos" placeholder="Selecione um ou mais" />
      </div>
      <label class="chk"><input type="checkbox" name="destaque" [(ngModel)]="f.destaque" /> Mostrar no carrossel de destaques</label>
      <label>Descrição <textarea name="descricao" rows="3" [(ngModel)]="f.descricao"></textarea></label>

      @if (erro()) { <p class="erro">{{ erro() }}</p> }
      <div class="linha">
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
    .fotos { display: flex; gap: .6rem; flex-wrap: wrap; }
    figure { margin: 0; display: grid; gap: .3rem; }
    figure img { width: 110px; height: 110px; object-fit: cover; border-radius: 8px; }
    a { color: var(--gold); }
    a.btn { color: var(--text); text-decoration: none; }
  `,
})
export class ProdutoForm implements OnInit {
  /** Vem da rota `produtos/:id`; vazio em `produtos/novo`. */
  readonly id = entrada<string>();

  private readonly service = inject(ProductService);
  private readonly router = inject(Router);
  protected readonly store = inject(AdminStore);

  protected f = vazio();
  protected readonly erro = signal('');
  protected readonly info = signal('');
  protected readonly ocupado = signal(false);
  protected readonly naoEncontrado = signal(false);
  protected readonly maxFotos = 4;
  protected readonly fotos = signal<string[]>([]);
  private fotosAlteradas = false;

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

  /** Ao marcar, o preço atual vira o "antigo"; ao desmarcar, o antigo volta a valer. */
  protected marcarPromocao(marcado: boolean): void {
    this.f.emPromocao = marcado;
    if (marcado) this.f.precoAntigo = this.f.preco;
    else if (this.f.precoAntigo) this.f.preco = this.f.precoAntigo;
  }

  protected async escolherFotos(ev: Event): Promise<void> {
    const input = ev.target as HTMLInputElement;
    const arquivos = Array.from(input.files ?? []).slice(0, this.maxFotos - this.fotos().length);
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
      this.info.set(`${(antes / 1024).toFixed(0)} KB → ${(depois / 1024).toFixed(0)} KB (WebP)`);
      this.erro.set('');
    } catch (e) { this.erro.set((e as Error).message); this.info.set(''); }
    input.value = '';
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
    if (this.f.emPromocao && !(Number(this.f.precoAntigo) > Number(this.f.preco))) {
      this.erro.set('Na promoção, o preço antigo precisa ser maior que o preço atual.');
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
          preco: Number(resto.preco),
          precoAntigo: resto.emPromocao ? Number(resto.precoAntigo) : 0,
        },
        this.fotosAlteradas ? this.fotos() : undefined,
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
    this.f = { ...vazio(), ...p, tamanhos: [...p.tamanhos] };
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
