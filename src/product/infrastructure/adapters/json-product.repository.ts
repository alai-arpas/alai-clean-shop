import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ProductFilters,
  ProductRepository,
} from '../../application/ports/product.repository.port';
import { Product } from '../../domain/entities/product.entity';
import { ProductId } from '../../domain/value-objects/product-id.vo';
import { Sku } from '../../domain/value-objects/sku.vo';
import { Money } from '../../../shared/domain/value-objects/money.vo';
import { JsonFileStore } from '../../../shared/infrastructure/database/json/json-file.store';

interface ProductJsonRecord {
  id: string;
  name: string;
  description: string;
  sku: string;
  priceAmount: number;
  priceCurrency: string;
  stock: number;
  isActive: boolean;
  lowStockThreshold: number;
  createdAt: string;
  updatedAt: string;
}

@Injectable()
export class JsonProductRepository implements ProductRepository {
  private readonly store: JsonFileStore<ProductJsonRecord>;

  constructor(configService?: ConfigService) {
    this.store = new JsonFileStore<ProductJsonRecord>(
      'products.json',
      configService?.get<string>('JSON_DATA_DIR'),
    );
  }

  async save(product: Product): Promise<void> {
    const record = JsonProductRepository.toPersistence(product);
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

  async findById(id: ProductId): Promise<Product | null> {
    const records = await this.store.readAll();
    const found = records.find((r) => r.id === id.getValue());
    return found ? JsonProductRepository.toDomain(found) : null;
  }

  async findBySku(sku: Sku): Promise<Product | null> {
    const records = await this.store.readAll();
    const found = records.find((r) => r.sku === sku.getValue());
    return found ? JsonProductRepository.toDomain(found) : null;
  }

  async findByName(name: string): Promise<Product | null> {
    const records = await this.store.readAll();
    const found = records.find((r) => r.name === name);
    return found ? JsonProductRepository.toDomain(found) : null;
  }

  async findAll(filters: ProductFilters): Promise<Product[]> {
    const records = await this.store.readAll();
    const filtered = records.filter((record) => {
      if (
        filters?.isActive !== undefined &&
        record.isActive !== filters.isActive
      ) {
        return false;
      }
      if (
        filters?.minPrice !== undefined &&
        record.priceAmount < Math.round(filters.minPrice * 100)
      ) {
        return false;
      }
      if (
        filters?.maxPrice !== undefined &&
        record.priceAmount > Math.round(filters.maxPrice * 100)
      ) {
        return false;
      }
      return true;
    });

    return filtered.map((record) => JsonProductRepository.toDomain(record));
  }

  async delete(id: ProductId): Promise<void> {
    await this.store.update((records) =>
      records.filter((r) => r.id !== id.getValue()),
    );
  }

  private static toPersistence(product: Product): ProductJsonRecord {
    return {
      id: product.id.getValue(),
      name: product.name,
      description: product.description,
      sku: product.sku.getValue(),
      priceAmount: product.price.toCents(),
      priceCurrency: product.price.getCurrency(),
      stock: product.stock,
      isActive: product.isActive,
      lowStockThreshold: product.lowStockThreshold,
      createdAt: product.createdAt.toISOString(),
      updatedAt: product.updatedAt.toISOString(),
    };
  }

  private static toDomain(record: ProductJsonRecord): Product {
    return Product.reconstitute({
      id: new ProductId(record.id),
      name: record.name,
      description: record.description,
      sku: Sku.create(record.sku),
      price: Money.create(record.priceAmount / 100, record.priceCurrency),
      stock: record.stock,
      isActive: record.isActive,
      lowStockThreshold: record.lowStockThreshold,
      createdAt: new Date(record.createdAt),
      updatedAt: new Date(record.updatedAt),
    });
  }
}
