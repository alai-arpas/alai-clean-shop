import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { UniqueId } from '../../shared/domain/unique-id.vo';
import {
  CustomerGatewayPort,
  RegisterCustomerInput,
} from '../application/ports/customer.gateway.port';
import { Customer } from '../domain/customer.entity';
import { Email } from '../domain/email.vo';

interface CustomerDto {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  fullName?: string;
  phone: string | null;
  createdAt: string;
  updatedAt: string;
}

@Injectable({ providedIn: 'root' })
export class HttpCustomerAdapter implements CustomerGatewayPort {
  private readonly http = inject(HttpClient);

  async findAll(): Promise<Customer[]> {
    const dtos = await firstValueFrom(this.http.get<CustomerDto[]>('/customers'));
    return dtos.map((dto) => this.toDomain(dto));
  }

  async register(input: RegisterCustomerInput): Promise<void> {
    await firstValueFrom(
      this.http.post<void>('/customers', {
        email: input.email,
        firstName: input.firstName,
        lastName: input.lastName,
        phone: input.phone,
      }),
    );
  }

  async delete(id: string): Promise<void> {
    await firstValueFrom(this.http.delete<void>(`/customers/${id}`));
  }

  private toDomain(dto: CustomerDto): Customer {
    return Customer.reconstitute({
      id: UniqueId.create(dto.id),
      email: Email.create(dto.email),
      firstName: dto.firstName,
      lastName: dto.lastName,
      phone: dto.phone ?? null,
      createdAt: new Date(dto.createdAt),
      updatedAt: new Date(dto.updatedAt),
    });
  }
}
