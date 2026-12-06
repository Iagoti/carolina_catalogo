import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class CartUi {
  readonly aberto = signal(false);
}
