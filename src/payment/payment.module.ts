import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PAYMENT_REPOSITORY } from './application/ports/payment.repository.port';
import { DrizzlePaymentRepository } from './infrastructure/adapters/drizzle-payment.repository';
import { JsonPaymentRepository } from './infrastructure/adapters/json-payment.repository';
import { PAYMENT_GATEWAY } from './ports/payment-gateway.port';
import { StripePaymentAdapter } from './infrastructure/adapters/stripe-payment.adapter';
import { MockPaymentGatewayAdapter } from './infrastructure/adapters/mock-payment-gateway.adapter';
import { ORDER_PRICING } from './application/ports/order-pricing.port';
import { OrderPricingAdapter } from './infrastructure/adapters/order-pricing.adapter';
import { OrderModule } from '../order/order.module';
import { PaymentController } from './presentation/payment.controller';
import { CommandHandlers } from './application/use-cases';

@Module({
  imports: [OrderModule],
  controllers: [PaymentController],
  providers: [
    ...CommandHandlers,
    DrizzlePaymentRepository,
    JsonPaymentRepository,
    MockPaymentGatewayAdapter,
    {
      provide: PAYMENT_REPOSITORY,
      useFactory: (
        configService: ConfigService,
        drizzleRepo: DrizzlePaymentRepository,
        jsonRepo: JsonPaymentRepository,
      ) => {
        const usePostgres =
          configService.get<string>('DATABASE') !== 'json' &&
          Boolean(configService.get<string>('POSTGRES_DATABASE_URL'));
        return usePostgres ? drizzleRepo : jsonRepo;
      },
      inject: [ConfigService, DrizzlePaymentRepository, JsonPaymentRepository],
    },
    {
      provide: PAYMENT_GATEWAY,
      useFactory: (
        configService: ConfigService,
        mockGateway: MockPaymentGatewayAdapter,
      ) => {
        if (configService.get<string>('STRIPE_SECRET_KEY')) {
          return new StripePaymentAdapter(configService);
        }
        return mockGateway;
      },
      inject: [ConfigService, MockPaymentGatewayAdapter],
    },
    {
      provide: ORDER_PRICING,
      useClass: OrderPricingAdapter,
    },
  ],
})
export class PaymentModule {}
