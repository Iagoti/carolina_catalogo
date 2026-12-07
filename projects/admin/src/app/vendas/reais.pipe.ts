import { Pipe, PipeTransform } from '@angular/core';
import { formatarBRL } from 'shared';

/** Formata um valor em centavos. */
@Pipe({ name: 'reais' })
export class ReaisPipe implements PipeTransform {
  transform(centavos: number): string {
    return formatarBRL(centavos / 100);
  }
}
