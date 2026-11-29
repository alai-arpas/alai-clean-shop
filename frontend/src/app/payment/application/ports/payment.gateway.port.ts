import { InjectionToken } from '@angular/core';
import { NotificationEvent } from '../../domain/notification-event.entity';
import { Payment } from '../../domain/payment.entity';

export interface CheckoutSessionResult {
  readonly paymentId: string;
  readonly checkoutUrl: string;
}

export interface PaymentGatewayPort {
  createCheckoutSession(orderId: string): Promise<CheckoutSessionResult>;
  simulateStripeWebhook(paymentId: string): Promise<{ received: boolean }>;
  findAllPayments(): Promise<Payment[]>;
  findAllNotifications(): Promise<NotificationEvent[]>;
}

export const PAYMENT_GATEWAY_PORT = new InjectionToken<PaymentGatewayPort>(
  'PAYMENT_GATEWAY_PORT',
);
