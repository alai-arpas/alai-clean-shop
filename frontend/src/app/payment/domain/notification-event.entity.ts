export interface NotificationEventProps {
  readonly id: string;
  readonly recipientId: string;
  readonly recipientEmail: string;
  readonly subject: string;
  readonly message: string;
  readonly sentAt: Date;
}

export class NotificationEvent {
  private constructor(private readonly props: NotificationEventProps) {}

  static reconstitute(props: NotificationEventProps): NotificationEvent {
    return new NotificationEvent(props);
  }

  get id(): string {
    return this.props.id;
  }

  get recipientId(): string {
    return this.props.recipientId;
  }

  get recipientEmail(): string {
    return this.props.recipientEmail;
  }

  get subject(): string {
    return this.props.subject;
  }

  get message(): string {
    return this.props.message;
  }

  get sentAt(): Date {
    return this.props.sentAt;
  }

  getEventKind(): string {
    const lower = this.props.subject.toLowerCase();
    if (lower.includes('ready to ship') || lower.includes('confirmed')) return 'OrderConfirmedEvent';
    if (lower.includes('order confirmation') || lower.includes('placed')) return 'OrderPlacedEvent';
    if (lower.includes('welcome')) return 'CustomerRegisteredEvent';
    if (lower.includes('shipped')) return 'OrderShippedEvent';
    if (lower.includes('delivered')) return 'OrderDeliveredEvent';
    if (lower.includes('cancelled')) return 'OrderCancelledEvent';
    if (lower.includes('payment')) return 'PaymentEvent';
    return 'DomainNotification';
  }
}
