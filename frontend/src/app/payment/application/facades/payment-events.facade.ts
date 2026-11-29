import { Injectable, computed, inject, signal } from '@angular/core';
import { OrderFacade } from '../../../order/application/facades/order.facade';
import { ToastStore } from '../../../shared/application/toast.store';
import { extractErrorMessage } from '../../../shared/infrastructure/http-error.util';
import { NotificationEvent } from '../../domain/notification-event.entity';
import { Payment } from '../../domain/payment.entity';
import { CreatePaymentUseCase } from '../use-cases/create-payment.use-case';
import { LoadNotificationsUseCase } from '../use-cases/load-notifications.use-case';
import { LoadPaymentsUseCase } from '../use-cases/load-payments.use-case';
import { SimulateWebhookUseCase } from '../use-cases/simulate-webhook.use-case';

@Injectable({ providedIn: 'root' })
export class PaymentEventsFacade {
  private readonly createPaymentUseCase = inject(CreatePaymentUseCase);
  private readonly simulateWebhookUseCase = inject(SimulateWebhookUseCase);
  private readonly loadPaymentsUseCase = inject(LoadPaymentsUseCase);
  private readonly loadNotificationsUseCase = inject(LoadNotificationsUseCase);
  private readonly orderFacade = inject(OrderFacade);
  private readonly toast = inject(ToastStore);

  private readonly _payments = signal<Payment[]>([]);
  private readonly _notifications = signal<NotificationEvent[]>([]);
  private readonly _loading = signal(false);
  private readonly _busyKey = signal<string | null>(null);
  private readonly _error = signal<string | null>(null);

  readonly payments = this._payments.asReadonly();
  readonly notifications = this._notifications.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly busyKey = this._busyKey.asReadonly();
  readonly error = this._error.asReadonly();

  readonly paymentByOrderId = computed(() => {
    const map = new Map<string, Payment>();
    for (const payment of this._payments()) {
      if (!map.has(payment.orderId)) {
        map.set(payment.orderId, payment);
      }
    }
    return map;
  });

  async loadAll(): Promise<void> {
    this._loading.set(true);
    this._error.set(null);
    try {
      const [payments, notifications] = await Promise.all([
        this.loadPaymentsUseCase.execute(),
        this.loadNotificationsUseCase.execute(),
      ]);
      this._payments.set(payments);
      this._notifications.set(notifications);
    } catch (err) {
      this._error.set(extractErrorMessage(err, 'Impossibile caricare pagamenti ed eventi'));
    } finally {
      this._loading.set(false);
    }
  }

  async startCheckout(orderId: string): Promise<string | null> {
    this._busyKey.set(`checkout:${orderId}`);
    this._error.set(null);
    try {
      const result = await this.createPaymentUseCase.execute(orderId);
      await this.loadAll();
      this.toast.show(
        'success',
        'Sessione pagamento avviata',
        `Payment ID: ${result.paymentId.slice(0, 8).toUpperCase()}`,
      );
      return result.paymentId;
    } catch (err) {
      const msg = extractErrorMessage(err, 'Avvio pagamento non riuscito');
      this._error.set(msg);
      this.toast.show('error', 'Errore pagamento', msg);
      return null;
    } finally {
      this._busyKey.set(null);
    }
  }

  async simulateStripeWebhook(paymentId: string): Promise<boolean> {
    this._busyKey.set(`webhook:${paymentId}`);
    this._error.set(null);
    try {
      await this.simulateWebhookUseCase.execute(paymentId);
      // Allow NestJS CQRS OrderFulfillmentSaga + EventHandler a brief moment to persist
      await new Promise((resolve) => setTimeout(resolve, 250));
      await Promise.all([this.loadAll(), this.orderFacade.load()]);
      this.toast.show(
        'success',
        'Webhook Stripe simulato',
        'OrderFulfillmentSaga ha confermato l’ordine e generato gli eventi di dominio',
      );
      return true;
    } catch (err) {
      const msg = extractErrorMessage(err, 'Simulazione webhook non riuscita');
      this._error.set(msg);
      this.toast.show('error', 'Errore webhook', msg);
      return false;
    } finally {
      this._busyKey.set(null);
    }
  }
}
