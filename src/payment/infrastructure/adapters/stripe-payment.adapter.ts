import { Injectable, Logger } from '@nestjs/common';
import {
  CheckoutLineItem,
  CheckoutUrls,
  CreateCheckoutSessionResult,
  PaymentGatewayPort,
} from '../../ports/payment-gateway.port';
import Stripe from 'stripe';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class StripePaymentAdapter implements PaymentGatewayPort {
  private readonly stripe: Stripe | null;
  private readonly logger = new Logger(StripePaymentAdapter.name);

  constructor(private readonly configService: ConfigService) {
    const secretKey = this.configService.get<string>('STRIPE_SECRET_KEY');
    if (secretKey) {
      this.stripe = new Stripe(secretKey);
    } else {
      this.stripe = null;
      this.logger.warn(
        'STRIPE_SECRET_KEY not set — StripePaymentAdapter running in mock mode',
      );
    }
  }

  async createCheckoutSession(
    lines: CheckoutLineItem[],
    metadata: { orderId: string; paymentId: string },
    urls?: CheckoutUrls,
  ): Promise<CreateCheckoutSessionResult> {
    if (!this.stripe) {
      const sessionId = `mock_cs_${metadata.paymentId}`;
      const successUrl =
        urls?.successUrl ||
        this.configService.get<string>('STRIPE_SUCCESS_URL') ||
        'http://localhost:3000/payments/success';
      return {
        url: `${successUrl}?session_id=${sessionId}`,
        sessionId,
      };
    }

    const session = await this.stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: lines.map((line) => ({
        quantity: line.quantity,
        price_data: {
          currency: line.unitAmount.getCurrency().toLowerCase(),
          unit_amount: line.unitAmount.toCents(),
          product_data: { name: line.name },
        },
      })),
      success_url:
        urls?.successUrl || this.configService.getOrThrow('STRIPE_SUCCESS_URL'),
      cancel_url: urls?.cancelUrl,
      metadata: {
        orderId: metadata.orderId,
        paymentId: metadata.paymentId,
      },
    });

    return {
      url: session.url!,
      sessionId: session.id,
    };
  }

  constructWebhookEvent(payload: Buffer, signature: string): Stripe.Event {
    if (!this.stripe) {
      return JSON.parse(payload.toString('utf8')) as Stripe.Event;
    }

    return this.stripe.webhooks.constructEvent(
      payload,
      signature,
      this.configService.getOrThrow('STRIPE_WEBHOOK_SECRET'),
    );
  }
}
