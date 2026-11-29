import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Money } from '../../shared/domain/money.vo';
import { UniqueId } from '../../shared/domain/unique-id.vo';
import {
  CreateProductInput,
  ProductGatewayPort,
  ProductQueryFilter,
} from '../application/ports/product.gateway.port';
import { Product } from '../domain/product.entity';
import { Sku } from '../domain/sku.vo';

interface ProductDto {
  id: string;
  name: string;
  description: string;
  sku: string;
  price: number;
  currency: string;
  stock: number;
  isActive: boolean;
  lowStockThreshold: number;
  createdAt: string;
  updatedAt: string;
}

@Injectable({ providedIn: 'root' })
export class HttpProductAdapter implements ProductGatewayPort {
  private readonly http = inject(HttpClient);

  async findAll(filter?: ProductQueryFilter): Promise<Product[]> {
    let params = new HttpParams();
    if (filter?.isActive !== undefined) {
      params = params.set('isActive', String(filter.isActive));
    }
    if (filter?.minPrice !== undefined) {
      params = params.set('minPrice', String(filter.minPrice));
    }
    if (filter?.maxPrice !== undefined) {
      params = params.set('maxPrice', String(filter.maxPrice));
    }

    const dtos = await firstValueFrom(
      this.http.get<ProductDto[]>('/products', { params }),
    );
    return dtos.map((dto) => this.toDomain(dto));
  }

  async create(input: CreateProductInput): Promise<void> {
    await firstValueFrom(this.http.post<void>('/products', input));
  }

  async delete(id: string): Promise<void> {
    await firstValueFrom(this.http.delete<void>(`/products/${id}`));
  }

  private toDomain(dto: ProductDto): Product {
    return Product.reconstitute({
      id: UniqueId.create(dto.id),
      name: dto.name,
      description: dto.description,
      sku: Sku.create(dto.sku),
      price: Money.create(dto.price, dto.currency || 'EUR'),
      stock: dto.stock,
      isActive: dto.isActive,
      lowStockThreshold: dto.lowStockThreshold ?? 5,
      createdAt: new Date(dto.createdAt),
      updatedAt: new Date(dto.updatedAt),
    });
  }
}
