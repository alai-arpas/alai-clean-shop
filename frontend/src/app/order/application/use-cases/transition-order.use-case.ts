import { Injectable, inject } from '@angular/core';
import { DomainError } from '../../../shared/domain/domain.error';
import { Order } from '../../domain/order.entity';
import { ORDER_GATEWAY_PORT, OrderTransitionAction } from '../ports/order.gateway.port';

@Injectable({ providedIn: 'root' })
export class TransitionOrderUseCase {
  private readonly gateway = inject(ORDER_GATEWAY_PORT);

  execute(
    order: Order,
    action: OrderTransitionAction,
    bypassClientFsm = false,
  ): Promise<void> {
    if (!bypassClientFsm) {
      switch (action.type) {
        case 'confirm':
          order.status.confirm();
          break;
        case 'ship':
          order.status.ship();
          break;
        case 'deliver':
          order.status.deliver();
          break;
        case 'cancel':
          order.status.cancel();
          break;
      }
    }

    switch (action.type) {
      case 'confirm':
        return this.gateway.confirmOrder(order.id);
      case 'ship': {
        const tracking = action.trackingNumber.trim();
        if (!tracking) {
          throw new DomainError('Inserisci un codice di tracciamento per spedire l’ordine');
        }
        return this.gateway.shipOrder(order.id, tracking);
      }
      case 'deliver':
        return this.gateway.deliverOrder(order.id);
      case 'cancel':
        return this.gateway.cancelOrder(order.id, action.reason?.trim() || undefined);
    }
  }
}
