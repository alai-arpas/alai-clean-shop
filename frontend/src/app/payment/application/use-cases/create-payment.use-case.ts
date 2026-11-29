import { Injectable, inject } from '@angular/core';
import { DomainError } from '../../../shared/domain/domain.error';
import { CheckoutSessionResult, PAYMENT_GATEWAY_PORT } from '../ports/payment.gateway.port';

@Injectable({ providedIn: 'root' })
export class CreatePaymentUseCase {
  private readonly gateway = inject(PAYMENT_GATEWAY_PORT);

  execute(orderId: string): Promise<CheckoutSessionResult> {
    if (!orderId.trim()) {
      throw new DomainError('Order ID obbligatorio per avviare il pagamento');
    }
    return this.gateway.createCheckoutSession(orderId.trim());
  }
}
