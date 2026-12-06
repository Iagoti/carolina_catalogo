import { Injectable, signal } from '@angular/core';

export type Tema = 'escuro' | 'claro';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly tema = signal<Tema>((localStorage.getItem('tema') as Tema) ?? 'escuro');

  constructor() {
    this.aplicar();
  }

  alternar(): void {
    this.tema.update((t) => (t === 'escuro' ? 'claro' : 'escuro'));
    localStorage.setItem('tema', this.tema());
    this.aplicar();
  }

  private aplicar(): void {
    document.documentElement.dataset['tema'] = this.tema();
  }
}
