import { Injectable, inject } from '@angular/core';
import { Payment } from '../../domain/payment.entity';
import { PAYMENT_GATEWAY_PORT } from '../ports/payment.gateway.port';

@Injectable({ providedIn: 'root' })
export class LoadPaymentsUseCase {
  private readonly gateway = inject(PAYMENT_GATEWAY_PORT);

  execute(): Promise<Payment[]> {
    return this.gateway.findAllPayments();
  }
}
