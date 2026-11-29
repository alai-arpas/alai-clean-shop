import { Money } from '../../shared/domain/money.vo';
import { UniqueId } from '../../shared/domain/unique-id.vo';
import { OrderItem } from './order-item.entity';
import { OrderStatus } from './order-status.vo';
import { ShippingAddress } from './shipping-address.vo';

export interface OrderProps {
  readonly id: UniqueId;
  readonly customerId: string;
  readonly status: OrderStatus;
  readonly items: OrderItem[];
  readonly total: Money;
  readonly trackingNumber: string | null;
  readonly notes: string | null;
  readonly shippingAddress: ShippingAddress;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export class Order {
  private constructor(private readonly props: OrderProps) {}

  static reconstitute(props: OrderProps): Order {
    return new Order(props);
  }

  get id(): string {
    return this.props.id.getValue();
  }

  get shortId(): string {
    return this.id.slice(0, 8).toUpperCase();
  }

  get customerId(): string {
    return this.props.customerId;
  }

  get status(): OrderStatus {
    return this.props.status;
  }

  get items(): readonly OrderItem[] {
    return this.props.items;
  }

  get total(): Money {
    return this.props.total;
  }

  get itemCount(): number {
    return this.props.items.reduce((sum, item) => sum + item.quantity, 0);
  }

  get trackingNumber(): string | null {
    return this.props.trackingNumber;
  }

  get notes(): string | null {
    return this.props.notes;
  }

  get shippingAddress(): ShippingAddress {
    return this.props.shippingAddress;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get updatedAt(): Date {
    return this.props.updatedAt;
  }
}
