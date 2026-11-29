import { DomainError } from '../../shared/domain/domain.error';
import { UniqueId } from '../../shared/domain/unique-id.vo';
import { Email } from './email.vo';

export interface CustomerProps {
  readonly id: UniqueId;
  readonly email: Email;
  readonly firstName: string;
  readonly lastName: string;
  readonly phone: string | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export class Customer {
  private constructor(private readonly props: CustomerProps) {}

  static reconstitute(props: CustomerProps): Customer {
    if (!props.firstName.trim() || !props.lastName.trim()) {
      throw new DomainError('Nome e cognome del cliente sono obbligatori');
    }
    return new Customer(props);
  }

  get id(): string {
    return this.props.id.getValue();
  }

  get email(): string {
    return this.props.email.getValue();
  }

  get firstName(): string {
    return this.props.firstName;
  }

  get lastName(): string {
    return this.props.lastName;
  }

  get fullName(): string {
    return `${this.props.firstName} ${this.props.lastName}`.trim();
  }

  get initials(): string {
    return `${this.props.firstName[0] ?? ''}${this.props.lastName[0] ?? ''}`.toUpperCase();
  }

  get phone(): string | null {
    return this.props.phone;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get updatedAt(): Date {
    return this.props.updatedAt;
  }
}
