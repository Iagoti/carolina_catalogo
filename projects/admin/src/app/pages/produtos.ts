import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Product, ProductService, TAMANHOS, precoRiscado } from 'produtos';
import { BrlPipe, comprimirImagem } from 'shared';
import { AdminStore } from '../admin-store';
import { MultiSelect } from '../multi-select';

const vazio = () => ({ id: '', nome: '', categoria: '', preco: 0, precoAntigo: 0, tamanhos: [] as string[], descricao: '', fotoUrl: '', ativo: true, destaque: false, emPromocao: false, fotosRev: 0 });

@Component({
  selector: 'app-produtos',
  imports: [FormsModule, BrlPipe, RouterLink, MultiSelect],
  template: `
        @if (store.erro()) { <p class="erro">{{ store.erro() }}</p> }
        <form class="card form" (ngSubmit)="salvar()">
          <h2>{{ f.id ? 'Editar produto' : 'Novo produto' }}</h2>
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
            <button class="btn" type="submit" [disabled]="ocupado()">{{ ocupado() ? 'Salvando…' : 'Salvar' }}</button>
            @if (f.id) { <button class="btn ghost" type="button" (click)="novo()">Cancelar</button> }
          </div>
        </form>

        <div class="card tabela">
        <table>
          <thead><tr><th></th><th>Nome</th><th>Categoria</th><th>Preço</th><th>Status</th><th></th></tr></thead>
          <tbody>
            @for (p of store.produtos(); track p.id) {
              <tr [class.oculto]="!p.ativo">
                <td>@if (p.fotoUrl) { <img class="mini" [src]="p.fotoUrl" alt="" /> }</td>
                <td>{{ p.nome }}@if (p.emPromocao) { <small> · Promoção</small> }</td><td>{{ p.categoria }}</td><td>@if (riscado(p); as antigo) { <s class="muted">{{ antigo | brl }}</s> } {{ p.preco | brl }}</td>
                <td>{{ p.ativo ? 'Visível' : 'Oculto' }}</td>
                <td class="linha">
                  <button class="btn ghost sm" type="button" (click)="editar(p)">Editar</button>
                  <button class="btn ghost sm" type="button" (click)="alternar(p)">{{ p.ativo ? 'Ocultar' : 'Mostrar' }}</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
        </div>
  `,
  styles: `
    .fotos { display: flex; gap: .6rem; flex-wrap: wrap; }
    figure { margin: 0; display: grid; gap: .3rem; }
    figure img { width: 110px; height: 110px; object-fit: cover; border-radius: 8px; }
    .mini { width: 44px; height: 56px; object-fit: cover; border-radius: 6px; }
    td s { margin-right: .5rem; }
    tr.oculto { opacity: .55; }
    a { color: var(--gold); }
  `,
})
export class Produtos implements OnInit {
  private readonly service = inject(ProductService);
  protected readonly store = inject(AdminStore);

  protected f = vazio();
  protected readonly erro = signal('');
  protected readonly info = signal('');
  protected readonly ocupado = signal(false);
  protected readonly maxFotos = 4;
  protected readonly fotos = signal<string[]>([]);
  private fotosAlteradas = false;
  protected readonly riscado = precoRiscado;

  /** Ao marcar, o preço atual vira o "antigo"; ao desmarcar, o antigo volta a valer. */
  protected marcarPromocao(marcado: boolean): void {
    this.f.emPromocao = marcado;
    if (marcado) this.f.precoAntigo = this.f.preco;
    else if (this.f.precoAntigo) this.f.preco = this.f.precoAntigo;
  }

  ngOnInit(): void {
    this.store.carregar();
  }

  /** Tamanhos padrão + algum tamanho antigo que o produto em edição já tenha. */
  protected opcoesTamanho(): string[] {
    return [...new Set([...TAMANHOS, ...this.f.tamanhos])];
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
    this.ocupado.set(true);
    this.erro.set('');
    try {
      const { id, ...resto } = this.f;
      let fotoUrl = resto.fotoUrl;
      if (this.fotosAlteradas) {
        // Miniatura leve (640 px) para cards e carrossel; as fotos completas ficam em doc separado.
        const blob = await (await fetch(this.fotos()[0])).blob();
        fotoUrl = (await comprimirImagem(blob, { ladoMaximo: 640, bytesMaximos: 70 * 1024 })).dataUrl;
      }
      await this.service.salvar({
        ...resto,
        fotoUrl,
        id: id || undefined,
        preco: Number(resto.preco),
        precoAntigo: resto.emPromocao ? Number(resto.precoAntigo) : 0,
      }, this.fotosAlteradas ? this.fotos() : undefined);
      this.novo();
      await this.store.recarregar();
    } catch { this.erro.set('Não foi possível salvar (verifique o login e as regras do Firestore).'); }
    this.ocupado.set(false);
  }

  protected async editar(p: Product): Promise<void> {
    this.f = { ...vazio(), ...p, tamanhos: [...p.tamanhos] };
    this.fotosAlteradas = false;
    this.fotos.set(p.fotoUrl ? [p.fotoUrl] : []);
    this.fotosDoProduto(p);
    scrollTo({ top: 0, behavior: 'smooth' });
  }

  private async fotosDoProduto(p: Product): Promise<void> {
    if (!p.fotosRev) return;
    const todas = await this.service.fotosDoAdmin(p.id);
    if (todas.length && this.f.id === p.id) this.fotos.set(todas);
  }

  protected novo(): void {
    this.f = vazio();
    this.fotos.set([]);
    this.fotosAlteradas = false;
    this.info.set('');
  }

  protected async alternar(p: Product): Promise<void> {
    await this.service.definirAtivo(p.id, !p.ativo);
    await this.store.recarregar();
  }
}
