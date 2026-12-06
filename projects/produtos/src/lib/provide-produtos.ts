import { Provider } from '@angular/core';
import { FirestoreProductRepository } from './firestore-product.repository';
import { ProductRepository } from './product.repository';

export const provideProdutos = (): Provider[] => [
  { provide: ProductRepository, useClass: FirestoreProductRepository },
];
