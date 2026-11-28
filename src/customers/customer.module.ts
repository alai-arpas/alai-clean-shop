import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  CUSTOMER_REPOSITORY,
  CustomerRepositoryPort,
} from './application/ports/customer.repository.port';
import { DrizzleCustomerRepository } from './infrastructure/adapters/drizzle-customer.repository';
import { JsonCustomerRepository } from './infrastructure/adapters/json-customer.repository';
import { CommandHandlers } from './application/use-cases';
import { CustomerController } from './presentation/customer.controller';
import { QueryHandlers } from './application/queries/handlers';
import { NOTIFICATION_SERVICE } from './application/ports/notification.port';
import { EventHandlers } from './application/events';
import { NodemailerEmailAdapter } from './infrastructure/adapters/nodemailer-notification.adapter';
import { JsonNotificationAdapter } from './infrastructure/adapters/json-notification.adapter';

@Module({
  controllers: [CustomerController],
  providers: [
    ...CommandHandlers,
    ...EventHandlers,
    ...QueryHandlers,
    DrizzleCustomerRepository,
    JsonCustomerRepository,
    {
      provide: CUSTOMER_REPOSITORY,
      useFactory: (
        configService: ConfigService,
        drizzleRepo: DrizzleCustomerRepository,
        jsonRepo: JsonCustomerRepository,
      ) => {
        const usePostgres =
          configService.get<string>('DATABASE') !== 'json' &&
          Boolean(configService.get<string>('POSTGRES_DATABASE_URL'));
        return usePostgres ? drizzleRepo : jsonRepo;
      },
      inject: [
        ConfigService,
        DrizzleCustomerRepository,
        JsonCustomerRepository,
      ],
    },
    {
      provide: NOTIFICATION_SERVICE,
      useFactory: (
        configService: ConfigService,
        customerRepository: CustomerRepositoryPort,
      ) => {
        if (configService.get<string>('SMTP_HOST')) {
          return new NodemailerEmailAdapter(configService, customerRepository);
        }
        return new JsonNotificationAdapter(customerRepository, configService);
      },
      inject: [ConfigService, CUSTOMER_REPOSITORY],
    },
  ],
  exports: [CUSTOMER_REPOSITORY, NOTIFICATION_SERVICE],
})
export class CustomerModule {}
