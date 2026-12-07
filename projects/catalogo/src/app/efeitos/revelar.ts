import { afterNextRender, DestroyRef, Directive, ElementRef, inject } from '@angular/core';
import { reduzirMovimento } from './midia';

/** Scroll reveal: o elemento surge quando entra na tela (uma vez). */
@Directive({ selector: '[appRevelar]' })
export class Revelar {
  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destruir = inject(DestroyRef);
    // Sem suporte (ou com movimento reduzido) o conteúdo nunca é escondido.
    if (reduzirMovimento() || !('IntersectionObserver' in window)) return;
    el.classList.add('revelar');
    afterNextRender(() => {
      const obs = new IntersectionObserver(
        ([e]) => {
          if (!e.isIntersecting) return;
          el.classList.add('visivel');
          obs.disconnect();
        },
        { threshold: 0.08 },
      );
      obs.observe(el);
      destruir.onDestroy(() => obs.disconnect());
    });
  }
}
