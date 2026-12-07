import { Directive, ElementRef, inject } from '@angular/core';
import { reduzirMovimento, temMouse } from './midia';

/** Spotlight que segue o cursor + inclinação 3D. O visual está em styles.scss (.efeito-card). */
@Directive({
  selector: '[appCardEfeito]',
  host: {
    class: 'efeito-card',
    '(pointermove)': 'mover($event)',
    '(pointerleave)': 'sair()',
  },
})
export class CardEfeito {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly ativo = temMouse() && !reduzirMovimento();

  protected mover(e: PointerEvent): void {
    if (!this.ativo || e.pointerType !== 'mouse') return;
    const r = this.el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    const s = this.el.style;
    s.setProperty('--mx', `${x * 100}%`);
    s.setProperty('--my', `${y * 100}%`);
    s.setProperty('--rx', `${(0.5 - y) * 8}deg`);
    s.setProperty('--ry', `${(x - 0.5) * 8}deg`);
  }

  protected sair(): void {
    this.el.style.setProperty('--rx', '0deg');
    this.el.style.setProperty('--ry', '0deg');
  }
}
