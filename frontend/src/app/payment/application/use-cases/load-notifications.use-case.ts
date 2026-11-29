import { Injectable, inject } from '@angular/core';
import { NotificationEvent } from '../../domain/notification-event.entity';
import { PAYMENT_GATEWAY_PORT } from '../ports/payment.gateway.port';

@Injectable({ providedIn: 'root' })
export class LoadNotificationsUseCase {
  private readonly gateway = inject(PAYMENT_GATEWAY_PORT);

  execute(): Promise<NotificationEvent[]> {
    return this.gateway.findAllNotifications();
  }
}
