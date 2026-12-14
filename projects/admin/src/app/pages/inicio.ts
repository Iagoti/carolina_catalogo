import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatarBRL, LOJA_NOME } from 'shared';
import { AdminStore } from '../admin-store';
import { linkWhats } from '../vendas/comprovante';
import { ReaisPipe } from '../vendas/reais.pipe';
import { carteira, Cobranca, intervalo, Periodo, resultado } from '../vendas/resumo';
import { VendaStore } from '../vendas/venda-store';
import { hojeISO } from '../vendas/venda.model';

@Component({
  selector: 'app-inicio',
  imports: [RouterLink, DatePipe, ReaisPipe],
  template: `
    <header class="cabecalho">
      <h2>Início</h2>
      <button class="atualizar" type="button" [disabled]="atualizando()" (click)="atualizar()">
        <svg viewBox="0 0 24 24" [class.girando]="atualizando()" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.6-6.4M21 4v5h-5" /></svg>
        {{ atualizando() ? 'Atualizando…' : 'Atualizar' }}
      </button>
    </header>
    @if (vendas.erro() || admin.erro()) { <p class="erro">{{ vendas.erro() || admin.erro() }}</p> }

    @if (vendas.carregando()) {
      <p class="muted">Carregando…</p>
    } @else {
      <div class="periodos" role="group" aria-label="Período">
        @for (o of [['mes', 'Este mês'], ['anterior', 'Mês passado'], ['ano', 'Este ano'], ['tudo', 'Tudo']]; track o[0]) {
          <button type="button" [class.on]="periodo() === o[0]" [attr.aria-pressed]="periodo() === o[0]" (click)="periodo.set($any(o[0]))">{{ o[1] }}</button>
        }
      </div>

      <section class="destaque">
        <span class="rotulo">Faturamento</span>
        <strong class="grande">{{ numeros().faturamento | reais }}</strong>
        <span class="apoio">{{ numeros().vendas }} venda(s)</span>
        <div class="sub">
          <div>
            <span class="rotulo">Lucro</span>
            <strong [class.negativo]="numeros().lucro < 0">{{ numeros().lucro | reais }}</strong>
            <span class="apoio">Custo {{ numeros().custo | reais }}</span>
          </div>
          <div>
            <span class="rotulo">Recebido no período</span>
            <strong>{{ numeros().recebido | reais }}</strong>
            <span class="apoio">dinheiro que entrou</span>
          </div>
        </div>
      </section>
      @if (numeros().semCusto) {
        <p class="aviso"><span aria-hidden="true">⚠</span> {{ numeros().semCusto }} peça(s) vendida(s) sem valor de compra cadastrado: o lucro está maior que o real.</p>
      }

      <h3 class="secao">Estoque <small>produtos cadastrados</small></h3>
      <div class="indicadores">
        <div class="indicador">
          <span class="rotulo"><i class="ponto ouro"></i>Produtos cadastrados</span>
          <strong>{{ patrimonio().produtos }}</strong>
          <span class="apoio">{{ patrimonio().pecas }} peça(s) em estoque</span>
        </div>
        <div class="indicador">
          <span class="rotulo"><i class="ponto ouro"></i>Valor de compra</span>
          <strong>{{ patrimonio().compra | reais }}</strong>
          <span class="apoio">do estoque atual</span>
        </div>
        <div class="indicador">
          <span class="rotulo"><i class="ponto ouro"></i>Valor de venda</span>
          <strong>{{ patrimonio().venda | reais }}</strong>
          <span class="apoio">se vender tudo</span>
        </div>
        <div class="indicador">
          <span class="rotulo"><i class="ponto ouro"></i>Lucro previsto</span>
          <strong [class.negativo]="patrimonio().venda - patrimonio().compra < 0">{{ patrimonio().venda - patrimonio().compra | reais }}</strong>
          <span class="apoio">venda menos compra</span>
        </div>
      </div>
      @if (patrimonio().semCusto) {
        <p class="aviso"><span aria-hidden="true">⚠</span> {{ patrimonio().semCusto }} produto(s) com estoque sem valor de compra cadastrado: o lucro previsto está maior que o real.</p>
      }

      <h3 class="secao">A receber <small>situação de hoje</small></h3>
      <div class="indicadores">
        <div class="indicador">
          <span class="rotulo"><i class="ponto ouro"></i>Total a receber</span>
          <strong>{{ contas().aReceber | reais }}</strong>
        </div>
        <div class="indicador" [class.alerta]="contas().atrasado > 0">
          <span class="rotulo"><i class="ponto vermelho"></i>Em atraso</span>
          <strong>{{ contas().atrasado | reais }}</strong>
          <span class="apoio">{{ contas().atrasadas.length }} parcela(s)</span>
        </div>
      </div>

      <div class="colunas">
        <div>
          <section class="painel">
            <header><h3>Atrasados</h3><span class="contador">{{ contas().atrasadas.length }}</span></header>
            @for (c of contas().atrasadas; track c.venda.id + '-' + c.parcela.numero) {
              <div class="linha-conta">
                <a class="quem" [routerLink]="['/vendas', c.venda.id]">
                  <span class="avatar">{{ c.venda.cliente.charAt(0) }}</span>
                  <span class="texto">
                    <b>{{ c.venda.cliente }}</b>
                    <small>{{ c.parcela.numero }}ª · venceu {{ c.parcela.vencimento | date: 'dd/MM' }}</small>
                    <span class="chip vermelho">{{ c.dias }} dia(s)</span>
                  </span>
                </a>
                <span class="lado">
                  <b class="valor">{{ c.falta | reais }}</b>
                  <a class="cobrar" [href]="cobrar(c)" target="_blank" rel="noopener">Cobrar</a>
                </span>
              </div>
            } @empty {
              <p class="vazio">Nenhum pagamento atrasado.</p>
            }
          </section>

          <section class="painel">
            <header><h3>Vencem nos próximos 7 dias</h3><span class="contador">{{ contas().proximas.length }}</span></header>
            @for (c of contas().proximas; track c.venda.id + '-' + c.parcela.numero) {
              <div class="linha-conta">
                <a class="quem" [routerLink]="['/vendas', c.venda.id]">
                  <span class="avatar">{{ c.venda.cliente.charAt(0) }}</span>
                  <span class="texto">
                    <b>{{ c.venda.cliente }}</b>
                    <small>{{ c.parcela.numero }}ª · {{ c.parcela.vencimento | date: 'dd/MM' }}</small>
                  </span>
                </a>
                <b class="valor">{{ c.falta | reais }}</b>
              </div>
            } @empty {
              <p class="vazio">Nada vencendo nesta semana.</p>
            }
          </section>
        </div>

        <section class="painel">
          <header>
            <h3>Estoque baixo</h3>
            <label class="limite">até
              <select (change)="limite.set(+$any($event.target).value)">
                @for (n of [0, 1, 2, 3, 5]; track n) { <option [value]="n" [selected]="n === limite()">{{ n }} un.</option> }
              </select>
            </label>
          </header>
          @for (p of estoqueBaixo(); track p.id) {
            <a class="produto" [routerLink]="['/produtos', p.id]">
              @if (p.foto) { <img [src]="p.foto" alt="" loading="lazy" /> } @else { <span class="semfoto"></span> }
              <span class="texto">
                <b>{{ p.nome }}</b>
                <span class="chips">
                  @for (t of p.tamanhos; track t.nome) {
                    <span class="chip" [class.vermelho]="t.qtd === 0" [class.ouro]="t.qtd > 0">{{ t.nome }}: {{ t.qtd }}</span>
                  }
                </span>
              </span>
              <span class="seta" aria-hidden="true">›</span>
            </a>
          } @empty {
            <p class="vazio">Nenhum produto com estoque baixo.</p>
          }
          @if (semEstoqueInformado()) {
            <p class="vazio">{{ semEstoqueInformado() }} produto(s) ainda sem estoque por tamanho.</p>
          }
        </section>
      </div>
    }
  `,
  styles: `
    :host { display: block; max-width: 980px; margin: 0 auto; --raio: 18px; --sombra: 0 1px 2px #0000000a, 0 6px 20px #0000000d; }
    h2, h3 { margin: 0; }
    h2 { font-size: 1.7rem; }
    h3 { font-family: Inter, system-ui, sans-serif; font-size: 1rem; font-weight: 600; }
    a { color: var(--text); text-decoration: none; }
    small, .apoio, .vazio { color: var(--muted); font-size: .82rem; font-weight: 400; }

    .cabecalho { display: flex; justify-content: space-between; align-items: center; margin-bottom: .9rem; }
    .atualizar { display: inline-flex; align-items: center; gap: .4rem; min-height: 40px; padding: 0 .9rem; border-radius: 999px; border: 1px solid var(--border); background: var(--surface); cursor: pointer; font-size: .85rem; }
    .atualizar svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
    .girando { animation: girar 1s linear infinite; }
    @keyframes girar { to { transform: rotate(360deg); } }

    .periodos { display: flex; gap: .25rem; padding: .25rem; margin-bottom: .9rem; background: var(--surface-2); border-radius: 14px; max-width: 460px; }
    .periodos button { flex: 1 1 auto; min-height: 38px; padding: 0 .4rem; border: 0; border-radius: 10px; background: none; color: var(--muted); font-size: .82rem; white-space: nowrap; cursor: pointer; }
    .periodos button.on { background: var(--surface); color: var(--text); font-weight: 600; box-shadow: var(--sombra); }

    /* Cartão principal: escuro como a logo, nos dois temas. */
    .destaque { display: grid; gap: .15rem; padding: 1.3rem; border-radius: 22px; color: #fff; background: radial-gradient(120% 140% at 100% 0%, #3a2e15 0%, #141414 55%, #0b0b0b 100%); box-shadow: 0 10px 28px #0000002e; margin-bottom: .9rem; }
    .destaque .rotulo { color: #d4a95a; font-size: .74rem; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; }
    .destaque .apoio { color: #ffffff99; }
    .grande { font-size: clamp(2.1rem, 11vw, 3.2rem); font-weight: 600; letter-spacing: -.02em; line-height: 1.15; }
    .sub { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); margin-top: 1rem; padding-top: 1rem; border-top: 1px solid #ffffff1f; }
    .sub > div { display: grid; gap: .15rem; align-content: start; }
    .sub > div + div { padding-left: 1rem; border-left: 1px solid #ffffff1f; }
    .sub strong { font-size: clamp(1rem, 5vw, 1.25rem); font-weight: 600; white-space: nowrap; }
    .sub strong.negativo { color: #ff8a80; }

    .aviso { display: flex; gap: .6rem; margin: 0 0 .9rem; padding: .75rem .9rem; border-radius: 12px; font-size: .85rem; background: color-mix(in srgb, var(--danger) 10%, var(--surface)); border: 1px solid color-mix(in srgb, var(--danger) 35%, transparent); }

    .secao { display: flex; align-items: baseline; gap: .5rem; margin: 1.2rem 0 .6rem; }
    .indicadores { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .7rem; margin-bottom: .9rem; }
    .indicador { display: grid; gap: .3rem; align-content: start; padding: .95rem; background: var(--surface); border: 1px solid var(--border); border-radius: var(--raio); box-shadow: var(--sombra); }
    .indicador .rotulo { display: flex; align-items: center; gap: .4rem; color: var(--muted); font-size: .82rem; }
    .indicador strong { font-size: clamp(1.1rem, 5.4vw, 1.6rem); font-weight: 600; overflow-wrap: anywhere; }
    .indicador strong.negativo { color: var(--danger); }
    .indicador.alerta { border-color: color-mix(in srgb, var(--danger) 45%, var(--border)); }
    .ponto { width: 8px; height: 8px; border-radius: 50%; }
    .ponto.ouro { background: var(--gold); }
    .ponto.vermelho { background: var(--danger); }

    .colunas { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0 .9rem; align-items: start; }
    @media (min-width: 1000px) { .colunas { grid-template-columns: repeat(2, minmax(0, 1fr)); } }

    .painel { background: var(--surface); border: 1px solid var(--border); border-radius: var(--raio); box-shadow: var(--sombra); padding: .4rem 1rem; margin-bottom: .9rem; }
    .painel > header { display: flex; justify-content: space-between; align-items: center; gap: .6rem; min-height: 52px; }
    .contador { min-width: 26px; padding: .1rem .5rem; text-align: center; border-radius: 999px; background: var(--surface-2); font-size: .8rem; font-weight: 600; }
    .vazio { margin: 0; padding: .9rem 0; border-top: 1px solid var(--border); }

    .linha-conta { display: flex; justify-content: space-between; align-items: center; gap: .7rem; padding: .75rem 0; border-top: 1px solid var(--border); }
    .quem { display: flex; align-items: center; gap: .7rem; flex: 1; min-width: 0; }
    .avatar { flex: none; display: grid; place-items: center; width: 40px; height: 40px; border-radius: 50%; background: color-mix(in srgb, var(--gold) 18%, var(--surface)); font-weight: 600; text-transform: uppercase; }
    .texto { display: grid; justify-items: start; gap: .15rem; min-width: 0; flex: 1; }
    .texto b { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; font-size: .94rem; }
    .lado { display: grid; justify-items: end; gap: .35rem; }
    .valor { font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .cobrar { display: inline-flex; align-items: center; min-height: 32px; padding: 0 .85rem; border-radius: 999px; background: #1f7a3d; color: #fff; font-size: .8rem; font-weight: 600; }

    .chip { display: inline-block; padding: .12rem .55rem; border-radius: 999px; font-size: .74rem; font-weight: 600; white-space: nowrap; }
    .chip.vermelho { background: color-mix(in srgb, var(--danger) 14%, var(--surface)); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--danger) 40%, transparent); }
    .chip.ouro { background: color-mix(in srgb, var(--gold) 14%, var(--surface)); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--gold) 40%, transparent); }
    .chips { display: flex; flex-wrap: wrap; gap: .3rem; }

    .produto { display: flex; align-items: center; gap: .8rem; padding: .7rem 0; border-top: 1px solid var(--border); }
    .produto img, .semfoto { flex: none; width: 48px; height: 60px; object-fit: cover; border-radius: 10px; background: var(--surface-2); }
    .seta { color: var(--muted); font-size: 1.4rem; }
    .limite { display: flex; align-items: center; gap: .4rem; font-size: .82rem; }
    .limite select { width: auto; min-height: 36px; padding: .2rem .6rem; }
  `,
})
export class Inicio implements OnInit {
  protected readonly admin = inject(AdminStore);
  protected readonly vendas = inject(VendaStore);

  private readonly hoje = hojeISO();
  protected readonly periodo = signal<Periodo>('mes');
  protected readonly limite = signal(1);
  protected readonly atualizando = signal(false);

  protected readonly numeros = computed(() => {
    const gestao = this.admin.gestao();
    return resultado(this.vendas.vendas(), intervalo(this.periodo(), this.hoje), (i) =>
      Math.round((gestao[i.produtoId]?.valorCompra ?? 0) * 100),
    );
  });
  /** Estoque atual valorizado (em centavos): quanto custou e quanto rende se vender tudo. */
  protected readonly patrimonio = computed(() => {
    const gestao = this.admin.gestao();
    const produtos = this.admin.produtos();
    let pecas = 0, compra = 0, venda = 0, semCusto = 0;
    for (const p of produtos) {
      const g = gestao[p.id];
      const qtd = Object.values(g?.estoques ?? {}).reduce((s, n) => s + Math.max(0, n), 0);
      const custo = Math.round((g?.valorCompra ?? 0) * 100);
      pecas += qtd;
      compra += custo * qtd;
      venda += Math.round(p.preco * 100) * qtd;
      if (qtd && !custo) semCusto++;
    }
    return { produtos: produtos.length, pecas, compra, venda, semCusto };
  });
  protected readonly contas = computed(() => carteira(this.vendas.vendas(), this.hoje));

  protected readonly estoqueBaixo = computed(() => {
    const gestao = this.admin.gestao();
    return this.admin
      .produtos()
      .filter((p) => p.ativo && gestao[p.id]?.estoques)
      .map((p) => ({
        id: p.id,
        nome: p.nome,
        foto: p.fotoUrl,
        tamanhos: Object.entries(gestao[p.id].estoques!)
          .filter(([, qtd]) => qtd <= this.limite())
          .map(([nome, qtd]) => ({ nome, qtd })),
      }))
      .filter((p) => p.tamanhos.length);
  });
  protected readonly semEstoqueInformado = computed(
    () => this.admin.produtos().filter((p) => p.ativo && !this.admin.gestao()[p.id]?.estoques).length,
  );

  ngOnInit(): void {
    this.admin.carregar();
    this.vendas.carregar();
  }

  /** Relê o banco, para ver o que foi lançado em outro aparelho. */
  protected async atualizar(): Promise<void> {
    this.atualizando.set(true);
    await Promise.all([this.admin.recarregar(), this.vendas.recarregar()]);
    this.atualizando.set(false);
  }

  protected cobrar(c: Cobranca): string {
    const data = c.parcela.vencimento.split('-').reverse().join('/');
    return linkWhats(
      c.venda.telefone,
      `Olá, ${c.venda.cliente}! Aqui é da ${LOJA_NOME}. A ${c.parcela.numero}ª parcela, de ${formatarBRL(c.falta / 100)}, ` +
        `venceu em ${data}. Pode nos confirmar o pagamento? Obrigado!`,
    );
  }
}
