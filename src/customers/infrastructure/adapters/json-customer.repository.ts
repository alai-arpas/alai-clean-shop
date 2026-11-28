import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CustomerRepositoryPort } from '../../application/ports/customer.repository.port';
import { Customer } from '../../domain/entities/customer.entity';
import { CustomerId } from '../../domain/value-objects/customer-id.vo';
import { Email } from '../../domain/value-objects/email.vo';
import { JsonFileStore } from '../../../shared/infrastructure/database/json/json-file.store';

interface CustomerJsonRecord {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

@Injectable()
export class JsonCustomerRepository implements CustomerRepositoryPort {
  private readonly store: JsonFileStore<CustomerJsonRecord>;

  constructor(configService?: ConfigService) {
    this.store = new JsonFileStore<CustomerJsonRecord>(
      'customers.json',
      configService?.get<string>('JSON_DATA_DIR'),
    );
  }

  async save(customer: Customer): Promise<void> {
    const record = JsonCustomerRepository.toPersistence(customer);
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

  async findById(id: CustomerId): Promise<Customer | null> {
    const records = await this.store.readAll();
    const found = records.find((r) => r.id === id.getValue());
    return found ? JsonCustomerRepository.toDomain(found) : null;
  }

  async findByEmail(email: Email): Promise<Customer | null> {
    const records = await this.store.readAll();
    const found = records.find((r) => r.email === email.getValue());
    return found ? JsonCustomerRepository.toDomain(found) : null;
  }

  async findAll(): Promise<Customer[]> {
    const records = await this.store.readAll();
    return records.map((record) => JsonCustomerRepository.toDomain(record));
  }

  async delete(id: CustomerId): Promise<void> {
    await this.store.update((records) =>
      records.filter((r) => r.id !== id.getValue()),
    );
  }

  private static toPersistence(customer: Customer): CustomerJsonRecord {
    return {
      id: customer.getId().getValue(),
      email: customer.getEmail().getValue(),
      firstName: customer.getFirstName(),
      lastName: customer.getLastName(),
      phone: customer.getPhone(),
      isActive: customer.getIsActive(),
      createdAt: customer.getCreatedAt().toISOString(),
      updatedAt: customer.getUpdatedAt().toISOString(),
    };
  }

  private static toDomain(record: CustomerJsonRecord): Customer {
    return Customer.reconstitute({
      id: new CustomerId(record.id),
      email: Email.create(record.email),
      firstName: record.firstName,
      lastName: record.lastName,
      phone: record.phone,
      isActive: record.isActive,
      createdAt: new Date(record.createdAt),
      updatedAt: new Date(record.updatedAt),
    });
  }
}
