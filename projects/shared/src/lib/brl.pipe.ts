import { Pipe, PipeTransform } from '@angular/core';

const fmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export const formatarBRL = (v: number) => fmt.format(v);

@Pipe({ name: 'brl' })
export class BrlPipe implements PipeTransform {
  transform(v: number): string {
    return fmt.format(v);
  }
}
