import { InjectionToken } from '@angular/core';
import { Order } from '../../domain/order.entity';

export interface PlaceOrderItemInput {
  readonly productId: string;
  readonly productName: string;
  readonly unitPrice: number;
  readonly currency: string;
  readonly quantity: number;
  readonly discount?: number;
}

export interface PlaceOrderInput {
  readonly customerId: string;
  readonly items: PlaceOrderItemInput[];
  readonly shippingStreet: string;
  readonly shippingCity: string;
  readonly shippingState: string;
  readonly shippingZipCode: string;
  readonly shippingCountry: string;
}

export type OrderTransitionAction =
  | { readonly type: 'confirm' }
  | { readonly type: 'ship'; readonly trackingNumber: string }
  | { readonly type: 'deliver' }
  | { readonly type: 'cancel'; readonly reason?: string };

export interface OrderGatewayPort {
  findAll(customerId?: string): Promise<Order[]>;
  placeOrder(input: PlaceOrderInput): Promise<void>;
  confirmOrder(id: string): Promise<void>;
  shipOrder(id: string, trackingNumber: string): Promise<void>;
  deliverOrder(id: string): Promise<void>;
  cancelOrder(id: string, reason?: string): Promise<void>;
}

export const ORDER_GATEWAY_PORT = new InjectionToken<OrderGatewayPort>(
  'ORDER_GATEWAY_PORT',
);
