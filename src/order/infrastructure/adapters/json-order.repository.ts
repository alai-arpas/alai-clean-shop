import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OrderRepositoryPort } from '../../application/ports/order.repository.port';
import { Order } from '../../domain/entities/order.entity';
import { OrderItem } from '../../domain/entities/order-item.entity';
import { OrderId } from '../../domain/value-objects/order-id.vo';
import { OrderStatus } from '../../domain/value-objects/order-status.vo';
import { ShippingAddress } from '../../domain/value-objects/shipping-address.vo';
import { Money } from '../../../shared/domain/value-objects/money.vo';
import { UniqueId } from '../../../shared/domain/value-objects/unique-id.vo';
import { JsonFileStore } from '../../../shared/infrastructure/database/json/json-file.store';

interface OrderItemJsonRecord {
  id: string;
  productId: string;
  productName: string;
  unitPriceAmount: number;
  unitPriceCurrency: string;
  quantity: number;
  discountAmount: number | null;
  discountCurrency: string | null;
}

interface OrderJsonRecord {
  id: string;
  customerId: string;
  status: string;
  totalAmount: number;
  totalCurrency: string;
  shippingAddress: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
  trackingNumber: string | null;
  notes: string | null;
  items: OrderItemJsonRecord[];
  createdAt: string;
  updatedAt: string;
}

@Injectable()
export class JsonOrderRepository implements OrderRepositoryPort {
  private readonly store: JsonFileStore<OrderJsonRecord>;

  constructor(configService?: ConfigService) {
    this.store = new JsonFileStore<OrderJsonRecord>(
      'orders.json',
      configService?.get<string>('JSON_DATA_DIR'),
    );
  }

  async save(order: Order): Promise<void> {
    const record = JsonOrderRepository.toPersistence(order);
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

  async findById(id: OrderId): Promise<Order | null> {
    const records = await this.store.readAll();
    const found = records.find((r) => r.id === id.getValue());
    return found ? JsonOrderRepository.toDomain(found) : null;
  }

  async findByCustomerId(customerId: string): Promise<Order[]> {
    const records = await this.store.readAll();
    return records
      .filter((r) => r.customerId === customerId)
      .map((record) => JsonOrderRepository.toDomain(record));
  }

  async findAll(): Promise<Order[]> {
    const records = await this.store.readAll();
    return records.map((record) => JsonOrderRepository.toDomain(record));
  }

  async delete(id: OrderId): Promise<void> {
    await this.store.update((records) =>
      records.filter((r) => r.id !== id.getValue()),
    );
  }

  private static toPersistence(order: Order): OrderJsonRecord {
    const total = order.getTotal();

    return {
      id: order.id.getValue(),
      customerId: order.customerId,
      status: order.status.getValue(),
      totalAmount: total.toCents(),
      totalCurrency: total.getCurrency(),
      shippingAddress: {
        street: order.shippingAddress.street,
        city: order.shippingAddress.city,
        state: order.shippingAddress.state,
        zipCode: order.shippingAddress.zipCode,
        country: order.shippingAddress.country,
      },
      trackingNumber: order.trackingNumber,
      notes: order.notes,
      items: order.items.map((item) => ({
        id: item.getId().getValue(),
        productId: item.productId,
        productName: item.productName,
        unitPriceAmount: item.unitPrice.toCents(),
        unitPriceCurrency: item.unitPrice.getCurrency(),
        quantity: item.quantity,
        discountAmount: item.discount?.toCents() ?? null,
        discountCurrency: item.discount?.getCurrency() ?? null,
      })),
      createdAt: order.createdAt.toISOString(),
      updatedAt: order.updatedAt.toISOString(),
    };
  }

  private static toDomain(record: OrderJsonRecord): Order {
    const items = record.items.map((item) =>
      OrderItem.reconstitute({
        id: new UniqueId(item.id),
        productId: item.productId,
        productName: item.productName,
        unitPrice: Money.create(
          item.unitPriceAmount / 100,
          item.unitPriceCurrency,
        ),
        quantity: item.quantity,
        discount:
          item.discountAmount !== null && item.discountCurrency !== null
            ? Money.create(item.discountAmount / 100, item.discountCurrency)
            : null,
      }),
    );

    return Order.reconstitute({
      id: new OrderId(record.id),
      customerId: record.customerId,
      status: OrderStatus.fromString(record.status),
      items,
      shippingAddress: ShippingAddress.create(record.shippingAddress),
      trackingNumber: record.trackingNumber,
      notes: record.notes,
      createdAt: new Date(record.createdAt),
      updatedAt: new Date(record.updatedAt),
    });
  }
}
