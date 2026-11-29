import { Injectable, inject } from '@angular/core';
import { PRODUCT_GATEWAY_PORT } from '../ports/product.gateway.port';

@Injectable({ providedIn: 'root' })
export class DeleteProductUseCase {
  private readonly gateway = inject(PRODUCT_GATEWAY_PORT);

  execute(id: string): Promise<void> {
    return this.gateway.delete(id);
  }
}
