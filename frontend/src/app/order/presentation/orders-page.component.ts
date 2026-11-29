import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CustomerFacade } from '../../customer/application/facades/customer.facade';
import { PaymentEventsFacade } from '../../payment/application/facades/payment-events.facade';
import { HttpTraceStore } from '../../shared/application/http-trace.store';
import { OrderFacade, OrderStatusFilter } from '../application/facades/order.facade';
import { OrderStatusValue } from '../domain/order-status.vo';
import { Order } from '../domain/order.entity';

interface StatusTab {
  readonly value: OrderStatusFilter;
  readonly label: string;
}

@Component({
  selector: 'app-orders-page',
  standalone: true,
  imports: [DatePipe, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <section class="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 class="font-display text-3xl font-bold tracking-tight text-slate-900">
            Ordini e Macchina a Stati
          </h1>
          <p class="mt-1.5 max-w-2xl text-sm text-slate-600">
            Gestisci il ciclo di vita degli ordini (pending → confirmed → shipped → delivered) oppure avvia il pagamento mock per attivare la Saga CQRS.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            (click)="refreshAll()"
            class="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Aggiorna
          </button>
          <button
            type="button"
            (click)="traceStore.toggle()"
            class="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            HTTP Inspector ({{ traceStore.count() }})
          </button>
        </div>
      </section>

      <section class="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div role="tablist" aria-label="Filtra ordini per stato" class="flex flex-wrap gap-1.5">
          @for (tab of statusTabs; track tab.value) {
            <button
              type="button"
              role="tab"
              [attr.aria-selected]="orderFacade.statusFilter() === tab.value"
              (click)="orderFacade.setStatusFilter(tab.value)"
              class="rounded-lg px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer"
              [class.bg-slate-900]="orderFacade.statusFilter() === tab.value"
              [class.text-white]="orderFacade.statusFilter() === tab.value"
              [class.bg-white]="orderFacade.statusFilter() !== tab.value"
              [class.text-slate-600]="orderFacade.statusFilter() !== tab.value"
              [class.border]="orderFacade.statusFilter() !== tab.value"
              [class.border-slate-200]="orderFacade.statusFilter() !== tab.value"
            >
              {{ tab.label }}
              <span class="ml-1 font-mono text-xs tabular-nums opacity-80">
                {{ orderFacade.countsByStatus()[tab.value] }}
              </span>
            </button>
          }
        </div>

        <label class="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
          <input
            type="checkbox"
            [checked]="orderFacade.allowInvalidTransitionTest()"
            (change)="orderFacade.toggleAllowInvalidTransitionTest()"
            class="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
          />
          <span>Permetti test transizioni non valide (testa HTTP 400 del backend)</span>
        </label>
      </section>

      @if (orderFacade.error()) {
        <div role="alert" class="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {{ orderFacade.error() }}
        </div>
      }

      @if (orderFacade.loading()) {
        <div class="mt-6 space-y-4">
          @for (item of [1, 2]; track item) {
            <div class="h-44 rounded-xl border border-slate-200 bg-white p-6 animate-pulse"></div>
          }
        </div>
      } @else if (orderFacade.filteredOrders().length === 0) {
        <div class="mt-8 rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
          <p class="font-display text-base font-semibold text-slate-900">Nessun ordine in questa vista</p>
          <p class="mt-1 text-sm text-slate-600">
            Aggiungi prodotti al carrello dal Catalogo per creare un nuovo ordine.
          </p>
        </div>
      } @else {
        <div class="mt-6 space-y-4">
          @for (order of orderFacade.filteredOrders(); track order.id) {
            <article class="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
              <div class="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div class="space-y-1">
                  <div class="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm">
                    <h2 class="font-mono font-bold text-slate-900">#{{ order.shortId }}</h2>
                    <span class="text-slate-300">·</span>
                    <span [class]="statusTextClass(order.status.getValue())" class="font-semibold">
                      {{ order.status.getLabel() }}
                    </span>
                    <span class="text-slate-300">·</span>
                    <span class="text-slate-500 tabular-nums">
                      {{ order.createdAt | date: 'dd/MM/yyyy HH:mm' }}
                    </span>
                  </div>
                  <p class="text-xs text-slate-600">
                    Cliente: <span class="font-medium text-slate-900">{{ resolveCustomerName(order.customerId) }}</span>
                    · Spedizione: {{ order.shippingAddress.formatSingleLine() }}
                  </p>
                  @if (order.trackingNumber) {
                    <p class="text-xs text-slate-600">
                      Tracking: <span class="font-mono font-medium text-slate-900">{{ order.trackingNumber }}</span>
                    </p>
                  }
                </div>

                <div class="text-left sm:text-right">
                  <p class="font-display text-xl font-bold text-slate-900 tabular-nums">
                    {{ order.total.format() }}
                  </p>
                  <p class="text-xs text-slate-500 tabular-nums">
                    {{ order.itemCount }} {{ order.itemCount === 1 ? 'articolo' : 'articoli' }}
                  </p>
                </div>
              </div>

              <div class="mt-4 divide-y divide-slate-100">
                @for (item of order.items; track item.id) {
                  <div class="flex items-center justify-between py-2 text-sm">
                    <div class="text-slate-700">
                      <span class="font-mono text-xs text-slate-500 mr-2">{{ item.quantity }}×</span>
                      <span class="font-medium text-slate-900">{{ item.productName }}</span>
                      @if (item.discount.getAmountInCents() > 0) {
                        <span class="ml-2 text-xs text-emerald-700">
                          (sconto {{ item.discount.format() }})
                        </span>
                      }
                    </div>
                    <span class="font-mono text-xs text-slate-700 tabular-nums">
                      {{ item.total.format() }}
                    </span>
                  </div>
                }
              </div>

              <div class="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-4 lg:flex-row lg:items-center lg:justify-between">
                <div class="flex flex-wrap items-center gap-2">
                  @if (getPaymentForOrder(order.id); as payment) {
                    <span class="text-xs text-slate-600 font-mono">
                      Pagamento #{{ payment.id.slice(0, 8).toUpperCase() }} · {{ payment.getStatusLabel() }}
                    </span>
                    @if (payment.canSimulateWebhook()) {
                      <button
                        type="button"
                        [disabled]="paymentFacade.busyKey() === 'webhook:' + payment.id"
                        (click)="paymentFacade.simulateStripeWebhook(payment.id)"
                        [attr.aria-label]="'Simula webhook Stripe per ordine #' + order.shortId"
                        class="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
                      >
                        {{
                          paymentFacade.busyKey() === 'webhook:' + payment.id
                            ? 'Invio webhook...'
                            : 'Simula Webhook Stripe (Saga)'
                        }}
                      </button>
                    }
                  } @else if (order.status.getValue() === 'pending') {
                    <button
                      type="button"
                      [disabled]="paymentFacade.busyKey() === 'checkout:' + order.id"
                      (click)="paymentFacade.startCheckout(order.id)"
                      [attr.aria-label]="'Avvia pagamento per ordine #' + order.shortId"
                      class="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
                    >
                      {{
                        paymentFacade.busyKey() === 'checkout:' + order.id
                          ? 'Avvio...'
                          : 'Avvia Pagamento'
                      }}
                    </button>
                  }
                </div>

                <div class="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    [disabled]="
                      orderFacade.busyOrderId() === order.id ||
                      (!order.status.canConfirm() && !orderFacade.allowInvalidTransitionTest())
                    "
                    (click)="orderFacade.transition(order, { type: 'confirm' })"
                    [attr.aria-label]="'Conferma ordine #' + order.shortId"
                    class="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                  >
                    Conferma
                  </button>

                  @if (shippingOrderId() === order.id) {
                    <div class="inline-flex items-center gap-1.5">
                      <label [for]="'trk-' + order.id" class="sr-only">Codice tracking</label>
                      <input
                        [id]="'trk-' + order.id"
                        type="text"
                        [(ngModel)]="trackingDraft"
                        placeholder="TRK-IT-001"
                        class="w-32 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-mono text-slate-900 focus:border-teal-600 focus:outline-none"
                      />
                      <button
                        type="button"
                        (click)="confirmShip(order)"
                        [attr.aria-label]="'Conferma spedizione ordine #' + order.shortId"
                        class="rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
                      >
                        Invia
                      </button>
                      <button
                        type="button"
                        (click)="shippingOrderId.set(null)"
                        class="rounded-lg border border-slate-200 px-2 py-1.5 text-xs text-slate-600 hover:bg-slate-50 cursor-pointer"
                      >
                        Annulla
                      </button>
                    </div>
                  } @else {
                    <button
                      type="button"
                      [disabled]="
                        orderFacade.busyOrderId() === order.id ||
                        (!order.status.canShip() && !orderFacade.allowInvalidTransitionTest())
                      "
                      (click)="openShipInput(order)"
                      [attr.aria-label]="'Spedisci ordine #' + order.shortId"
                      class="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                    >
                      Spedisci
                    </button>
                  }

                  <button
                    type="button"
                    [disabled]="
                      orderFacade.busyOrderId() === order.id ||
                      (!order.status.canDeliver() && !orderFacade.allowInvalidTransitionTest())
                    "
                    (click)="orderFacade.transition(order, { type: 'deliver' })"
                    [attr.aria-label]="'Segna consegnato ordine #' + order.shortId"
                    class="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                  >
                    Consegna
                  </button>

                  <button
                    type="button"
                    [disabled]="
                      orderFacade.busyOrderId() === order.id ||
                      (!order.status.canCancel() && !orderFacade.allowInvalidTransitionTest())
                    "
                    (click)="orderFacade.transition(order, { type: 'cancel', reason: 'Annullato manualmente' })"
                    [attr.aria-label]="'Annulla ordine #' + order.shortId"
                    class="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                  >
                    Annulla
                  </button>
                </div>
              </div>
            </article>
          }
        </div>
      }
    </div>
  `,
})
export class OrdersPageComponent {
  readonly orderFacade = inject(OrderFacade);
  readonly customerFacade = inject(CustomerFacade);
  readonly paymentFacade = inject(PaymentEventsFacade);
  readonly traceStore = inject(HttpTraceStore);

  readonly shippingOrderId = signal<string | null>(null);
  trackingDraft = '';

  readonly statusTabs: StatusTab[] = [
    { value: 'all', label: 'Tutti' },
    { value: 'pending', label: 'In attesa' },
    { value: 'confirmed', label: 'Confermati' },
    { value: 'shipped', label: 'Spediti' },
    { value: 'delivered', label: 'Consegnati' },
    { value: 'cancelled', label: 'Annullati' },
  ];

  private readonly customerNameMap = computed(() => {
    const map = new Map<string, string>();
    for (const c of this.customerFacade.customers()) {
      map.set(c.id, c.fullName);
    }
    return map;
  });

  resolveCustomerName(customerId: string): string {
    return this.customerNameMap().get(customerId) ?? customerId.slice(0, 8).toUpperCase();
  }

  getPaymentForOrder(orderId: string) {
    return this.paymentFacade.paymentByOrderId().get(orderId) ?? null;
  }

  openShipInput(order: Order): void {
    this.trackingDraft = `TRK-${order.shortId}`;
    this.shippingOrderId.set(order.id);
  }

  async confirmShip(order: Order): Promise<void> {
    const updated = await this.orderFacade.transition(order, {
      type: 'ship',
      trackingNumber: this.trackingDraft,
    });
    if (updated) {
      this.shippingOrderId.set(null);
      await this.paymentFacade.loadAll();
    }
  }

  async refreshAll(): Promise<void> {
    await Promise.all([this.orderFacade.load(), this.paymentFacade.loadAll()]);
  }

  statusTextClass(status: OrderStatusValue): string {
    switch (status) {
      case 'pending':
        return 'text-amber-700';
      case 'confirmed':
        return 'text-teal-700';
      case 'shipped':
        return 'text-sky-700';
      case 'delivered':
        return 'text-emerald-700';
      case 'cancelled':
        return 'text-rose-700';
    }
  }
}
