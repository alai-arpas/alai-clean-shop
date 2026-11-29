import { Injectable, inject } from '@angular/core';
import { DomainError } from '../../../shared/domain/domain.error';
import { Money } from '../../../shared/domain/money.vo';
import { OrderItem } from '../../domain/order-item.entity';
import { ShippingAddress } from '../../domain/shipping-address.vo';
import { ORDER_GATEWAY_PORT, PlaceOrderInput } from '../ports/order.gateway.port';

@Injectable({ providedIn: 'root' })
export class PlaceOrderUseCase {
  private readonly gateway = inject(ORDER_GATEWAY_PORT);

  execute(input: PlaceOrderInput): Promise<void> {
    if (!input.customerId.trim()) {
      throw new DomainError('Seleziona un cliente prima di inviare l’ordine');
    }
    if (!input.items.length) {
      throw new DomainError('Il carrello è vuoto: aggiungi almeno un prodotto');
    }

    const address = ShippingAddress.create({
      street: input.shippingStreet,
      city: input.shippingCity,
      state: input.shippingState,
      zipCode: input.shippingZipCode,
      country: input.shippingCountry,
    });

    const validatedItems = input.items.map((raw) =>
      OrderItem.create({
        productId: raw.productId,
        productName: raw.productName,
        unitPrice: Money.create(raw.unitPrice, raw.currency),
        quantity: raw.quantity,
        discount: Money.create(raw.discount ?? 0, raw.currency),
      }),
    );

    return this.gateway.placeOrder({
      customerId: input.customerId.trim(),
      items: validatedItems.map((item) => ({
        productId: item.productId,
        productName: item.productName,
        unitPrice: item.unitPrice.getAmount(),
        currency: item.unitPrice.getCurrency(),
        quantity: item.quantity,
        discount: item.discount.getAmount() > 0 ? item.discount.getAmount() : undefined,
      })),
      shippingStreet: address.street,
      shippingCity: address.city,
      shippingState: address.state,
      shippingZipCode: address.zipCode,
      shippingCountry: address.country,
    });
  }
}
