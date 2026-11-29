import { Injectable, inject } from '@angular/core';
import { Customer } from '../../domain/customer.entity';
import { CUSTOMER_GATEWAY_PORT } from '../ports/customer.gateway.port';

@Injectable({ providedIn: 'root' })
export class LoadCustomersUseCase {
  private readonly gateway = inject(CUSTOMER_GATEWAY_PORT);

  execute(): Promise<Customer[]> {
    return this.gateway.findAll();
  }
}
