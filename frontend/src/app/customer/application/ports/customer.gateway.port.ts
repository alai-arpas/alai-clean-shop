import { InjectionToken } from '@angular/core';
import { Customer } from '../../domain/customer.entity';

export interface RegisterCustomerInput {
  readonly email: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly phone: string;
}

export interface CustomerGatewayPort {
  findAll(): Promise<Customer[]>;
  register(input: RegisterCustomerInput): Promise<void>;
  delete(id: string): Promise<void>;
}

export const CUSTOMER_GATEWAY_PORT = new InjectionToken<CustomerGatewayPort>(
  'CUSTOMER_GATEWAY_PORT',
);
