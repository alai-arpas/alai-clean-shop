import { Injectable, inject } from '@angular/core';
import { Product } from '../../domain/product.entity';
import { PRODUCT_GATEWAY_PORT, ProductQueryFilter } from '../ports/product.gateway.port';

@Injectable({ providedIn: 'root' })
export class LoadProductsUseCase {
  private readonly gateway = inject(PRODUCT_GATEWAY_PORT);

  execute(filter?: ProductQueryFilter): Promise<Product[]> {
    return this.gateway.findAll(filter);
  }
}
