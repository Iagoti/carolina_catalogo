import { ChangeDetectionStrategy, Component } from '@angular/core';

let proximo = 0;

/** Selo "explosão" de promoção. A largura é definida por quem usa. */
@Component({
  selector: 'car-selo-promo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 200 160" role="img" aria-label="Promoção">
      <defs>
        <linearGradient [attr.id]="id" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#ff8a00" />
          <stop offset=".55" stop-color="#ff3d00" />
          <stop offset="1" stop-color="#d50000" />
        </linearGradient>
      </defs>
      <polygon points="98,10 115,29 139,10 143,38 169,26 164,54 193,55 174,75 189,91 170,96 177,110 155,115 154,136 130,128 122,144 100,132 85,155 70,128 38,139 45,115 25,112 30,96 11,91 26,75 13,62 36,54 32,34 57,38 60,9 85,29" [attr.fill]="'url(#' + id + ')'" stroke="#fff" stroke-width="3" stroke-linejoin="round" />
      <g stroke="#ffd54f" stroke-width="2" stroke-linecap="round" opacity=".75">
        <path d="M100 52V36M72 58 60 46M128 58l12-12M100 108v16M72 102l-12 12M128 102l12 12" />
      </g>
      <g fill="#fff">
        <circle cx="48" cy="58" r="2.5" /><circle cx="156" cy="102" r="3" /><circle cx="140" cy="46" r="2" />
        <circle cx="62" cy="108" r="2" /><circle cx="118" cy="114" r="1.8" /><circle cx="84" cy="44" r="1.8" />
      </g>
      <g transform="rotate(-7 100 80)">
        <text x="100" y="91" text-anchor="middle" textLength="140" lengthAdjust="spacingAndGlyphs"
              fill="#fff" stroke="#a30000" stroke-width="4" stroke-linejoin="round" paint-order="stroke"
              font-family="Inter, system-ui, sans-serif" font-size="30" font-weight="900" font-style="italic">PROMOÇÃO</text>
      </g>
    </svg>
  `,
  styles: `
    :host { display: block; pointer-events: none; }
    svg { display: block; width: 100%; height: auto; filter: drop-shadow(0 3px 5px #0005); }
  `,
})
export class SeloPromo {
  /** Cada selo tem seu gradiente: ids repetidos somem quando o primeiro está oculto. */
  protected readonly id = `selo-promo-${proximo++}`;
}
