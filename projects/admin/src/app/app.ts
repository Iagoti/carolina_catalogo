import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from 'produtos';
import { Logo, ThemeToggle } from 'shared';

@Component({
  selector: 'app-root',
  imports: [FormsModule, RouterOutlet, RouterLink, RouterLinkActive, Logo, ThemeToggle],
  template: `
    @if (!auth.pronto()) {
      <p class="msg">Carregando…</p>
    } @else if (!auth.usuario()) {
      <form class="card login" (ngSubmit)="entrar()">
        <car-logo />
        <h2>Painel admin</h2>
        <input name="email" type="email" placeholder="E-mail" [(ngModel)]="email" required />
        <input name="senha" type="password" placeholder="Senha" [(ngModel)]="senha" required />
        @if (erro()) { <p class="erro">{{ erro() }}</p> }
        <button class="btn" type="submit">Entrar</button>
      </form>
    } @else {
      <div class="layout">
        <aside>
          <car-logo />
          <nav>
            <a routerLink="/inicio" routerLinkActive="on">Início</a>
            <a routerLink="/vendas" routerLinkActive="on">Vendas</a>
            <a routerLink="/produtos" routerLinkActive="on">Produtos</a>
            <a routerLink="/categorias" routerLinkActive="on">Categorias</a>
            <a routerLink="/configuracoes" routerLinkActive="on">Ajustes</a>
          </nav>
          <div class="fim">
            <car-theme-toggle />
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
    nav { display: flex; flex-direction: column; gap: .3rem; }
    nav a { padding: .7rem .9rem; border-radius: 12px; text-decoration: none; color: var(--muted); white-space: nowrap; }
    nav a.on { background: var(--gold); color: var(--on-gold); font-weight: 600; }
    .fim { margin-top: auto; display: flex; justify-content: space-between; align-items: center; gap: .5rem; }
    main { padding: 1.2rem; min-width: 0; }
    .login { max-width: 360px; margin: 3rem auto; padding: 1.6rem; display: flex; flex-direction: column; gap: .8rem; }
    .login car-logo { align-self: center; }
    .login h2 { margin: 0; text-align: center; font-size: 1.3rem; }
    .msg { text-align: center; color: var(--muted); padding: 3rem 0; }
    /* Celular: topo compacto e menu fixo embaixo, ao alcance do polegar. */
    @media (max-width: 760px) {
      .layout { display: block; }
      aside { position: static; height: auto; flex-direction: row; justify-content: space-between; align-items: center; border-right: 0; border-bottom: 1px solid var(--border); padding: .6rem 1rem; }
      nav { position: fixed; left: 0; right: 0; bottom: 0; z-index: 30; flex-direction: row; background: var(--surface); border-top: 1px solid var(--border); padding: .4rem .4rem calc(.4rem + env(safe-area-inset-bottom)); }
      nav a { flex: 1 1 auto; text-align: center; padding: .8rem .15rem; font-size: .8rem; }
      .fim { margin: 0; }
      main { padding: 1rem .8rem 6rem; }
    }
  `,
})
export class App {
  protected readonly auth = inject(AuthService);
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
