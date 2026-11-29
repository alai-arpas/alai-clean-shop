import { Money } from '../../shared/domain/money.vo';
import { UniqueId } from '../../shared/domain/unique-id.vo';

export type PaymentStatus = 'pending' | 'processing' | 'succeeded' | 'failed' | 'refunded';

export interface PaymentProps {
  readonly id: UniqueId;
  readonly orderId: string;
  readonly amount: Money;
  readonly status: PaymentStatus;
  readonly providerPaymentId: string | null;
  readonly failureReason: string | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export class Payment {
  private constructor(private readonly props: PaymentProps) {}

  static reconstitute(props: PaymentProps): Payment {
    return new Payment(props);
  }

  get id(): string {
    return this.props.id.getValue();
  }

  get orderId(): string {
    return this.props.orderId;
  }

  get amount(): Money {
    return this.props.amount;
  }

  get status(): PaymentStatus {
    return this.props.status;
  }

  get providerPaymentId(): string | null {
    return this.props.providerPaymentId;
  }

  get failureReason(): string | null {
    return this.props.failureReason;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get updatedAt(): Date {
    return this.props.updatedAt;
  }

  canSimulateWebhook(): boolean {
    return this.props.status === 'pending' || this.props.status === 'processing';
  }

  getStatusLabel(): string {
    switch (this.props.status) {
      case 'pending':
        return 'In attesa';
      case 'processing':
        return 'In elaborazione';
      case 'succeeded':
        return 'Completato';
      case 'failed':
        return 'Fallito';
      case 'refunded':
        return 'Rimborsato';
    }
  }
}
