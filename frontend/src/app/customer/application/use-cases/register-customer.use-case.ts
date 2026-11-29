import { Injectable, inject } from '@angular/core';
import { DomainError } from '../../../shared/domain/domain.error';
import { Email } from '../../domain/email.vo';
import { CUSTOMER_GATEWAY_PORT, RegisterCustomerInput } from '../ports/customer.gateway.port';

@Injectable({ providedIn: 'root' })
export class RegisterCustomerUseCase {
  private readonly gateway = inject(CUSTOMER_GATEWAY_PORT);

  execute(input: RegisterCustomerInput): Promise<void> {
    const email = Email.create(input.email);
    const firstName = input.firstName.trim();
    const lastName = input.lastName.trim();
    if (!firstName || !lastName) {
      throw new DomainError('Nome e cognome sono obbligatori');
    }
    const phone = input.phone.trim();
    if (!/^\+[1-9]\d{6,14}$/.test(phone)) {
      throw new DomainError(
        'Telefono obbligatorio in formato internazionale E.164 (es. +393331234567)',
      );
    }

    return this.gateway.register({
      email: email.getValue(),
      firstName,
      lastName,
      phone,
    });
  }
}
