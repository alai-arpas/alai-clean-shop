import { Injectable, inject } from '@angular/core';
import { Order } from '../../domain/order.entity';
import { ORDER_GATEWAY_PORT } from '../ports/order.gateway.port';

@Injectable({ providedIn: 'root' })
export class LoadOrdersUseCase {
  private readonly gateway = inject(ORDER_GATEWAY_PORT);

  execute(customerId?: string): Promise<Order[]> {
    return this.gateway.findAll(customerId);
  }
}
