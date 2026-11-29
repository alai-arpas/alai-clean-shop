import { Injectable, inject } from '@angular/core';
import { DomainError } from '../../../shared/domain/domain.error';
import { PAYMENT_GATEWAY_PORT } from '../ports/payment.gateway.port';

@Injectable({ providedIn: 'root' })
export class SimulateWebhookUseCase {
  private readonly gateway = inject(PAYMENT_GATEWAY_PORT);

  execute(paymentId: string): Promise<{ received: boolean }> {
    if (!paymentId.trim()) {
      throw new DomainError('Payment ID obbligatorio per simulare il webhook Stripe');
    }
    return this.gateway.simulateStripeWebhook(paymentId.trim());
  }
}
