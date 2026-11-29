import { DomainError } from '../../shared/domain/domain.error';

export type OrderStatusValue =
  | 'pending'
  | 'confirmed'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export class OrderStatus {
  private static readonly VALID_TRANSITIONS: Record<
    OrderStatusValue,
    OrderStatusValue[]
  > = {
    pending: ['confirmed', 'cancelled'],
    confirmed: ['shipped', 'cancelled'],
    shipped: ['delivered'],
    delivered: [],
    cancelled: [],
  };

  private constructor(private readonly value: OrderStatusValue) {}

  static pending(): OrderStatus {
    return new OrderStatus('pending');
  }

  static confirmed(): OrderStatus {
    return new OrderStatus('confirmed');
  }

  static shipped(): OrderStatus {
    return new OrderStatus('shipped');
  }

  static delivered(): OrderStatus {
    return new OrderStatus('delivered');
  }

  static cancelled(): OrderStatus {
    return new OrderStatus('cancelled');
  }

  static fromString(raw: string): OrderStatus {
    const normalized = raw.trim().toLowerCase() as OrderStatusValue;
    const valid: OrderStatusValue[] = [
      'pending',
      'confirmed',
      'shipped',
      'delivered',
      'cancelled',
    ];
    if (!valid.includes(normalized)) {
      throw new DomainError(`Stato ordine non valido: ${raw}`);
    }
    return new OrderStatus(normalized);
  }

  canConfirm(): boolean {
    return this.canTransitionTo('confirmed');
  }

  canShip(): boolean {
    return this.canTransitionTo('shipped');
  }

  canDeliver(): boolean {
    return this.canTransitionTo('delivered');
  }

  canCancel(): boolean {
    return this.canTransitionTo('cancelled');
  }

  confirm(): OrderStatus {
    return this.transitionTo('confirmed');
  }

  ship(): OrderStatus {
    return this.transitionTo('shipped');
  }

  deliver(): OrderStatus {
    return this.transitionTo('delivered');
  }

  cancel(): OrderStatus {
    return this.transitionTo('cancelled');
  }

  getValue(): OrderStatusValue {
    return this.value;
  }

  getLabel(): string {
    switch (this.value) {
      case 'pending':
        return 'In attesa';
      case 'confirmed':
        return 'Confermato';
      case 'shipped':
        return 'Spedito';
      case 'delivered':
        return 'Consegnato';
      case 'cancelled':
        return 'Annullato';
    }
  }

  equals(other: OrderStatus): boolean {
    return this.value === other.value;
  }

  private canTransitionTo(target: OrderStatusValue): boolean {
    return OrderStatus.VALID_TRANSITIONS[this.value].includes(target);
  }

  private transitionTo(target: OrderStatusValue): OrderStatus {
    if (!this.canTransitionTo(target)) {
      throw new DomainError(
        `Transizione stato non valida: impossibile passare da ${this.value} a ${target}`,
      );
    }
    return new OrderStatus(target);
  }
}
