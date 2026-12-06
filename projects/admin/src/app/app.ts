import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from 'produtos';
import { ThemeService } from 'shared';

@Component({
  selector: 'app-root',
  imports: [FormsModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    @if (!auth.pronto()) {
      <p class="msg">Carregando…</p>
    } @else if (!auth.usuario()) {
      <form class="card login" (ngSubmit)="entrar()">
        <h2>Carolina · Admin</h2>
        <input name="email" type="email" placeholder="E-mail" [(ngModel)]="email" required />
        <input name="senha" type="password" placeholder="Senha" [(ngModel)]="senha" required />
        @if (erro()) { <p class="erro">{{ erro() }}</p> }
        <button class="btn" type="submit">Entrar</button>
      </form>
    } @else {
      <div class="layout">
        <aside>
          <h1 class="serif">Carolina</h1>
          <nav>
            <a routerLink="/produtos" routerLinkActive="on">Produtos</a>
            <a routerLink="/categorias" routerLinkActive="on">Categorias</a>
            <a routerLink="/configuracoes" routerLinkActive="on">Configurações</a>
          </nav>
          <div class="fim">
            <button class="btn ghost sm" type="button" (click)="tema.alternar()">{{ tema.tema() === 'escuro' ? 'Modo claro' : 'Modo escuro' }}</button>
            <button class="btn ghost sm" type="button" (click)="sair()">Sair</button>
          </div>
        </aside>
        <main><router-outlet /></main>
      </div>
    }
  `,
  styles: `
    .layout { display: grid; grid-template-columns: 230px 1fr; min-height: 100dvh; }
    aside { background: var(--surface); border-right: 1px solid var(--border); padding: 1rem; display: flex; flex-direction: column; gap: 1rem; position: sticky; top: 0; height: 100dvh; }
    h1 { margin: 0; color: var(--gold); font-size: 1.5rem; }
    nav { display: flex; flex-direction: column; gap: .3rem; }
    nav a { padding: .6rem .8rem; border-radius: 8px; text-decoration: none; color: var(--muted); white-space: nowrap; }
    nav a.on { background: var(--gold); color: var(--on-gold); font-weight: 600; }
    .fim { margin-top: auto; display: grid; gap: .5rem; }
    main { padding: 1.2rem; min-width: 0; }
    .login { max-width: 360px; margin: 3rem auto; display: flex; flex-direction: column; gap: .7rem; }
    .msg { text-align: center; color: var(--muted); padding: 3rem 0; }
    @media (max-width: 760px) {
      .layout { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto 1fr; }
      aside { position: static; height: auto; border-right: 0; border-bottom: 1px solid var(--border); }
      nav { flex-direction: row; overflow-x: auto; }
      .fim { margin: 0; grid-auto-flow: column; }
    }
  `,
})
export class App {
  protected readonly auth = inject(AuthService);
  protected readonly tema = inject(ThemeService);
  protected email = '';
  protected senha = '';
  protected readonly erro = signal('');

  protected async entrar(): Promise<void> {
    this.erro.set('');
    try { await this.auth.entrar(this.email, this.senha); } catch { this.erro.set('E-mail ou senha inválidos.'); }
  }

  protected async sair(): Promise<void> {
    await this.auth.sair();
    location.reload(); // descarta os dados em memória
  }
}
