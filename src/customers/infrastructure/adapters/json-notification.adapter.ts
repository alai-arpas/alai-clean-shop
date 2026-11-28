import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  Notification,
  NotificationPort,
} from '../../application/ports/notification.port';
import {
  CUSTOMER_REPOSITORY,
  CustomerRepositoryPort,
} from '../../application/ports/customer.repository.port';
import { CustomerId } from '../../domain/value-objects/customer-id.vo';
import { JsonFileStore } from '../../../shared/infrastructure/database/json/json-file.store';

interface NotificationJsonRecord {
  recipientId: string;
  recipientEmail: string;
  subject: string;
  message: string;
  sentAt: string;
}

@Injectable()
export class JsonNotificationAdapter implements NotificationPort {
  private readonly logger = new Logger(JsonNotificationAdapter.name);
  private readonly store: JsonFileStore<NotificationJsonRecord>;

  constructor(
    @Inject(CUSTOMER_REPOSITORY)
    private readonly customerRepository: CustomerRepositoryPort,
    configService?: ConfigService,
  ) {
    this.store = new JsonFileStore<NotificationJsonRecord>(
      'notifications.json',
      configService?.get<string>('JSON_DATA_DIR'),
    );
  }

  async sendNotification(notification: Notification): Promise<void> {
    const customer = await this.customerRepository.findById(
      new CustomerId(notification.recipientId),
    );

    const recipientEmail =
      customer?.getEmail().getValue() ??
      `${notification.recipientId}@mock.local`;

    const record: NotificationJsonRecord = {
      recipientId: notification.recipientId,
      recipientEmail,
      subject: notification.subject,
      message: notification.message,
      sentAt: new Date().toISOString(),
    };

    await this.store.update((records) => [...records, record]);

    this.logger.log(
      `[MOCK EMAIL] To: ${recipientEmail} | Subject: ${notification.subject} | ${notification.message}`,
    );
  }
}
