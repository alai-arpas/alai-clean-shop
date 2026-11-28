import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  CheckoutLineItem,
  CheckoutUrls,
  CreateCheckoutSessionResult,
  PaymentGatewayPort,
} from '../../ports/payment-gateway.port';

@Injectable()
export class MockPaymentGatewayAdapter implements PaymentGatewayPort {
  private readonly logger = new Logger(MockPaymentGatewayAdapter.name);

  constructor(private readonly configService: ConfigService) {}

  createCheckoutSession(
    lines: CheckoutLineItem[],
    metadata: { orderId: string; paymentId: string },
    urls?: CheckoutUrls,
  ): Promise<CreateCheckoutSessionResult> {
    const sessionId = `mock_cs_${metadata.paymentId}`;
    const baseSuccessUrl =
      urls?.successUrl ??
      this.configService.get<string>('STRIPE_SUCCESS_URL') ??
      'http://localhost:3000/payments/success';

    const totalCents = lines.reduce(
      (sum, line) => sum + line.unitAmount.toCents() * line.quantity,
      0,
    );

    this.logger.log(
      `[MOCK STRIPE] Created checkout session ${sessionId} for order ${metadata.orderId} (${totalCents} cents)`,
    );

    return Promise.resolve({
      url: `${baseSuccessUrl}?session_id=${sessionId}`,
      sessionId,
    });
  }

  constructWebhookEvent(payload: Buffer, signature: string): unknown {
    this.logger.log(
      `[MOCK STRIPE] Bypassing webhook signature verification (received: ${signature || 'none'})`,
    );
    return JSON.parse(payload.toString('utf8')) as unknown;
  }
}
