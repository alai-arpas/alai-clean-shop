import { InjectionToken } from '@angular/core';
import { Product } from '../../domain/product.entity';

export interface ProductQueryFilter {
  readonly isActive?: boolean;
  readonly minPrice?: number;
  readonly maxPrice?: number;
}

export interface CreateProductInput {
  readonly name: string;
  readonly description: string;
  readonly sku: string;
  readonly price: number;
  readonly currency: string;
  readonly stock: number;
}

export interface ProductGatewayPort {
  findAll(filter?: ProductQueryFilter): Promise<Product[]>;
  create(input: CreateProductInput): Promise<void>;
  delete(id: string): Promise<void>;
}

export const PRODUCT_GATEWAY_PORT = new InjectionToken<ProductGatewayPort>(
  'PRODUCT_GATEWAY_PORT',
);
