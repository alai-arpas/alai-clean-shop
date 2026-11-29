import { DomainError } from '../../shared/domain/domain.error';
import { Money } from '../../shared/domain/money.vo';

export interface OrderItemProps {
  readonly id?: string;
  readonly productId: string;
  readonly productName: string;
  readonly unitPrice: Money;
  readonly quantity: number;
  readonly discount: Money;
}

export class OrderItem {
  private constructor(private readonly props: OrderItemProps) {}

  static create(props: OrderItemProps): OrderItem {
    if (!props.productId.trim()) {
      throw new DomainError('Product ID mancante nella riga ordine');
    }
    if (!Number.isInteger(props.quantity) || props.quantity < 1) {
      throw new DomainError('La quantità deve essere almeno 1');
    }
    const gross = props.unitPrice.multiply(props.quantity);
    if (props.discount.getAmountInCents() > gross.getAmountInCents()) {
      throw new DomainError('Lo sconto non può superare il subtotale della riga');
    }
    return new OrderItem(props);
  }

  get id(): string {
    return this.props.id ?? this.props.productId;
  }

  get productId(): string {
    return this.props.productId;
  }

  get productName(): string {
    return this.props.productName;
  }

  get unitPrice(): Money {
    return this.props.unitPrice;
  }

  get quantity(): number {
    return this.props.quantity;
  }

  get discount(): Money {
    return this.props.discount;
  }

  get subtotal(): Money {
    return this.props.unitPrice.multiply(this.props.quantity);
  }

  get total(): Money {
    return this.subtotal.subtract(this.props.discount);
  }
}
