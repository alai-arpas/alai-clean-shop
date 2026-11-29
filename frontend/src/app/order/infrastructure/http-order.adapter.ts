import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Money } from '../../shared/domain/money.vo';
import { UniqueId } from '../../shared/domain/unique-id.vo';
import { OrderGatewayPort, PlaceOrderInput } from '../application/ports/order.gateway.port';
import { OrderItem } from '../domain/order-item.entity';
import { OrderStatus } from '../domain/order-status.vo';
import { Order } from '../domain/order.entity';
import { ShippingAddress } from '../domain/shipping-address.vo';

interface OrderItemDto {
  id: string;
  productId: string;
  productName: string;
  unitPrice: number;
  currency: string;
  quantity: number;
  discount?: number;
}

interface OrderDto {
  id: string;
  customerId: string;
  status: string;
  items: OrderItemDto[];
  totalAmount: number;
  totalCurrency: string;
  trackingNumber: string | null;
  notes: string | null;
  shippingStreet: string;
  shippingCity: string;
  shippingState: string;
  shippingZipCode: string;
  shippingCountry: string;
  createdAt: string;
  updatedAt: string;
}

@Injectable({ providedIn: 'root' })
export class HttpOrderAdapter implements OrderGatewayPort {
  private readonly http = inject(HttpClient);

  async findAll(customerId?: string): Promise<Order[]> {
    let params = new HttpParams();
    if (customerId) {
      params = params.set('customerId', customerId);
    }
    const dtos = await firstValueFrom(
      this.http.get<OrderDto[]>('/orders', { params }),
    );
    return dtos
      .map((dto) => this.toDomain(dto))
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async placeOrder(input: PlaceOrderInput): Promise<void> {
    await firstValueFrom(this.http.post<void>('/orders', input));
  }

  async confirmOrder(id: string): Promise<void> {
    await firstValueFrom(this.http.patch<void>(`/orders/${id}/confirm`, {}));
  }

  async shipOrder(id: string, trackingNumber: string): Promise<void> {
    await firstValueFrom(
      this.http.patch<void>(`/orders/${id}/ship`, { trackingNumber }),
    );
  }

  async deliverOrder(id: string): Promise<void> {
    await firstValueFrom(this.http.patch<void>(`/orders/${id}/deliver`, {}));
  }

  async cancelOrder(id: string, reason?: string): Promise<void> {
    await firstValueFrom(
      this.http.patch<void>(`/orders/${id}/cancel`, {
        reason: reason || 'Annullato da pannello Angular',
      }),
    );
  }

  private toDomain(dto: OrderDto): Order {
    const currency = dto.totalCurrency || 'EUR';
    const items = (dto.items ?? []).map((item) =>
      OrderItem.create({
        id: item.id,
        productId: item.productId,
        productName: item.productName,
        unitPrice: Money.create(item.unitPrice, item.currency || currency),
        quantity: item.quantity,
        discount: Money.create(item.discount ?? 0, item.currency || currency),
      }),
    );

    return Order.reconstitute({
      id: UniqueId.create(dto.id),
      customerId: dto.customerId,
      status: OrderStatus.fromString(dto.status),
      items,
      total: Money.create(dto.totalAmount, currency),
      trackingNumber: dto.trackingNumber ?? null,
      notes: dto.notes ?? null,
      shippingAddress: ShippingAddress.create({
        street: dto.shippingStreet,
        city: dto.shippingCity,
        state: dto.shippingState,
        zipCode: dto.shippingZipCode,
        country: dto.shippingCountry,
      }),
      createdAt: new Date(dto.createdAt),
      updatedAt: new Date(dto.updatedAt),
    });
  }
}
