import { Injectable, inject } from '@angular/core';
import { CUSTOMER_GATEWAY_PORT } from '../ports/customer.gateway.port';

@Injectable({ providedIn: 'root' })
export class DeleteCustomerUseCase {
  private readonly gateway = inject(CUSTOMER_GATEWAY_PORT);

  execute(id: string): Promise<void> {
    return this.gateway.delete(id);
  }
}
