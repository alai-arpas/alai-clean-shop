import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Money } from '../../shared/domain/money.vo';
import { UniqueId } from '../../shared/domain/unique-id.vo';
import {
  CheckoutSessionResult,
  PaymentGatewayPort,
} from '../application/ports/payment.gateway.port';
import { NotificationEvent } from '../domain/notification-event.entity';
import { Payment, PaymentStatus } from '../domain/payment.entity';

interface PaymentJsonDto {
  id: string;
  orderId: string;
  amount: number; // Stored in cents in backend JSON persistence
  currency: string;
  status: PaymentStatus;
  providerPaymentId: string | null;
  failureReason: string | null;
  createdAt: string;
  updatedAt: string;
}

interface NotificationJsonDto {
  recipientId: string;
  recipientEmail: string;
  subject: string;
  message: string;
  sentAt: string;
}

@Injectable({ providedIn: 'root' })
export class HttpPaymentAdapter implements PaymentGatewayPort {
  private readonly http = inject(HttpClient);

  async createCheckoutSession(orderId: string): Promise<CheckoutSessionResult> {
    return firstValueFrom(
      this.http.post<CheckoutSessionResult>('/payments', {
        orderId,
        successUrl: `${window.location.origin}/manage/orders?payment=success`,
        cancelUrl: `${window.location.origin}/manage/orders?payment=cancel`,
      }),
    );
  }

  async simulateStripeWebhook(paymentId: string): Promise<{ received: boolean }> {
    const headers = new HttpHeaders({
      'stripe-signature': 'mock_sig_angular_ddd',
    });
    return firstValueFrom(
      this.http.post<{ received: boolean }>(
        '/payments/webhook',
        {
          type: 'checkout.session.completed',
          data: {
            object: {
              metadata: { paymentId },
              payment_intent: `pi_mock_${paymentId.slice(0, 8)}`,
            },
          },
        },
        { headers },
      ),
    );
  }

  async findAllPayments(): Promise<Payment[]> {
    const dtos = await firstValueFrom(
      this.http.get<PaymentJsonDto[]>('/playground/payments'),
    );
    return dtos
      .map((dto) =>
        Payment.reconstitute({
          id: UniqueId.create(dto.id),
          orderId: dto.orderId,
          amount: Money.fromCents(dto.amount, dto.currency || 'EUR'),
          status: dto.status.toLowerCase() as PaymentStatus,
          providerPaymentId: dto.providerPaymentId ?? null,
          failureReason: dto.failureReason ?? null,
          createdAt: new Date(dto.createdAt),
          updatedAt: new Date(dto.updatedAt),
        }),
      )
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async findAllNotifications(): Promise<NotificationEvent[]> {
    const dtos = await firstValueFrom(
      this.http.get<NotificationJsonDto[]>('/playground/notifications'),
    );
    return dtos
      .map((dto, index) =>
        NotificationEvent.reconstitute({
          id: `${dto.sentAt}-${index}`,
          recipientId: dto.recipientId,
          recipientEmail: dto.recipientEmail,
          subject: dto.subject,
          message: dto.message,
          sentAt: new Date(dto.sentAt),
        }),
      )
      .sort((a, b) => b.sentAt.getTime() - a.sentAt.getTime());
  }
}
