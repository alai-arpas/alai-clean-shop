import { Injectable, inject } from '@angular/core';
import { DomainError } from '../../../shared/domain/domain.error';
import { Money } from '../../../shared/domain/money.vo';
import { Sku } from '../../domain/sku.vo';
import { CreateProductInput, PRODUCT_GATEWAY_PORT } from '../ports/product.gateway.port';

@Injectable({ providedIn: 'root' })
export class CreateProductUseCase {
  private readonly gateway = inject(PRODUCT_GATEWAY_PORT);

  execute(input: CreateProductInput): Promise<void> {
    if (!input.name.trim()) {
      throw new DomainError('Inserisci il nome del prodotto');
    }
    if (!input.description.trim()) {
      throw new DomainError('Inserisci una descrizione prodotto');
    }
    const sku = Sku.create(input.sku);
    const price = Money.create(input.price, input.currency);
    if (!Number.isInteger(input.stock) || input.stock < 0) {
      throw new DomainError('Lo stock iniziale deve essere un numero intero >= 0');
    }

    return this.gateway.create({
      name: input.name.trim(),
      description: input.description.trim(),
      sku: sku.getValue(),
      price: price.getAmount(),
      currency: price.getCurrency(),
      stock: input.stock,
    });
  }
}
