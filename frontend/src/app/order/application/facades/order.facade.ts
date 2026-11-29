import { Injectable, computed, inject, signal } from '@angular/core';
import { ToastStore } from '../../../shared/application/toast.store';
import { extractErrorMessage } from '../../../shared/infrastructure/http-error.util';
import { OrderStatusValue } from '../../domain/order-status.vo';
import { Order } from '../../domain/order.entity';
import { OrderTransitionAction, PlaceOrderInput } from '../ports/order.gateway.port';
import { LoadOrdersUseCase } from '../use-cases/load-orders.use-case';
import { PlaceOrderUseCase } from '../use-cases/place-order.use-case';
import { TransitionOrderUseCase } from '../use-cases/transition-order.use-case';

export type OrderStatusFilter = 'all' | OrderStatusValue;

@Injectable({ providedIn: 'root' })
export class OrderFacade {
  private readonly loadOrdersUseCase = inject(LoadOrdersUseCase);
  private readonly placeOrderUseCase = inject(PlaceOrderUseCase);
  private readonly transitionOrderUseCase = inject(TransitionOrderUseCase);
  private readonly toast = inject(ToastStore);

  private readonly _orders = signal<Order[]>([]);
  private readonly _loading = signal(false);
  private readonly _busyOrderId = signal<string | null>(null);
  private readonly _submitting = signal(false);
  private readonly _error = signal<string | null>(null);
  private readonly _statusFilter = signal<OrderStatusFilter>('all');
  private readonly _allowInvalidTransitionTest = signal(false);

  readonly orders = this._orders.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly busyOrderId = this._busyOrderId.asReadonly();
  readonly submitting = this._submitting.asReadonly();
  readonly error = this._error.asReadonly();
  readonly statusFilter = this._statusFilter.asReadonly();
  readonly allowInvalidTransitionTest = this._allowInvalidTransitionTest.asReadonly();

  readonly filteredOrders = computed(() => {
    const filter = this._statusFilter();
    const list = this._orders();
    if (filter === 'all') return list;
    return list.filter((order) => order.status.getValue() === filter);
  });

  readonly countsByStatus = computed(() => {
    const counts: Record<OrderStatusFilter, number> = {
      all: this._orders().length,
      pending: 0,
      confirmed: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
    };
    for (const order of this._orders()) {
      counts[order.status.getValue()] += 1;
    }
    return counts;
  });

  setStatusFilter(filter: OrderStatusFilter): void {
    this._statusFilter.set(filter);
  }

  toggleAllowInvalidTransitionTest(): void {
    this._allowInvalidTransitionTest.update((v) => !v);
  }

  async load(customerId?: string): Promise<void> {
    this._loading.set(true);
    this._error.set(null);
    try {
      const list = await this.loadOrdersUseCase.execute(customerId);
      this._orders.set(list);
    } catch (err) {
      this._error.set(extractErrorMessage(err, 'Impossibile caricare gli ordini'));
    } finally {
      this._loading.set(false);
    }
  }

  async placeOrder(input: PlaceOrderInput): Promise<boolean> {
    this._submitting.set(true);
    this._error.set(null);
    try {
      await this.placeOrderUseCase.execute(input);
      await this.load();
      this.toast.show(
        'success',
        'Ordine inviato',
        'Ordine creato in stato In attesa',
      );
      return true;
    } catch (err) {
      const msg = extractErrorMessage(err, 'Invio ordine non riuscito');
      this._error.set(msg);
      this.toast.show('error', 'Errore ordine', msg);
      return false;
    } finally {
      this._submitting.set(false);
    }
  }

  async transition(order: Order, action: OrderTransitionAction): Promise<boolean> {
    this._busyOrderId.set(order.id);
    this._error.set(null);
    try {
      await this.transitionOrderUseCase.execute(
        order,
        action,
        this._allowInvalidTransitionTest(),
      );
      await this.load();
      const updated = this._orders().find((item) => item.id === order.id);
      this.toast.show(
        'success',
        'Stato aggiornato',
        `Ordine #${order.shortId} → ${updated?.status.getLabel() ?? action.type}`,
      );
      return true;
    } catch (err) {
      const msg = extractErrorMessage(err, 'Transizione stato rifiutata');
      this._error.set(msg);
      this.toast.show('error', 'Dominio / FSM', msg);
      return false;
    } finally {
      this._busyOrderId.set(null);
    }
  }
}
