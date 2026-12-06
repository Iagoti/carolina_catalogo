import { Injectable, signal } from '@angular/core';

export type Ordem = 'catalogo' | 'nome' | 'menor' | 'maior';

/** Mantém busca/categoria/ordem ao ir e voltar da página de detalhes. */
@Injectable({ providedIn: 'root' })
export class Filtros {
  readonly busca = signal('');
  readonly categoria = signal('');
  readonly ordem = signal<Ordem>('catalogo');
}
