import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PaymentRepository } from '../../application/ports/payment.repository.port';
import { Payment } from '../../domain/entities/payment.entity';
import { PaymentId } from '../../domain/value-objects/payment-id.vo';
import { PaymentStatus } from '../../domain/value-objects/payment-status.vo';
import { UniqueId } from '../../../shared/domain/value-objects/unique-id.vo';
import { Money } from '../../../shared/domain/value-objects/money.vo';
import { JsonFileStore } from '../../../shared/infrastructure/database/json/json-file.store';

interface PaymentJsonRecord {
  id: string;
  orderId: string;
  amount: number;
  currency: string;
  status: string;
  gatewayTransactionId: string | null;
  createdAt: string;
  updatedAt: string;
}

@Injectable()
export class JsonPaymentRepository implements PaymentRepository {
  private readonly store: JsonFileStore<PaymentJsonRecord>;

  constructor(configService?: ConfigService) {
    this.store = new JsonFileStore<PaymentJsonRecord>(
      'payments.json',
      configService?.get<string>('JSON_DATA_DIR'),
    );
  }

  async save(payment: Payment): Promise<void> {
    const record = JsonPaymentRepository.toPersistence(payment);
    await this.store.update((records) => {
      const idx = records.findIndex((r) => r.id === record.id);
      if (idx >= 0) {
        const updated = [...records];
        updated[idx] = record;
        return updated;
      }
      return [...records, record];
    });
  }

  async findById(id: PaymentId): Promise<Payment | null> {
    const records = await this.store.readAll();
    const found = records.find((r) => r.id === id.getValue());
    return found ? JsonPaymentRepository.toDomain(found) : null;
  }

  async findByOrderId(orderId: UniqueId): Promise<Payment | null> {
    const records = await this.store.readAll();
    const found = records.find((r) => r.orderId === orderId.getValue());
    return found ? JsonPaymentRepository.toDomain(found) : null;
  }

  private static toPersistence(payment: Payment): PaymentJsonRecord {
    return {
      id: payment.id.getValue(),
      orderId: payment.orderId,
      amount: payment.amount.toCents(),
      currency: payment.amount.getCurrency(),
      status: payment.status.getValue(),
      gatewayTransactionId: payment.gatewayTransactionId,
      createdAt: payment.createdAt.toISOString(),
      updatedAt: payment.updatedAt.toISOString(),
    };
  }

  private static toDomain(record: PaymentJsonRecord): Payment {
    return Payment.reconstitute({
      id: new PaymentId(record.id),
      orderId: record.orderId,
      amount: Money.create(record.amount / 100, record.currency),
      status: PaymentStatus.fromString(record.status),
      gatewayTransactionId: record.gatewayTransactionId,
      createdAt: new Date(record.createdAt),
      updatedAt: new Date(record.updatedAt),
    });
  }
}
